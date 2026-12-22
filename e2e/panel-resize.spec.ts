import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { audit, transitionsEnd } from './harness.js'

const key = 'willowforms.designer.panel-widths.v1'
const leftName = 'Resize Components and structure'
const rightName = 'Resize Component properties'
const width = async (panel: Locator): Promise<number> => (await panel.boundingBox())!.width
async function drag(page: Page, handle: Locator, dx: number): Promise<void> {
  await handle.scrollIntoViewIfNeeded()
  const box = (await handle.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2, { steps: 8 })
}

test('both panel widths persist across reload, kits, preview, collapse, and smaller windows without changing the form', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/')
  const left = page.locator('aside.fs-panel--left')
  const right = page.locator('aside.fs-panel--right')
  await expect(left).toHaveCSS('width', '288px')
  const before = await page.evaluate(() => localStorage.getItem('willowforms.playground.document'))
  expect(before).not.toBeNull()
  await drag(page, page.getByRole('separator', { name: leftName }), 92)
  await page.mouse.up()
  await expect(left).toHaveCSS('width', '380px')
  await drag(page, page.getByRole('separator', { name: rightName }), -132)
  await page.mouse.up()
  await expect(right).toHaveCSS('width', '420px')
  expect(await page.evaluate(() => localStorage.getItem('willowforms.playground.document'))).toBe(
    before,
  )
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  await page.reload()
  await expect(left).toHaveCSS('width', '380px')
  await expect(right).toHaveCSS('width', '420px')
  await page.getByLabel('Kit', { exact: true }).selectOption('html')
  await expect(left).toHaveCSS('width', '380px')
  await expect(right).toHaveCSS('width', '420px')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.getByRole('separator')).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to editing', exact: true }).click()
  await page.getByRole('button', { name: 'Hide Components and structure' }).click()
  await expect(page.getByRole('separator', { name: leftName })).toHaveCount(0)
  await page.getByRole('button', { name: 'Show Components and structure' }).click()
  await expect(left).toHaveCSS('width', '380px')
  await page.setViewportSize({ width: 960, height: 900 })
  // Firefox measures it a few hundred-thousandths of a pixel short.
  await expect
    .poll(async () => Math.round(await width(page.locator('.fs-canvas'))))
    .toBeGreaterThanOrEqual(320)
  expect(await width(left)).toBeLessThan(380)
  expect(await width(right)).toBeLessThan(420)
  expect(await page.locator('.fs-body').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  await page.setViewportSize({ width: 800, height: 900 })
  await expect(page.getByRole('separator')).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Components and structure', exact: true }),
  ).toBeVisible()
  await page.setViewportSize({ width: 1600, height: 1000 })
  await expect(left).toHaveCSS('width', '380px')
  await expect(right).toHaveCSS('width', '420px')
  expect(JSON.parse((await page.evaluate((key) => localStorage.getItem(key), key))!)).toEqual({
    left: 380,
    right: 420,
  })
})

test('keyboard resizing, canceled drags, and default reset keep selection and accessible separator values intact', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/')
  await page.locator('[data-fs-key="email"] input').click()
  const handle = page.getByRole('separator', { name: leftName })
  const panel = page.locator('aside.fs-panel--left')
  await handle.press('ArrowRight')
  await expect(panel).toHaveCSS('width', '298px')
  await handle.press('Shift+ArrowRight')
  await expect(panel).toHaveCSS('width', '338px')
  await drag(page, handle, 80)
  await expect(panel).toHaveCSS('width', '418px')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(panel).toHaveCSS('width', '338px')
  await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue('email')
  expect(JSON.parse((await page.evaluate((key) => localStorage.getItem(key), key))!)).toEqual({
    left: 338,
  })
  await handle.press('Home')
  await expect(panel).toHaveCSS('width', '240px')
  await handle.press('End')
  await expect(panel).toHaveCSS('width', '560px')
  await expect(handle).toHaveAttribute('aria-valuenow', '560')
  await handle.press('Enter')
  await expect(panel).toHaveCSS('width', '288px')
  const right = page.getByRole('separator', { name: rightName })
  await right.press('ArrowLeft')
  await expect(page.locator('aside.fs-panel--right')).toHaveCSS('width', '298px')
  await right.dblclick()
  await expect(page.locator('aside.fs-panel--right')).toHaveCSS('width', '288px')
  expect(JSON.parse((await page.evaluate((key) => localStorage.getItem(key), key))!)).toEqual({})
  await page.getByRole('tab', { name: 'Properties', exact: true }).press('Escape')
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Designer theme').selectOption(theme)
    await transitionsEnd(page)
    expect(await audit(page.locator('.fs-body'))).toEqual([])
  }
})

