// The heights, the wrapping, the modal drawer and focus all need a browser.

import type { Locator, Page } from '@playwright/test'

import { MAX_TREE_DEPTH, createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode, FormDocument } from '../packages/core/src/index.js'
import {
  audit,
  expect,
  fillWindow,
  formOf,
  openForm,
  previewForm,
  stableBox,
  test,
} from './harness.js'

/** Two steps with a required question each, and two languages, so every optional control shows. */
function steppedForm(): FormDocument {
  const document = createDocument('Phone preview', 'phone-preview')
  document.languages = [
    { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
    { code: 'fr', name: 'Français', bidi: 'ltr' },
  ]
  const step = (name: string, question: string): ComponentNode => ({
    key: name,
    type: 'Step',
    props: { title: prop(name + ' page') },
    children: [
      {
        key: question,
        type: 'TextField',
        props: { label: prop(question) },
        schema: { type: 'string', validations: [{ key: 'required' }] },
      },
    ],
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: name },
      },
    },
  })
  document.root.children = [step('first', 'nickname'), step('second', 'town')]
  return document
}

const TWICE_THE_TEXT =
  '.fs-shell.fs-shell { --fs-font-size-xs: 22px; --fs-font-size-sm: 24px; --fs-font-size: 28px; --fs-font-size-lg: 32px }'

const more = (page: Page): Locator => page.getByRole('button', { name: 'More', exact: true })
const drawerOf = (page: Page): Locator =>
  page.getByRole('dialog', { name: 'More controls', exact: true })
const rowControls = (page: Page): Locator =>
  page.locator('.fs-canvas__bar > button, .fs-canvas__bar > label > select')

/** The row's controls lie on one line, whole and inside the designer, with the form below them. */
async function expectOneRow(page: Page, controls = 3): Promise<void> {
  const bar = await stableBox(page.locator('.fs-canvas__bar'))
  const form = await stableBox(page.locator('.fs-canvas__surface'))
  expect(form.y).toBeGreaterThanOrEqual(bar.y + bar.height)
  const boxes = await rowControls(page).evaluateAll((elements) =>
    elements.map((control) => {
      const { top, bottom, left, right } = control.getBoundingClientRect()
      const cut = control.tagName === 'BUTTON' && control.scrollWidth > control.clientWidth
      return { top, bottom, left, right, cut }
    }),
  )
  expect(boxes).toHaveLength(controls)
  expect(Math.max(...boxes.map((box) => box.top))).toBeLessThan(
    Math.min(...boxes.map((box) => box.bottom)),
  )
  for (const box of boxes) {
    expect(box.cut).toBe(false)
    expect(box.left).toBeGreaterThanOrEqual(bar.x)
    expect(box.right).toBeLessThanOrEqual(bar.x + bar.width)
    expect(box.bottom - box.top).toBeGreaterThanOrEqual(44)
    expect(box.right - box.left).toBeGreaterThanOrEqual(44)
  }
}

for (const [width, height] of [
  [320, 568],
  [375, 812],
  [812, 375],
  [959, 800],
] as const) {
  test(`WORK-NARR-14: at ${width} by ${height}, Preview gives the form all but one row`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await previewForm(page, 'html', steppedForm())
    await fillWindow(page)

    await expectOneRow(page)
    const form = await stableBox(page.locator('.fs-canvas__surface'))
    expect(form.height).toBeGreaterThanOrEqual(height - 60)
    expect(form.width).toBe(width)
  })
}

