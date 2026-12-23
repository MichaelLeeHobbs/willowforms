import axe from 'axe-core'
import { expect, test as base } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import type {
  ComponentNode,
  FieldSchema,
  FormDocument,
  Language,
} from '../packages/core/src/index.js'

/** Room for a whole example form, so that a drop near its end is inside the window. */
export const TALL = { width: 1280, height: 1400 }

export const STORAGE_KEY = 'willowforms.playground.document'

/** A 1x1 PNG. */
export const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64',
)

export interface Designer {
  page: Page
  /** A row in the structure tree. */
  row: (key: string) => Locator
  /** A component as the kit actually rendered it on the canvas. */
  node: (key: string) => Locator
  /*
   * The next three read what the playground has saved, which it does from an effect after the
   * gesture. Poll them: one read straight after a gesture can see the document from before it.
   */
  rootChildren: () => Promise<string[]>
  /** The keys inside one of the root's children, or none when the root has no such child. */
  childrenOf: (key: string) => Promise<string[]>
  /** The whole document. */
  document: () => Promise<FormDocumentShape>
  select: (key: string) => Promise<void>
  openTab: (
    name: 'Components' | 'Tree' | 'Settings' | 'Properties' | 'Style' | 'Rules' | 'Actions',
  ) => Promise<void>
  undo: () => Promise<void>
}

/** Only the parts these tests read. */
interface FormDocumentShape {
  name: string
  languages: Language[]
  defaultLanguage: string
  translations: Record<string, Record<string, string>>
  root: { key: string; type: string; children?: NodeShape[] }
}

interface NodeShape {
  key: string
  dataKey?: string
  type: string
  props: Record<string, { kind: string; value?: unknown; key?: string; expression?: string }>
  children?: NodeShape[]
  schema?: { type: string; validations: { key: string }[] }
}

export const test = base.extend<{ designer: Designer }>({
  designer: async ({ page }, use) => {
    await page.addInitScript((key: string) => {
      window.localStorage.removeItem(key)
    }, STORAGE_KEY)

    await page.goto('/')
    // The shell is the signal that React has mounted and the kit has rendered.
    await expect(page.locator('.fs-shell')).toBeVisible()
    await expect(page.locator('[data-fs-key="root"]')).toBeVisible()

    // Tests start on the Tree tab; those that need the palette open Components themselves.
    await page.getByRole('tab', { name: 'Tree' }).click()
    await expect(page.locator('[data-fs-tree-row="root"]')).toBeVisible()

    const saved = (): Promise<string | null> =>
      page.evaluate((key: string) => window.localStorage.getItem(key), STORAGE_KEY)

    const designer: Designer = {
      page,
      row: (key) => page.locator(`[data-fs-tree-row="${key}"]`),
      // `.first()`: a repeater draws its subtree once per row, so a key can match many elements.
      node: (key) => page.locator(`[data-fs-key="${key}"]`).first(),

      // Throws, so `toEqual(before)` cannot pass for a designer that saved nothing.
      document: async () => {
        const raw = await saved()
        if (!raw) throw new Error('The playground has not persisted a document yet.')
        return JSON.parse(raw) as FormDocumentShape
      },

      rootChildren: async () => {
        const { root } = await designer.document()
        return (root.children ?? []).map((child) => child.key)
      },

      childrenOf: async (key) => {
        const { root } = await designer.document()
        const parent = root.children?.find((child) => child.key === key)
        return (parent?.children ?? []).map((child) => child.key)
      },

      select: async (key) => {
        await designer.row(key).click()
        await expect(designer.row(key)).toHaveAttribute('aria-selected', 'true')
      },

      openTab: async (name) => {
        const tab = page.getByRole('tab', { name })
        await tab.click()
        await expect(tab).toHaveAttribute('aria-selected', 'true')
        const panel = await tab.getAttribute('aria-controls')
        await expect(page.locator(`[role="tabpanel"][id="${panel ?? ''}"]`)).toBeVisible()
      },

      undo: async () => {
        const before = await saved()
        await page.getByRole('button', { name: 'Undo' }).click()
        await expect.poll(saved).not.toBe(before)
      },
    }

    await use(designer)
  },
})

export function formOf(...children: ComponentNode[]): FormDocument {
  const document = createDocument('Test form', 'test-form')
  document.root.children = children
  return document
}

const ANSWERS: Record<string, FieldSchema['type']> = {
  TextField: 'string',
  TextArea: 'string',
  NumberField: 'number',
  DatePicker: 'date',
  Select: 'string',
  RadioGroup: 'string',
  Checkbox: 'boolean',
  Switch: 'boolean',
  Repeater: 'array',
}