test('A11Y-SR-07: each divider is a vertical separator reporting its pane width and limits in pixels', async ({
  page,
}) => {
  // Too narrow for a pane to reach the designer's own limit, so the widest is what is left.
  await page.setViewportSize({ width: 1100, height: 900 })
  await page.goto('/')
  for (const { name, side, wider } of [
    { name: leftName, side: 'left', wider: 'ArrowRight' },
    { name: rightName, side: 'right', wider: 'ArrowLeft' },
  ]) {
    const divider = page.getByRole('separator', { name, exact: true })
    const pane = page.locator('aside.fs-panel--' + side)
    const reports = async (): Promise<void> => {
      const now = String(await width(pane))
      await expect(divider).toHaveAttribute('aria-valuenow', now)
      await expect(divider).toHaveAttribute('aria-valuetext', now + ' pixels')
    }

    await expect(divider).toHaveAttribute('aria-orientation', 'vertical')
    await expect(pane).toHaveCSS('width', '288px')
    await reports()
    await divider.press(wider)
    await expect(pane).toHaveCSS('width', '298px')
    await reports()

    await divider.press('Home')
    await expect(pane).toHaveCSS('width', '240px')
    await expect(divider).toHaveAttribute('aria-valuemin', '240')
    await reports()
    await divider.press('End')
    await expect.poll(() => width(pane)).toBeGreaterThan(298)
    const widest = await width(pane)
    expect(widest).toBeLessThan(560)
    await expect(divider).toHaveAttribute('aria-valuemax', String(widest))
    await reports()
    await divider.press(wider)
    await expect(pane).toHaveCSS('width', String(widest) + 'px')
    await divider.press('Enter')
    await expect(pane).toHaveCSS('width', '288px')
  }
})

test('WORK-PANE-28: clicks alone change a pane by 40px, within its limits, and the width is kept', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto('/')
  // A host page need not reset `box-sizing`, as the playground does.
  await page.addStyleTag({ content: '* { box-sizing: content-box }' })
  expect(await width(page.locator('aside.fs-panel--left'))).toBe(288)
  for (const [side, name] of [
    ['left', 'Components and structure'],
    ['right', 'Component properties'],
  ] as const) {
    const panel = page.locator('aside.fs-panel--' + side)
    const wider = page.getByRole('button', { name: 'Make ' + name + ' wider' })
    const narrower = page.getByRole('button', { name: 'Make ' + name + ' narrower' })
    await wider.click()
    await expect(panel).toHaveCSS('width', '328px')
    await expect(page.locator('.fs-shell > [role="status"]')).toContainText(
      name + ' is 328 pixels wide.',
    )
    await narrower.click()
    await expect(panel).toHaveCSS('width', '288px')
    await narrower.click()
    await narrower.click()
    await expect(panel).toHaveCSS('width', '240px')
    await expect(narrower).toHaveAttribute('aria-disabled', 'true')
    await narrower.click({ force: true })
    await expect(panel).toHaveCSS('width', '240px')
    // Reached its limit, it keeps focus. By key, because a click gives a button none in WebKit.
    await narrower.press('Enter')
    await expect(panel).toHaveCSS('width', '240px')
    await expect(narrower).toBeFocused()
  }

  const left = page.locator('aside.fs-panel--left')
  const wider = page.getByRole('button', { name: 'Make Components and structure wider' })
  for (let clicks = 0; clicks < 8; clicks += 1) await wider.click()
  await expect(wider).toHaveAttribute('aria-disabled', 'true')
  await expect(left).toHaveCSS('width', '560px')
  await page.reload()
  await expect(left).toHaveCSS('width', '560px')
  expect(await width(page.locator('.fs-canvas'))).toBeGreaterThanOrEqual(320)
  expect(await audit(page.locator('.fs-body'))).toEqual([])
})

