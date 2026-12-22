import axe from 'axe-core'
import type { Page } from '@playwright/test'
import { expect, showWhole, test, transitionsEnd } from './harness.js'

const OPTIONAL_TEXT = [
  'Card title',
  'Card subtitle',
  ...['info', 'success', 'warning', 'error'].map((severity) => severity + ' Alert title'),
]

for (const kit of ['html', 'mui']) {
  for (const theme of ['light', 'dark'] as const) {
    test(`A11Y-FORM-25: ${kit} ${theme} runtime catalogue has accessible names, descriptions, and browser markup`, async ({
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
      const picks = form.getByRole('checkbox', { name: 'Repeated pick' })
      const remove = (item: number): ReturnType<typeof form.getByRole> =>
        form.getByRole('button', { name: `Remove Repeater question item ${String(item)}` })
      for (const next of [picks.nth(0), remove(1), answers.nth(1), picks.nth(1), remove(2)]) {
        await page.keyboard.press('Tab')
        await expect(next).toBeFocused()
      }
      await expect(answers.nth(0)).toHaveAccessibleDescription('Instructions for this row')
      await expect(answers.nth(1)).toHaveAccessibleDescription('Instructions for this row')
      await expect(form.getByRole('radiogroup', { name: 'RadioGroup question' })).toBeVisible()
      await expect(form.getByRole('radio', { name: 'First item' })).toBeVisible()
      await expect(form.getByRole('group', { name: 'Step 1', exact: true })).toBeVisible()
      await expect(form.getByRole('img', { name: 'Example illustration' })).toBeVisible()
      await expect(form.getByRole('navigation', { name: 'Breadcrumbs question' })).toBeVisible()
      // A placeholder alone would satisfy axe's label rule, so the label is checked by name.
      for (const type of ['TextField', 'TextArea'])
        await expect(form.getByPlaceholder(type + ' placeholder')).toHaveAccessibleName(
          type + ' question',
        )
      for (const text of OPTIONAL_TEXT)
        await expect(form.getByText(text, { exact: true })).toBeVisible()
      await showWhole(form)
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

  for (const { theme, density } of [
    { theme: 'light', density: 'comfortable' },
    { theme: 'dark', density: 'comfortable' },
    { theme: 'light', density: 'compact' },
    { theme: 'dark', density: 'compact' },
  ] as const) {
    test(`A11Y-VIS-12, A11Y-FORM-25, CAT-LAY-18: ${kit} ${theme} runtime catalogue draws a focus indicator at 3:1 against the unfocused form on every control Tab reaches, in reading order, at ${density} density`, async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ colorScheme: theme })
      await page.addInitScript((kit) => {
        localStorage.setItem('willowforms.playground.kit', kit)
      }, kit)
      await page.goto('/?example=catalogue')
      if (density === 'compact') {
        await page.getByRole('tab', { name: 'Settings', exact: true }).click()
        await page.getByRole('combobox', { name: 'Form density' }).selectOption(density)
      }
      await page.getByRole('button', { name: 'Preview', exact: true }).click()
      const form = page.locator('[data-fs-key="root"]')
      await form.getByRole('button', { name: 'Add Repeater question' }).click()
      await form.getByRole('button', { name: 'Add Repeater question' }).click()
      await expect(form.getByRole('textbox', { name: 'Repeated answer' })).toHaveCount(2)
      // MUI floats an empty field's label on focus, a change that would pass for an indicator.
      const typed = form.getByRole('textbox').and(form.locator(':not([type="date"])'))
      for (const field of await typed.all()) await field.fill('Answer')
      for (const field of await form.getByRole('spinbutton').all()) await field.fill('1')
      const select = form.getByRole('combobox', { name: 'Select question' })
      if (kit === 'html') await select.selectOption('first')
      else {
        await select.click()
        await page.getByRole('option', { name: 'First option', exact: true }).click()
      }
      // Tab selects a filled field's text, and the browser's highlight is no indicator of the kit's.
      await page.addStyleTag({ content: '::selection { color: inherit; background: transparent }' })
      await showWhole(form)
      // Leaves nothing focused for the baseline.
      await page.getByRole('button', { name: 'Back to editing' }).focus()
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      })
      await page.mouse.move(0, 0)
      await transitionsEnd(page)

      const area = await formArea(page)
      const unfocused = await page.screenshot({ clip: area, animations: 'disabled' })
      // A blank page, so the comparison runs under no content security policy of the playground's.
      const scratch = await page.context().newPage()
      await scratch.evaluate(loadBaseline, unfocused.toString('base64'))

      // Above the form: with nothing focused, Firefox starts from the field last filled in.
      await page.getByRole('button', { name: 'Back to editing' }).focus()
      const stops: FocusStop[] = []
      const faint: string[] = []
      for (let presses = 0; presses < 300; presses++) {
        await page.keyboard.press('Tab')
        const stop = await page.evaluate(focusStop)
        if (!stop) {
          if (stops.length > 0) break
          continue
        }
        // A date input moves between its own fields without moving focus.
        const last = stops.at(-1)
        if (last && stop.name === last.name && stop.x === last.x && stop.y === last.y) continue
        stops.push(stop)
        await transitionsEnd(page)
        expect(await formArea(page), 'focusing ' + stop.name + ' moved the form').toEqual(area)
        const clip = around(stop, area)
        let changed = 0
        // MUI starts its focus ripple from an effect, which can run after the first screenshot.
        for (let attempt = 0; attempt < 10 && changed < stop.perimeter; attempt++) {
          if (attempt > 0) await page.evaluate(() => new Promise((done) => setTimeout(done, 100)))
          await transitionsEnd(page)
          const focused = await page.screenshot({ clip, animations: 'disabled' })
          changed = await scratch.evaluate(countContrasting, {
            png: focused.toString('base64'),
            x: clip.x - area.x,
            y: clip.y - area.y,
          })
        }
        if (changed < stop.perimeter) faint.push(`${stop.name}: ${changed} of ${stop.perimeter}`)
      }
      await scratch.close()

      const names = stops.map(({ name }) => name)
      const backwards = stops.slice(1).flatMap((stop, at) => {
        const before = stops[at]!
        const below = stop.y >= before.y + before.height
        const beside = stop.y + stop.height > before.y && stop.x > before.x
        return below || beside ? [] : [before.name + ' then ' + stop.name]
      })
      expect(backwards, 'Tab went against the reading order').toEqual([])
      for (const control of [
        'TextField question',
        'Checkbox question',
        'Remove Repeater question item 1',
        'Switch question',
        'First item',
        'Next',
      ])
        expect(
          names.some((name) => name.includes(control)),
          'Tab never reached ' + control,
        ).toBe(true)
      // Safari leaves links out of Tab unless a person turns them on, and so can WebKit here.
      const links = browserName !== 'webkit' || names.some((name) => name.startsWith('a '))
      await form.evaluate((root, links) => {
        const controls = root.querySelectorAll<HTMLElement>(
          (links ? 'a[href], ' : '') + 'button, input, select, textarea',
        )
        const enabled = [...controls].filter(
          (each) => !each.matches(':disabled') && each.tabIndex >= 0,
        )
        enabled.at(-1)?.focus()
      }, links)
      const last = await page.evaluate(focusStop)
      expect(names.at(-1), 'Tab stopped before the last control').toBe(last?.name)
      expect(faint).toEqual([])
    })
  }
}