/** One required field of every type with helper text, keyed by its type. */
export const requiredFields = (): ComponentNode[] =>
  Object.entries(ANSWERS).map(([type, answer]) => ({
    key: type,
    type,
    props: {
      label: prop(type + ' question'),
      helperText: prop('Hint for ' + type),
      ...(type === 'RadioGroup' ? { options: prop(['One', 'Two']) } : {}),
    },
    schema: { type: answer, validations: [{ key: 'required' }] },
  }))

/** Puts a document in the open designer, through its JSON dialog. */
export async function applyDocument(page: Page, document: FormDocument): Promise<void> {
  await page.getByRole('button', { name: 'JSON', exact: true }).click()
  await page.getByRole('textbox', { name: 'Form document JSON' }).fill(JSON.stringify(document))
  await page.getByRole('button', { name: 'Apply', exact: true }).click()
}

/** A form of `count` text fields, `field0` first, for a canvas or a tree that has to scroll. */
export function longForm(count: number): FormDocument {
  return formOf(
    ...Array.from({ length: count }, (_, index) => ({
      key: `field${index}`,
      type: 'TextField',
      props: { label: prop(`Field ${index}`) },
    })),
  )
}

/** Opens a document in the designer's Preview, drawn by one of the two kits. */
export async function previewForm(page: Page, kit: string, document: FormDocument): Promise<void> {
  await openForm(page, kit, document)
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
}

/** Opens a document in the designer, drawn by one of the two kits. */
export async function openForm(page: Page, kit: string, document: FormDocument): Promise<void> {
  await page.addInitScript(
    ({ key, text, kitId }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', kitId)
    },
    { key: STORAGE_KEY, text: JSON.stringify(document), kitId: kit },
  )
  await page.goto('/')
}

/**
 * `boundingBox()` does not wait for an element to stop moving, so this waits for two equal
 * readings across frames. It does not scroll; callers finish scrolling before measuring.
 */
export async function stableBox(
  target: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  let previous = await target.boundingBox()
  for (let attempt = 0; attempt < 20; attempt++) {
    await target
      .page()
      .evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
    const current = await target.boundingBox()
    if (
      previous &&
      current &&
      previous.x === current.x &&
      previous.y === current.y &&
      previous.width === current.width &&
      previous.height === current.height
    ) {
      return current
    }
    previous = current
  }

  throw new Error(
    previous
      ? 'An element never stopped moving, so it cannot be dragged reliably.'
      : // `boundingBox()` is null only for no box at all, never for an element off screen.
        'That element has no box at all, so it was never rendered.',
  )
}

/**
 * Waits out CSS transitions and Material UI's click ripples. A kit fades colours when the theme or
 * the focus changes, and a contrast audit reads whatever is on screen when it runs. A click ripple
 * that has faded stays in the page until a timer removes it, and axe takes it to cover the text
 * there. A focus ripple can stay for good, and covers only its own small button.
 */
export async function transitionsEnd(page: Page): Promise<void> {
  await expect(
    page.locator('.MuiTouchRipple-ripple:not(.MuiTouchRipple-ripplePulsate)'),
  ).toHaveCount(0)
  await page.evaluate(async () => {
    // WebKit starts the transitions of a change made just now in its next frame.
    for (let frame = 0; frame < 2; frame += 1) await new Promise(requestAnimationFrame)
    const running = (): Animation[] =>
      document
        .getAnimations()
        .filter((each) => each instanceof CSSTransition && each.playState === 'running')
    // Until none is left: a child that inherits a fading colour starts a transition of its own.
    for (let batch = running(); batch.length > 0; batch = running()) {
      await Promise.allSettled(batch.map((each) => each.finished))
    }
  })
}

/**
 * Makes the window tall enough that nothing in or round `target` scrolls or clips it. axe's
 * colour-contrast rule skips text outside an `overflow` box (the designer shell, a panel, a
 * dialog), so an audit of a long form or panel otherwise measures only what is scrolled into view.
 */
export async function showWhole(target: Locator): Promise<void> {
  const clipped = (): Promise<{ most: number; where: string }> =>
    target.evaluateAll((elements) => {
      if (elements.length === 0) throw new Error('Nothing to show: the target matches no element.')
      const found = { most: 0, where: '' }
      const measure = (at: Element, overflow: readonly string[]): void => {
        if (!overflow.includes(getComputedStyle(at).overflowY)) return
        const more = at.scrollHeight - at.clientHeight
        if (more <= found.most) return
        found.most = more
        found.where = at.outerHTML.slice(0, 120)
      }
      for (const element of elements) {
        for (let at: Element | null = element; at; at = at.parentElement)
          measure(at, ['hidden', 'clip', 'auto', 'scroll'])
        // Inside, only a scroller: kits clip small boxes on purpose, and a text box scrolls its value.
        for (const inner of element.querySelectorAll(':not(textarea)'))
          measure(inner, ['auto', 'scroll'])
      }
      return found
    })
  const page = target.page()
  // A taller window can let a flexible box grow, which can uncover a scroller above it.
  for (let attempt = 0; attempt < 4; attempt++) {
    const { most } = await clipped()
    if (most <= 0) return
    const size = page.viewportSize()
    if (!size) throw new Error('The page has no fixed viewport to enlarge.')
    await page.setViewportSize({ width: size.width, height: size.height + most })
  }
  const { most, where } = await clipped()
  if (most > 0) throw new Error(`A taller window still leaves ${most}px clipped in ${where}`)
}

