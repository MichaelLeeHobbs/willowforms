import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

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
  // By key: a click gives a button no focus in WebKit.
  await page.getByRole('button', { name: 'Back to editing' }).press('Enter')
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
  // By key: a click gives a button no focus in WebKit.
  await open.press('Enter')
  const drawer = page.getByRole('dialog', { name: 'Components and structure', exact: true })
  await expect(drawer).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Close Components and structure' })).toBeFocused()
  // Native dialogs allow the browser chrome in the cycle, but never the inert page.
  const visited: string[] = []
  for (let presses = 0; presses < 4; presses += 1) {
    await page.keyboard.press('Shift+Tab')
    visited.push(
      await drawer.evaluate((element) => {
        const at = document.activeElement
        return element.contains(at) ? 'drawer' : at === document.body ? 'browser' : 'page'
      }),
    )
  }
  expect(visited).not.toContain('page')
  expect(visited.at(-1)).toBe('drawer')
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

test('WORK-SHELL-12: undo and redo work inside a phone drawer, where Escape only closes the drawer', async ({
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

  await page.keyboard.press('Control+Shift+z')
  await expect(drawer.locator('[data-fs-tree-row]').nth(1)).toHaveAttribute('data-fs-tree-row', key)

  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page.locator('.fs-selection--active')).toHaveCount(1)
})

test('WORK-NARR-14, A11Y-KBD-20: Escape puts unsaved text back before it closes a phone drawer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Components and structure', exact: true }).click()
  await page.getByRole('tab', { name: 'Tree' }).click()
  await page.locator('[data-fs-tree-row="email"]').click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Component properties', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Component properties', exact: true })
  const key = drawer.getByRole('textbox', { name: 'Key', exact: true })
  await key.fill('workEmail')

  await page.keyboard.press('Escape')
  await expect(key).toHaveValue('email')
  await expect(drawer).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page.locator('.fs-canvas__surface [data-fs-key="email"]')).toHaveCount(1)
})

for (const [where, width] of [
  ['the Properties pane', 1280],
  ['its drawer', 390],
] as const) {
  test(`BUILD-UNDO-03, WORK-SHELL-12: undo still works after Delete removes the control it was pressed on in ${where}`, async ({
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

test('WORK-SHELL-13: the whole designer scrolls once less than 320px is left below its toolbar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/?example=job-application')
  await page.addStyleTag({
    content: '.fs-shell { position: fixed !important; inset: 0 auto auto 0 }',
  })
  const shell = page.locator('.fs-shell')
  const toolbar = page.locator('.fs-toolbar')
  await expect(toolbar).toBeVisible()
  /** Leaves this much below the toolbar, and gives how far the designer then scrolls. */
  const scrollsWith = (room: number): Promise<number> =>
    shell.evaluate((element, below) => {
      const body = element.querySelector('.fs-body')
      const top = (body?.getBoundingClientRect().top ?? NaN) - element.getBoundingClientRect().top
      element.style.height = `${top + below}px`
      element.style.minHeight = '0'
      return element.scrollHeight - element.clientHeight
    }, room)

  expect(await scrollsWith(320)).toBe(0)
  expect(await scrollsWith(319)).toBe(1)
  expect(await scrollsWith(220)).toBeGreaterThan(50)

  await page.mouse.move(640, 10)
  await page.mouse.wheel(0, 2000)
  await expect.poll(async () => (await toolbar.boundingBox())?.y).toBeLessThan(-50)
})

test('the designer itself does not scroll in a window with room for it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/?example=job-application')
  const shell = page.locator('.fs-shell')
  await expect(shell).toBeVisible()
  expect(await shell.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0)
})

test.describe('a designer narrower than its window', () => {
  const PANES = [
    ['Components and structure', 'left'],
    ['Component properties', 'right'],
  ] as const
  const resize = (page: Page, width: number): Promise<void> =>
    page.locator('.pg-designer').evaluate((host, next) => {
      host.style.width = `${next}px`
    }, width)

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto('/?example=contact-request')
  })

  test('WORK-NARR-01, WORK-NARR-10: under 960 pixels of its own width both panes become drawers, with no divider or collapse control', async ({
    page,
  }) => {
    const dividers = page.getByRole('separator')
    const collapse = page.getByRole('button', { name: /^(Hide|Show) Component/ })
    const drawers = page.locator('dialog.fs-drawer')

    await resize(page, 960)
    await expect(drawers).toHaveCount(0)
    await expect(dividers).toHaveCount(2)
    await expect(collapse).toHaveCount(2)
    for (const [, side] of PANES) await expect(page.locator('.fs-panel--' + side)).toBeVisible()

    await resize(page, 959)
    await expect(drawers).toHaveCount(2)
    await expect(dividers).toHaveCount(0)
    await expect(collapse).toHaveCount(0)
    for (const [, side] of PANES) await expect(page.locator('.fs-panel--' + side)).toBeHidden()
  })

  test('WORK-NARR-02, WORK-NARR-03, WORK-NARR-05: each control opens its drawer, whose close button gives the canvas the whole width back', async ({
    page,
  }) => {
    await resize(page, 700)
    const canvas = page.locator('.fs-canvas')
    const width = async (): Promise<number> => (await canvas.boundingBox())!.width
    await expect.poll(width).toBe(700)

    for (const [name, side] of PANES) {
      const drawer = page.getByRole('dialog', { name, exact: true })
      await page.getByRole('button', { name, exact: true }).click()
      await expect(drawer).toBeVisible()
      await expect(drawer).toHaveClass(new RegExp('fs-panel--' + side))
      await expect(page.locator('dialog.fs-drawer[open]')).toHaveCount(1)

      await drawer.getByRole('button', { name: 'Close ' + name, exact: true }).click()
      await expect(drawer).toBeHidden()
      expect(await width()).toBe(700)
    }
  })

  test('WORK-NARR-13: growing back restores the panes the author had collapsed and open', async ({
    page,
  }) => {
    for (const [name, side] of PANES) {
      const other = side === 'left' ? 'right' : 'left'
      await page.getByRole('button', { name: 'Hide ' + name }).click()

      await resize(page, 700)
      // Opening the collapsed pane's drawer is not a choice about the wide layout.
      await page.getByRole('button', { name, exact: true }).click()
      await page.getByRole('button', { name: 'Close ' + name, exact: true }).click()

      await resize(page, 960)
      await expect(page.locator('aside.fs-panel--' + side)).toBeHidden()
      await expect(page.locator('aside.fs-panel--' + other)).toBeVisible()
      await page.getByRole('button', { name: 'Show ' + name }).click()
    }
  })
})
