// @vitest-environment jsdom

/**
 * The designer in a language that does not exist: every entry of its table is a number in brackets,
 * so a Latin letter on the screen is English that no host could replace. The kit is translated the
 * same way, because its names are not the designer's.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_MESSAGES,
  MAX_TREE_DEPTH,
  createDocument,
  validateDocument,
} from '@willowforms/core'
import type {
  ComponentDef,
  ComponentNode,
  Condition,
  FormDocument,
  JsonValue,
  Kit,
  PropValue,
} from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { Designer } from '../packages/designer/src/Designer.js'
import type { DesignerProps } from '../packages/designer/src/Designer.js'
import { ENGLISH } from '../packages/designer/src/words/english.js'
import { WordingProvider } from '../packages/designer/src/words/Say.js'
import type { DesignerWording, WordKey } from '../packages/designer/src/words/words.js'
import { stubClipboard, stubClipboardWrites } from './clipboard.js'

const KEYS = Object.keys(ENGLISH) as WordKey[]

const pretendText = (key: WordKey): string => {
  const entry = ENGLISH[key]
  const english = typeof entry === 'string' ? entry : entry.other
  return ['⟦' + String(KEYS.indexOf(key)) + '⟧', ...(english.match(/\{\w+\}/g) ?? [])].join(' ')
}

const PRETEND: DesignerWording = {
  // Private use, so no browser has rules for it.
  language: 'qaa',
  words: Object.fromEntries(KEYS.map((key) => [key, pretendText(key)])),
}

/** The editors no component of the kit uses. */
const otherEditors: ComponentDef = {
  type: 'Other',
  label: 'Other',
  group: 'custom',
  defaultProps: {},
  props: [
    { name: 'icon', label: 'Icon', editor: 'icon' },
    { name: 'code', label: 'Code', editor: 'code' },
    { name: 'depends', label: 'Depends', editor: 'boolean', conditional: true },
  ],
  events: [],
}

const translated = <Value,>(value: Value): Value =>
  JSON.parse(JSON.stringify(value).replace(/"label":"[^"]*"/g, '"label":"択"')) as Value

const pretendKit: Kit = {
  ...htmlKit,
  language: 'qab',
  components: [...htmlKit.components, otherEditors].map((def, at) => ({
    ...def,
    label: '名' + String(at),
    defaultProps: translated(def.defaultProps),
    props: def.props.map((schema, index) => ({
      ...translated(schema),
      label: '性' + String(at) + '.' + String(index),
      ...(schema.hint === undefined ? {} : { hint: '注' }),
    })),
  })),
}
const propertyOf = (type: string, name: string): string =>
  pretendKit.components
    .find((def) => def.type === type)!
    .props.find((schema) => schema.name === name)!.label
const nameOfType = (type: string): string =>
  pretendKit.components.find((def) => def.type === type)!.label

/** Converted later: each part leaves this list with the pull request that translates it. */
const NOT_YET = '.fs-canvas > *, .fs-style, .fs-actions, .fs-form-settings'

const ATTRIBUTES = [
  'aria-label',
  'aria-description',
  'aria-roledescription',
  'aria-valuetext',
  'title',
  'placeholder',
  'alt',
  'label',
  'data-label',
]

/** English that stays: core's messages for a form, which the designer marks, and examples of code. */
const staysEnglish = (element: Element, text: string): boolean =>
  (Object.values(DEFAULT_MESSAGES).includes(text) && element.getAttribute('lang') === 'en') ||
  ["data.firstName + ' ' + data.lastName", 'user.role'].includes(text)

/** Everything a person sees or hears from an element, with where it stands. */
function texts(root: Element): { text: string; where: string }[] {
  const found: { text: string; where: string }[] = []
  const visit = (element: Element): void => {
    if (element.matches(NOT_YET) || element.matches('style, script')) return
    for (const name of ATTRIBUTES) {
      const text = element.getAttribute(name)
      if (text && !staysEnglish(element, text))
        found.push({ text, where: element.className + ' @' + name })
    }
    if (element instanceof HTMLInputElement && element.readOnly)
      found.push({ text: element.value, where: element.className + ' value' })
    // A text area's text is its value, which is the author's.
    if (element.matches('textarea')) return
    for (const child of element.childNodes) {
      if (child instanceof Element) visit(child)
      else if (child.textContent?.trim())
        found.push({ text: child.textContent, where: element.tagName + '.' + element.className })
    }
  }
  visit(root)
  return found
}

/** The author's own words on the screen: each component's key, and code quoted in a sentence. */
const authored = new Set<string>()
const learnKeys = (node: ComponentNode): void => {
  authored.add(node.key)
  node.children?.forEach(learnKeys)
}
/** Every name in a document's JSON, which a path to a problem and a quoted value are made of. */
const learnJson = (value: unknown): void => {
  for (const name of JSON.stringify(value).match(/[A-Za-z]\w*/g) ?? []) authored.add(name)
}
const withoutAuthored = (text: string): string =>
  text.replaceAll('\\p{L}', '').replace(/[A-Za-z]\w*/g, (name) => (authored.has(name) ? '' : name))

const seen = new Set<WordKey>()

function expectNoEnglish(root: Element): void {
  const found = texts(root)
  expect(found.length).toBeGreaterThan(0)
  const english: string[] = []
  for (const { text, where } of found) {
    for (const [, at] of text.matchAll(/⟦(\d+)⟧/g)) seen.add(KEYS[Number(at)]!)
    if (/[A-Za-z]/.test(withoutAuthored(text))) english.push(where + ': ' + text)
  }
  expect(english).toEqual([])
}

const sentence = (key: WordKey, values: Record<string, string | number> = {}): string =>
  pretendText(key).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]))