interface FocusStop {
  name: string
  x: number
  y: number
  width: number
  height: number
  /** A one-pixel ring round the control, and never less than round a 24px target. */
  perimeter: number
}

type Area = { x: number; y: number; width: number; height: number }

/** The form, with room round its edges for an indicator drawn outside a control. */
async function formArea(page: Page): Promise<Area> {
  const box = await page.locator('[data-fs-key="root"]').boundingBox()
  if (!box) throw new Error('The form has no box.')
  const x = Math.max(0, Math.floor(box.x) - PAD)
  const y = Math.max(0, Math.floor(box.y) - PAD)
  return {
    x,
    y,
    width: Math.ceil(box.x + box.width) + PAD - x,
    height: Math.ceil(box.y + box.height) + PAD - y,
  }
}

// MUI draws a multiline field's outline 16.5px from its textarea.
const PAD = 24

function around(stop: FocusStop, area: Area): Area {
  const x = Math.max(area.x, Math.floor(stop.x) - PAD)
  const y = Math.max(area.y, Math.floor(stop.y) - PAD)
  return {
    x,
    y,
    width: Math.min(area.x + area.width, Math.ceil(stop.x + stop.width) + PAD) - x,
    height: Math.min(area.y + area.height, Math.ceil(stop.y + stop.height) + PAD) - y,
  }
}

