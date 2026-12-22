// jsdom has no forced colours and no system colours to resolve.

import type { Locator, Page } from '@playwright/test'

import { prop } from '../packages/core/src/index.js'
import {
  dragOver,
  expect,
  formOf,
  previewForm,
  stableBox,
  test,
  transitionsEnd,
} from './harness.js'

test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours mode.')

async function systemColours(
  page: Page,
): Promise<{ canvas: string; text: string; highlight: string; disabled: string }> {
  const system = await page.evaluate(() => {
    const probe = document.createElement('div')
    probe.style.setProperty('forced-color-adjust', 'none')
    document.body.append(probe)
    const read = (name: string): string => {
      probe.style.backgroundColor = name
      return getComputedStyle(probe).backgroundColor
    }
    const colours = {
      canvas: read('Canvas'),
      text: read('CanvasText'),
      highlight: read('Highlight'),
      disabled: read('GrayText'),
    }
    probe.remove()
    return colours
  })
  expect(new Set(Object.values(system)).size, 'the system colours are not distinct').toBe(4)
  return system
}

test('the designer keeps its selected, pressed, current and drop states under forced colours', async ({
  designer,
}) => {
  const { page } = designer
  await page.emulateMedia({ forcedColors: 'active' })
  const { canvas, text, highlight } = await systemColours(page)

  await designer.select('email')
  await expect(designer.row('email')).toHaveCSS('border-left-color', highlight)
  await expect(designer.row('website')).toHaveCSS('border-left-color', canvas)
  await expect(designer.row('email')).toHaveCSS('border-left-width', '4px')

  await page.getByRole('button', { name: 'Tablet', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tablet', exact: true })).toHaveCSS(
    'background-color',
    highlight,
  )
  await expect(page.getByRole('button', { name: 'Desktop', exact: true })).not.toHaveCSS(
    'background-color',
    highlight,
  )
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()

  await expect(page.getByRole('tab', { name: 'Tree' })).toHaveCSS('border-bottom-color', highlight)
  await expect(page.getByRole('tab', { name: 'Components' })).toHaveCSS(
    'border-bottom-color',
    canvas,
  )

  const paint = (line: Locator, pseudo: string): Promise<string> =>
    line.evaluate((element, name) => getComputedStyle(element, name).backgroundColor, pseudo)
  const divider = page.getByRole('separator', { name: 'Resize Components and structure' })
  expect(await paint(divider, '::before'), 'the grip at rest').toBe(text)
  // By Tab: Firefox shows no focus ring on what a script focuses after a click.
  await page.getByRole('button', { name: 'Make Components and structure wider' }).focus()
  await page.keyboard.press('Tab')
  await expect(divider).toBeFocused()
  expect(await paint(divider, '::before'), 'the grip in use').toBe(highlight)

  await dragOver(page, designer.row('submit'), designer.row('website'), 'top')
  const row = page.locator('.fs-tree__row.is-drop-before')
  expect(await paint(row, '::before')).toBe(highlight)
  expect(await paint(row, '::after')).toBe(highlight)
  await page.keyboard.press('Escape')
  await page.mouse.up()

  await dragOver(page, designer.row('submit'), designer.node('email'), 'top')
  await expect(page.locator('.fs-drop--bar')).toHaveCSS('background-color', highlight)
  await page.keyboard.press('Escape')
  await page.mouse.up()

  await designer.select('heading')
  await designer.openTab('Style')
  const align = page.getByRole('button', { name: 'Center', exact: true })
  await align.click()
  await expect(align).toHaveAttribute('aria-pressed', 'true')
  await expect(align).toHaveCSS('background-color', highlight)
})

/** A Switch, a disabled one and a Progress bar filled to 40%, under forced colours. */
async function switchAndProgress(page: Page, kit: string): Promise<void> {
  await page.emulateMedia({ forcedColors: 'active' })
  await previewForm(
    page,
    kit,
    formOf(
      {
        key: 'subscribe',
        type: 'Switch',
        props: { label: prop('Subscribe') },
        schema: { type: 'boolean', validations: [] },
      },
      {
        key: 'locked',
        type: 'Switch',
        props: { label: prop('Locked'), disabled: prop(true) },
        schema: { type: 'boolean', validations: [] },
      },
      { key: 'upload', type: 'Progress', props: { label: prop('Upload'), value: prop(40) } },
    ),
  )
}

test('A11Y-VIS-08: mui keeps a switch and a progress bar visible under forced colours', async ({
  page,
}) => {
  await switchAndProgress(page, 'mui')
  const system = await systemColours(page)
  const field = page.locator('[data-fs-key="subscribe"]')
  const track = field.locator('.MuiSwitch-track')
  const thumb = field.locator('.MuiSwitch-thumb')
  const toggle = page.getByRole('switch', { name: 'Subscribe' })

  await expect(track).toHaveCSS('background-color', system.canvas)
  await expect(track).toHaveCSS('border-top-color', system.text)
  await expect(track).toHaveCSS('opacity', '1')
  await expect(thumb).toHaveCSS('background-color', system.text)
  const off = (await stableBox(thumb)).x

  await toggle.check()
  await transitionsEnd(page)
  await expect(track).toHaveCSS('background-color', system.highlight)
  await expect(track).toHaveCSS('opacity', '1')
  await expect(thumb).toHaveCSS('background-color', system.text)
  expect((await stableBox(thumb)).x).toBeGreaterThan(off + 10)

  const locked = page.locator('[data-fs-key="locked"]')
  await expect(locked.locator('.MuiSwitch-track')).toHaveCSS('border-top-color', system.disabled)
  await expect(locked.locator('.MuiSwitch-thumb')).toHaveCSS('background-color', system.disabled)

  const progress = page.getByRole('progressbar', { name: 'Upload' })
  await expect(progress).toHaveCSS('background-color', system.canvas)
  await expect(progress).toHaveCSS('outline-color', system.text)
  const fill = progress.locator('.MuiLinearProgress-bar')
  await expect(fill).toHaveCSS('background-color', system.highlight)
})

test('A11Y-VIS-08: a switch and a progress bar still show their state under forced colours', async ({
  page,
}) => {
  await switchAndProgress(page, 'html')
  const system = await systemColours(page)

  const track = page.locator('[data-fs-key="subscribe"] .fsh-switch__track')
  const thumb = (): Promise<string> =>
    track.evaluate((element) => getComputedStyle(element, '::after').backgroundColor)
  const outlined = async (element: Locator): Promise<void> => {
    await expect(element).toHaveCSS('outline-style', 'solid')
    await expect(element).toHaveCSS('outline-color', system.text)
  }

  await expect(track).toHaveCSS('background-color', system.canvas)
  await expect.poll(thumb).toBe(system.text)
  await outlined(track)

  const toggle = page.getByRole('switch', { name: 'Subscribe' })
  await toggle.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(toggle).toBeFocused()
  await expect(track, 'the focus ring').toHaveCSS('outline-color', system.highlight)
  await expect(track, 'the focus ring').toHaveCSS('outline-width', '2px')

  await toggle.check({ force: true })
  await expect(track).toHaveCSS('background-color', system.highlight)
  await expect.poll(thumb).toBe(system.canvas)

  const progress = page.getByRole('progressbar', { name: 'Upload' })
  await expect(progress).toHaveCSS('background-color', system.canvas)
  await expect(progress.locator('.fsh-progress__fill')).toHaveCSS(
    'background-color',
    system.highlight,
  )
  await outlined(progress)
})
