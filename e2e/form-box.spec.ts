// What a box paints over, and how far it scrolls, are the browser's to say.

import type { Page } from '@playwright/test'

import { prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'

import { STORAGE_KEY, expect, formOf, previewForm, stableBox, test } from './harness.js'

const box = (key: string, css: string, children: ComponentNode[] = []): ComponentNode => ({
  key,
  type: 'Box',
  props: { padding: prop(4) },
  children,
  css: { any: css },
})

const field = (key: string): ComponentNode => ({
  key,
  type: 'TextField',
  props: { label: prop(key) },
  schema: { type: 'string', validations: [] },
})

/** The nearest component drawn at a point, or null where only the host is. */
const componentAt = (page: Page, x: number, y: number): Promise<string | null> =>
  page.evaluate(
    ([left, top]) =>
      document
        .elementFromPoint(left as number, top as number)
        ?.closest('[data-fs-key]')
        ?.getAttribute('data-fs-key') ?? null,
    [x, y],
  )

const REACHING = {
  'a fixed position': 'position: fixed; inset: 0; z-index: 9999',
  'an absolute position': 'position: absolute; inset: -500px; z-index: 9999',
  'a relative offset': 'position: relative; top: -300px; height: 600px; z-index: 9999',
  'a negative margin': 'position: relative; margin-top: -300px; height: 600px',
  'a transform': 'height: 40px; transform: scale(20)',
}

for (const [what, css] of Object.entries(REACHING)) {
  test(`SEC-DOCS-13: a component with ${what} stays inside its form`, async ({ page }) => {
    await previewForm(page, 'html', formOf(field('first'), box('reaching', css)))
    const root = await stableBox(page.locator('[data-fs-key="root"]'))
    const middle = root.x + root.width / 2

    // The control: the styling applies, and covers the form's own top edge.
    expect(await componentAt(page, middle, root.y + 4)).toBe('reaching')
    expect(await componentAt(page, middle, root.y - 6)).toBeNull()
  })
}

for (const kit of ['html', 'mui']) {
  test(`${kit}: content wider than a styled form can be scrolled to and used`, async ({ page }) => {
    const far = { ...field('far'), css: { any: 'margin-left: 2600px' } }
    const wide = box('wide', 'width: 3000px', [far])
    await previewForm(page, kit, formOf(wide))

    const input = page.locator('[data-fs-key="far"] input')
    await expect(input).not.toBeInViewport()
    await input.click()
    await page.keyboard.type('Ada')
    await expect(input).toHaveValue('Ada')
    await expect(input).toBeInViewport()
  })
}

test('wide content in a right-to-left form can be scrolled to on a left-to-right page', async ({
  page,
}) => {
  const far = { ...field('far'), css: { any: 'margin-right: 2600px' } }
  const document = formOf(box('wide', 'width: 3000px', [far]))
  document.languages = [{ code: 'ar', name: 'Arabic', bidi: 'rtl' }]
  document.defaultLanguage = 'ar'
  await previewForm(page, 'html', document)

  const input = page.locator('[data-fs-key="far"] input')
  await expect(input).not.toBeInViewport()
  await input.click()
  await expect(input).toBeInViewport()
})

/** The box a styled form scrolls in. */
const SCROLLER = '[data-fs-contained] > *'

async function laidOut(page: Page, host: string): Promise<void> {
  await page.locator('[data-fs-form]').evaluate((form, css) => {
    if (!form.parentElement) throw new Error('the form has no host')
    form.parentElement.style.cssText = css
  }, host)
}

const tallForm = (): ReturnType<typeof formOf> =>
  formOf(
    box(
      'styled',
      'color: rgb(1, 2, 3)',
      Array.from({ length: 8 }, (_, i) => field('field' + String(i))),
    ),
  )

test('a styled form keeps its height in a flex column too short for it', async ({ page }) => {
  await previewForm(page, 'html', tallForm())
  const form = page.locator('[data-fs-form]')
  const { height } = await stableBox(form)
  expect(height).toBeGreaterThan(300)

  await laidOut(page, 'display: flex; flex-direction: column; height: 100px; overflow: auto')
  expect((await stableBox(form)).height).toBeCloseTo(height, 0)
  expect((await stableBox(page.locator(SCROLLER))).height).toBeCloseTo(height, 0)
})

for (const property of ['height', 'max-height']) {
  test(`a styled form with a ${property} from the host does not cover what follows it`, async ({
    page,
  }) => {
    await previewForm(page, 'html', tallForm())
    await page.addStyleTag({ content: `[data-fs-form] { ${property}: 200px; min-height: 0 }` })
    await page.locator('[data-fs-form]').evaluate((form) => {
      const next = document.createElement('p')
      next.id = 'next'
      next.textContent = 'What follows the form'
      form.after(next)
    })

    const drawn = await stableBox(page.locator(SCROLLER))
    const next = await stableBox(page.locator('#next'))
    expect(drawn.height).toBe(200)
    expect(next.y).toBeGreaterThanOrEqual(drawn.y + drawn.height - 0.5)
  })
}

test("the host's own rules win on a styled form's outer element", async ({ page }) => {
  await previewForm(page, 'html', tallForm())
  const form = page.locator('[data-fs-form]')
  // Before the form's own stylesheet, where a rule of the same weight would lose to it.
  const hostRule = (css: string): Promise<void> =>
    page.evaluate((text) => {
      const style = document.createElement('style')
      style.textContent = '[data-fs-form] {' + text + '}'
      document.head.prepend(style)
    }, css)

  await expect(form).toBeVisible()
  await hostRule('min-width: 320px')
  expect(await form.evaluate((element) => getComputedStyle(element).minWidth)).toBe('320px')
  await hostRule('display: none')
  await expect(form).toBeHidden()
})

test('a styled form narrows in a flex row, and fills one taller than it', async ({ page }) => {
  await previewForm(page, 'html', formOf(box('wide', 'width: 3000px')))
  const scroller = page.locator(SCROLLER)
  await laidOut(page, 'display: flex; width: 400px; height: 700px')

  expect(await stableBox(scroller)).toMatchObject({ width: 400, height: 700 })
  expect(await scroller.evaluate((element) => element.scrollWidth)).toBeGreaterThan(2900)
})

test('a styled form is the size of an unstyled one in an ordinary block', async ({ page }) => {
  const size = async (css?: string): Promise<{ width: number; height: number }> => {
    const named = field('first')
    await previewForm(
      page,
      'html',
      formOf(css === undefined ? named : { ...named, css: { any: css } }),
    )
    await laidOut(page, 'width: 400px')
    await expect(page.locator('[data-fs-contained]')).toHaveCount(css === undefined ? 0 : 1)
    const { width, height } = await stableBox(page.locator('[data-fs-form]'))
    return { width, height }
  }
  const unstyled = await size()
  expect(unstyled.width).toBe(400)
  expect(await size('color: rgb(1, 2, 3)')).toEqual(unstyled)
})

test("a styled form's scrollbar on the canvas is the browser's, not the designer's", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'WebKit has no scrollbar-color, the property that inherits.')
  await page.addInitScript(({ key, text }) => localStorage.setItem(key, text), {
    key: STORAGE_KEY,
    text: JSON.stringify(formOf(box('styled', 'color: rgb(1, 2, 3)'))),
  })
  await page.goto('/')
  const color = (selector: string): Promise<string> =>
    page.locator(selector).evaluate((element) => getComputedStyle(element).scrollbarColor)
  expect(await color('.fs-canvas__surface')).toMatch(/^rgb.* rgba\(0, 0, 0, 0\)$/)
  expect(await color('.fs-canvas__surface ' + SCROLLER)).toBe('auto')
})