interface Violation {
  id: string
  nodes: { target: string; summary: string }[]
}

const WCAG_A_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

interface Pass {
  violations: Violation[]
  unreached: string[]
}

/**
 * Runs axe over every element `target` matches, by default only its rules tagged WCAG 2.0 to 2.2
 * A and AA, and returns the violations. Every rule runs at the window's own size; colour contrast
 * then runs again with the window grown until nothing in or round the target scrolls, and the
 * window goes back. axe lists text an `overflow` box clips as neither passing nor failing, so the
 * audit fails unless that contrast run reached the lowest text in each element with text. A
 * scroller whose height is capped, so that no window uncovers it, is named by `scroll`: contrast
 * then runs once per screenful of it instead.
 */
export async function audit(
  target: Locator,
  { rules = 'wcag', scroll }: { rules?: 'wcag' | 'all'; scroll?: string } = {},
): Promise<Violation[]> {
  const page = target.page()
  if (!(await page.evaluate(() => 'axe' in window))) await page.evaluate(axe.source)
  const all = await target.evaluateAll(runAxe, {
    runOnly: rules === 'wcag' ? { type: 'tag' as const, values: WCAG_A_AA } : null,
    scroll: null,
  })
  const size = page.viewportSize()
  if (!scroll) await showWhole(target)
  const contrast = await target.evaluateAll(runAxe, {
    runOnly: { type: 'rule' as const, values: ['color-contrast'] },
    scroll: scroll ?? null,
  })
  if (size) await page.setViewportSize(size)
  expect(contrast.unreached, 'axe measured the contrast of none of this text').toEqual([])
  const merged = new Map<string, Violation>()
  for (const { id, nodes } of [...all.violations, ...contrast.violations]) {
    const entry = merged.get(id) ?? { id, nodes: [] }
    for (const node of nodes)
      if (!entry.nodes.some(({ target }) => target === node.target)) entry.nodes.push(node)
    merged.set(id, entry)
  }
  return [...merged.values()]
}