const leaf = (key: string): ComponentNode => ({
  key,
  type: 'TextField',
  props: { label: { kind: 'static', value: '電' } },
  schema: { type: 'string', validations: [] },
})

function formWith(children: ComponentNode[]): FormDocument {
  const form = createDocument('表', 'form')
  form.languages = ['一', '二'].map((name, at) => ({
    code: at === 0 ? 'ja' : 'ko',
    name,
    bidi: 'ltr' as const,
  }))
  form.defaultLanguage = 'ja'
  form.root.children = children
  return form
}

const twoFields = (): FormDocument =>
  formWith([leaf('email'), { key: 'stack', type: 'Stack', props: {}, children: [leaf('next')] }])

interface Harness {
  shell: HTMLElement
  latest: () => FormDocument
  /** What the polite region says. */
  said: () => string | undefined
  refusal: () => string | undefined
  treeRow: (key: string) => HTMLElement
}

function open(document = twoFields(), props: Partial<DesignerProps> = {}): Harness {
  cleanup()
  let latest = document
  learnKeys(document.root)
  const { container } = render(
    <WordingProvider wording={PRETEND}>
      <Designer
        initialDocument={document}
        kit={pretendKit}
        rendererKit={htmlRendererKit}
        onSave={() => undefined}
        onChange={(next) => {
          latest = next
          learnKeys(next.root)
        }}
        {...props}
      />
    </WordingProvider>,
  )
  const shell = container.querySelector<HTMLElement>('.fs-shell')!
  const visible = (selector: string): string | undefined =>
    shell.querySelector(selector)?.textContent.replaceAll(String.fromCharCode(0x200b), '')
  return {
    shell,
    latest: () => latest,
    said: () => visible('.fs-shell > [role="status"]'),
    refusal: () => visible('.fs-add-error [role="alert"]'),
    treeRow: (key) => shell.querySelector<HTMLElement>(`[data-fs-tree-row="${key}"]`)!,
  }
}

const button = (name: string): HTMLElement => screen.getByRole('button', { name })
const press = (key: WordKey, values?: Record<string, string>): void => {
  fireEvent.click(button(sentence(key, values)))
}
const openTab = (key: WordKey): void => {
  fireEvent.click(screen.getByRole('tab', { name: sentence(key) }))
}

const choose = (name: string, value: string): void => {
  fireEvent.change(screen.getAllByRole('combobox', { name })[0]!, { target: { value } })
}

