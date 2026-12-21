import type { Locator } from '@playwright/test'
import { expect, test } from './harness.js'

test.use({ colorScheme: 'dark' })

test('the full-screen demo keeps scrolling inside the designer', async ({ designer }) => {
  for (const size of [
    { width: 1024, height: 768 },
    { width: 1280, height: 720 },
    { width: 1600, height: 900 },
  ]) {
    await designer.page.setViewportSize(size)

    const documentSize = await designer.page.locator('html').evaluate((element) => ({
      clientWidth: element.clientWidth,
      clientHeight: element.clientHeight,
      scrollWidth: element.scrollWidth,
      scrollHeight: element.scrollHeight,
    }))

    expect(documentSize.scrollWidth, 'the page has a horizontal scrollbar').toBe(
      documentSize.clientWidth,
    )
    expect(documentSize.scrollHeight, 'the page has a vertical scrollbar').toBe(
      documentSize.clientHeight,
    )
  }
})

test('keeps the desktop shell within a laptop viewport with a long form name', async ({
  designer,
}) => {
  await designer.page.setViewportSize({ width: 1024, height: 768 })
  await designer.openTab('Settings')
  await designer.page
    .getByRole('textbox', { name: 'Form name' })
    .fill('A very long beta form title '.repeat(8))
  const dimensions = await designer.page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    canvas: document.querySelector('.fs-canvas__surface')?.getBoundingClientRect().width ?? 0,
  }))
  expect(dimensions.scrollWidth).toBe(dimensions.width)
  expect(dimensions.scrollHeight).toBe(dimensions.height)
  expect(dimensions.canvas).toBeGreaterThan(350)
  await expect(designer.page.getByRole('button', { name: 'Mobile', exact: true })).toBeInViewport()
})

test('a long Properties panel keeps its hidden labels inside it, so scrolling it to its end moves neither the page nor the toolbar', async ({
  designer,
}) => {
  const { page } = designer
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/?example=volunteer-signup')
  await expect(designer.node('interest')).toBeVisible()
  const heights = (element: Locator): Promise<{ scroll: number; client: number }> =>
    element.evaluate((box) => ({ scroll: box.scrollHeight, client: box.clientHeight }))
  const pageHeight = (): Promise<{ scroll: number; client: number }> =>
    heights(page.locator('html'))
  const before = await pageHeight()
  expect(before.scroll).toBe(before.client)

  await designer.openTab('Tree')
  await designer.select('interest')
  await designer.openTab('Properties')
  const properties = page.locator(
    `[role="tabpanel"][id="${(await page.getByRole('tab', { name: 'Properties' }).getAttribute('aria-controls')) ?? ''}"]`,
  )
  // The hidden labels still name their controls.
  await expect(properties.getByRole('combobox', { name: 'Helper text binding' })).toBeAttached()
  // Otherwise the panel fits and the test proves nothing.
  const panel = await heights(properties)
  expect(panel.scroll).toBeGreaterThan(panel.client * 2)

  expect(await pageHeight()).toEqual(before)
  // The shell clips or scrolls what escapes a pane, so the page alone cannot show that the pane contains it.
  const shell = await heights(page.locator('.fs-shell'))
  expect(shell.scroll).toBe(shell.client)

  // Hidden text is laid out in its nearest positioned ancestor, so every box that can scroll it
  // must be one: the shell, and each designer element that scrolls in this state (Preview's data
  // views are not drawn here). A textarea holds no elements, and the kit's own output is not the
  // designer's to style.
  const unpositioned = await page.locator('.fs-shell').evaluate((shell) =>
    [shell, ...shell.querySelectorAll('*')]
      .filter((element) => !element.closest('.fs-canvas__frame'))
      .filter((element) => !(element instanceof HTMLTextAreaElement))
      .filter((element) => {
        const style = getComputedStyle(element)
        return element === shell || /auto|scroll/.test(style.overflowX + ' ' + style.overflowY)
      })
      .filter((element) => getComputedStyle(element).position === 'static')
      .map((element) => element.getAttribute('class')),
  )
  expect(unpositioned).toEqual([])

  const toolbarTop = async (): Promise<number> => {
    const box = await page.locator('.fs-toolbar').boundingBox()
    if (!box) throw new Error('The toolbar is not rendered.')
    return box.y
  }
  const top = await toolbarTop()
  await properties.hover()
  for (let i = 0; i < 20; i += 1) await page.mouse.wheel(0, 1000)
  await expect
    .poll(() =>
      properties.evaluate(
        (element) => element.scrollHeight - element.clientHeight - element.scrollTop,
      ),
    )
    .toBeLessThan(1)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  expect(await toolbarTop()).toBe(top)
})

test('HOST-THM-07: the designer’s dark theme does not reach the form’s native controls', async ({
  designer,
}) => {
  const { page } = designer
  const scheme = (target: Locator): Promise<string> =>
    target.evaluate((element) => getComputedStyle(element).colorScheme)

  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Designer theme').selectOption(theme)
    expect(await scheme(page.locator('.fs-shell'))).toBe(theme)
    expect(await scheme(page.locator('.fs-canvas__frame'))).toBe('normal')
  }
})