// Runs in the page, which receives only its source, so it calls out to nothing.
async function runAxe(
  elements: Element[],
  {
    runOnly,
    scroll,
  }: { runOnly: { type: 'tag' | 'rule'; values: string[] } | null; scroll: string | null },
): Promise<Pass> {
  if (elements.length === 0) throw new Error('Nothing to audit: the target matches no element.')
  const runner = (window as typeof window & { axe: typeof axe }).axe
  const options = runOnly ? { elementRef: true, runOnly } : { elementRef: true }
  const found = new Map<string, Violation>()
  const reached = new Set<Element | undefined>()
  // An unmeasured node counts only where axe cannot see what a person does: MUI's dark Paper has
  // a transparent gradient, and MUI's Select lays an invisible native input over its value.
  const unmeasurable = (node: axe.NodeResult): boolean =>
    node.any.some(({ data }) => {
      const key = (data as { messageKey?: unknown } | null)?.messageKey
      if (key === 'bgGradient') return true
      return (
        key === 'bgOverlap' &&
        node.any.every(({ relatedNodes }) =>
          (relatedNodes ?? []).every(
            ({ element }) => !element || getComputedStyle(element).opacity === '0',
          ),
        )
      )
    })
  const pass = async (): Promise<void> => {
    const result = await runner.run({ include: elements }, options)
    for (const { id, nodes } of result.violations) {
      const entry = found.get(id) ?? { id, nodes: [] }
      for (const { target, failureSummary } of nodes)
        entry.nodes.push({ target: target.join(' '), summary: failureSummary ?? '' })
      found.set(id, entry)
    }
    const contrast = (results: axe.Result[]): axe.NodeResult[] =>
      results.flatMap(({ id, nodes }) => (id === 'color-contrast' ? nodes : []))
    const measured = [
      ...contrast(result.passes),
      ...contrast(result.violations),
      ...contrast(result.incomplete).filter(unmeasurable),
    ]
    for (const { element } of measured) reached.add(element)
  }

  // axe does not model the top layer, so it reads the chrome behind a modal dialog as covering
  // all of the dialog's text. A z-index moves nothing on screen there, and puts it on top for axe.
  const raise = document.createElement('style')
  raise.textContent = 'dialog:modal { z-index: 2147483647 }'
  document.head.append(raise)
  const scroller = scroll ? document.querySelector(scroll) : null
  try {
    if (scroll && !scroller) throw new Error('Nothing matches ' + scroll)
    if (!scroller) await pass()
    else {
      const start = scroller.scrollTop
      const last = scroller.scrollHeight - scroller.clientHeight
      // Screenfuls overlap, so a line cut by one edge shows whole in the next.
      const step = Math.max(1, scroller.clientHeight - 48)
      for (let top = 0; ; top = Math.min(top + step, last)) {
        scroller.scrollTop = top
        await new Promise((resolve) => requestAnimationFrame(resolve))
        await pass()
        if (top >= last) break
      }
      scroller.scrollTop = start
    }
  } finally {
    raise.remove()
  }

  const measurable = (element: Element): boolean => {
    const text = [...element.childNodes].some(
      (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
    )
    const box = element.getBoundingClientRect()
    // axe, like WCAG 1.4.3, does not hold an inactive control's text to a contrast ratio.
    return (
      text &&
      !element.closest(':disabled, [aria-disabled="true"]') &&
      // axe leaves these out, such as a required field's asterisk.
      !element.closest('[aria-hidden="true"]') &&
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      box.width > 1 &&
      box.height > 1
    )
  }
  const lowest = (root: Element): Element | undefined =>
    [root, ...root.querySelectorAll('*')]
      .filter(measurable)
      .reduce<Element | undefined>(
        (low, element) =>
          low && low.getBoundingClientRect().bottom > element.getBoundingClientRect().bottom
            ? low
            : element,
        undefined,
      )
  // A toolbar of icon buttons has no text for the contrast rule, but a target with none at all
  // would make the audit's contrast half prove nothing.
  const texts = elements.map(lowest).filter((text) => text !== undefined)
  const unreached =
    texts.length === 0
      ? ['no text to measure in ' + elements[0]?.outerHTML.slice(0, 120)]
      : texts.flatMap((text) => (reached.has(text) ? [] : [text.outerHTML.slice(0, 160)]))
  return { violations: [...found.values()], unreached }
}

/**
 * Scrolls an element into view and clear of whatever its pane keeps in front of it, such as the
 * tree's move buttons. `scrollIntoViewIfNeeded` counts an element under those as in view.
 */
export async function bringIntoView(target: Locator): Promise<void> {
  await target.evaluate((element) => element.scrollIntoView({ block: 'nearest' }))
}

/**
 * Scrolls the drag source into view before measuring: `boundingBox()` gives page coordinates
 * for an element below the fold, so the press would land outside the window. Never scroll the
 * target; that moves the source out from under the press.
 */
export async function dragFrom(
  source: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  await bringIntoView(source)
  return stableBox(source)
}

/*
 * Moves in steps: the drag controller needs a move past its threshold, and the drop zones measure
 * on the moves after it.
 */
export async function dragOver(
  page: Page,
  from: Locator,
  to: Locator,
  where: 'top' | 'middle' | 'bottom' = 'middle',
): Promise<void> {
  const start = await dragFrom(from)
  const end = await stableBox(to)

  const targetY =
    where === 'top'
      ? end.y + 3
      : where === 'bottom'
        ? end.y + end.height - 3
        : end.y + end.height / 2

  // The browser takes a point outside the window, but no person can release there and no zone
  // accepts it, so a test that expects nothing to change would prove nothing.
  const height = page.viewportSize()?.height ?? Infinity
  if (targetY < 0 || targetY >= height)
    throw new Error(`The drop at y ${targetY} is outside the window, which is ${height} tall.`)

  await page.mouse.move(start.x + Math.min(40, start.width / 2), start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(start.x + 50, start.y + start.height / 2 + 12, { steps: 4 })
  await page.mouse.move(end.x + Math.min(40, end.width / 2), targetY, { steps: 12 })
}

export async function dragOnto(
  page: Page,
  from: Locator,
  to: Locator,
  where: 'top' | 'middle' | 'bottom' = 'middle',
): Promise<void> {
  await dragOver(page, from, to, where)
  await page.mouse.up()
}

export { expect }

/** Gives the designer the whole window, as a host with no header would. */
export const fillWindow = (page: Page): Promise<unknown> =>
  page.addStyleTag({
    content:
      '.pg-app > :not(:has(.fs-shell)) { display: none !important } .fs-shell { position: fixed !important; inset: 0 }',
  })
