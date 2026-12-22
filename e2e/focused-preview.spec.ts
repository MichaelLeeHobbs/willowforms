import { expect, test } from '@playwright/test'

test('Preview preserves editing panels and keeps diagnostics optional', async ({ page }) => {
  await page.goto('/?example=fantasy-character-sheet')
  await page.getByRole('button', { name: 'Hide Component properties' }).click()
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.getByRole('complementary')).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Data', exact: true })).toBeHidden()
  const form = page.locator('[data-fs-key="root"]')
  await form.getByRole('textbox', { name: 'Character name', exact: true }).fill('Mira')
  const diagnostics = page.getByRole('button', { name: 'Diagnostics' })
  await diagnostics.click()
  await expect(diagnostics).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('group', { name: 'Data', exact: true })).toContainText('Mira')
  await diagnostics.click()
  await expect(page.getByRole('group', { name: 'Data', exact: true })).toBeHidden()
  await page.getByRole('button', { name: 'Back to editing' }).click()
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeFocused()
  await expect(page.getByRole('complementary', { name: 'Components and structure' })).toBeVisible()
  await expect(page.getByRole('complementary', { name: 'Component properties' })).toBeHidden()
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(form.getByRole('textbox', { name: 'Character name', exact: true })).toHaveValue(
    'Mira',
  )
})

test('A11Y-TGT-01: each phone drawer fits the window, so its last control can be scrolled into view', async ({
  page,
}) => {
  const viewport = { width: 390, height: 700 }
  await page.setViewportSize(viewport)
  await page.goto('/?example=contact-request')
  // The playground's MUI baseline makes every box `border-box`. A host need not.
  await page.addStyleTag({ content: 'html:root { box-sizing: content-box }' })

  for (const name of ['Components and structure', 'Component properties']) {
    await page.getByRole('button', { name, exact: true }).click()
    const drawer = page.getByRole('dialog', { name, exact: true })
    const box = await drawer.boundingBox()
    if (!box) throw new Error(name + ' has no box.')

    expect(box.y).toBe(0)
    expect(box.height).toBe(viewport.height)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
    expect(box.width).toBeLessThanOrEqual(360)
    await page.keyboard.press('Escape')
  }
})

test('phone authoring panels are keyboard-accessible drawers and leave Preview usable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?example=contact-request')
  const open = page.getByRole('button', { name: 'Components and structure', exact: true })
  await open.click()
  const drawer = page.getByRole('dialog', { name: 'Components and structure', exact: true })
  await expect(drawer).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Close Components and structure' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  // Native dialogs allow the browser chrome in the cycle, but never the inert page.
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).not.toBeFocused()
  await page.keyboard.press('Shift+Tab')
  expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(open).toBeFocused()
  const fields = page.locator('.fs-canvas [data-fs-key] input')
  const count = await fields.count()
  await open.click()
  await drawer.getByRole('button', { name: 'Text field', exact: true }).click()
  await expect(drawer).toBeHidden()
  await expect(fields).toHaveCount(count + 1)
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.getByRole('navigation', { name: 'Authoring panels' })).toBeHidden()
  const surface = page.locator('.fs-canvas__surface')
  const box = await surface.boundingBox()
  expect(box!.width).toBeGreaterThan(350)
  expect(box!.height).toBeGreaterThan(400)
  expect(
    await surface.evaluate((element) => element.scrollWidth - element.clientWidth),
  ).toBeLessThanOrEqual(1)
  await expect(page.getByRole('group', { name: 'Data', exact: true })).toBeHidden()
})

test('WORK-SHELL-12: undo works inside a phone drawer, where Escape only closes the drawer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?example=contact-request')
  const undo = page.getByRole('button', { name: 'Undo', exact: true, includeHidden: true })
  await page.getByRole('button', { name: 'Components and structure', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Components and structure', exact: true })
  await drawer.getByRole('tab', { name: 'Tree' }).click()
  const row = drawer.locator('[data-fs-tree-row]').nth(2)
  const key = (await row.getAttribute('data-fs-tree-row')) ?? ''
  await row.click()
  await page.keyboard.press('Alt+ArrowUp')
  await expect(drawer.locator('[data-fs-tree-row]').nth(1)).toHaveAttribute('data-fs-tree-row', key)
  await expect(undo).toBeEnabled()

  await page.keyboard.press('Control+z')
  await expect(drawer.locator('[data-fs-tree-row]').nth(2)).toHaveAttribute('data-fs-tree-row', key)
  await expect(undo).toBeDisabled()

  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page.locator('.fs-selection--active')).toHaveCount(1)
})

for (const [where, width] of [
  ['the Properties pane', 1280],
  ['its drawer', 390],
] as const) {
  test(`BUILD-UNDO-03: undo still works after Delete removes the control it was pressed on in ${where}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    const node = page.locator('.fs-canvas__surface [data-fs-key="email"]')
    if (width < 960) {
      await page.getByRole('button', { name: 'Components and structure', exact: true }).click()
    }
    await page.getByRole('tab', { name: 'Tree' }).click()
    await page.locator('[data-fs-tree-row="email"]').click()
    if (width < 960) {
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Component properties', exact: true }).click()
    }
    const properties = page.locator('.fs-panel--right')
    await properties.locator('select, input[type="checkbox"]').first().focus()

    await page.keyboard.press('Delete')
    await expect(node).toHaveCount(0)
    await expect(
      width < 960
        ? properties.getByRole('button', { name: 'Close Component properties' })
        : page.locator('.fs-shell'),
    ).toBeFocused()

    await page.keyboard.press('Control+z')
    await expect(node).toHaveCount(1)
  })
}

test('a drawer open when the designer widens closes for good and leaves focus in the designer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 })
  await page.goto('/?example=contact-request')
  await page.getByRole('button', { name: 'Components and structure', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Components and structure' })).toBeVisible()

  await page.setViewportSize({ width: 1200, height: 900 })
  await expect(page.getByRole('complementary', { name: 'Components and structure' })).toBeVisible()
  await expect(page.locator('.fs-shell')).toBeFocused()

  await page.setViewportSize({ width: 800, height: 900 })
  await expect(
    page.getByRole('button', { name: 'Components and structure', exact: true }),
  ).toBeVisible()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})

for (const viewport of [
  { width: 320, height: 256 },
  { width: 1280, height: 256 },
]) {
  test(`A11Y-TGT-01: at ${viewport.width} by ${viewport.height}, the size of 400% zoom, the designer scrolls to its canvas`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/?example=job-application')
    // As a host gives it: the whole window, without the playground's own header.
    await page.addStyleTag({
      content:
        '.pg-app > :not(:has(.fs-shell)) { display: none !important } .fs-shell { position: fixed !important; inset: 0 }',
    })
    const shell = page.locator('.fs-shell')
    const surface = page.locator('.fs-canvas__surface')
    await expect(shell).toHaveCSS('height', '256px')

    const seen = (): Promise<number> =>
      surface.evaluate((element) => {
        const box = element.getBoundingClientRect()
        return Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)
      })
    await page.mouse.move(viewport.width / 2, 10)
    await page.mouse.wheel(0, 2000)
    await expect.poll(seen).toBeGreaterThan(100)

    const preview = page.getByRole('button', { name: 'Preview', exact: true })
    await preview.focus()
    await expect(preview).toBeInViewport({ ratio: 1 })
  })
}

test('the designer itself does not scroll in a window with room for it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/?example=job-application')
  const shell = page.locator('.fs-shell')
  await expect(shell).toBeVisible()
  expect(await shell.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0)
})
