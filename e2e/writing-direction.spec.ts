import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode, FormDocument } from '../packages/core/src/index.js'
import { dragFrom, stableBox } from './harness.js'

/*
 * The dialect keeps a language's tag apart from its code, and the default is listed second, so a
 * renderer reading the first language instead of the default fails here.
 */
function bilingual(): FormDocument {
  const document = createDocument('Writing direction', 'writing-direction')
  document.languages = [
    { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
    { code: 'ar', dialect: 'EG', name: 'العربية', bidi: 'rtl' },
  ]
  document.defaultLanguage = 'ar-EG'
  const field = (key: string): ComponentNode => ({
    key,
    type: 'TextField',
    props: { label: prop(key) },
    schema: { type: 'string', validations: [] },
  })
  document.root.children = [
    {
      key: 'pair',
      type: 'Grid',
      props: { columns: prop(2), gap: prop(16) },
      children: [
        field('first'),
        field('second'),
        {
          key: 'choice',
          type: 'Select',
          props: { label: prop('choice'), options: prop(['one', 'two']) },
          schema: { type: 'string', validations: [] },
        },
      ],
    },
    {
      key: 'names',
      type: 'Stack',
      props: { direction: prop('row'), gap: prop(16) },
      children: [field('given'), field('family')],
    },
  ]
  return document
}

async function open(page: Page, kit: string): Promise<void> {
  await page.addInitScript(
    ({ text, kitId }) => {
      localStorage.setItem('willowforms.playground.document', text)
      localStorage.setItem('willowforms.playground.kit', kitId)
    },
    { text: JSON.stringify(bilingual()), kitId: kit },
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
}

async function left(target: Locator): Promise<number> {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error('That field was never drawn.')
  return box.x
}

async function expectDirection(page: Page, dir: 'rtl' | 'ltr', lang: string): Promise<void> {
  const root = page.locator('[data-fs-key="root"]')
  await expect(root).toHaveAttribute('dir', dir)
  await expect(root).toHaveAttribute('lang', lang)
  const first = await left(page.locator('[data-fs-key="first"]'))
  const second = await left(page.locator('[data-fs-key="second"]'))
  if (dir === 'rtl') expect(first).toBeGreaterThan(second)
  else expect(first).toBeLessThan(second)
}

async function span(target: Locator): Promise<{ left: number; centre: number; right: number }> {
  const box = await target.boundingBox()
  if (!box) throw new Error('That part of the field was never drawn.')
  return { left: box.x, centre: box.x + box.width / 2, right: box.x + box.width }
}

async function expectAtEdge(
  part: Locator,
  outline: Locator,
  side: 'left' | 'right',
  what: string,
): Promise<void> {
  const field = await span(outline)
  const drawn = await span(part)
  if (side === 'right') {
    expect(drawn.centre, what + ' is in the left half').toBeGreaterThan(field.centre)
    expect(drawn.right, what + ' overhangs the right edge').toBeLessThanOrEqual(field.right)
  } else {
    expect(drawn.centre, what + ' is in the right half').toBeLessThan(field.centre)
    expect(drawn.left, what + ' overhangs the left edge').toBeGreaterThanOrEqual(field.left)
  }
}

async function expectStartOfField(
  page: Page,
  side: 'left' | 'right',
  typed: string,
): Promise<void> {
  const field = page.locator('[data-fs-key="first"]')
  const outline = field.locator('.MuiOutlinedInput-root')
  await outline.scrollIntoViewIfNeeded()

  await expectAtEdge(field.locator('label'), outline, side, 'the resting label')

  await field.getByRole('textbox').fill(typed)
  await field.getByRole('textbox').blur()
  await expectAtEdge(field.locator('label'), outline, side, 'the raised label')
  await expectAtEdge(field.locator('legend'), outline, side, 'the notch')
}

test('mui draws a right-to-left field with its label and outline notch at the right edge', async ({
  page,
}) => {
  await open(page, 'mui')
  await expectStartOfField(page, 'right', 'نص')
})

// Each host is set up the way MUI documents for its direction, and each form reads the other way.
for (const [host, form, side, typed] of [
  ['right-to-left', 'ltr', 'left', 'text'],
  ['left-to-right', 'rtl', 'right', 'نص'],
] as const) {
  test(`mui draws a form in its own direction inside a ${host} Material UI host`, async ({
    page,
  }) => {
    await page.goto('/direction-host.html?host=' + (form === 'ltr' ? 'rtl' : 'ltr'))
    const root = page.locator('[data-fs-key="root"]')
    await expect(root).toHaveAttribute('dir', form)
    expect(
      await page.evaluate(() => getComputedStyle(document.body).direction),
      'the host page is not in the other direction, so this proves nothing',
    ).toBe(form === 'ltr' ? 'rtl' : 'ltr')

    await expectStartOfField(page, side, typed)

    const select = page.locator('[data-fs-key="choice"]').getByRole('combobox')
    await select.scrollIntoViewIfNeeded()
    await select.click()
    const menu = page.getByRole('listbox')
    await expect(menu).toBeVisible()
    expect(await menu.evaluate((element) => getComputedStyle(element).direction)).toBe(form)
  })
}

test('mui opens a right-to-left select menu right to left', async ({ page }) => {
  await open(page, 'mui')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Back to editing' })).toBeVisible()

  const select = page.locator('[data-fs-key="choice"]').getByRole('combobox')
  await select.scrollIntoViewIfNeeded()
  await select.click()

  const menu = page.getByRole('listbox')
  await expect(menu).toBeVisible()
  expect(await menu.evaluate((element) => getComputedStyle(element).direction)).toBe('rtl')
})

for (const kit of ['html', 'mui']) {
  test(`${kit} draws a right-to-left form right to left, in its language, on the canvas and in Preview`, async ({
    page,
  }) => {
    await open(page, kit)
    await expectDirection(page, 'rtl', 'ar-EG')

    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Back to editing' })).toBeVisible()
    await expectDirection(page, 'rtl', 'ar-EG')
  })

  test(`${kit} turns the canvas left to right when it shows a left-to-right language`, async ({
    page,
  }) => {
    await open(page, kit)
    await page.getByLabel('Canvas language', { exact: true }).selectOption('en-US')
    await expectDirection(page, 'ltr', 'en-US')
  })

  // The target is the left-hand child, so its left edge is the end of the line.
  for (const [container, target, landed] of [
    ['a wrapping grid', 'second', ['pair', 'first', 'second', 'textField', 'choice']],
    ['a row', 'family', ['names', 'given', 'family', 'textField']],
  ] as const) {
    test(`${kit} drops into ${container} on a right-to-left canvas on the side of the pointer`, async ({
      page,
    }) => {
      await open(page, kit)
      await page.getByRole('tab', { name: 'Components' }).click()
      const end = page.locator(`[data-fs-key="${target}"]`)
      await end.scrollIntoViewIfNeeded()
      const start = await dragFrom(page.getByRole('button', { name: 'Text field', exact: true }))
      const box = await stableBox(end)

      await page.mouse.move(start.x + 40, start.y + start.height / 2)
      await page.mouse.down()
      await page.mouse.move(start.x + 50, start.y + 12, { steps: 4 })
      await page.mouse.move(box.x + 6, box.y + box.height / 2, { steps: 12 })

      const bar = await stableBox(page.locator('.fs-drop--bar'))
      expect(
        Math.abs(bar.x + bar.width / 2 - box.x),
        'the bar is not at the line end',
      ).toBeLessThan(4)

      await page.mouse.up()
      const [parent, ...children] = landed
      await expect.poll(() => childrenOf(page, parent)).toEqual(children)
    })
  }
}

// From another container, so the slot is translated back into the row's real children.
test('BUILD-DND-02: a tree row dropped into a row on a right-to-left canvas lands on the side of the pointer', async ({
  page,
}) => {
  await open(page, 'html')
  await page.getByRole('tab', { name: 'Tree' }).click()
  const end = page.locator('[data-fs-key="family"]')
  await end.scrollIntoViewIfNeeded()
  const start = await dragFrom(page.locator('[data-fs-tree-row="first"]'))
  const box = await stableBox(end)

  await page.mouse.move(start.x + 40, start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(start.x + 50, start.y + 12, { steps: 4 })
  await page.mouse.move(box.x + 6, box.y + box.height / 2, { steps: 12 })

  const bar = await stableBox(page.locator('.fs-drop--bar'))
  expect(Math.abs(bar.x + bar.width / 2 - box.x), 'the bar is not at the line end').toBeLessThan(4)

  await page.mouse.up()
  await expect.poll(() => childrenOf(page, 'names')).toEqual(['given', 'family', 'first'])
  expect(await childrenOf(page, 'pair')).toEqual(['second', 'choice'])
})

async function childrenOf(page: Page, key: string): Promise<string[]> {
  const saved = await page.evaluate(() => localStorage.getItem('willowforms.playground.document'))
  if (!saved) throw new Error('The playground has not saved a document yet.')
  const document = JSON.parse(saved) as FormDocument
  const parent = document.root.children?.find((child) => child.key === key)
  if (!parent) throw new Error(`The document has no ${key}.`)
  return (parent.children ?? []).map((child) => child.key)
}

/*
 * The outermost layer of every rule with declarations drawn for an element's classes with this cache key: an
 * unlayered rule reads as '', and beats every layered host rule; a rule wrapped in `mui` twice reads as 'mui twice'.
 */
function outerLayers(element: Element, key: string): string[] {
  const classes = [...element.classList].filter((name) => name.startsWith(key + '-'))
  const found: string[] = []
  const walk = (rules: CSSRuleList): void => {
    for (const rule of rules) {
      if (
        rule instanceof CSSStyleRule &&
        rule.style.length > 0 &&
        classes.some((name) => rule.selectorText.includes('.' + name))
      ) {
        const layers: string[] = []
        for (let parent = rule.parentRule; parent; parent = parent.parentRule)
          if (parent instanceof CSSLayerBlockRule) layers.unshift(parent.name)
        found.push(
          layers.filter((name) => name === 'mui').length > 1 ? 'mui twice' : (layers[0] ?? ''),
        )
      }
      if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules)
    }
  }
  for (const sheet of document.styleSheets) walk(sheet.cssRules)
  return found
}

// A host that layers MUI below its own utilities has to see a flipped form's rules in that layer too.
for (const host of ['layered', 'layered-modular']) {
  test(`HOST-THM-17: mui keeps a flipped form's styles in the host's cascade layer (${host})`, async ({
    page,
  }) => {
    await page.goto('/direction-host.html?host=' + host)
    const inputIn = (dir: string): Locator =>
      page.locator(`[data-fs-key="root"][dir="${dir}"] [data-fs-key="first"] input`)
    await expect(inputIn('ltr')).toBeVisible()
    await expect(inputIn('rtl')).toBeVisible()

    const hostLayers = await inputIn('ltr').evaluate(outerLayers, 'mui')
    expect(hostLayers.length, 'the host form drew no rules to compare against').toBeGreaterThan(0)
    expect(new Set(hostLayers)).toEqual(new Set(['mui']))
    const flipped = await inputIn('rtl').evaluate(outerLayers, 'muirtl')
    expect(
      flipped.length,
      'the right-to-left form is not drawn through its own cache',
    ).toBeGreaterThan(0)
    expect(new Set(flipped)).toEqual(new Set(['mui']))

    const paddingTop = (dir: string): Promise<string> =>
      inputIn(dir).evaluate((element) => getComputedStyle(element).paddingTop)
    expect(await paddingTop('ltr')).toBe('3px')
    expect(await paddingTop('rtl')).toBe('3px')
  })
}

for (const dir of ['rtl', 'ltr'] as const) {
  test(`LOC-DIR-05: html keeps a Switch's thumb on its track and sweeps Progress forwards, ${dir}`, async ({
    page,
  }) => {
    const document = createDocument('Direction', 'direction')
    document.languages = [
      dir === 'rtl'
        ? { code: 'ar', dialect: 'EG', name: 'العربية', bidi: 'rtl' }
        : { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
    ]
    document.defaultLanguage = dir === 'rtl' ? 'ar-EG' : 'en-US'
    document.root.children = [
      {
        key: 'news',
        type: 'Switch',
        props: { label: prop('news') },
        schema: { type: 'boolean', validations: [] },
      },
      { key: 'busy', type: 'Progress', props: { label: prop('busy') } },
    ]
    await page.addInitScript((text) => {
      localStorage.setItem('willowforms.playground.document', text)
      localStorage.setItem('willowforms.playground.kit', 'html')
    }, JSON.stringify(document))
    await page.goto('/')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await expect(page.locator('[data-fs-key="root"]')).toHaveAttribute('dir', dir)

    // From the track's left edge. `translate` counts too, since it moves what `left` does not report.
    const thumb = (): Promise<number> =>
      page.locator('[data-fs-key="news"] .fsh-switch__track').evaluate((track) => {
        const style = getComputedStyle(track, '::after')
        return parseFloat(style.left) + (parseFloat(style.translate) || 0)
      })
    const [start, end] = dir === 'rtl' ? [18, 2] : [2, 18]
    await expect.poll(thumb).toBe(start)
    await page.getByRole('switch', { name: 'news' }).check({ force: true })
    await expect.poll(thumb).toBe(end)

    const [first, last] = await page.locator('[data-fs-key="busy"]').evaluate((bar) => {
      const [sweep] = bar.getAnimations({ subtree: true })
      if (!sweep) throw new Error('The bar does not sweep.')
      sweep.pause()
      const edges = bar.getBoundingClientRect()
      const fill = bar.querySelector('.fsh-progress__fill')!
      return [0, 1399.9].map((time) => {
        sweep.currentTime = time
        const { left, right } = fill.getBoundingClientRect()
        return (left + right) / 2 < (edges.left + edges.right) / 2 ? 'left' : 'right'
      })
    })
    expect([first, last]).toEqual(dir === 'rtl' ? ['right', 'left'] : ['left', 'right'])
  })
}