for (const kit of ['mui', 'html']) {
  test(`the ${kit} kit draws its native controls in the theme the form shows`, async ({
    designer,
  }) => {
    const { page } = designer
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)

    for (const theme of ['dark', 'light']) {
      await page.getByLabel('Designer theme').selectOption(theme)
      await expect(designer.node('email').locator('input')).toHaveCSS('color-scheme', theme)
    }

    await page.emulateMedia({ colorScheme: 'dark' })
    await page.getByLabel('Designer theme').selectOption('system')
    await expect(designer.node('email').locator('input')).toHaveCSS('color-scheme', 'dark')
  })
}

test('light mode applies to the MUI form while editing and previewing', async ({ designer }) => {
  await designer.page.getByLabel('Designer theme').selectOption('light')

  const screen = designer.node('root')
  const input = designer.node('email').locator('input')

  await expect(screen).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(input).toBeVisible()

  await designer.page.getByRole('button', { name: 'Preview' }).click()

  await expect(screen).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(input).toBeVisible()
})

test('pane handles remove the panes from layout and restore them', async ({ designer }) => {
  const left = designer.page.locator('.fs-panel--left')
  const right = designer.page.locator('.fs-panel--right')

  await designer.page.getByRole('button', { name: 'Hide Components and structure' }).click()
  await designer.page.getByRole('button', { name: 'Hide Component properties' }).click()

  await expect(left).toHaveCSS('display', 'none')
  await expect(right).toHaveCSS('display', 'none')

  await designer.page.getByRole('button', { name: 'Show Components and structure' }).click()
  await designer.page.getByRole('button', { name: 'Show Component properties' }).click()

  await expect(left).toHaveCSS('display', 'flex')
  await expect(right).toHaveCSS('display', 'flex')
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`each pane grip points its chevron the way its pane will move: ${dir}`, async ({
    designer,
  }) => {
    const { page } = designer
    await page.evaluate((value) => {
      document.documentElement.dir = value
    }, dir)

    // -1 for left and 1 for right on screen: the chevron from the drawn path and every CSS
    // transform above it, and the grip's side from its centre against the canvas's.
    const grip = (name: string): Promise<{ pointing: number; side: number }> =>
      page.getByRole('button', { name, exact: true }).evaluate((button) => {
        const path = button.querySelector('path')
        const canvas = document.querySelector('.fs-canvas__surface')
        if (!path || !canvas) return { pointing: 0, side: 0 }
        const start = path.getPointAtLength(0)
        const tip = path.getPointAtLength(path.getTotalLength() / 2)
        let matrix = new DOMMatrix()
        for (let element: Element | null = path; element && element !== button;) {
          const transform = getComputedStyle(element).transform
          if (transform !== 'none') matrix = new DOMMatrix(transform).multiply(matrix)
          element = element.parentElement
        }
        const centre = (rect: DOMRect): number => rect.left + rect.width / 2
        return {
          pointing: Math.sign(matrix.transformPoint(new DOMPoint(tip.x - start.x, 0, 0, 0)).x),
          side: Math.sign(
            centre(button.getBoundingClientRect()) - centre(canvas.getBoundingClientRect()),
          ),
        }
      })

    const start = dir === 'ltr' ? -1 : 1
    expect(await grip('Hide Components and structure')).toEqual({ pointing: start, side: start })
    expect(await grip('Hide Component properties')).toEqual({ pointing: -start, side: -start })

    await page.getByRole('button', { name: 'Hide Components and structure' }).click()
    await page.getByRole('button', { name: 'Hide Component properties' }).click()

    expect(await grip('Show Components and structure')).toEqual({ pointing: -start, side: start })
    expect(await grip('Show Component properties')).toEqual({ pointing: start, side: -start })
  })
}

test('setting a boolean property leaves its checkbox visible beside the reset action', async ({
  designer,
}) => {
  await designer.select('email')

  const checkbox = designer.page.getByRole('checkbox', { name: 'Multiline' })
  await checkbox.check()

  await expect(checkbox).toBeChecked()
  await expect(checkbox).toBeVisible()
  await expect(designer.page.getByRole('button', { name: 'Reset Multiline' })).toBeVisible()
})

test('resetting Screen max width shows the effective kit default', async ({ designer }) => {
  await designer.select('root')
  await designer.openTab('Style')

  const stylePanel = designer.page.getByRole('tabpanel', { name: 'Style' })
  const maxWidth = stylePanel.getByRole('spinbutton', { name: /^Max width/ })
  const reset = stylePanel.getByRole('button', { name: 'Reset Max width' })

  await expect(maxWidth).toHaveValue('560')
  await reset.click()

  await expect(maxWidth).toHaveValue('640')
  await expect(reset).toHaveCount(0)
})