test('WORK-NARR-14: a designer narrower than a phone keeps the one row, and scrolls it when it does not fit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 230, height: 568 })
  await previewForm(page, 'html', steppedForm())
  await expectOneRow(page)

  await page.setViewportSize({ width: 150, height: 568 })
  await expect(more(page)).not.toBeInViewport({ ratio: 1 })
  const [edit, opener] = await Promise.all([
    stableBox(page.getByRole('button', { name: 'Back to editing' })),
    stableBox(more(page)),
  ])
  expect(opener.y).toBeLessThan(edit.y + edit.height)
  await page.locator('.fs-canvas__bar').hover()
  await page.mouse.wheel(100, 0)
  await expect(more(page)).toBeInViewport({ ratio: 0.9 })

  await page.addStyleTag({ content: TWICE_THE_TEXT })
  await page.setViewportSize({ width: 120, height: 568 })
  await expect(page.locator('.fs-canvas__bar')).toHaveJSProperty('clientWidth', 120)
  // Only the row scrolls sideways, not the designer around it.
  const shell = page.locator('.fs-shell')
  expect(await shell.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
})

test('WORK-NARR-14: a form that names no steps has Back to editing and More in its one row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await previewForm(page, 'html', formOf(steppedForm().root.children![0]!.children![0]!))
  await fillWindow(page)

  await expectOneRow(page, 2)
  expect(await reachable(page.locator('.fs-shell'))).toEqual([
    'BUTTON Back to editing',
    'BUTTON More',
  ])
  const form = await stableBox(page.locator('.fs-canvas__surface'))
  expect(form.height).toBeGreaterThanOrEqual(812 - 60)
})

test("WORK-NARR-14: a refused edit's message does not take a row above the form", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 812 })
  let innermost: ComponentNode = { key: 'full', type: 'Box', props: {}, children: [] }
  for (let depth = MAX_TREE_DEPTH - 1; depth > 0; depth -= 1)
    innermost = { key: 'box' + String(depth), type: 'Box', props: {}, children: [innermost] }
  await openForm(page, 'html', formOf(innermost))
  await fillWindow(page)
  await page.getByRole('tab', { name: 'Tree' }).click()
  await page.locator('[data-fs-tree-row="full"]').click()
  await page.getByRole('tab', { name: 'Components' }).click()
  await page.getByRole('button', { name: 'Text field', exact: true }).click()
  await page.setViewportSize({ width: 375, height: 812 })
  const refusal = page.locator('.fs-add-error')
  await expect(refusal).toBeVisible()

  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  await expectOneRow(page, 2)
  const form = await stableBox(page.locator('.fs-canvas__surface'))
  expect(form.height).toBeGreaterThanOrEqual(812 - 60)

  await page.getByRole('button', { name: 'Back to editing' }).click()
  await expect(refusal).toHaveCount(0)
})

/** Every control of the designer's own that a person can reach, by its role and name. */
const reachable = (within: Locator): Promise<string[]> =>
  within.evaluateAll((roots) =>
    roots
      .flatMap((root) => [...root.querySelectorAll<HTMLElement>('button, select, input')])
      .filter((control) => control.checkVisibility() && !control.closest('.fs-canvas__frame'))
      .map(
        (control) =>
          control.tagName +
          ' ' +
          (
            control.getAttribute('aria-label') ??
            (control as HTMLSelectElement).labels[0]?.firstElementChild?.textContent ??
            (control as HTMLSelectElement).labels[0]?.textContent ??
            control.textContent
          ).trim(),
      ),
  )

