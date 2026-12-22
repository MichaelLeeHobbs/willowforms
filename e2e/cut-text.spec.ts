// Text that must wrap rather than be cut to fit. Needs real layout.

import type { Locator } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'

import { expect, previewForm, stableBox, test } from './harness.js'

const LONG = 'Is there anything the reviewer should know before reading your answers?'
const SHORT = 'Your name'

// The WCAG 1.4.12 text spacing values.
const TEXT_SPACING =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }'

/** The pixels of a label or row that its box hides. */
const hidden = (target: Locator): Promise<number[]> =>
  target.evaluateAll((elements) =>
    elements.map((element) => Math.max(0, element.scrollWidth - element.clientWidth)),
  )

const FIELDS: ComponentNode[] = [
  { key: 'text', type: 'TextField', props: { label: prop(LONG) } },
  { key: 'number', type: 'NumberField', props: { label: prop(LONG) } },
  { key: 'area', type: 'TextArea', props: { label: prop(LONG) } },
  { key: 'select', type: 'Select', props: { label: prop(LONG), options: prop(['One']) } },
  { key: 'date', type: 'DatePicker', props: { label: prop(LONG) } },
  { key: 'short', type: 'TextField', props: { label: prop(SHORT) } },
]

test('A11Y-FORM-31: a Material UI label too long for its field is drawn whole above it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 })
  const document = createDocument('Long labels', 'long-labels')
  document.root.children = FIELDS
  await previewForm(page, 'mui', document)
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

test('BUILD-TREE-18: a tree row shows all of its text, with wider text spacing too', async ({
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
    const rows = page.locator('[data-fs-tree-row], [data-fs-tree-row] *:not(svg, svg *)')
    expect((await hidden(rows)).filter((cut) => cut > 0)).toEqual([])
    expect((await stableBox(email)).height).toBeGreaterThan(one * 1.4)
    const [row, remove] = [
      await stableBox(email),
      await stableBox(email.getByRole('button', { name: 'Remove email' })),
    ]
    expect(remove.x + remove.width).toBeLessThanOrEqual(row.x + row.width)
  }
})
