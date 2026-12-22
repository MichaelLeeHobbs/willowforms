// Text that must wrap rather than be cut to fit. Needs real layout.

import type { Locator } from '@playwright/test'
import { prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'

import { expect, formOf, previewForm, stableBox, test } from './harness.js'

const LONG = 'Is there anything the reviewer should know before reading your answers?'
const SHORT = 'Your name'
const LONG_WORD = 'Lebensversicherungsgesellschaftsangestellter'

// The WCAG 1.4.12 text spacing values.
const TEXT_SPACING =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }'

/** The pixels of a label or row that its box hides. */
const hidden = (target: Locator): Promise<number[]> =>
  target.evaluateAll((elements) =>
    elements.map((element) =>
      // Inline text has no box of its own to hide it, and Firefox gives it a `scrollWidth` anyway.
      getComputedStyle(element).display === 'inline'
        ? 0
        : Math.max(0, element.scrollWidth - element.clientWidth),
    ),
  )

const FIELDS: ComponentNode[] = [
  { key: 'text', type: 'TextField', props: { label: prop(LONG) } },
  { key: 'number', type: 'NumberField', props: { label: prop(LONG) } },
  { key: 'area', type: 'TextArea', props: { label: prop(LONG) } },
  { key: 'select', type: 'Select', props: { label: prop(LONG), options: prop(['One']) } },
  { key: 'date', type: 'DatePicker', props: { label: prop(LONG) } },
  { key: 'short', type: 'TextField', props: { label: prop(SHORT) } },
]

test('A11Y-FORM-33: a Material UI label too long for its field is drawn whole above it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await previewForm(page, 'mui', formOf(...FIELDS))
  const label = (key: string): Locator => page.locator(`[data-fs-key="${key}"] .MuiInputLabel-root`)
  const box = (key: string): Locator => page.locator(`[data-fs-key="${key}"] .MuiInputBase-root`)

  for (const key of ['text', 'number', 'area', 'select', 'date']) {
    await expect(label(key)).toHaveCSS('position', 'static')
    expect(await hidden(label(key)), key).toEqual([0])
    const [above, field] = [await stableBox(label(key)), await stableBox(box(key))]
    expect(above.y + above.height, key).toBeLessThanOrEqual(field.y)
    expect(above.height, key).toBeGreaterThan(40)
  }

  // A label that fits keeps Material UI's own place inside the field.
  await expect(label('short')).toHaveCSS('position', 'absolute')

  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(label('text')).toHaveCSS('position', 'absolute')
  expect(await hidden(label('text'))).toEqual([0])
})

test('A11Y-FORM-33: a Material UI label that only just fits is not cut', async ({ page }) => {
  await previewForm(
    page,
    'mui',
    formOf({ key: 'date', type: 'DatePicker', props: { label: prop(LONG + ' ' + LONG) } }),
  )
  const field = page.locator('[data-fs-key="date"]')
  const label = field.locator('.MuiInputLabel-root')
  const resize = (width: number): Promise<void> =>
    field.evaluate((element, px) => {
      element.style.width = String(px) + 'px'
    }, width)

  await resize(3000)
  await expect(label).toHaveCSS('position', 'absolute')
  const line = await label.evaluate((element) => element.scrollWidth)

  // A shrunk label is drawn at three quarters, so this is about where it stops fitting. Narrowing
  // starts each step from a floating label, which an unsettled layout would leave cut.
  const edge = Math.round((line + 32) * 0.75)
  for (let width = edge + 6; width >= edge - 3; width--) {
    await resize(width)
    await expect.poll(() => hidden(label), { message: String(width), timeout: 2000 }).toEqual([0])
  }
  await expect(label).toHaveCSS('position', 'static')
})

for (const kit of ['mui', 'html']) {
  test(`A11Y-FORM-33: ${kit} breaks a word too long for its field`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const label = prop(LONG_WORD)
    const options = prop([LONG_WORD])
    const fields: ComponentNode[] = [
      { key: 'text', type: 'TextField', props: { label } },
      { key: 'inline', type: 'NumberField', props: { label, inlineLabel: prop(true) } },
      { key: 'checkbox', type: 'Checkbox', props: { label } },
      { key: 'switch', type: 'Switch', props: { label } },
      { key: 'radios', type: 'RadioGroup', props: { label, options } },
      { key: 'rows', type: 'Repeater', props: { label }, children: [] },
    ]
    await previewForm(page, kit, formOf({ key: 'card', type: 'Card', props: {}, children: fields }))
    for (const { key } of fields) {
      const field = page.locator(`[data-fs-key="${key}"]`)
      await expect(field.getByText(LONG_WORD).first()).toBeVisible()
      const past = (): Promise<number> =>
        field.evaluate((element) => {
          const edge = element.getBoundingClientRect().right
          const range = document.createRange()
          const words = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
          let most = 0
          while (words.nextNode()) {
            if (words.currentNode.parentElement?.closest('[aria-hidden="true"]')) continue
            range.selectNodeContents(words.currentNode)
            for (const { right } of range.getClientRects()) most = Math.max(most, right - edge)
          }
          return Math.floor(most)
        })
      await expect.poll(past, { message: key, timeout: 2000 }).toBe(0)
    }
  })
}

test('WORK-BAR-01: the toolbar shows the whole of a long form name, with wider text spacing too', async ({
  designer,
}) => {
  const { page } = designer
  const name = LONG + ' ' + LONG_WORD
  await page.getByRole('button', { name: 'JSON' }).click()
  const editor = page.getByLabel('Form document JSON')
  const edited = { ...(JSON.parse(await editor.inputValue()) as object), name }
  await editor.fill(JSON.stringify(edited))
  await page.getByRole('button', { name: 'Apply' }).click()
  const title = page.getByRole('heading', { name, level: 1 })
  await expect(title).toBeVisible()

  for (const spaced of [false, true]) {
    if (spaced) await page.addStyleTag({ content: TEXT_SPACING })
    for (const width of [1024, 320]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await hidden(title), String(width)).toEqual([0])
    }
  }
})

test('BUILD-TREE-19: a tree row shows all of its text, with wider text spacing too', async ({
  designer,
}) => {
  const { page } = designer
  const email = designer.row('email')
  const label = page.getByRole('textbox', { name: /^Label( \(modified\))?$/ })
  await designer.select('email')
  const one = (await stableBox(email)).height
  await label.fill(LONG)
  await label.press('Enter')
  await expect(email).toContainText('Is there anything the reviewer should know')

  for (const spaced of [false, true]) {
    if (spaced) await page.addStyleTag({ content: TEXT_SPACING })
    // Not Remove, which holds an icon and no text.
    const rows = page.locator('[data-fs-tree-row], [data-fs-tree-row] *:not(button, svg, svg *)')
    expect((await hidden(rows)).filter((cut) => cut > 0)).toEqual([])
    expect((await stableBox(email)).height).toBeGreaterThan(one * 1.4)
    const [row, remove] = [
      await stableBox(email),
      await stableBox(email.getByRole('button', { name: 'Remove email' })),
    ]
    expect(remove.x + remove.width).toBeLessThanOrEqual(row.x + row.width)
  }
})