afterEach(() => {
  authored.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('the designer in a language that does not exist', () => {
  it('marks the interface with the language of the words', () => {
    const { shell } = open()
    expect(shell.lang).toBe('qaa')
  })

  it('draws the toolbar, the size controls and the pane edges', () => {
    const { shell } = open()
    expectNoEnglish(shell)

    press('viewport.fixed')
    expectNoEnglish(shell)
    const paper = screen.getByLabelText(sentence('fixedSize.paper'))
    fireEvent.change(paper, { target: { value: 'custom' } })
    const width = screen.getByLabelText(sentence('fixedSize.width'))
    fireEvent.change(width, { target: { value: '3' } })
    fireEvent.blur(width)
    expect(screen.getByRole('alert').textContent).toBe(
      sentence('fixedSize.outOfRange', { min: 100, max: 10000 }),
    )
    expectNoEnglish(shell)

    const pane = sentence('pane.structure')
    press('pane.hide', { pane })
    expectNoEnglish(shell)
    press('pane.show', { pane })
  })

  it('says how wide a pane became', () => {
    const { shell, said } = open()
    press('pane.makeWider', { pane: sentence('pane.structure') })
    expect(said()).toBe(sentence('pane.resized', { pane: sentence('pane.structure'), count: 328 }))
    expectNoEnglish(shell)
  })

  it('draws the drawers of a narrow page', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly report: (entries: { contentRect: DOMRect }[]) => void) {}
        observe(): void {
          this.report([{ contentRect: new DOMRect(0, 0, 500, 500) }])
        }
        disconnect(): void {}
      },
    )
    const { shell } = open()
    press('pane.structure')
    expect(button(sentence('pane.close', { pane: sentence('pane.structure') }))).toBeTruthy()
    expectNoEnglish(shell)
  })

  it('draws the palette, finds a starting layout by its name, and says when nothing matches', () => {
    const { shell } = open()
    press('startingLayout.group')
    expectNoEnglish(shell)

    const search = screen.getByRole('searchbox')
    fireEvent.change(search, { target: { value: sentence('startingLayout.entry') } })
    expect(button(sentence('startingLayout.entry'))).toBeTruthy()
    expectNoEnglish(shell)
    fireEvent.change(search, { target: { value: '無' } })
    expect(screen.getByText(sentence('palette.noMatch', { search: '無' }))).toBeTruthy()
    expectNoEnglish(shell)
  })

  it('draws the palette of a kit with a group of its own, and of one with nothing', () => {
    const def = pretendKit.components.find(({ type }) => type === 'TextField')
    const custom = open(undefined, {
      kit: { ...pretendKit, components: [{ ...def!, group: 'custom' }] },
    })
    expectNoEnglish(custom.shell)
    const empty = open(undefined, { kit: { ...pretendKit, components: [] } })
    expect(within(empty.shell).getByText(sentence('palette.empty'))).toBeTruthy()
    expectNoEnglish(empty.shell)
  })

  it('writes the starter text of a starting layout in the language of the interface', () => {
    const { shell, latest, said } = open(formWith([]))
    press('startingLayout.group')
    for (const key of [
      'startingLayout.section',
      'startingLayout.statistics',
      'startingLayout.entry',
    ] as const) {
      press(key)
      expect(said()).toBe(sentence('component.added', { component: sentence(key) }))
      expectNoEnglish(shell)
    }

    const written = JSON.stringify(latest().root)
    const starters = KEYS.filter(
      (key) => key.startsWith('starterText.') && key !== 'starterText.choice',
    )
    for (const key of starters) {
      const text = sentence(key, { number: 3 })
      expect(written, key).toContain(JSON.stringify(text))
      seen.add(key)
    }
    expect(written).not.toMatch(/Section title|Statistic|Quantity/)
  })

  it('says what became of each edit in the structure tree', () => {
    const { shell, said, treeRow } = open()
    openTab('leftPane.tree')
    expectNoEnglish(shell)

    fireEvent.click(treeRow('email'))
    expectNoEnglish(shell)
    const component = 'email'
    const moves = [
      ['tree.moveUp', 'component.notMoved'],
      ['tree.moveDown', 'component.movedDown'],
      ['tree.moveUp', 'component.movedUp'],
      ['tree.moveDown', 'component.movedDown'],
      ['tree.moveIn', 'component.movedIn'],
      ['tree.moveOut', 'component.movedOut'],
    ] as const
    for (const [move, outcome] of moves) {
      fireEvent.click(button(sentence(move, { component })))
      expect(said(), move).toBe(sentence(outcome, { component }))
      expectNoEnglish(shell)
    }

    fireEvent.keyDown(treeRow('root'), { key: 'd', ctrlKey: true })
    expect(said()).toBe(sentence('component.rootNotDuplicated'))
    expectNoEnglish(shell)
    fireEvent.keyDown(treeRow('email'), { key: 'd', ctrlKey: true })
    expect(said()).toBe(sentence('component.duplicated', { component, copy: 'email2' }))
    expectNoEnglish(shell)
    fireEvent.click(within(treeRow('email')).getByRole('button', { hidden: true }))
    expect(said()).toBe(sentence('component.removed', { component }))
    expectNoEnglish(shell)
  })

  it('says what was selected on the canvas, and that nothing is', () => {
    const { shell, said } = open()
    fireEvent.click(shell.querySelector('.fs-canvas [data-fs-key="email"]')!)
    expect(said()).toBe(sentence('component.selected', { component: 'email' }))
    expectNoEnglish(shell)
    fireEvent.keyDown(shell, { key: 'Escape' })
    expect(said()).toBe(sentence('selection.cleared'))
    expectNoEnglish(shell)
  })
})

describe('a drag and a refusal in a language that does not exist', () => {
  /** jsdom has no layout. The tree gets rows 20 pixels high, the canvas is beside it, and the rest is away. */
  function drag(element: HTMLElement, to: { x: number; y: number }): void {
    const box = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.closest('.fs-canvas')) return new DOMRect(1000, 0, 800, 600)
        const rows = [...document.querySelectorAll('[data-fs-tree-row]')]
        const at = rows.indexOf(this)
        if (at !== -1) return new DOMRect(0, at * 20, 800, 20)
        const besideTheRows = !this.closest('.fs-panel--left') || this.matches('.fs-tree__moves')
        return new DOMRect(besideTheRows ? 2000 : 0, 0, 800, 600)
      })
    try {
      act(() => {
        fireEvent.pointerDown(element, { clientX: 10, clientY: 10, pointerId: 1, bubbles: true })
        for (const type of ['pointermove', 'pointermove', 'pointerup'])
          window.dispatchEvent(
            new PointerEvent(type, { clientX: to.x, clientY: to.y, pointerId: 1 }),
          )
      })
    } finally {
      box.mockRestore()
    }
  }

  it('says where a dropped component went', () => {
    const { shell, said } = open()
    drag(button(nameOfType('TextField')), { x: 1400, y: 300 })
    const component = nameOfType('TextField')
    expect(
      ['root', 'stack'].map((container) => sentence('component.addedTo', { component, container })),
    ).toContain(said())
    expectNoEnglish(shell)
  })

  it('says where a moved component went', () => {
    const { shell, said, treeRow } = open()
    openTab('leftPane.tree')
    // The middle of the third row, which is the stack.
    drag(treeRow('email'), { x: 400, y: 50 })
    expect(said()).toBe(sentence('component.movedTo', { component: 'email', container: 'stack' }))
    expectNoEnglish(shell)
  })

  it('says why a component could not be added or moved', () => {
    let below: ComponentNode[] = [
      { key: 'full', type: 'Stack', props: {}, children: [] },
      leaf('next'),
    ]
    for (let depth = MAX_TREE_DEPTH - 1; depth > 0; depth -= 1)
      below = [{ key: 'level' + String(depth), type: 'Stack', props: {}, children: below }]
    const { shell, refusal, treeRow } = open(formWith(below))
    openTab('leftPane.tree')
    fireEvent.click(treeRow('next'))
    fireEvent.click(button(sentence('tree.moveIn', { component: 'next' })))
    expect(refusal()).toBe(
      sentence('component.notMovedTooDeep', { component: 'next', count: MAX_TREE_DEPTH }),
    )
    expectNoEnglish(shell)

    fireEvent.click(treeRow('full'))
    openTab('leftPane.components')
    fireEvent.click(button(nameOfType('TextField')))
    expect(refusal()).toBe(
      sentence('component.notAddedTooDeep', {
        component: nameOfType('TextField'),
        count: MAX_TREE_DEPTH,
      }),
    )
    expectNoEnglish(shell)
  })

  it('says that a form which holds nothing takes nothing, and passes on what a kit threw', () => {
    vi.useFakeTimers()
    const form = formWith([])
    delete form.root.children
    const closed = open(form)
    const component = nameOfType('TextField')
    fireEvent.click(within(closed.shell).getByRole('button', { name: component }))
    expect(closed.refusal()).toBe(sentence('component.notAddedNoContainer', { component }))
    expectNoEnglish(closed.shell)

    const throwing = open(undefined, {
      kit: {
        ...pretendKit,
        components: pretendKit.components.map((def) => ({
          ...def,
          defaultRenderWhen: () => {
            throw new Error('爆')
          },
        })),
      },
    })
    fireEvent.click(within(throwing.shell).getByRole('button', { name: component }))
    expect(throwing.refusal()).toBe(sentence('component.notAdded', { component, error: '爆' }))
    expectNoEnglish(throwing.shell)
    expect(() => vi.runOnlyPendingTimers()).toThrow('爆')
  })
})