test('a list opened in a short styled form is drawn over the page below it', async ({ page }) => {
  const list: ComponentNode = {
    key: 'list',
    type: 'Select',
    props: {
      label: prop('List'),
      options: prop(Array.from({ length: 8 }, (_, i) => ({ label: `Row ${i}`, value: `r${i}` }))),
    },
    schema: { type: 'string', validations: [] },
  }
  await previewForm(page, 'mui', formOf(box('styled', 'color: rgb(1, 2, 3)', [list])))

  await page.locator('[data-fs-key="list"]').getByRole('combobox').click()
  const last = page.getByRole('option', { name: 'Row 7' })
  const form = await stableBox(page.locator('[data-fs-key="root"]'))
  expect((await stableBox(last)).y).toBeGreaterThan(form.y + form.height)
  await last.click()
  await expect(page.getByRole('combobox', { name: 'List' })).toHaveText('Row 7')
})

for (const kit of ['html', 'mui']) {
  test(`${kit}: a focus ring at a styled form's edge is not cut off`, async ({ page }) => {
    await previewForm(page, kit, formOf(field('first'), box('styled', 'color: rgb(1, 2, 3)')))
    const input = page.locator('[data-fs-key="first"] input')
    await input.focus()

    const room = await input.evaluate((element, scroller) => {
      const form = element.closest(scroller)?.getBoundingClientRect()
      if (!form) throw new Error('the form has no box')
      const own = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        ring: (parseFloat(style.outlineWidth) || 0) + (parseFloat(style.outlineOffset) || 0),
        left: own.left - form.left,
        right: form.right - own.right,
      }
    }, SCROLLER)
    expect(room.left).toBeGreaterThan(Math.max(room.ring, 4))
    expect(room.right).toBeGreaterThan(Math.max(room.ring, 4))
  })
}

test('the selection frame follows a component that a styled form scrolls to', async ({ page }) => {
  const wide = box('wide', 'width: 3000px; display: flex; justify-content: flex-end', [
    field('far'),
  ])
  await page.addInitScript(({ key, text }) => localStorage.setItem(key, text), {
    key: STORAGE_KEY,
    text: JSON.stringify(formOf(wide)),
  })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Tree' }).click()
  await page.locator('[data-fs-tree-row="far"]').click()

  const far = page.locator('[data-fs-key="far"]')
  const frame = page.locator('.fs-selection--active')
  const apart = async (): Promise<number> => {
    const [own, drawn] = [await far.boundingBox(), await frame.boundingBox()]
    return own && drawn ? Math.abs(own.x - drawn.x) : Infinity
  }
  await expect(far).toBeInViewport()
  await expect.poll(apart).toBeLessThan(2)

  const before = (await far.boundingBox())?.x ?? 0
  await page.locator(SCROLLER).evaluate((scroller) => {
    scroller.scrollLeft -= 60
  })
  await expect.poll(async () => (await far.boundingBox())?.x).toBeCloseTo(before + 60, 0)
  await expect.poll(apart).toBeLessThan(2)
})
