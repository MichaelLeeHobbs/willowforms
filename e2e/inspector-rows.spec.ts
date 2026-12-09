import type { Locator, Page } from '@playwright/test'

import { createDocument, prop } from '../packages/core/src/index.js'
import type { Condition } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

// Tall, so the panel never scrolls and no scrollbar takes width from a row, except where a test says.
test.use({ viewport: { width: 1280, height: 2000 } })

const LAYOUTS = [
  { name: 'a tall window', height: 2000, narrowest: false },
  { name: 'a window short enough that the panel scrolls', height: 720, narrowest: false },
  { name: 'the narrowest pane in that window', height: 720, narrowest: true },
] as const

const panelOf = (page: Page): Locator =>
  page.getByRole('complementary', { name: 'Component properties' })

const LONG_KEY = 'an_answer_whose_key_is_longer_than_one_line_of_the_panel_is_wide'

const ANSWERED: Condition = { op: 'notEmpty', value: { kind: 'ref', dataKey: 'age' } }

async function open(page: Page, layout: (typeof LAYOUTS)[number] = LAYOUTS[0]): Promise<void> {
  await page.setViewportSize({ width: 1280, height: layout.height })
  const document = createDocument('Rows', 'rows')
  document.languages.push({ code: 'fr', name: 'French', bidi: 'ltr' })
  document.translations['fr'] = {}
  document.root.children = [
    {
      key: 'age',
      type: 'TextField',
      props: { label: prop('Age') },
      schema: {
        type: 'string',
        validations: [{ key: 'required' }, { key: 'pattern', value: 'a' }],
      },
    },
    {
      key: LONG_KEY,
      type: 'TextField',
      props: { label: prop('Other') },
      schema: { type: 'string' },
    },
    { key: 'trail', type: 'Breadcrumbs', props: { items: prop([]) } },
    { key: 'box', type: 'Box', props: {}, children: [] },
    {
      key: 'pick',
      type: 'Select',
      props: { options: prop([{ label: 'One', value: 'one' }]) },
      schema: { type: 'string' },
    },
    {
      key: 'picture',
      type: 'Image',
      props: {
        src: prop('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'),
      },
    },
    {
      // No shipped property offers a condition, but a document can hold one.
      key: 'bound',
      type: 'TextField',
      props: {
        label: {
          kind: 'condition',
          condition: { op: 'and', conditions: [{ op: 'or', conditions: [ANSWERED] }] },
        },
      },
    },
  ]
  await page.addInitScript(
    ({ key, text }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', 'html')
    },
    { key: STORAGE_KEY, text: JSON.stringify(document) },
  )
  await page.goto('/')
  if (layout.narrowest) {
    await page.getByRole('separator', { name: 'Resize Component properties' }).press('Home')
    await expect(page.locator('aside.fs-panel--right')).toHaveCSS('width', '240px')
  }
  await page.getByRole('tab', { name: 'Tree', exact: true }).click()
  await select(page, 'age')
}

/** Whether the panel, or the tab panel inside it, has more to show than fits. */
const scrolls = (page: Page): Promise<boolean> =>
  panelOf(page).evaluate((aside) =>
    [aside, ...aside.querySelectorAll('[role="tabpanel"]')].some(
      (each) => each.scrollHeight > each.clientHeight,
    ),
  )

const select = (page: Page, key: string): Promise<void> =>
  page.locator(`[data-fs-tree-row="${key}"]`).click()

const widthOf = async (locator: Locator): Promise<number> =>
  (await locator.boundingBox())?.width ?? 0

/** The space between the bottom of one and the top of the other. */
const gap = async (above: Locator, below: Locator): Promise<number> => {
  const [first, second] = [await above.boundingBox(), await below.boundingBox()]
  return first && second ? second.y - first.y - first.height : NaN
}

