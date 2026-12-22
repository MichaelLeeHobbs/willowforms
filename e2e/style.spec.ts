// jsdom has no cascade, so whether a rule reaches its element needs a browser.

import type { Page } from '@playwright/test'

import { createDocument, prop } from '../packages/core/src/index.js'
import { styleSheetFor } from '../packages/core/src/internal.js'
import type { ComponentNode } from '../packages/core/src/index.js'

import { expect, previewForm, test } from './harness.js'

const styleOf = async (designer: { page: Page }, key: string, property: string): Promise<string> =>
  designer.page.evaluate(
    ([k, prop]) => {
      const element = document.querySelector(`[data-fs-key="${k as string}"]`)
      return element ? getComputedStyle(element).getPropertyValue(prop as string) : ''
    },
    [key, property],
  )

// Polled: `press()` resolves on dispatch, before the React commit and `<style>` insertion.
const expectStyle = (
  designer: { page: Page },
  key: string,
  property: string,
): ReturnType<typeof expect.poll> => expect.poll(() => styleOf(designer, key, property))

test('a structured control styles the component on the canvas', async ({ designer }) => {
  await designer.select('website')
  await designer.openTab('Style')
  await designer.page.getByText('Advanced CSS', { exact: true }).click()

  // Enter commits: the control holds a draft so a half-typed value is never parsed.
  await designer.page.getByLabel('Padding').fill('24px')
  await designer.page.getByLabel('Padding').press('Enter')
  await designer.page.getByLabel('Radius').fill('9px')
  await designer.page.getByLabel('Radius').press('Enter')

  await expectStyle(designer, 'website', 'padding-top').toBe('24px')
  await expectStyle(designer, 'website', 'border-top-left-radius').toBe('9px')
})

test('a device rule overrides the base layer when that device is shown', async ({ designer }) => {
  await designer.select('website')
  await designer.openTab('Style')
  await designer.page.getByText('Advanced CSS', { exact: true }).click()

  await designer.page.getByLabel('Padding').fill('24px')
  await designer.page.getByLabel('Padding').press('Enter')

  await designer.page.getByLabel('Applies to').selectOption('mobile')
  await designer.page.getByLabel('Padding').fill('4px')
  await designer.page.getByLabel('Padding').press('Enter')

  // Choosing a device in the Style tab also moves the canvas to it.
  await expectStyle(designer, 'website', 'padding-top').toBe('4px')

  await designer.page.getByRole('button', { name: 'Desktop' }).click()
  await expectStyle(designer, 'website', 'padding-top').toBe('24px')
})

test('CSS that would escape the component is not applied', async ({ designer }) => {
  await designer.select('website')
  await designer.openTab('Style')
  await designer.page.getByText('Advanced CSS', { exact: true }).click()

  // A real declaration first, so the refusal is not just "no styling at all".
  await designer.page.getByLabel('Padding').fill('24px')
  await designer.page.getByLabel('Padding').press('Enter')

  await designer.page.getByLabel('CSS', { exact: true }).fill('color: red } body { display: none')
  await designer.page.getByLabel('Padding').click()

  await expect(designer.page.getByRole('alert')).toContainText('Declarations only')
  expect(await designer.page.evaluate(() => getComputedStyle(document.body).display)).not.toBe(
    'none',
  )

  // A control: `display` is not `none` on a page with no styles either.
  const rules = await designer.page.evaluate(() =>
    [...document.querySelectorAll('style')]
      .map((element) => element.textContent ?? '')
      // Only this component's sheet: `designer.css` and MUI's styles also mention `body`.
      .filter((text) => text.includes('[data-fs-key="website"]'))
      .join(' '),
  )
  expect(rules, 'the per-component stylesheet never reached the page').not.toBe('')
  expect(rules).toContain('padding')
  expect(rules).not.toContain('body')
  await expectStyle(designer, 'website', 'padding-top').toBe('24px')
})

test('the canvas does not draw the form in the designer own typeface', async ({ designer }) => {
  /*
   * `revert` on an inherited property with no user-agent rule computes to `inherit`, so the
   * frame's reset is checked here: jsdom has no cascade to roll back through.
   */
  const seen = await designer.page.evaluate(() => {
    const read = (selector: string): { font: string; size: string } => {
      const element = document.querySelector(selector)
      if (!element) throw new Error('no ' + selector)
      const style = getComputedStyle(element)
      return { font: style.fontFamily, size: style.fontSize }
    }
    return { shell: read('.fs-shell'), frame: read('.fs-canvas__frame') }
  })

  expect(seen.frame.font).not.toBe(seen.shell.font)
  expect(seen.frame.size).not.toBe(seen.shell.size)
})

// Only a browser's parser says where a string or a block ends.
const REFUSED = {
  'a line break inside quotes': 'content: "\n"',
  'an unclosed parenthesis': 'width: calc(1px',
  'an unclosed square bracket': 'grid-template-columns: [start',
}

const box = (key: string, css: ComponentNode['css']): ComponentNode => ({
  key,
  type: 'Box',
  props: { padding: prop(4) },
  children: [],
  ...(css ? { css } : {}),
})

for (const [what, css] of Object.entries(REFUSED)) {
  test(`styling with ${what} leaves the components after it styled`, async ({ page }) => {
    const document = createDocument('Styles', 'styles')
    document.root.children = [
      box('refused', { any: 'color: rgb(1, 2, 3); ' + css, desktop: css }),
      box('plain', { any: 'color: rgb(4, 5, 6)', desktop: 'background-color: rgb(7, 8, 9)' }),
      box('last', { desktop: 'color: rgb(10, 11, 12)' }),
    ]
    await previewForm(page, 'html', document)

    await expect(page.locator('[data-fs-key="plain"]')).toHaveCSS('color', 'rgb(4, 5, 6)')
    await expect(page.locator('[data-fs-key="plain"]')).toHaveCSS(
      'background-color',
      'rgb(7, 8, 9)',
    )
    await expect(page.locator('[data-fs-key="last"]')).toHaveCSS('color', 'rgb(10, 11, 12)')
    await expect(page.locator('[data-fs-key="refused"]')).not.toHaveCSS('color', 'rgb(1, 2, 3)')
  })
}

test('a key made of CSS punctuation selects its own component and nothing else', async ({
  page,
}) => {
  const key = `a"'{}()[]@;/\\<\n b`
  const css = styleSheetFor(
    { key: 'root', type: 'Screen', props: {}, children: [box(key, { any: 'color: red' })] },
    { scope: key },
  )
  await page.setContent('<style></style><p>Other</p><div>Component</div>')

  const seen = await page.evaluate(
    ([text, name]) => {
      const style = document.querySelector('style') as HTMLStyleElement
      const component = document.querySelector('div') as HTMLElement
      component.dataset['fsKey'] = name
      component.dataset['fsScope'] = name
      style.textContent = text as string
      return {
        rules: style.sheet?.cssRules.length,
        component: getComputedStyle(component).color,
        other: getComputedStyle(document.querySelector('p') as HTMLElement).color,
      }
    },
    [css, key],
  )
  expect(seen).toEqual({ rules: 1, component: 'rgb(255, 0, 0)', other: 'rgb(0, 0, 0)' })
})