describe('the inspector in a language that does not exist', () => {
  const expectInspected = (node: ComponentNode, props: Partial<DesignerProps> = {}): Harness => {
    const harness = open(formWith([node, leaf('other')]), props)
    openTab('leftPane.tree')
    fireEvent.click(harness.treeRow(node.key))
    expectNoEnglish(harness.shell)
    return harness
  }
  const fixed = (value: JsonValue): PropValue => ({ kind: 'static', value })
  const node = (type: string, props: Record<string, PropValue> = {}): ComponentNode => ({
    ...leaf('one'),
    type,
    props,
  })
  const commit = (box: HTMLElement, value: string): void => {
    fireEvent.change(box, { target: { value } })
    fireEvent.blur(box)
  }

  it('says that nothing is selected', () => {
    const { shell } = open()
    for (const [tab, says] of [
      ['inspector.properties', 'properties.noSelection'],
      ['inspector.rules', 'rules.noSelection'],
    ] as const) {
      openTab(tab)
      expect(screen.getByText(sentence(says))).toBeTruthy()
      expectNoEnglish(shell)
    }
  })

  it('draws the properties and the rules of every component in the kit', () => {
    const { shell } = open(formWith([]))
    for (const def of pretendKit.components.filter(({ root }) => !root)) {
      fireEvent.click(within(shell).getByRole('button', { name: def.label }))
      expect(within(shell).getByRole('heading', { name: def.label })).toBeTruthy()
      expectNoEnglish(shell)
      openTab('inspector.rules')
      expectNoEnglish(shell)
      openTab('inspector.properties')
    }
  })

  it('draws each way a property can get its value', () => {
    const { shell } = expectInspected(node('TextField', { label: fixed('電') }))
    const ofLabel = sentence('binding.choose', { property: propertyOf('TextField', 'label') })
    choose(ofLabel, 'i18n')
    expectNoEnglish(shell)
    press('translation.use', { text: '電' })
    expectNoEnglish(shell)
    choose(ofLabel, 'computed')
    expectNoEnglish(shell)

    const other = expectInspected(node('Other'))
    choose(sentence('binding.choose', { property: propertyOf('Other', 'depends') }), 'condition')
    expectNoEnglish(other.shell)
  })

  it('draws what it cannot edit or does not know', () => {
    expectInspected(node('無', { label: fixed('電') }))
    expectInspected(node('TextField', { label: { kind: '謎' } as never }))
    expectInspected({ ...leaf('one'), dataKey: '答' })
    expectInspected(node('TextField', { label: { kind: 'computed', expression: '' } }), {
      rawEditing: false,
    })
    expectInspected(node('Breadcrumbs', { items: fixed([{ label: '甲' }]) }), { rawEditing: false })
  })

  it('refuses a value that is not JSON', () => {
    const { shell } = expectInspected(node('Breadcrumbs'))
    commit(screen.getByLabelText(new RegExp('^' + propertyOf('Breadcrumbs', 'items'))), '{')
    expect(screen.getByRole('alert').textContent).toBe(sentence('json.invalid'))
    expectNoEnglish(shell)
  })

  it('draws every state of an image address', () => {
    const image = 'data:image/png;base64,iVBORw0KGgo='
    let result = ''
    vi.stubGlobal(
      'FileReader',
      class {
        result = result
        onload = (): void => undefined
        onerror = (): void => undefined
        readAsDataURL(): void {
          if (result) this.onload()
          else this.onerror()
        }
      },
    )
    expectInspected(node('Image', { src: fixed('ftp://x') }))
    expectInspected(node('Image', { src: fixed(image) }))
    const { shell } = expectInspected(node('Image', { src: fixed('/x.png') }))
    const panel = within(shell)
    const refusal = (): string | null | undefined =>
      shell.querySelector('.fs-image-source [role="alert"]')?.textContent
    fireEvent.error(panel.getByAltText(sentence('image.preview')))
    expect(refusal()).toBe(sentence('image.notLoaded'))
    expectNoEnglish(shell)

    const address = panel.getByLabelText(new RegExp('^' + propertyOf('Image', 'src') + '(?!\\d)'))
    commit(address, 'ftp://x')
    expect(refusal()).toBe(sentence('image.badAddress'))
    expectNoEnglish(shell)

    const upload = panel.getByLabelText(sentence('image.embed'))
    for (const [type, read, says] of [
      ['text/plain', image, 'image.badFile'],
      ['image/png', '', 'image.unreadable'],
      ['image/png', 'data:text/plain,x', 'image.unsupported'],
    ] as const) {
      result = read
      fireEvent.change(upload, { target: { files: [new File(['x'], 'x', { type })] } })
      expect(refusal()).toBe(sentence(says))
      expectNoEnglish(shell)
    }
  })

  it('draws a list of choices, with each type of value', () => {
    expectInspected(node('Select', { options: fixed([]) }))
    expectInspected(node('Select', { options: fixed([{ label: '甲', value: { 甲: 1 } }]) }), {
      rawEditing: false,
    })
    const { shell, latest } = expectInspected(node('Select', { options: fixed([]) }))
    const add = within(shell).getByRole('button', { name: sentence('choice.add') })
    fireEvent.click(add)
    expect(JSON.stringify(latest().root)).toContain(
      JSON.stringify(sentence('starterText.choice', { number: 1 })),
    )
    seen.add('starterText.choice')
    fireEvent.click(
      within(shell).getByRole('checkbox', {
        name: sentence('choice.translate', { property: propertyOf('Select', 'options') }),
      }),
    )
    expectNoEnglish(shell)

    const type = within(shell).getByRole('combobox', { name: sentence('choice.valueType') })
    fireEvent.change(type, { target: { value: 'boolean' } })
    expectNoEnglish(shell)
    fireEvent.change(type, { target: { value: 'number' } })
    commit(within(shell).getByLabelText(sentence('choice.value')), '甲')
    expect(within(shell).getByText(sentence('choice.notNumber'))).toBeTruthy()
    expectNoEnglish(shell)

    const json = expectInspected(
      node('Select', { options: fixed([{ label: '甲', value: { 甲: 1 } }]) }),
    )
    commit(within(json.shell).getByLabelText(sentence('choice.value')), '{')
    expect(within(json.shell).getByText(sentence('choice.notJson'))).toBeTruthy()
    expectNoEnglish(json.shell)
  })

  it('draws Show when, with every comparison', () => {
    const answered: Condition = { op: 'truthy', value: { kind: 'ref', dataKey: 'other' } }
    const { shell } = expectInspected({
      ...leaf('one'),
      renderWhen: { kind: 'condition', condition: answered },
    })
    const comparison = within(shell).getAllByRole<HTMLSelectElement>('combobox', {
      name: sentence('condition.comparison'),
    })[0]!
    for (const { value } of [...comparison.options]) {
      fireEvent.change(comparison, { target: { value } })
      expectNoEnglish(shell)
    }

    const whenShown = (renderWhen: PropValue): Harness =>
      expectInspected({ ...leaf('one'), renderWhen })
    whenShown({ kind: 'computed', expression: '' })
    whenShown({ kind: 'i18n', key: '鍵' })
    whenShown({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: '' },
        right: { kind: 'ref', dataKey: '' },
      },
    })
    whenShown({
      kind: 'condition',
      condition: { op: 'and', conditions: [{ op: 'not', condition: answered }] },
    })

    const alone = open(formWith([leaf('one')]))
    openTab('leftPane.tree')
    fireEvent.click(alone.treeRow('one'))
    expect(within(alone.shell).getByText(sentence('guard.nothingToTest'))).toBeTruthy()
    expectNoEnglish(alone.shell)
  })

  it('draws a condition inside a repeated row', () => {
    const { shell, treeRow } = open(
      formWith([
        {
          key: 'rows',
          type: 'Repeater',
          props: {},
          schema: { type: 'array', validations: [] },
          children: [leaf('one'), leaf('two')],
        },
      ]),
    )
    openTab('leftPane.tree')
    fireEvent.click(treeRow('one'))
    choose(sentence('showWhen.label'), 'condition')
    expectNoEnglish(shell)
    openTab('inspector.rules')
    choose(sentence('rules.add'), 'matches')
    expectNoEnglish(shell)
    fireEvent.click(treeRow('rows'))
    expectNoEnglish(shell)
  })

  it('draws every rule, and one that needs another field', () => {
    const { shell } = expectInspected(leaf('one'))
    openTab('inspector.rules')
    expectNoEnglish(shell)
    const add = within(shell).getByRole<HTMLSelectElement>('combobox', {
      name: sentence('rules.add'),
    })
    const keys = [...add.options].map(({ value }) => value).filter(Boolean)
    expect(keys).toHaveLength(Object.keys(DEFAULT_MESSAGES).length)
    for (const key of [...keys.filter((key) => key !== 'required'), 'custom', 'required']) {
      fireEvent.change(add, { target: { value: key } })
      expectNoEnglish(shell)
    }
    choose(sentence('applyWhen.label'), 'computed')
    fireEvent.change(within(shell).getByLabelText(sentence('rule.pattern')), {
      target: { value: '(?i)a' },
    })
    expect(
      within(shell).getByText(sentence('rule.patternNotExported', { portable: '\\p{L}' })),
    ).toBeTruthy()
    expectNoEnglish(shell)

    const alone = open(formWith([leaf('one')]))
    openTab('leftPane.tree')
    fireEvent.click(alone.treeRow('one'))
    openTab('inspector.rules')
    expectNoEnglish(alone.shell)
  })

  it('draws the rules it cannot read, and a guard it cannot read', () => {
    const guarded = { when: { kind: 'i18n', key: '鍵' } }
    const validations = [
      null,
      { key: '謎' },
      { key: '謎', ...guarded },
      { key: 'min', value: '多' },
      { key: 'min', value: '多', ...guarded },
      { key: 'required', ...guarded },
    ] as never
    for (const rawEditing of [true, false]) {
      const { shell } = expectInspected(
        { ...leaf('one'), schema: { type: 'string', validations } },
        { rawEditing },
      )
      openTab('inspector.rules')
      expectNoEnglish(shell)
    }
  })

  it('says which choices a data type refuses', () => {
    // What a document that names no data type holds, quoted as any type nobody knows is.
    authored.add('undefined')
    const cases: [JsonValue[], string | undefined, WordKey][] = [
      [['甲'], 'number', 'dataType.refusesOne'],
      [['甲', 1, true, { 甲: 1 }], 'boolean', 'dataType.refusesSeveral'],
      [[1, 2, 3, 4, 5, 6, 7], 'string', 'dataType.refusesSeveral'],
      [['甲'], '型', 'dataType.refusesOne'],
      [['甲'], undefined, 'dataType.refusesOne'],
    ]
    for (const [values, type, says] of cases) {
      const options = fixed(values.map((value) => ({ label: '甲', value })))
      const { shell } = expectInspected({
        ...node('Select', { options }),
        schema: { type, validations: [] } as never,
      })
      openTab('inspector.rules')
      expect(shell.textContent, String(type)).toContain('⟦' + String(KEYS.indexOf(says)) + '⟧')
      expectNoEnglish(shell)
    }
  })
})