/** Controls that cover each other, or reach outside the box that holds them. */
const collisions = (box: Locator): Promise<string[]> =>
  box.evaluate((holder) => {
    const limit = holder.getBoundingClientRect()
    const controls = [...holder.querySelectorAll('select, input, textarea, button')].map(
      (each) => ({
        name: each.getAttribute('aria-label') ?? each.id,
        rect: each.getBoundingClientRect(),
      }),
    )
    return controls.flatMap(({ name, rect }, at) => [
      ...(rect.right > limit.right || rect.left < limit.left ? [name + ' is outside'] : []),
      ...controls
        .slice(at + 1)
        .filter(
          (next) =>
            Math.min(rect.right, next.rect.right) - Math.max(rect.left, next.rect.left) > 0.5 &&
            Math.min(rect.bottom, next.rect.bottom) - Math.max(rect.top, next.rect.top) > 0.5,
        )
        .map((next) => name + ' covers ' + next.name),
    ])
  })

/** A choice opens an editor that is as wide as its picker, and both wider than the picker was. */
async function expectOpens(
  box: Locator,
  [label, choice, editor]: readonly [label: string, choice: string, editor: string],
): Promise<void> {
  const picker = box.getByLabel(label, { exact: true })
  await picker.selectOption({ index: 0 })
  const resting = await widthOf(picker)
  await picker.selectOption(choice)

  const opened = box.getByLabel(editor, { exact: true })
  expect(await widthOf(picker), choice).toBeGreaterThan(resting)
  expect(await widthOf(opened), editor).toBe(await widthOf(picker))
  expect(await gap(picker, opened), editor).toBeGreaterThan(4)
  expect(await collisions(box), choice).toEqual([])
}

/**
 * Each select narrower than its own widest option, measured by a copy that sizes itself to that
 * option, padding and arrow included.
 */
const clipped = (fields: Locator): Promise<string[]> =>
  fields.evaluateAll((all) =>
    all.flatMap((field) => {
      const copy = field.cloneNode(true) as HTMLElement
      copy.style.cssText = 'position: absolute; visibility: hidden; width: max-content'
      field.after(copy)
      const [needs, has] = [copy.offsetWidth, (field as HTMLElement).offsetWidth]
      copy.remove()
      if (needs === 0) throw new Error(field.id + ' measured nothing')
      return needs > has ? [`${field.id} needs ${String(needs)}px, has ${String(has)}px`] : []
    }),
  )

/**
 * Two levels of conditions, each of which indents, still leave every label a comparison or a
 * source can show readable. A field's name is the author's and can be longer than any width.
 */
async function expectReadable(box: Locator): Promise<void> {
  const comparisons = box.getByLabel('Comparison', { exact: true })
  await expect(comparisons).toHaveCount(3)
  const sources = box.getByLabel(/ source$/)
  expect(await sources.count()).toBeGreaterThan(0)
  expect(await collisions(box)).toEqual([])
  expect(await clipped(comparisons)).toEqual([])
  expect(await clipped(sources)).toEqual([])
}

async function nest(box: Locator): Promise<void> {
  await box.getByLabel('Comparison', { exact: true }).selectOption('and')
  await box.getByLabel('Comparison', { exact: true }).nth(1).selectOption('or')
}

