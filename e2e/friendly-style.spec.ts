import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'
import { audit } from './harness.js'

for (const kit of ['html', 'mui']) {
  test(`${kit}: center and format the character sheet heading without opening CSS`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 1000 })
    await page.goto('/?example=fantasy-character-sheet')
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    const heading = page.locator('[data-fs-key="heading"]')
    await heading.click()
    await page.getByRole('tab', { name: 'Style', exact: true }).click()
    const panel = page.getByRole('tabpanel', { name: 'Style', exact: true })
    await expect(panel.getByLabel('CSS', { exact: true })).not.toBeVisible()
    await expect(heading).not.toHaveCSS('text-align', 'center')
    await panel.getByRole('button', { name: 'Center', exact: true }).click()
    await expect(heading).toHaveCSS('text-align', 'center')
    await panel.getByRole('button', { name: 'Italic', exact: true }).click()
    await expect(heading).toHaveCSS('font-style', 'italic')
    await panel.getByRole('button', { name: 'Underline', exact: true }).click()
    await expect(heading).toHaveCSS('text-decoration-line', 'underline')
    await panel.getByRole('button', { name: 'Bold', exact: true }).click()
    await expect(heading).toHaveCSS('font-weight', '400')
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(heading).not.toHaveCSS('text-align', 'center')
    await page.getByRole('button', { name: 'Redo', exact: true }).click()
    await expect(heading).toHaveCSS('text-align', 'center')
    await page.screenshot({ path: `tmp/friendly-style-${kit}.png` })
    for (const theme of ['light', 'dark']) {
      await page.getByLabel('Designer theme').selectOption(theme)
      expect(await audit(page.locator('.fs-panel--right, .fs-selection__toolbar'))).toEqual([])
    }
  })
}

// Which longhands a shorthand leaves readable is the browser's to say, and jsdom only imitates it.
test('CONF-STYLE-09: a value the plain controls cannot hold shows as custom', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-fs-key="email"] input').click()
  await page.getByRole('tab', { name: 'Style', exact: true }).click()
  const panel = page.getByRole('tabpanel', { name: 'Style', exact: true })
  const advanced = panel.getByText('Advanced CSS', { exact: true })
  const says = (name: string): Locator => panel.getByLabel(name, { exact: true })
  const write = async (css: string): Promise<void> => {
    await advanced.click()
    await panel.getByLabel('CSS', { exact: true }).fill(css)
    await panel.getByLabel('CSS', { exact: true }).press('Tab')
    await advanced.click()
  }
  await panel.getByText('Spacing', { exact: true }).click()
  await panel.getByText('Background and border', { exact: true }).click()

  await write(
    'text-align: start; padding: var(--gap); background: var(--brand); border: 1px solid var(--line); border-radius: var(--round)',
  )
  await expect(panel.getByRole('group', { name: 'Text alignment' })).toHaveAccessibleDescription(
    /^Custom: start\./,
  )
  for (const [name, value, how] of [
    ['Inside top', 'var(--gap)', 'enter a size'],
    ['Background color', 'var(--brand)', 'enter a color'],
    ['Border thickness', '1px solid var(--line)', 'enter a size'],
    ['Border appearance', '1px solid var(--line)', 'choose another'],
    ['Border color', '1px solid var(--line)', 'enter a color'],
    ['Corner rounding', 'var(--round)', 'enter a size'],
  ] as const) {
    await expect(says(name)).toHaveAccessibleDescription(
      `Custom: ${value}. Edit in Advanced CSS or ${how}.`,
    )
  }

  // The browser drops the second padding, so the first still applies.
  await write('padding: env(safe-area-inset-top, 4px); padding: unknown(4px); margin-inline: auto')
  await expect(says('Inside top')).toHaveAccessibleDescription(
    'Custom: env(safe-area-inset-top, 4px). Edit in Advanced CSS or enter a size.',
  )
  await expect(says('Outside left')).toHaveAccessibleDescription(/^Custom: margin-inline: auto\./)

  await write('border-left: 4px solid red; border-radius: 6px 6px 0 0')
  await expect(says('Border thickness')).toHaveAccessibleDescription(/^Custom: left 4px\./)
  await expect(says('Border appearance')).toHaveAccessibleDescription(/^Custom: left solid\./)
  await expect(says('Border color')).toHaveAccessibleDescription(/^Custom: left red\./)
  await expect(says('Corner rounding')).toHaveAccessibleDescription(
    /^Custom: top left 6px, top right 6px, bottom right 0px, bottom left 0px\./,
  )
})