describe('the JSON window in a language that does not exist', () => {
  const openJson = (
    document = twoFields(),
    props: Partial<DesignerProps> = {},
  ): Harness & { apply: (text: string) => void } => {
    const harness = open(document, props)
    press('toolbar.json')
    expect(screen.getByRole('dialog', { name: sentence('json.title') })).toBeTruthy()
    expectNoEnglish(harness.shell)
    return {
      ...harness,
      apply: (text) => {
        fireEvent.change(screen.getByLabelText(sentence('json.text')), { target: { value: text } })
        press('json.apply')
      },
    }
  }
  const reasons = (): string[] =>
    within(screen.getByRole('alert'))
      .getAllByRole('listitem')
      .map((item) => item.textContent)

  it('refuses text that is not JSON, and a document with too much in it', () => {
    const { shell, apply } = openJson()
    apply('{')
    expect(reasons()).toEqual([sentence('json.invalid')])
    expectNoEnglish(shell)
    apply('[' + '0,'.repeat(1_000_000) + '0]')
    expect(reasons()).toEqual([sentence('documentProblem.tooLarge', { limit: '1,000,000' })])
    expectNoEnglish(shell)
    apply('1')
    expect(reasons()).toEqual([sentence('documentProblem.notObject')])
    expectNoEnglish(shell)
  })

  it('names the place of each problem by its path, not by an English phrase', () => {
    const { shell, apply } = openJson()
    const label = { kind: 'computed', expression: 1 }
    const broken = { ...formWith([]), root: { ...leaf('one'), props: { label }, children: [] } }
    learnJson(broken)
    apply(JSON.stringify(broken))
    expect(reasons()).toEqual([
      sentence('documentProblem.needsText', { place: 'one.props.label.expression' }),
    ])
    expectNoEnglish(shell)
  })

  it('says each thing that can be wrong with a document', () => {
    const { shell, apply } = openJson()
    const plain = (key: unknown, rest: object = {}): object => ({
      key,
      type: '型',
      props: {},
      ...rest,
    })
    const shownIf = (condition: unknown): object => ({
      renderWhen: { kind: 'condition', condition },
    })
    const events = (refs: unknown): object => ({ events: { onClick: refs } })
    const nested = (depth: number): object =>
      plain('deep' + String(depth), depth > 0 ? { children: [nested(depth - 1)] } : {})
    const nodes = [
      1,
      { key: 1, type: 1 },
      plain(''),
      { key: '', type: 1, props: {} },
      plain('twice'),
      plain('twice'),
      plain('a-b'),
      plain('constructor'),
      plain('k'.repeat(200)),
      plain('d1', { dataKey: 1 }),
      plain('d2', { dataKey: '' }),
      plain('d3', { dataKey: 'a-b' }),
      plain('c1', { children: 1 }),
      plain('p1', {
        props: { a: 1, b: { kind: 'x' }, c: { kind: 'static' }, d: { kind: 'i18n', key: 1 } },
      }),
      plain('w1', shownIf({ op: 'and', conditions: 1 })),
      plain('w2', shownIf({ op: 'in', value: { kind: 'context', path: '' }, options: 1 })),
      plain('s1', { css: 1, schema: { type: 'string', validations: 1 } }),
      plain('s2', {
        schema: { type: 'string', autoValidate: 1, validations: [1, { key: 'min' }] },
      }),
      plain('e1', { events: 1 }),
      plain('e2', { events: { onX: [] } }),
      plain('e3', events(1)),
      plain('e4', events([1, {}, { name: 'n', params: 1, type: 'x' }])),
      plain(
        'e5',
        events([
          { name: 'n', type: 'builtin' },
          { name: 'n', type: 'code' },
        ]),
      ),
      nested(MAX_TREE_DEPTH),
    ]
    const documents = [
      {
        ...formWith([]),
        version: '2',
        id: 1,
        settings: { a: 1 },
        actions: { a: 1, b: { params: 1 } },
        translations: { ja: 1, ko: { a: 1 } },
        languages: [
          { code: '', dialect: 1, bidi: 'x' },
          { code: 'ja', dialect: 1, bidi: 'x' },
        ],
        defaultLanguage: 'zz',
        root: plain('root', { children: nodes }),
      },
      { ...formWith([]), translations: 1, languages: 1, root: plain('root') },
    ]
    learnJson(documents)
    // The kinds a binding can have, which the refusal lists.
    learnJson(['static', 'computed', 'i18n', 'condition'])
    for (const document of documents) {
      const text = JSON.stringify(document)
      apply(text)
      expect(reasons()).toHaveLength(validateDocument(JSON.parse(text)).length)
      expectNoEnglish(shell)
    }
  })

  it('says each way a condition or a rule reads the wrong row', () => {
    const { shell, apply } = openJson()
    const reads = (key: string, dataKey: string, scope: 'row' | 'form'): object => ({
      ...leaf(key),
      renderWhen: {
        kind: 'condition',
        condition: { op: 'truthy', value: { kind: 'ref', dataKey, scope } },
      },
      schema: { type: 'string', validations: [{ key: 'matches', field: dataKey, scope }] },
    })
    const repeater = (key: string, children: object[]): object => ({
      ...leaf(key),
      schema: { type: 'array', validations: [] },
      children,
    })
    let condition: object = { op: 'truthy', value: { kind: 'ref', dataKey: 'inForm' } }
    for (let depth = 0; depth < 205; depth += 1) condition = { op: 'not', condition }
    const document = formWith([
      leaf('inForm'),
      reads('outside', 'inRow', 'row'),
      repeater('rows', [
        leaf('inRow'),
        reads('asForm', 'inRow', 'form'),
        reads('asRow', 'inForm', 'row'),
        repeater('inner', [reads('fromInner', 'inRow', 'row')]),
        { ...leaf('deep'), renderWhen: { kind: 'condition', condition } },
      ]),
    ] as ComponentNode[])
    learnJson(document)
    apply(JSON.stringify(document))
    const said = reasons().join()
    for (const key of KEYS.filter((each) => each.startsWith('rowProblem.')))
      expect(said, key).toContain(pretendText(key).split(' ')[0])
    expectNoEnglish(shell)
  })

  it('says what the exported schema leaves out', () => {
    const date = (key: string, name: string): ComponentNode => ({
      ...leaf(key),
      type: 'DatePicker',
      props: { [name]: { kind: 'static', value: '2026-01-02' } },
      schema: { type: 'date', validations: [] },
    })
    const document = formWith([
      date('first', 'min'),
      date('last', 'max'),
      { ...leaf('one'), schema: { type: '型', validations: [null, { key: 'url' }] } as never },
      { ...leaf('two'), dataKey: 'one' },
    ])
    learnJson(document)
    const { shell } = openJson(document)
    openTab('json.schema')
    expectNoEnglish(shell)
    const loss = sentence('json.schemaLoss', { rule: 'url', component: 'one' })
    expect(screen.getByRole('dialog').textContent).toContain(loss)
  })

  it('says what became of a copy', async () => {
    const { shell } = openJson()
    const note = (): string | undefined =>
      shell.querySelector('dialog [role="status"]')?.textContent
    stubClipboardWrites()
    press('json.copy')
    await waitFor(() => expect(note()).toBe(sentence('json.documentCopied')))
    expectNoEnglish(shell)
    openTab('json.schema')
    press('json.copy')
    await waitFor(() => expect(note()).toBe(sentence('json.schemaCopied')))
    expectNoEnglish(shell)
    stubClipboard({ writeText: () => Promise.reject(new Error('爆')) })
    press('json.copy')
    await waitFor(() => expect(note()).toBe(sentence('json.clipboardRefused')))
    expectNoEnglish(shell)
    stubClipboard(undefined)
    press('json.copy')
    await waitFor(() => expect(note()).toBe(sentence('json.noClipboard')))
    expectNoEnglish(shell)
  })

  it('says what became of a file', async () => {
    const { shell } = openJson()
    const note = (): string | undefined =>
      shell.querySelector('dialog [role="status"]')?.textContent
    const choose = (text: () => Promise<string>, size = 1): void => {
      const file = Object.assign(new File([], '甲'), { text })
      Object.defineProperty(file, 'size', { value: size })
      fireEvent.change(screen.getByLabelText(sentence('json.import')), {
        target: { files: [file] },
      })
    }
    choose(() => Promise.resolve('甲'))
    expect(note()).toBe(sentence('json.fileReading', { file: '甲' }))
    expectNoEnglish(shell)
    await waitFor(() => expect(note()).toBe(sentence('json.fileLoaded', { file: '甲' })))
    expectNoEnglish(shell)
    choose(() => Promise.reject(new Error('爆')))
    await waitFor(() => expect(reasons()).toEqual([sentence('json.fileUnreadable')]))
    expectNoEnglish(shell)
    choose(() => Promise.resolve(''), 11 * 1024 * 1024)
    expect(reasons()).toEqual([sentence('json.fileTooLarge')])
    expectNoEnglish(shell)
  })
})