for (const layout of LAYOUTS) {
  test(`in ${layout.name}, a picker in a rule and the editor it opens each take the whole row`, async ({
    page,
  }) => {
    await open(page, layout)
    await page.getByRole('tab', { name: 'Rules', exact: true }).click()
    const rule = panelOf(page).getByRole('listitem').filter({ hasText: 'Required' }).first()

    for (const row of [
      ['Message binding', 'i18n', 'Translation key'],
      ['Message binding', 'i18n', 'French'],
      ['Apply when', 'computed', 'Guard expression'],
      ['Apply when', 'condition', 'Comparison'],
    ] as const) {
      await expectOpens(rule, row)
    }
    await nest(rule)
    await expectReadable(rule)
    expect(await scrolls(page)).toBe(layout.height < 2000)
  })

  test(`in ${layout.name}, a bound property, and Show when, each take the whole row`, async ({
    page,
  }) => {
    await open(page, layout)
    const rowOf = (label: string): Locator =>
      panelOf(page)
        .locator('.fs-prop-row')
        .filter({ has: page.getByLabel(label, { exact: true }) })

    const bound = rowOf('Label binding')
    const caption = bound.locator('> label, > .fs-prop-row__caption')
    // Past the 96px label column and the gap after it: on the label's line, not in a column of its own.
    const spans = 96 + 8
    for (const row of [
      ['Label binding', 'i18n', 'Translation key'],
      ['Label binding', 'i18n', 'French'],
      ['Label binding', 'computed', 'Label expression'],
    ] as const) {
      await expectOpens(bound, row)
      const reset = bound.getByRole('button', { name: 'Reset Label', exact: true })
      expect(await gap(reset, bound.getByLabel('Label binding', { exact: true }))).toBeGreaterThan(
        4,
      )
      expect(await widthOf(caption)).toBeGreaterThan(spans)
    }

    const show = rowOf('Show when')
    await expectOpens(show, ['Show when', 'computed', 'Show when expression'])
    await expectOpens(show, ['Show when', 'condition', 'Comparison'])
    await nest(show)
    await expectReadable(show)
    expect(await scrolls(page)).toBe(layout.height < 2000)

    await select(page, 'bound')
    await expectReadable(bound)
    expect(await widthOf(caption)).toBeGreaterThan(spans)
  })
}

test('Reset is reached where it is drawn: first in a wide row, after the field in any other', async ({
  page,
}) => {
  await open(page)
  const panel = panelOf(page)
  const resetOf = (label: string, within: Page | Locator = panel): Locator =>
    within.getByRole('button', { name: 'Reset ' + label, exact: true })
  const rowOf = (label: string): Locator =>
    panel.locator('.fs-prop-row').filter({ has: resetOf(label, page) })

  const expectFirst = async (label: string): Promise<void> => {
    const [row, reset] = [rowOf(label), resetOf(label)]
    await expect(row).toHaveClass(/fs-prop-row--wide/)
    const drawn = await row.evaluate((each, name) => {
      const own = [...each.querySelectorAll('button, select, input, textarea')]
      const first = own.find((one) => one.getAttribute('aria-label') === name)!
      const bottom = first.getBoundingClientRect().bottom
      return own.filter((one) => one !== first && one.getBoundingClientRect().top < bottom).length
    }, 'Reset ' + label)
    expect(drawn, label + ': a control drawn beside or above Reset').toBe(0)

    await reset.focus()
    await page.keyboard.press('Shift+Tab')
    expect(await row.evaluate((each) => each.contains(document.activeElement)), label).toBe(false)
    await page.keyboard.press('Tab')
    await expect(reset).toBeFocused()
  }

  const label = panel.getByLabel('Label binding', { exact: true })
  for (const mode of ['i18n', 'computed']) {
    await label.selectOption(mode)
    await expectFirst('Label')
  }
  await select(page, 'bound')
  await expectFirst('Label')
  // Beside the head of the group it removes, and so reached before the conditions inside it.
  await panel.getByRole('button', { name: 'Remove Label condition 1', exact: true }).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(panel.getByLabel('Comparison', { exact: true }).nth(1)).toBeFocused()
  await select(page, 'pick')
  await expectFirst('Options')
  await select(page, 'picture')
  await expectFirst('Source')

  await select(page, 'age')
  const placeholder = panel.getByRole('textbox', { name: /^Placeholder/ })
  await placeholder.fill('x')
  await resetOf('Placeholder').focus()
  await page.keyboard.press('Shift+Tab')
  await expect(placeholder).toBeFocused()
})