test('A11Y-VIS-02: each divider draws its grip', async ({ page }) => {
  await page.goto('/')
  for (const name of [leftName, rightName]) {
    const grip = await page.getByRole('separator', { name }).evaluate((divider) => {
      const { width, height, backgroundColor } = getComputedStyle(divider, '::before')
      return { width, height, plain: backgroundColor === getComputedStyle(divider).backgroundColor }
    })
    expect(grip).toEqual({ width: '4px', height: '48px', plain: false })
  }
})

test('resizes that arrive within one frame each start from the width on screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/')
  const handle = page.getByRole('separator', { name: leftName })
  const panel = page.locator('aside.fs-panel--left')
  await expect(panel).toHaveCSS('width', '288px')
  await expect(handle).toHaveAttribute('aria-valuenow', '288')

  /*
   * Yields only microtasks, which is where React commits. A ResizeObserver reports once per frame,
   * so none of these events can see the width it would have measured for the one before.
   */
  await handle.evaluate(async (element) => {
    for (let press = 0; press < 2; press++) {
      element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await Promise.resolve()
    }
    // A synthetic pointer is never active, and capturing one that is not active throws.
    element.setPointerCapture = () => undefined
    element.releasePointerCapture = () => undefined
    for (const [type, clientX] of [
      ['pointerdown', 100],
      ['pointermove', 150],
      ['pointerup', 150],
    ] as const) {
      element.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX, bubbles: true }))
      await Promise.resolve()
    }
  })

  // 288, two steps of 10, then a 50px drag.
  await expect(panel).toHaveCSS('width', '358px')
})

for (const kit of ['mui', 'html']) {
  test(`${kit}: at the narrowest width every tab of either pane fits, no tab scrolls its pane sideways, and choosing one moves none`, async ({
    page,
  }) => {
    await page.addInitScript((kit) => localStorage.setItem('willowforms.playground.kit', kit), kit)
    await page.setViewportSize({ width: 1600, height: 1000 })
    await page.goto('/')
    await page.locator('[data-fs-key="email"]').click()
    await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue('email')

    for (const [handle, side, strip, count] of [
      [leftName, 'left', 'Palette, structure and settings', 3],
      [rightName, 'right', 'Component inspector', 4],
    ] as const) {
      await page.getByRole('separator', { name: handle }).press('Home')
      const pane = page.locator('aside.fs-panel--' + side)
      await expect(pane).toHaveCSS('width', '240px')
      const list = page.getByRole('tablist', { name: strip })
      const tabs = list.getByRole('tab')
      await expect(tabs).toHaveCount(count)
      const boxes = (): Promise<number[][]> =>
        tabs.evaluateAll((all) =>
          all.map((one) => {
            const { left, top, width } = one.getBoundingClientRect()
            return [left, top, width]
          }),
        )
      const resting = await boxes()

      for (const tab of await tabs.all()) {
        await tab.click()
        await expect(tab).toHaveAttribute('aria-selected', 'true')
        const name = (await tab.textContent()) ?? ''
        expect(await boxes(), 'choosing ' + name + ' moved a tab').toEqual(resting)
        expect(
          await pane.evaluate((each) => [each.scrollWidth - each.clientWidth, each.scrollLeft]),
          name + ' scrolls its pane sideways',
        ).toEqual([0, 0])
        expect(
          await pane
            .getByRole('tabpanel')
            .evaluate((each) => [each.scrollWidth - each.clientWidth, each.scrollLeft]),
          name + ' scrolls its panel sideways',
        ).toEqual([0, 0])
        expect(
          await list.evaluate((each) => {
            const box = each.getBoundingClientRect()
            return [...each.querySelectorAll('[role="tab"]')]
              .filter((one) => {
                const own = one.getBoundingClientRect()
                return own.left < box.left - 0.5 || own.right > box.right + 0.5
              })
              .map((one) => one.textContent)
          }),
          'tabs outside their strip with ' + name + ' chosen',
        ).toEqual([])
      }
    }
  })
}