describe('a refused name or pattern in a language that does not exist', () => {
  it('says why a key was refused', () => {
    const { shell } = open(formWith([leaf('one'), leaf('two')]))
    openTab('leftPane.tree')
    fireEvent.click(shell.querySelector('[data-fs-tree-row="one"]')!)
    for (const [key, says] of [
      ['', sentence('keyProblem.empty')],
      ['two', sentence('renameProblem.taken', { key: 'two' })],
      ['1', sentence('keyProblem.characters')],
    ] as const) {
      const box = within(shell).getByLabelText(sentence('componentKey.label'))
      fireEvent.change(box, { target: { value: key } })
      fireEvent.blur(box)
      expect(screen.getByRole('alert').textContent).toBe(says)
      expectNoEnglish(shell)
    }
    const dataKey = within(shell).getByLabelText(sentence('dataKey.label'))
    fireEvent.change(dataKey, { target: { value: '1' } })
    fireEvent.blur(dataKey)
    expect(screen.getAllByText(sentence('keyProblem.characters')).length).toBeGreaterThan(0)
    expectNoEnglish(shell)
  })

  it('says why a pattern was refused', () => {
    const pattern = (value: string): ComponentNode => ({
      ...leaf('one'),
      schema: { type: 'string', validations: [{ key: 'pattern', value }] },
    })
    for (const [value, says] of [
      ['(', sentence('patternProblem.invalid')],
      ['(甲|乙){999}', sentence('patternProblem.tooComplex')],
      ['甲'.repeat(1025), sentence('patternProblem.tooLong', { count: 1024 })],
    ] as const) {
      const { shell, treeRow } = open(formWith([pattern(value)]))
      openTab('leftPane.tree')
      fireEvent.click(treeRow('one'))
      openTab('inspector.rules')
      expect(within(shell).getByText(says)).toBeTruthy()
      expectNoEnglish(shell)
    }
  })
})

