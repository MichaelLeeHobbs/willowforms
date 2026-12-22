import { expect, test } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import { previewForm } from './harness.js'

test('turning Preview on keeps focus on its button, on a form with steps', async ({ page }) => {
  await page.goto('/?example=fantasy-character-sheet')
  const step = page.getByRole('combobox', { name: 'Step', exact: true })
  await expect(step).toBeVisible()

  await page.getByRole('button', { name: 'Preview', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Back to editing' })).toBeFocused()

  // A step picked while editing is not a step change once Preview opens.
  await page.keyboard.press('Enter')
  await step.selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Preview', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Back to editing' })).toBeFocused()
})

for (const kit of ['mui', 'html']) {
  test(`WORK-SHELL-05: ${kit} changes preview page without scrolling a taller host page`, async ({
    page,
  }) => {
    await page.goto('/?example=fantasy-character-sheet')
    await page.addStyleTag({
      content: 'html, body { height: auto; overflow: visible } body { padding-bottom: 2000px }',
    })
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const surface = page.locator('.fs-canvas__surface')
    const next = surface.getByRole('button', { name: 'Next', exact: true })
    await next.scrollIntoViewIfNeeded()
    await next.focus()
    // Far enough that the top of the canvas is out of view.
    await page.evaluate(() => window.scrollTo(0, 300))
    expect(await page.evaluate(() => window.scrollY), 'the page can scroll').toBe(300)
    expect(await surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(100)

    await page.keyboard.press('Enter')
    await expect(page.getByRole('combobox', { name: 'Step', exact: true })).toBeFocused()
    // Within 5px: scroll anchoring moves the page a pixel when the form's height changes.
    expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(300, -1)
  })

  test(`${kit} starts each preview page at the top and restores keyboard navigation`, async ({
    page,
  }) => {
    await page.goto('/?example=fantasy-character-sheet')
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const surface = page.locator('.fs-canvas__surface')
    const form = surface.locator('[data-fs-key="root"]')
    const step = page.getByRole('combobox', { name: 'Step', exact: true })
    const next = form.getByRole('button', { name: 'Next', exact: true })
    await next.scrollIntoViewIfNeeded()
    expect(await surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(100)
    await next.click()
    await expect(form.getByRole('heading', { name: '2 · Classes and features' })).toBeInViewport()
    await expect(step).toBeFocused()
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0)
    const experience = form.getByRole('spinbutton', { name: 'Experience points', exact: true })
    await experience.fill('300')
    await expect(experience).toBeFocused()
    await expect(experience).toHaveValue('300')
    const back = form.getByRole('button', { name: 'Back', exact: true })
    await back.scrollIntoViewIfNeeded()
    await back.focus()
    await page.keyboard.press('Enter')
    await expect(form.getByRole('heading', { name: '1 · Character and combat' })).toBeInViewport()
    await expect(step).toBeFocused()
    await form.getByRole('button', { name: 'Add Attack', exact: true }).click()
    await next.scrollIntoViewIfNeeded()
    expect(await surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(100)
    await step.selectOption({ label: '3 · Equipment and treasure' })
    await expect(form.getByRole('heading', { name: '3 · Equipment and treasure' })).toBeInViewport()
    await expect(step).toBeFocused()
  })
}

test.describe('on a long form with steps', () => {
  const field = (key: string, label: string): ComponentNode => ({
    key,
    type: 'TextField',
    props: { label: prop(label) },
  })
  const page = (value: number, children: ComponentNode[]): ComponentNode => ({
    key: `page${value}`,
    type: 'Step',
    props: { title: prop(`Page ${value}`) },
    children: [
      ...Array.from({ length: 20 }, (_unused, index) =>
        field(`page${value}field${index}`, `Question ${value}.${index}`),
      ),
      ...children,
    ],
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value },
      },
    },
  })

  test.beforeEach(async ({ page: browser }) => {
    const form = createDocument('Long steps', 'long-steps')
    form.root.children = [
      page(1, [
        {
          key: 'check',
          type: 'Button',
          props: { text: prop('Check answers') },
          events: { onClick: [{ type: 'builtin', name: 'validate', params: {} }] },
        },
      ]),
      page(2, [
        {
          ...field('needed', 'Needed'),
          schema: { type: 'string', validations: [{ key: 'required' }] },
        },
      ]),
    ]
    await previewForm(browser, 'html', form)
  })

  test('PREV-RUN-13: every way to change step shows the top of the new page', async ({
    page: browser,
  }) => {
    const canvas = browser.getByRole('main', { name: 'Form canvas' })
    const form = canvas.locator('[data-fs-key="root"]')
    const surface = canvas.locator('.fs-canvas__surface')
    const step = canvas.getByRole('combobox', { name: 'Step', exact: true })
    const scrolled = (): Promise<number> => surface.evaluate((element) => element.scrollTop)

    for (const [way, from, to, move] of [
      ['Next', 1, 2, () => form.getByRole('button', { name: 'Next', exact: true }).click()],
      ['Back', 2, 1, () => form.getByRole('button', { name: 'Back', exact: true }).click()],
      ['Validate', 1, 2, () => canvas.getByRole('button', { name: 'Validate' }).click()],
      ['the switcher', 2, 1, () => step.selectOption('1')],
      ['an action', 1, 2, () => form.getByRole('button', { name: 'Check answers' }).click()],
    ] as const) {
      await expect(step, way).toHaveValue(String(from))
      await surface.evaluate((element) => {
        element.scrollTop = element.scrollHeight
      })
      expect(await scrolled(), `${way}: scrolled down first`).toBeGreaterThan(300)

      await move()
      await expect(step, way).toHaveValue(String(to))
      await expect.poll(scrolled, way).toBe(0)
      await expect(
        form.getByRole('textbox', { name: `Question ${to}.0`, exact: true }),
        way,
      ).toBeInViewport()
    }
  })

  test('PREV-RUN-15: changing an answer keeps the scroll position and the focused field', async ({
    page: browser,
  }) => {
    const surface = browser.locator('.fs-canvas__surface')
    const last = surface.getByRole('textbox', { name: 'Question 1.18', exact: true })
    await last.scrollIntoViewIfNeeded()
    await last.click()
    const before = await surface.evaluate((element) => element.scrollTop)
    expect(before).toBeGreaterThan(300)

    await browser.keyboard.type('Mira')
    await expect(last).toHaveValue('Mira')
    await expect(last).toBeFocused()
    expect(await surface.evaluate((element) => element.scrollTop)).toBe(before)
  })
})