for (const [size, controls] of [
  ['letter', ['SELECT Orientation']],
  ['custom', ['INPUT Width (px)', 'INPUT Height (px)']],
] as const) {
  test(`WORK-NARR-15: every control of the wide Preview is in the narrow row or its drawer, at size ${size}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 960, height: 800 })
    await previewForm(page, 'html', steppedForm())
    const shell = page.locator('.fs-shell')
    await expect(more(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Fixed size', exact: true }).click()
    await page.getByRole('combobox', { name: 'Size' }).selectOption(size)
    const wide = await reachable(shell)
    expect(wide).toEqual(
      expect.arrayContaining([
        'BUTTON Undo',
        'BUTTON Validate',
        'SELECT Canvas language',
        'SELECT Designer theme',
        'SELECT Size',
        ...controls,
      ]),
    )

    await page.setViewportSize({ width: 959, height: 800 })
    await expect(more(page)).toBeVisible()
    expect(await reachable(shell)).toEqual(['BUTTON Back to editing', 'SELECT Step', 'BUTTON More'])
    await more(page).click()
    const narrow = await reachable(shell)
    expect(narrow.sort()).toEqual([...wide, 'BUTTON More', 'BUTTON Close More controls'].sort())
    await expect(
      drawerOf(page).getByRole('heading', { name: 'Phone preview', level: 1 }),
    ).toBeVisible()
  })
}

test.describe('on a phone', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await previewForm(page, 'html', steppedForm())
  })

  test('WORK-NARR-05, WORK-NARR-06: the drawer takes focus, keeps it, and gives it back on Escape and on Close', async ({
    page,
  }) => {
    const close = drawerOf(page).getByRole('button', { name: 'Close More controls' })
    // By key: a click gives a button no focus in WebKit.
    await more(page).press('Enter')
    await expect(close).toBeFocused()
    // The browser's own chrome can take a turn, but never the page behind.
    const visited = new Set<string>()
    for (let presses = 0; presses < 20; presses += 1) {
      await page.keyboard.press('Tab')
      visited.add(
        await drawerOf(page).evaluate((element) => {
          const at = document.activeElement
          return element.contains(at) ? 'drawer' : at === document.body ? 'browser' : 'page'
        }),
      )
    }
    expect([...visited]).toContain('drawer')
    expect([...visited]).not.toContain('page')

    await page.keyboard.press('Escape')
    await expect(drawerOf(page)).toBeHidden()
    await expect(more(page)).toBeFocused()

    await more(page).press('Enter')
    await close.press('Enter')
    await expect(drawerOf(page)).toBeHidden()
    await expect(more(page)).toBeFocused()
  })

  test('WORK-NARR-15: More opens the drawer again straight after it closes', async ({ page }) => {
    await more(page).click()
    await expect(drawerOf(page)).toBeVisible()
    // In one task, before the browser reports the close.
    await drawerOf(page).evaluate((drawer: HTMLDialogElement) => {
      drawer.close()
      document.querySelector<HTMLElement>('.fs-more__open')?.click()
    })
    await expect(drawerOf(page)).toBeVisible()
  })

  test('WORK-NARR-16: Validate closes the drawer before its result is written, and shows it', async ({
    page,
  }) => {
    const note = page.locator('.fs-canvas__notice')
    await note.evaluate((element) => {
      new MutationObserver(() => {
        element.setAttribute('data-behind', String(document.querySelector('dialog[open]') !== null))
      }).observe(element, { childList: true, characterData: true, subtree: true })
    })
    await more(page).press('Enter')
    await drawerOf(page).getByRole('button', { name: 'Validate' }).press('Enter')

    await expect(note).toHaveText('Check 2 fields before submitting.')
    await expect(note).toBeInViewport({ ratio: 1 })
    // A screen reader does not hear a live region that changes behind a modal.
    await expect(note).toHaveAttribute('data-behind', 'false')
    await expect(drawerOf(page)).toBeHidden()
    await expect(more(page)).toBeFocused()

    // The error on the other step moves Preview there, and focus to the step switcher.
    await page.locator('[data-fs-key="nickname"] input').fill('Mira')
    await more(page).press('Enter')
    await drawerOf(page).getByRole('button', { name: 'Validate' }).press('Enter')
    const step = page.getByRole('combobox', { name: 'Step' })
    await expect(step).toHaveValue('"second"')
    await expect(step).toBeFocused()
    await expect(note).toHaveText('Check 1 field before submitting.')
  })

  test('WORK-NARR-16: Clear data and Diagnostics close the drawer before they act, and show what they did', async ({
    page,
  }) => {
    const field = page.locator('[data-fs-key="nickname"] input')
    await field.fill('Mira')
    // One observer for both, because it reports changes in the order they were made.
    await page.locator('.fs-shell').evaluate((shell) => {
      const order: string[] = []
      Object.assign(window, { order })
      new MutationObserver((changes) => {
        for (const { target, attributeName, oldValue } of changes) {
          if (target instanceof HTMLDialogElement) {
            if (attributeName === 'open') order.push(oldValue === null ? 'opened' : 'closed')
          } else if (target.parentElement?.closest('.fs-canvas__data')) order.push('answers')
          else if (attributeName === 'hidden') order.push('diagnostics')
        }
      }).observe(shell, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: ['open', 'hidden'],
        attributeOldValue: true,
      })
    })
    const order = (): Promise<string[]> =>
      page.evaluate(() => (window as unknown as { order: string[] }).order.splice(0))
    await more(page).click()
    await drawerOf(page).getByRole('button', { name: 'Diagnostics' }).click()
    await expect(drawerOf(page)).toBeHidden()
    await expect(page.getByRole('group', { name: 'Data', exact: true })).toContainText('Mira')
    expect(await order()).toEqual(['opened', 'closed', 'diagnostics'])

    await more(page).click()
    await expect(drawerOf(page).getByRole('button', { name: 'Diagnostics' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await drawerOf(page).getByRole('button', { name: 'Clear data' }).click()
    await expect(drawerOf(page)).toBeHidden()
    await expect(field).toHaveValue('')
    expect(await order()).toEqual(['opened', 'closed', 'answers'])
  })

  test('WORK-NARR-15: the JSON and Form data dialogs open over the drawer and close back to it', async ({
    page,
  }) => {
    await more(page).press('Enter')
    for (const [button, name] of [
      ['JSON', 'Form document JSON'],
      ['Form data JSON', 'Form data'],
    ] as const) {
      const opener = drawerOf(page).getByRole('button', { name: button, exact: true })
      const dialog = page.locator('dialog.fs-dialog[open]')
      await opener.press('Enter')
      await expect(dialog).toHaveCount(1)
      await expect(dialog.getByRole('textbox', { name }).first()).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(drawerOf(page)).toBeVisible()
      await expect(opener).toBeFocused()
    }
  })

  test('WORK-NARR-15: a size, a theme and a language chosen in the drawer apply to the form', async ({
    page,
  }) => {
    await more(page).click()
    await drawerOf(page).getByRole('button', { name: 'Tablet', exact: true }).click()
    await drawerOf(page).getByRole('combobox', { name: 'Designer theme' }).selectOption('dark')
    await drawerOf(page).getByRole('combobox', { name: 'Canvas language' }).selectOption('fr')
    await expect(drawerOf(page)).toBeVisible()
    await expect(page.locator('.fs-canvas__frame')).toHaveAttribute('data-fs-viewport', 'tablet')
    await expect(page.locator('.fs-shell')).toHaveAttribute('data-fs-theme', 'dark')
    await expect(
      page.locator('[data-fs-key="root"]').locator('xpath=ancestor-or-self::*[@lang][1]'),
    ).toHaveAttribute('lang', 'fr')
  })

  test('the row and the drawer pass the accessibility audit', async ({ page }) => {
    expect(await audit(page.locator('.fs-canvas__bar'))).toEqual([])
    await more(page).click()
    expect(await audit(drawerOf(page))).toEqual([])
  })

  test('A11Y-VIS-02: under forced colours the drawer’s buttons keep an edge and the chosen size stands out', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours mode.')
    await page.emulateMedia({ forcedColors: 'active' })
    await more(page).click()
    const drawer = drawerOf(page)
    const look = (name: string): Promise<{ edge: string; fill: string }> =>
      drawer.getByRole('button', { name, exact: true }).evaluate((button) => {
        const { borderTopWidth, borderTopColor, backgroundColor } = getComputedStyle(button)
        return { edge: `${borderTopWidth} ${borderTopColor}`, fill: backgroundColor }
      })
    const { fill } = await look('JSON')
    expect((await look('JSON')).edge).not.toBe('1px ' + fill)
    expect((await look('JSON')).edge).toMatch(/^1px /)
    expect((await look('Desktop')).fill).not.toBe((await look('Tablet')).fill)
  })
})

const LONGER = { edit: 'Zurück zur Bearbeitung', more: 'Weitere' }

for (const [what, width, dir, scale] of [
  ['longer words', 375, 'ltr', 1],
  ['longer words in a right-to-left page', 375, 'rtl', 1],
  ['longer words at 320 pixels', 320, 'ltr', 1],
  ['text at twice its size', 375, 'ltr', 2],
  ['text at twice its size at 320 pixels', 320, 'ltr', 2],
] as const) {
  test(`WORK-NARR-14: ${what} leave the bar in one row`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 })
    await previewForm(page, 'html', steppedForm())
    await page.evaluate((next) => {
      document.documentElement.dir = next
    }, dir)
    await expect(more(page)).toBeVisible()
    // Wider than most, so that the room does not depend on the machine's own font.
    await page.addStyleTag({
      content: ".fs-shell.fs-shell { font-family: Verdana, 'DejaVu Sans' }",
    })
    if (scale === 1) {
      // The playground takes no wording, so the words are written over.
      await page.locator('.fs-canvas__bar').evaluate((bar, words) => {
        const [edit, open] = bar.querySelectorAll(':scope > button')
        edit!.textContent = words.edit
        open!.textContent = words.more
      }, LONGER)
    } else {
      await page.addStyleTag({ content: TWICE_THE_TEXT })
      await expect(page.locator('.fs-shell')).toHaveCSS('font-size', '28px')
    }

    await expectOneRow(page)
    const opener = page.locator('.fs-more__open')
    const at = await stableBox(opener)
    expect(at.x > width / 2).toBe(dir === 'ltr')

    await opener.click()
    const drawer = drawerOf(page)
    const box = await stableBox(drawer)
    if (dir === 'rtl') expect(box.x).toBe(0)
    else expect(box.x + box.width).toBe(width)
    expect(await drawer.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
    const last = drawer.getByRole('button', { name: 'Fixed size', exact: true })
    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport({ ratio: 1 })
  })
}

test('growing past 960 pixels closes the drawer for good and keeps focus in the designer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 })
  await previewForm(page, 'html', steppedForm())
  await more(page).press('Enter')
  await expect(drawerOf(page)).toBeVisible()

  await page.setViewportSize({ width: 1200, height: 900 })
  await expect(page.getByRole('button', { name: 'JSON', exact: true })).toBeVisible()
  await expect(page.locator('.fs-shell')).toBeFocused()

  // Shrinking takes the toolbar, and the button in it that has focus.
  const json = page.getByRole('button', { name: 'JSON', exact: true })
  await json.focus()
  // As when the window loses focus, which leaves the button active.
  await json.dispatchEvent('focusout')
  await page.setViewportSize({ width: 800, height: 900 })
  await expect(more(page)).toBeVisible()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(page.locator('.fs-shell')).toBeFocused()
})

test('a width change leaves focus where it is on the host page and on a control that stays', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 })
  await previewForm(page, 'html', steppedForm())
  const edit = page.getByRole('button', { name: 'Back to editing' })
  await edit.focus()
  await page.setViewportSize({ width: 800, height: 900 })
  await expect(more(page)).toBeVisible()
  await expect(edit).toBeFocused()

  const host = page.getByRole('button', { name: /^Examples/ })
  await more(page).focus()
  await host.focus()
  await page.setViewportSize({ width: 1200, height: 900 })
  await expect(more(page)).toHaveCount(0)
  await expect(host).toBeFocused()
})

test('editing on a phone keeps its toolbar', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await previewForm(page, 'html', steppedForm())
  // By key: a click gives a button no focus in WebKit.
  await page.getByRole('button', { name: 'Back to editing' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeFocused()
  await expect(page.locator('.fs-toolbar')).toBeVisible()
  await expect(more(page)).toHaveCount(0)
})