test('spacing and borders expand existing shorthand, preserve other CSS, and respect device overrides', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('[data-fs-key="email"] input').click()
  await page.getByRole('tab', { name: 'Style', exact: true }).click()
  const panel = page.getByRole('tabpanel', { name: 'Style', exact: true })
  await panel.getByText('Advanced CSS', { exact: true }).click()
  const raw = panel.getByLabel('CSS', { exact: true })
  await raw.fill(
    'padding: 4px 8px !important; border: 1px solid red; text-decoration: line-through; --brandColor: blue; letter-spacing: 2px',
  )
  await raw.press('Tab')
  await panel.getByText('Advanced CSS', { exact: true }).click()
  await panel.getByText('Spacing', { exact: true }).click()
  await expect(panel.getByLabel('Inside top', { exact: true })).toHaveValue('4')
  await expect(panel.getByLabel('Inside right', { exact: true })).toHaveValue('8')
  await panel.getByLabel('Inside top', { exact: true }).fill('20')
  await panel.getByLabel('Inside top', { exact: true }).press('Enter')
  const field = page.locator('[data-fs-key="email"]')
  await expect(field).toHaveCSS('padding-top', '20px')
  await expect(field).toHaveCSS('padding-right', '8px')
  await panel.getByRole('button', { name: 'Underline', exact: true }).click()
  await expect(field).toHaveCSS('text-decoration-line', 'underline line-through')
  await panel.getByRole('button', { name: 'Underline', exact: true }).click()
  await expect(field).toHaveCSS('text-decoration-line', 'line-through')
  await panel.getByText('Background and border', { exact: true }).click()
  await expect(panel.getByLabel('Border thickness', { exact: true })).toHaveValue('1')
  await panel.getByLabel('Border thickness', { exact: true }).fill('3')
  await panel.getByLabel('Border thickness', { exact: true }).press('Enter')
  await expect(field).toHaveCSS('border-right-width', '3px')
  await expect(field).toHaveCSS('border-bottom-color', 'rgb(255, 0, 0)')
  await panel.getByLabel('Applies to').selectOption('mobile')
  await panel.getByText('Spacing', { exact: true }).click()
  await panel.getByLabel('Inside top', { exact: true }).fill('6')
  await panel.getByLabel('Inside top', { exact: true }).press('Enter')
  await expect(field).toHaveCSS('padding-top', '6px')
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  await expect(field).toHaveCSS('padding-top', '20px')
  await panel.getByText('Advanced CSS', { exact: true }).click()
  await panel.getByLabel('Applies to').selectOption('any')
  await expect(raw).toHaveValue(/--brandColor: blue/)
  await expect(field).toHaveCSS('letter-spacing', '2px')
})

test('unfinished numeric spacing edits preserve the committed size and remain repairable', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('[data-fs-key="email"] input').click()
  await page.getByRole('tab', { name: 'Style', exact: true }).click()
  const panel = page.getByRole('tabpanel', { name: 'Style', exact: true })
  await panel.getByText('Spacing', { exact: true }).click()
  const size = panel.getByLabel('Inside top', { exact: true })
  await size.fill('24')
  await size.press('Enter')
  const field = page.locator('[data-fs-key="email"]')
  await expect(field).toHaveCSS('padding-top', '24px')
  await size.fill('')
  await size.pressSequentially('1e')
  await size.press('Tab')
  await expect(size).toHaveAttribute('aria-invalid', 'true')
  await expect(field).toHaveCSS('padding-top', '24px')
  await size.fill('12')
  await size.press('Enter')
  await expect(field).toHaveCSS('padding-top', '12px')
  await expect(size).not.toHaveAttribute('aria-invalid', 'true')
})