test('setting a property leaves its field where it was and as wide, with Reset under the label', async ({
  page,
}) => {
  await open(page)
  // The narrowest pane, where a column for Reset left a field 48px.
  await page.getByRole('separator', { name: 'Resize Component properties' }).press('Home')
  await expect(page.locator('aside.fs-panel--right')).toHaveCSS('width', '240px')
  const panel = panelOf(page)
  type Role = 'textbox' | 'checkbox' | 'combobox' | 'spinbutton'
  // A field's name gains "(modified)" once it is set.
  const named = (label: string): { name: RegExp } => ({
    name: new RegExp('^' + label + '( \\(modified\\))?$'),
  })
  const right = async (locator: Locator): Promise<number> => {
    const box = (await locator.boundingBox())!
    return box.x + box.width
  }

  const sets = async (
    [role, label]: [Role, string],
    set: (field: Locator) => Promise<unknown>,
    next?: [Role, string],
  ): Promise<void> => {
    const field = panel.getByRole(role, named(label))
    const row = panel.locator('.fs-prop-row').filter({ has: page.getByRole(role, named(label)) })
    const reset = row.getByRole('button', { name: 'Reset ' + label, exact: true })
    const below = next && panel.getByRole(next[0], named(next[1]))
    await expect(reset).toHaveCount(0)
    const [before, belowBefore] = [await field.boundingBox(), await below?.boundingBox()]
    await set(field)

    await expect(reset).toBeVisible()
    expect(await field.boundingBox(), 'the field moved').toEqual(before)
    if (below) expect(await below.boundingBox(), 'the row below moved').toEqual(belowBefore)
    const under = await gap(row.locator('> label'), reset)
    expect(under, 'Reset is not just under the label').toBeGreaterThan(0)
    expect(under, 'Reset is not just under the label').toBeLessThan(12)
    expect(await right(reset), 'Reset reaches the field').toBeLessThan(before!.x)
    expect(await widthOf(reset), 'Reset fills the label column').toBeLessThan(
      await widthOf(row.locator('> label')),
    )
    // The control takes the rest of the row: no column is kept for Reset.
    expect(await right(row.locator('> .fs-prop-row__control'))).toBeCloseTo(await right(row), 0)
    expect(await collisions(row)).toEqual([])

    await reset.click()
    await expect(reset).toHaveCount(0)
    expect(await field.boundingBox(), 'Reset moved the field').toEqual(before)
  }

  await sets(['textbox', 'Placeholder'], (field) => field.fill('x'), ['textbox', 'Helper text'])
  // A field with no control wrapper ends at the same edge.
  expect(await right(panel.getByRole('textbox', named('Key')))).toBeCloseTo(
    await right(panel.getByRole('textbox', named('Placeholder'))),
    0,
  )
  await sets(['checkbox', 'Multiline'], (field) => field.check())

  await select(page, 'box')
  await page.getByRole('tab', { name: 'Style', exact: true }).click()
  await sets(
    ['textbox', 'Background'],
    (field) => field.fill('#336699').then(() => field.press('Enter')),
    ['spinbutton', 'Corner radius'],
  )
  // No binding picker, so Reset makes this row taller: the field still stays put.
  await sets(['combobox', 'Density'], (field) => field.selectOption('compact'))
})

test('at the narrowest pane a row outside a box keeps its control wider than its label column', async ({
  page,
}) => {
  await open(page)
  await page.getByRole('separator', { name: 'Resize Component properties' }).press('Home')
  await expect(page.locator('aside.fs-panel--right')).toHaveCSS('width', '240px')
  const panel = panelOf(page)

  for (const tab of ['Properties', 'Style'] as const) {
    await page.getByRole('tab', { name: tab, exact: true }).click()
    const shares = await panel.locator('.fs-prop-row:not(.fs-prop-row--wide)').evaluateAll((rows) =>
      rows.flatMap((row) => {
        const label = row.querySelector(':scope > label')
        const field =
          row.querySelector(':scope > .fs-prop-row__control') ??
          row.querySelector(':scope > input, :scope > select, :scope > textarea')
        return label && field
          ? [
              {
                name: label.textContent,
                label: label.getBoundingClientRect().width,
                field: field.getBoundingClientRect().width,
              },
            ]
          : []
      }),
    )
    expect(shares.length, tab).toBeGreaterThan(3)
    for (const { name, label, field } of shares) {
      expect(field, `${tab}: ${name ?? ''}`).toBeGreaterThan(label)
    }
  }
})