/** Entries no test above can draw, each with what stands in the way. */
const UNREACHED: Partial<Record<WordKey, string>> = {
  'documentProblem.notJson': 'text that JSON.parse read holds only JSON values',
  'documentProblem.unsafe': 'nothing JSON.parse returns throws when it is read',
  'keyProblem.notText': 'a key typed into a box is text',
  'renameProblem.gone': 'the panel names the selected component, which is in the form',
  ...Object.fromEntries(
    KEYS.filter((key) => key.startsWith('actionProblem.')).map((key) => [
      key,
      'converted later: Preview',
    ]),
  ),
  'component.notDuplicated': 'converted later: the canvas',
  'action.remove': 'converted later: Actions and Settings',
  'language.remove': 'converted later: Settings',
  'readOnly.code': 'converted later: Settings',
  'valueType.list': 'converted later: Actions',
  'valueType.group': 'converted later: Actions',
}

// Reads what the tests above drew, so it fails when run alone.
it('draws every entry of the table somewhere', () => {
  expect(KEYS.filter((key) => !seen.has(key)).sort()).toEqual(Object.keys(UNREACHED).sort())
})

it('marks a word the host left out as English', () => {
  const { 'toolbar.save': _, ...words } = PRETEND.words
  render(
    <WordingProvider wording={{ ...PRETEND, words }}>
      <Designer
        initialDocument={twoFields()}
        kit={pretendKit}
        rendererKit={htmlRendererKit}
        onSave={() => undefined}
      />
    </WordingProvider>,
  )
  expect(screen.getByText('Save').lang).toBe('en')
})

it('marks the names of a kit that states no language as English', () => {
  const { language: _, ...kit } = pretendKit
  const { shell, treeRow } = open(undefined, { kit })
  const palette = within(shell).getByRole('button', { name: nameOfType('TextField') })
  expect(palette.querySelector('[lang]')?.getAttribute('lang')).toBe('en')
  openTab('leftPane.tree')
  expect(within(treeRow('email')).getByText(nameOfType('TextField')).lang).toBe('en')
  fireEvent.click(treeRow('email'))
  const property = within(shell).getByText(propertyOf('TextField', 'label'))
  expect(property.closest('[lang]')?.getAttribute('lang')).toBe('en')
})