for (const stored of ['not json', '{"left":-1,"right":1e999}', '{"left":"900px","right":null}']) {
  test(`invalid saved widths recover and resizing survives blocked storage: ${stored}`, async ({
    page,
  }) => {
    await page.addInitScript(
      ({ key, stored }) => {
        localStorage.setItem(key, stored)
        const save = localStorage.setItem.bind(localStorage)
        Storage.prototype.setItem = function (name, value) {
          if (name === key) throw new DOMException('Storage unavailable', 'QuotaExceededError')
          save(name, value)
        }
      },
      { key, stored },
    )
    await page.goto('/')
    await expect(page.locator('aside.fs-panel--left')).toHaveCSS('width', '288px')
    await expect(page.locator('aside.fs-panel--right')).toHaveCSS('width', '288px')
    await page.getByRole('separator', { name: leftName }).press('ArrowRight')
    await expect(page.locator('aside.fs-panel--left')).toHaveCSS('width', '298px')
  })
}

test('LOC-DIR-07: in a right-to-left host each divider follows the pointer and the arrow keys', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/')
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  const left = page.locator('aside.fs-panel--left')
  const right = page.locator('aside.fs-panel--right')
  await expect(left).toHaveCSS('width', '288px')

  // The first pane is drawn on the right, so its divider moves left to widen it.
  await drag(page, page.getByRole('separator', { name: leftName }), -60)
  await page.mouse.up()
  await expect(left).toHaveCSS('width', '348px')
  await page.getByRole('separator', { name: leftName }).press('ArrowLeft')
  await expect(left).toHaveCSS('width', '358px')

  await drag(page, page.getByRole('separator', { name: rightName }), 60)
  await page.mouse.up()
  await expect(right).toHaveCSS('width', '348px')
  await page.getByRole('separator', { name: rightName }).press('ArrowRight')
  await expect(right).toHaveCSS('width', '358px')
})

test('BUILD-UNDO-03: undo and redo work while a pane divider has focus', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/')
  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  const redo = page.getByRole('button', { name: 'Redo', exact: true })
  await page.getByRole('button', { name: 'Text field', exact: true }).click()
  await expect(undo).toBeEnabled()

  const handle = page.getByRole('separator', { name: leftName })
  await handle.press('Control+z')
  await expect(undo).toBeDisabled()
  await expect(redo).toBeEnabled()
  await handle.press('Control+y')
  await expect(undo).toBeEnabled()
})

test('WORK-PANE-12: both panes start at 288 pixels, or at the default width the host sets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/')
  for (const side of ['left', 'right'])
    await expect(page.locator('aside.fs-panel--' + side)).toHaveCSS('width', '288px')

  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('.pg-designer .fs-shell { --fs-panel-width: 340px }')
    document.adoptedStyleSheets = [sheet]
  })
  await page.goto('/')
  for (const [name, side] of [
    [leftName, 'left'],
    [rightName, 'right'],
  ] as const) {
    const pane = page.locator('aside.fs-panel--' + side)
    await expect(pane).toHaveCSS('width', '340px')
    const handle = page.getByRole('separator', { name })
    await handle.press('Home')
    await expect(pane).toHaveCSS('width', '240px')
    await handle.press('Enter')
    await expect(pane).toHaveCSS('width', '340px')
  }
})