test('a refused value leaves its field as wide as it was, with the reason under it', async ({
  page,
}) => {
  await open(page)
  const panel = panelOf(page)
  const danger = await page.locator('.fs-shell').evaluate((shell) => {
    const probe = shell.appendChild(document.createElement('i'))
    probe.style.color = 'var(--fs-danger)'
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  })
  const refuses = async (field: Locator, value: string): Promise<void> => {
    const before = await widthOf(field)
    await field.fill(value)
    await field.press('Tab')

    const reason = panel.getByRole('alert')
    await expect(reason).toHaveCSS('color', danger)
    expect(await widthOf(field)).toBe(before)
    // Clear of the field's focus ring.
    expect(await gap(field, reason)).toBeGreaterThan(4)
    const end = await reason.evaluate((each) => {
      const text = document.createRange()
      text.selectNodeContents(each)
      return text.getBoundingClientRect().right
    })
    const edge = await panel.evaluate((each) => each.getBoundingClientRect().right)
    expect(end, 'the reason reaches out of the panel').toBeLessThan(edge)
    await field.press('Escape')
  }

  // Already another component's, and long enough to need breaking.
  await refuses(panel.getByLabel('Key', { exact: true }), LONG_KEY)
  await refuses(panel.getByLabel('Data key', { exact: true }), 'not a key')

  await page.getByRole('tab', { name: 'Style', exact: true }).click()
  await panel.getByText('Advanced CSS', { exact: true }).click()
  await refuses(panel.getByLabel('Padding', { exact: true }), '}')

  await page.getByRole('tab', { name: 'Rules', exact: true }).click()
  await refuses(panel.getByLabel('Regular expression', { exact: true }), '(')

  await select(page, 'trail')
  await page.getByRole('tab', { name: 'Properties', exact: true }).click()
  await refuses(panel.getByRole('textbox', { name: /^Items/ }), '[')
})

test('CONF-RULE-21: a pattern the export cannot carry keeps its field as wide, with the hint under it', async ({
  page,
}) => {
  await open(page)
  const panel = panelOf(page)
  await page.getByRole('tab', { name: 'Rules', exact: true }).click()
  const field = panel.getByLabel('Regular expression', { exact: true })
  const before = await widthOf(field)

  await field.fill('(?i)a')
  await field.press('Tab')

  const hint = panel.getByText(/cannot read this pattern's syntax/)
  await expect(hint).toBeVisible()
  await expect(panel.getByRole('alert')).toHaveCount(0)
  const danger = await page.locator('.fs-shell').evaluate((shell) => {
    const probe = shell.appendChild(document.createElement('i'))
    probe.style.color = 'var(--fs-danger)'
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  })
  await expect(hint).not.toHaveCSS('color', danger)
  expect(await widthOf(field)).toBe(before)
  expect(await gap(field, hint)).toBeGreaterThan(4)
  const end = await hint.evaluate((each) => {
    const text = document.createRange()
    text.selectNodeContents(each)
    return text.getBoundingClientRect().right
  })
  const edge = await panel.evaluate((each) => each.getBoundingClientRect().right)
  expect(end, 'the hint reaches out of the panel').toBeLessThan(edge)
})

test('a colour property takes a custom property, which no swatch can show', async ({ page }) => {
  await open(page)
  const panel = panelOf(page)
  await select(page, 'box')
  await page.getByRole('tab', { name: 'Style', exact: true }).click()
  const field = panel.getByRole('textbox', { name: /^Background( \(modified\))?$/ })

  await field.fill('var(--brand)')
  await field.press('Tab')

  await expect(panel.getByRole('button', { name: 'Reset Background', exact: true })).toBeVisible()
  await expect(panel.getByRole('alert')).toHaveCount(0)
  await expect(field).toHaveValue('var(--brand)')
})
