import axe from 'axe-core'
import { expect, showWholeCanvas, test, transitionsEnd } from './harness.js'

const OPTIONAL_TEXT = [
  'Card title',
  'Card subtitle',
  ...['info', 'success', 'warning', 'error'].map((severity) => severity + ' Alert title'),
]

for (const kit of ['html', 'mui']) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${kit} ${theme} runtime catalogue has accessible names, descriptions, and browser markup`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme })
      await page.addInitScript((kit) => {
        localStorage.setItem('willowforms.playground.kit', kit)
      }, kit)
      await page.goto('/?example=catalogue')
      await page.getByRole('button', { name: 'Preview', exact: true }).click()
      const form = page.locator('[data-fs-key="root"]')
      await form.getByRole('button', { name: 'Add Repeater question' }).click()
      await form.getByRole('button', { name: 'Add Repeater question' }).click()
      const answers = form.getByRole('textbox', { name: 'Repeated answer' })
      await expect(answers).toHaveCount(2)
      await answers.nth(0).fill('First row')
      await answers.nth(0).press('Tab')
      await expect(
        form.getByRole('button', { name: 'Remove Repeater question item 1' }),
      ).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(answers.nth(1)).toBeFocused()
      await expect(answers.nth(0)).toHaveAccessibleDescription('Instructions for this row')
      await expect(answers.nth(1)).toHaveAccessibleDescription('Instructions for this row')
      await expect(form.getByRole('radiogroup', { name: 'RadioGroup question' })).toBeVisible()
      await expect(form.getByRole('img', { name: 'Example illustration' })).toBeVisible()
      await expect(form.getByRole('navigation', { name: 'Breadcrumbs question' })).toBeVisible()
      // A placeholder alone would satisfy axe's label rule, so the label is checked by name.
      for (const type of ['TextField', 'TextArea'])
        await expect(form.getByPlaceholder(type + ' placeholder')).toHaveAccessibleName(
          type + ' question',
        )
      for (const text of OPTIONAL_TEXT)
        await expect(form.getByText(text, { exact: true })).toBeVisible()
      await showWholeCanvas(page)
      await transitionsEnd(page)
      await page.addScriptTag({ content: axe.source })
      const { violations, reached } = await page.evaluate(async () => {
        const isGradient = (data: unknown): boolean =>
          typeof data === 'object' &&
          data !== null &&
          (data as { messageKey?: unknown }).messageKey === 'bgGradient'
        const result = await (window as typeof window & { axe: typeof axe }).axe.run(
          '[data-fs-key="root"]',
          {
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
            },
          },
        )
        return {
          violations: result.violations.map(({ id, nodes }) => ({
            id,
            nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
          })),
          // MUI's dark Paper adds a transparent gradient axe cannot resolve, so those nodes are
          // incomplete. Text an `overflow: hidden` ancestor clips appears in no list at all.
          reached: [...result.passes, ...result.violations, ...result.incomplete]
            .filter(({ id }) => id === 'color-contrast')
            .flatMap(({ nodes }) => nodes)
            .filter(
              (node) =>
                !result.incomplete.some(({ nodes }) => nodes.includes(node)) ||
                node.any.some((check) => isGradient(check.data)),
            )
            .map(({ html }) => html),
        }
      })
      expect(violations).toEqual([])
      for (const text of OPTIONAL_TEXT)
        expect(
          reached.some((html) => html.includes(text)),
          'axe never reached ' + text,
        ).toBe(true)
    })
  }
}