function focusStop(): FocusStop | null {
  const active = document.activeElement
  if (!(active instanceof HTMLElement)) return null
  if (!document.querySelector('[data-fs-key="root"]')?.contains(active)) return null
  // What shows of the control: MUI's switch input is three times as wide as the switch round it.
  let { left, top, right, bottom } = active.getBoundingClientRect()
  for (let parent = active.parentElement; parent; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflow === 'visible') continue
    const clip = parent.getBoundingClientRect()
    left = Math.max(left, clip.left)
    top = Math.max(top, clip.top)
    right = Math.min(right, clip.right)
    bottom = Math.min(bottom, clip.bottom)
  }
  const box = { x: left, y: top, width: right - left, height: bottom - top }
  const labelledBy = active
    .getAttribute('aria-labelledby')
    ?.split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
  const label =
    active.getAttribute('aria-label') ??
    labelledBy ??
    (active.id
      ? document.querySelector(`label[for="${CSS.escape(active.id)}"]`)?.textContent
      : null) ??
    active.closest('label')?.textContent ??
    active.textContent
  return {
    name: `${active.tagName.toLowerCase()} "${(label ?? '').trim().slice(0, 60)}"`,
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    perimeter: 2 * (Math.max(24, box.width) + Math.max(24, box.height)),
  }
}

type Scratch = typeof window & {
  baseline?: ImageData
  decode?: (png: string) => Promise<ImageData>
}

// These two run in the blank page, which receives only their source, so neither calls out.
async function loadBaseline(png: string): Promise<void> {
  const decode = async (data: string): Promise<ImageData> => {
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0))
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    // Not an `OffscreenCanvas`, which Playwright's WebKit lacks.
    const canvas = Object.assign(document.createElement('canvas'), {
      width: bitmap.width,
      height: bitmap.height,
    })
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No 2D canvas.')
    context.drawImage(bitmap, 0, 0)
    return context.getImageData(0, 0, bitmap.width, bitmap.height)
  }
  const scratch = window as Scratch
  scratch.decode = decode
  scratch.baseline = await decode(png)
}

/** Pixels at 3:1 or more against the same pixel of the unfocused form, as WCAG 2.4.13 compares them. */
async function countContrasting({
  png,
  x,
  y,
}: {
  png: string
  x: number
  y: number
}): Promise<number> {
  const { baseline, decode } = window as Scratch
  if (!baseline || !decode) throw new Error('No unfocused screenshot was loaded.')
  const focused = await decode(png)
  const linear = (value: number): number => {
    const channel = value / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }
  const luminance = (data: Uint8ClampedArray, at: number): number =>
    0.2126 * linear(data[at] ?? 0) +
    0.7152 * linear(data[at + 1] ?? 0) +
    0.0722 * linear(data[at + 2] ?? 0)
  let contrasting = 0
  for (let row = 0; row < focused.height; row++) {
    for (let column = 0; column < focused.width; column++) {
      const now = luminance(focused.data, (row * focused.width + column) * 4)
      const before = luminance(baseline.data, ((row + y) * baseline.width + column + x) * 4)
      if ((Math.max(now, before) + 0.05) / (Math.min(now, before) + 0.05) >= 3) contrasting++
    }
  }
  return contrasting
}
