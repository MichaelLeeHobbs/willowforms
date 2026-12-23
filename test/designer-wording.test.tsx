// @vitest-environment jsdom

/**
 * The designer in a language that does not exist: every entry of its table is a number in brackets,
 * so a Latin letter on the screen is English that no host could replace. The kit's names come from a
 * table of their own, made the same way.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { BoundFunctions, queries } from '@testing-library/react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_MESSAGES,
  MAX_CONTEXT_VALUES,
  MAX_TREE_DEPTH,
  createDocument,
  kitNames,
  validateDocument,
  withKitNames,
} from '@willowforms/core'
import type {
  ActionRef,
  ComponentDef,
  ComponentNode,
  Condition,
  FieldSchema,
  FormDocument,
  JsonValue,
  Kit,
  PropValue,
} from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import type { RendererKit } from '@willowforms/renderer'
import { Designer } from '../packages/designer/src/Designer.js'
import type { DesignerProps } from '../packages/designer/src/Designer.js'
import { ENGLISH } from '../packages/designer/src/words/english.js'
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
  type: '他',
  label: '他',
  group: 'custom',
  defaultProps: {},
  props: [
    { name: 'icon', label: 'Icon', editor: 'icon' },
    { name: 'code', label: 'Code', editor: 'code' },
    { name: 'depends', label: 'Depends', editor: 'boolean', conditional: true },
  ],
  events: [],
}

/** Text a kit writes into a form, which no table of names replaces. */
const translated = <Value,>(value: Value): Value =>
  JSON.parse(JSON.stringify(value).replace(/"label":"[^"]*"/g, '"label":"択"')) as Value

const pretendNames = (kit: Kit): Record<string, string> =>
  Object.fromEntries(Object.keys(kitNames(kit)).map((key, at) => [key, '名' + String(at) + '。']))

const wholeKit: Kit = {
  ...htmlKit,
  components: [...htmlKit.components, otherEditors].map((def) => ({
    ...def,
    defaultProps: translated(def.defaultProps),
  })),
}
const pretendKit = withKitNames(wholeKit, { language: 'qab', names: pretendNames(wholeKit) })
const propertyOf = (type: string, name: string): string =>
  pretendKit.components
    .find((def) => def.type === type)!
    .props.find((schema) => schema.name === name)!.label
const nameOfType = (type: string): string =>
  pretendKit.components.find((def) => def.type === type)!.label

/** The form, whose words are the author's and the kit's. The designer marks its own notices in it. */
const FORM = '.fs-canvas__frame'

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

/** Code, the same in every language: examples, units, a language tag and the names of fonts. */
const CODE = [
  "data.firstName + ' ' + data.lastName",
  'user.role',
  'fr',
  ...['px', 'rem', 'em'],
  ...['Arial', 'Verdana', 'Trebuchet MS', 'Georgia', 'Cambria', 'Times New Roman'],
  ...['start, center, end', '100%, 320px', 'var(--brand), #eee', '1px solid #ccc', '6px'],
  'padding: 8px;\ncolor: var(--brand);',
]

/** English that stays: core's messages for a form, which the designer marks, and code. */
const staysEnglish = (element: Element, text: string): boolean =>
  (Object.values(DEFAULT_MESSAGES).includes(text) && element.getAttribute('lang') === 'en') ||
  CODE.includes(text)

/** Everything a person sees or hears from an element, with where it stands. */
function texts(root: Element): { text: string; where: string }[] {
  const found: { text: string; where: string }[] = []
  const visit = (element: Element): void => {
    if (element.matches('style, script')) return
    if (element.matches(FORM)) {
      element.querySelectorAll('[lang="qaa"]').forEach(visit)
      return
    }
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
      else if (child.textContent?.trim() && !CODE.includes(child.textContent))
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
  rerender: (props: Partial<DesignerProps>) => void
}

function open(document = twoFields(), props: Partial<DesignerProps> = {}): Harness {
  cleanup()
  let latest = document
  learnKeys(document.root)
  const designer = (changed: Partial<DesignerProps> = {}): ReactElement => (
    <Designer
      wording={PRETEND}
      initialDocument={document}
      kit={pretendKit}
      rendererKit={htmlRendererKit}
      onSave={() => undefined}
      onChange={(next) => {
        latest = next
        learnKeys(next.root)
      }}
      {...props}
      {...changed}
    />
  )
  const { container, rerender } = render(designer())
  const shell = container.querySelector<HTMLElement>('.fs-shell')!
  const visible = (selector: string): string | undefined =>
    shell.querySelector(selector)?.textContent.replaceAll(String.fromCharCode(0x200b), '')
  return {
    shell,
    latest: () => latest,
    rerender: (changed) => {
      rerender(designer(changed))
    },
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
        constructor(
          private readonly report: (entries: { borderBoxSize: { inlineSize: number }[] }[]) => void,
        ) {}
        observe(): void {
          this.report([{ borderBoxSize: [{ inlineSize: 500 }] }])
        }
        disconnect(): void {}
      },
    )
    const { shell } = open()
    press('pane.structure')
    const closeStructure = button(sentence('pane.close', { pane: sentence('pane.structure') }))
    expect(closeStructure).toBeTruthy()
    expectNoEnglish(shell)
    fireEvent.click(closeStructure)

    press('canvas.preview')
    press('canvas.more')
    expect(button(sentence('pane.close', { pane: sentence('canvas.moreControls') }))).toBeTruthy()
    expect(button(sentence('canvas.validate'))).toBeTruthy()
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
      ['component.moveUp', 'component.notMoved'],
      ['component.moveDown', 'component.movedDown'],
      ['component.moveUp', 'component.movedUp'],
      ['component.moveDown', 'component.movedDown'],
      ['tree.moveIn', 'component.movedIn'],
      ['tree.moveOut', 'component.movedOut'],
    ] as const
    for (const [move, outcome] of moves) {
      const buttons = within(shell.querySelector<HTMLElement>('.fs-tree__moves')!)
      fireEvent.click(buttons.getByRole('button', { name: sentence(move, { component }) }))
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

describe('the inspector in a language that does not exist', () => {
  it('says that nothing is selected', () => {
    const { shell } = open()
    for (const [tab, says] of [
      ['inspector.properties', 'properties.noSelection'],
      ['inspector.style', 'style.noSelection'],
      ['inspector.actions', 'action.noSelection'],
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

    const other = expectInspected(node('他'))
    choose(sentence('binding.choose', { property: propertyOf('他', 'depends') }), 'condition')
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
    expect(reasons()).toEqual([sentence('documentProblem.tooLarge', { count: '1,000,000' })])
    expectNoEnglish(shell)
    apply('1')
    expect(reasons()).toEqual([sentence('documentProblem.notObject')])
    expectNoEnglish(shell)
    // JSON.parse reads a number too large to hold as Infinity.
    apply('[1e999]')
    expect(reasons()).toEqual([sentence('documentProblem.notJson')])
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

describe('the actions of a component in a language that does not exist', () => {
  const EVENT = 'onClick'
  const expectActing = (
    refs: ActionRef[],
    others: ComponentNode[] = [leaf('two')],
    {
      actions = {},
      ...props
    }: Partial<DesignerProps> & Pick<Partial<FormDocument>, 'actions'> = {},
  ): Harness => {
    const button: ComponentNode = {
      key: 'one',
      type: 'Button',
      props: {},
      events: { [EVENT]: refs },
    }
    const harness = open({ ...formWith([button, ...others]), actions }, props)
    learnJson([EVENT, refs, actions])
    openTab('leftPane.tree')
    fireEvent.click(harness.treeRow('one'))
    openTab('inspector.actions')
    expectNoEnglish(harness.shell)
    return harness
  }
  const builtin = (name: string, params: Record<string, JsonValue> = {}): ActionRef => ({
    type: 'builtin',
    name,
    params,
  })
  const field = (key: string, type: FieldSchema['type'], on = 'TextField'): ComponentNode => ({
    ...leaf(key),
    type: on,
    props: {},
    schema: { type, validations: [] },
  })
  const setting = (value: JsonValue, address = 'two'): ActionRef =>
    builtin('setValue', { address, value })
  const refuses = (label: string, draft: string, says: string): void => {
    commit(screen.getByLabelText(label), draft)
    expect(screen.getByRole('alert').textContent).toBe(says)
  }

  it('says that a component raises no events', () => {
    const { shell } = expectInspected(node('Divider'))
    openTab('inspector.actions')
    expect(screen.getByText(sentence('action.noEvents'))).toBeTruthy()
    expectNoEnglish(shell)
  })

  it('adds and draws every action', () => {
    const { shell } = expectActing([], undefined, {
      actions: { doIt: { name: 'doIt', body: '', params: {} } },
    })
    for (const pick of [
      ...['setValue', 'clearValue', 'focus', 'announce'].map((name) => 'builtin:' + name),
      ...['setContext', 'validate', 'emit', 'halt', 'halt'].map((name) => 'builtin:' + name),
      'code:doIt',
    ]) {
      choose(sentence('action.choose', { event: EVENT }), pick)
      press('action.add')
      expectNoEnglish(shell)
    }
    const stop = sentence('name.numbered', { name: sentence('actionName.halt'), number: 2 })
    const action = sentence('action.onEvent', { action: stop, event: EVENT })
    for (const key of ['action.moveUp', 'action.moveDown', 'action.remove'] as const)
      expect(button(sentence(key, { action }))).toBeTruthy()
  })

  it('draws a target that is gone, one in a row, and a form without fields', () => {
    expectActing([setting(null, 'gone'), builtin('focus', { nodeKey: 'gone' })])
    const rows = (key: string, children: ComponentNode[]): ComponentNode => ({
      ...field(key, 'array', 'Repeater'),
      children,
    })
    const deep = [rows('outer', [leaf('shallow'), rows('inner', [leaf('deep')])])]
    expectActing([setting(null, 'outer[0].inner[1].deep')], deep)
    const { shell } = expectActing([setting(null, 'outer[0].shallow')], deep)
    const row = sentence('targetField.row')
    refuses(row, '0', sentence('actionValue.tooSmall', { limit: 1 }))
    expectNoEnglish(shell)
    refuses(row, '1.5', sentence('actionValue.notWhole'))
    expectNoEnglish(shell)
    refuses(row, '1000000000000000', sentence('actionValue.tooLarge', { limit: 999999999999999 }))
    expectNoEnglish(shell)
    expectActing([setting(null)], [])
  })

  it('draws a value for each type of field', () => {
    const list = { ...field('two', 'string', 'Select') }
    list.props = { options: fixed([{ label: '甲', value: '甲' }]) }
    for (const [target, value] of [
      [field('two', 'number'), 5],
      [field('two', 'date'), null],
      [field('two', 'boolean'), true],
      [field('two', 'boolean'), '乙'],
      [list, '甲'],
      [list, '乙'],
      [field('two', 'array'), []],
      [field('two', 'object'), { 甲: 1 }],
    ] as const)
      expectActing([setting(value as JsonValue)], [target])
  })

  it('draws a value of each type where the target names none, and refuses a wrong one', () => {
    const value = sentence('actionValue.value')
    const asJson = sentence('actionValue.asJson', { value })
    for (const [held, label, wrong] of [
      ['電', value, []],
      [true, value, []],
      [
        [],
        asJson,
        [
          ['{', 'notJsonList'],
          ['{}', 'notList'],
        ],
      ],
      [
        {},
        asJson,
        [
          ['[', 'notJsonObject'],
          ['[]', 'notObject'],
        ],
      ],
    ] as const) {
      const { shell } = expectActing([builtin('setContext', { path: 'p', value: held as never })])
      expect(screen.getAllByLabelText(label).length).toBeGreaterThan(0)
      for (const [draft, says] of wrong) {
        refuses(label, draft, sentence(`actionValue.${says}`))
        expectNoEnglish(shell)
      }
    }

    const { shell } = expectActing([builtin('setContext', { path: 'p', value: 1 })])
    const box = screen.getByLabelText<HTMLInputElement>(value)
    // What a browser reports for text such as "-", which jsdom does not.
    Object.defineProperty(box, 'validity', { value: { badInput: true } })
    refuses(value, '2', sentence('actionValue.notNumber'))
    expectNoEnglish(shell)
  })

  it('draws the data an event carries', () => {
    expectActing([builtin('emit', { event: 'saved', payload: 1 })])
    expect(button(sentence('actionValue.clearPayload'))).toBeTruthy()
  })

  it('draws a value that is JSON where editing JSON is turned off', () => {
    const off = { rawEditing: false }
    expectActing([setting({ 甲: 1 })], undefined, off)
    expect(screen.getByText(sentence('targetField.locked'))).toBeTruthy()
    expectActing([setting(null)], [field('two', 'array')], off)
    expect(screen.getByText(sentence('actionValue.jsonOff'))).toBeTruthy()
    expectActing([setting(5)], [field('two', 'array')], off)
    expect(screen.getByText(sentence('actionValue.jsonOffWithValue', { value: 5 }))).toBeTruthy()
  })

  it('refuses parameters that are not a JSON object', () => {
    const { shell } = expectActing([builtin('validate', { scope: '甲' })])
    for (const [draft, says] of [
      ['{', 'parameters.notJson'],
      ['[]', 'parameters.notObject'],
    ] as const) {
      refuses(sentence('action.parameters'), draft, sentence(says))
      expectNoEnglish(shell)
    }
  })
})

describe('the settings of a form in a language that does not exist', () => {
  const doIt = { name: 'doIt', body: '1', params: {} }

  it('draws the settings, and says why a language or a code action was refused', () => {
    const { shell } = open({ ...twoFields(), actions: { doIt } })
    learnJson(['ja', 'ko', 'KR', 'doIt'])
    openTab('leftPane.settings')
    expectNoEnglish(shell)
    const refuses = (label: WordKey, draft: string, add: WordKey, says: string): void => {
      fireEvent.change(screen.getByLabelText(sentence(label)), { target: { value: draft } })
      press(add)
      expect(screen.getByRole('alert').textContent).toBe(says)
      expectNoEnglish(shell)
      fireEvent.change(screen.getByLabelText(sentence(label)), { target: { value: '' } })
    }
    refuses('language.code', '1', 'language.add', sentence('language.codeNeeded'))
    refuses('language.code', 'a-b-c', 'language.add', sentence('language.scriptUnsupported'))
    const taken = sentence('language.exists', { language: 'ko' })
    refuses('language.code', 'ko', 'language.add', taken)
    refuses('codeAction.newName', '1', 'codeAction.add', sentence('keyProblem.characters'))
    const exists = sentence('codeAction.exists', { action: 'doIt' })
    refuses('codeAction.newName', 'doIt', 'codeAction.add', exists)
  })

  it('draws a code action that cannot be edited here', () => {
    const { shell } = open({ ...twoFields(), actions: { doIt } }, { rawEditing: false })
    learnJson(['ja', 'ko', 'doIt'])
    openTab('leftPane.settings')
    expect(screen.getByText(sentence('readOnly.code'))).toBeTruthy()
    expectNoEnglish(shell)
  })
})

describe('the style of a component in a language that does not exist', () => {
  const expectStyled = (any: string, props: Partial<DesignerProps> = {}): Harness => {
    const harness = open(formWith([{ ...node('Stack'), css: { any } }]), props)
    learnJson(any)
    openTab('leftPane.tree')
    fireEvent.click(harness.treeRow('one'))
    openTab('inspector.style')
    expectNoEnglish(harness.shell)
    return harness
  }
  const box = (key: WordKey): HTMLElement => screen.getAllByLabelText(sentence(key))[0]!
  const refuses = (key: WordKey, draft: string, says: string): void => {
    commit(box(key), draft)
    expect(screen.getAllByRole('alert').map((each) => each.textContent)).toContain(says)
  }

  it('draws every control at every width', () => {
    const { shell } = expectStyled('')
    for (const device of ['desktop', 'tablet', 'mobile', 'any']) {
      choose(sentence('style.appliesTo'), device)
      expectNoEnglish(shell)
    }
  })

  it('draws the style properties of every component in the kit', () => {
    const { shell } = open(formWith([]))
    for (const def of pretendKit.components.filter(({ root }) => !root)) {
      fireEvent.click(within(shell).getByRole('button', { name: def.label }))
      openTab('inspector.style')
      expectNoEnglish(shell)
    }
  })

  it('says what its controls cannot show', () => {
    const custom = [
      'text-align: justify',
      'text-decoration-line: overline',
      'font-family: Papyrus',
      'width: calc(1px + 2px)',
      'border-left-width: 4px',
      'border-top-style: groove',
      'border-top-color: red',
      'border-top-left-radius: 3px',
      'border-inline-start-width: 6px',
      'background-color: var(--shade)',
    ].join('; ')
    expectStyled(custom)
    expectStyled(custom, { rawEditing: false })
    expectStyled('border-style: groove')
    expectStyled('padding-inline-start: 1px; padding-inline-end: 2px')
    // Each corner, and each side, set apart from the others.
    const sides = ['top', 'right', 'bottom', 'left']
    const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left']
    const apart = [...sides.map((side) => [side, 'width']), ...corners.map((at) => [at, 'radius'])]
    expectStyled(apart.map(([at, of], size) => `border-${at}-${of}: ${size + 1}px`).join('; '))
  })

  it('says why a value was refused', () => {
    const { shell } = expectStyled('')
    refuses('style.width', '-1', sentence('style.notSize'))
    expectNoEnglish(shell)
    refuses('style.textColor', '無', sentence('style.notColor'))
    expectNoEnglish(shell)
    refuses('css.width', 'url(//x)', sentence('css.valueRefused'))
    expectNoEnglish(shell)
    refuses('css.text', 'width: url(//x)', sentence('css.textRefused'))
    expectNoEnglish(shell)
  })

  it('says that the text below has an open quote', () => {
    for (const [rawEditing, says] of [
      [true, 'css.unclosedInAdvanced'],
      [false, 'css.unclosed'],
    ] as const) {
      const { shell } = expectStyled("content: 'x", { rawEditing })
      refuses('style.width', '1', sentence(says))
      expectNoEnglish(shell)
    }
    const { shell } = expectStyled("content: 'x")
    refuses('css.width', '1px', sentence('css.unclosedBelow'))
    expectNoEnglish(shell)
  })

  it('names what is stored and not applied', () => {
    expectStyled('width: url(//x); color: red')
    expectStyled('@')
  })
})

describe('the canvas in a language that does not exist', () => {
  const onCanvas = (): BoundFunctions<typeof queries> => within(screen.getByRole('main'))
  const pick = ({ shell }: Harness, key: string): void => {
    fireEvent.click(shell.querySelector(`.fs-canvas [data-fs-key="${key}"]`)!)
    expectNoEnglish(shell)
  }

  it('says how to start an empty form', () => {
    const { shell } = open(formWith([]))
    expect(onCanvas().getByText(sentence('canvas.emptyTitle'))).toBeTruthy()
    expectNoEnglish(shell)
  })

  it('names each button of the frame round a component, and says what each did', () => {
    const harness = open()
    const { shell, said } = harness
    pick(harness, 'email')
    const component = 'email'
    const press = (key: WordKey, values: Record<string, string>): void => {
      fireEvent.click(onCanvas().getByRole('button', { name: sentence(key, values) }))
      expectNoEnglish(shell)
    }
    press('component.moveDown', { component })
    expect(said()).toBe(sentence('component.movedDown', { component }))
    press('component.moveUp', { component })
    expect(said()).toBe(sentence('component.movedUp', { component }))
    press('component.addSibling', { component })
    expect(said()).toBe(sentence('component.added', { component: nameOfType('TextField') }))
    pick(harness, component)
    press('component.duplicate', { component })
    expect(said()).toBe(sentence('component.duplicated', { component, copy: 'email2' }))
    press('component.remove', { component: 'email2' })
    expect(said()).toBe(sentence('component.removed', { component: 'email2' }))
  })

  it('says that a component is hidden, and that a kit does not draw it', () => {
    const harness = open(
      formWith([
        { ...leaf('one'), renderWhen: { kind: 'static', value: false } },
        { ...node('Nonesuch'), key: 'two' },
      ]),
    )
    authored.add('Nonesuch')
    pick(harness, 'one')
    expect(onCanvas().getByText(sentence('selection.hidden'), { exact: false })).toBeTruthy()
    pick(harness, 'two')
    const notice = onCanvas().getByRole('alert')
    expect(notice.textContent).toBe(
      sentence('canvas.noRenderer', { type: 'Nonesuch', component: 'two' }),
    )
    expect(notice.closest('[lang]')?.getAttribute('lang'), 'the form around it').toBe('ja')
    expect(notice.firstElementChild?.getAttribute('lang')).toBe('qaa')
  })

  it('draws the fields in a component the kit does not draw, and says what is wrong with it', () => {
    open(
      formWith([
        {
          ...node('Nonesuch'),
          key: 'two',
          schema: { type: 'string', validations: [{ key: 'required', message: '要' }] },
          children: [leaf('one')],
        },
      ]),
    )
    press('canvas.preview')
    press('canvas.validate')
    const notice = onCanvas().getByRole('alert')
    expect(notice.textContent).toBe(
      sentence('canvas.noRenderer', { type: 'Nonesuch', component: 'two' }) + '要',
    )
    expect(onCanvas().getByRole('textbox', { name: '電' })).toBeTruthy()
  })

  it('leaves a kit its own notice for a component it does not draw', () => {
    open(formWith([{ ...node('Nonesuch'), key: 'two' }]), {
      rendererKit: { ...htmlRendererKit, fallback: () => <p>代</p> },
    })
    expect(onCanvas().getByText('代')).toBeTruthy()
    expect(onCanvas().queryByRole('alert')).toBeNull()
  })

  it('stays open when reading the kit throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { shell } = open(twoFields(), {
      rendererKit: {
        id: 'broken',
        get renderers(): RendererKit['renderers'] {
          throw new Error('broken')
        },
      },
    })
    expect(shell.querySelector('.fs-canvas [data-fs-failed]')).not.toBeNull()
    expectNoEnglish(shell)
  })

  it('names a component that has no type', () => {
    const harness = open(formWith([{ key: 'one', props: {} } as unknown as ComponentNode]))
    authored.add('undefined')
    pick(harness, 'one')
    expect(onCanvas().getByText(sentence('selection.unnamed'))).toBeTruthy()
  })

  it('leaves the renderer to say, in English, that the code of a component threw', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { shell } = open(twoFields(), {
      rendererKit: {
        ...htmlRendererKit,
        renderers: {
          ...htmlRendererKit.renderers,
          TextField: () => {
            throw new Error('broken')
          },
        },
      },
    })
    expect(shell.querySelectorAll('.fs-canvas [data-fs-failed][lang="en"]')).toHaveLength(2)
    expectNoEnglish(shell)
  })

  it('says that a component too deep in the form was not duplicated', () => {
    let inner = leaf('deepest')
    for (let depth = MAX_TREE_DEPTH + 1; depth > 0; depth -= 1)
      inner = { key: 'box' + String(depth), type: 'Stack', props: {}, children: [inner] }
    const { shell, said, treeRow } = open(formWith([inner]))
    openTab('leftPane.tree')
    fireEvent.keyDown(treeRow('box1'), { key: 'd', ctrlKey: true })
    expect(said()).toBe(sentence('component.notDuplicated', { component: 'box1' }))
    expectNoEnglish(shell)
  })
})

describe('Preview in a language that does not exist', () => {
  const EVENT = 'onClick'
  const onCanvas = (): BoundFunctions<typeof queries> => within(screen.getByRole('main'))
  const note = (shell: HTMLElement): string =>
    shell
      .querySelector('.fs-canvas__notice')!
      .textContent.replaceAll(String.fromCharCode(0x200b), '')
  const emit = (event: string): ActionRef => ({ type: 'builtin', name: 'emit', params: { event } })
  const acting = (refs: unknown[]): ComponentNode => ({
    key: 'one',
    type: 'Button',
    props: { text: fixed('押') },
    events: { [EVENT]: refs as ActionRef[] },
  })
  const page = (value: number, children: ComponentNode[]): ComponentNode => ({
    key: 'page' + String(value),
    type: 'Step',
    props: { title: fixed('頁') },
    children,
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value },
      },
    },
  })
  const required = (key: string): ComponentNode => ({
    ...leaf(key),
    schema: { type: 'string', validations: [{ key: 'required', message: '要' }] },
  })
  const preview = (document: FormDocument): HTMLElement => {
    const { shell } = open(document)
    press('canvas.preview')
    expectNoEnglish(shell)
    return shell
  }
  /** Presses the button of a form with these actions, and gives what Preview says. */
  const act = (refs: unknown[], actions: unknown = {}): string => {
    const shell = preview({
      ...formWith([acting(refs), leaf('two')]),
      actions: actions as FormDocument['actions'],
    })
    learnJson(refs)
    fireEvent.click(onCanvas().getByRole('button', { name: '押' }))
    expectNoEnglish(shell)
    return note(shell)
  }
  const joined = (...notes: string[]): string => notes.join(' ')

  it('draws its bar, the step list and the diagnostics', () => {
    const shell = preview(formWith([page(1, []), page(2, [])]))
    expect(onCanvas().getByLabelText(sentence('canvas.step'))).toBeTruthy()
    press('canvas.diagnostics')
    expect(onCanvas().getByRole('group', { name: sentence('canvas.data') })).toBeTruthy()
    expect(onCanvas().getByRole('group', { name: sentence('canvas.errors') })).toBeTruthy()
    expectNoEnglish(shell)
    press('canvas.clearData')
    press('canvas.edit')
    expectNoEnglish(shell)
  })

  it('says what is wrong with the answers, for one field and for several', () => {
    for (const keys of [['one'], ['one', 'two']]) {
      const shell = preview(formWith(keys.map(required)))
      learnJson({ code: 'required', message: '要' })
      press('canvas.validate')
      expect(note(shell)).toBe(sentence('preview.invalid', { count: keys.length }))
      expectNoEnglish(shell)
    }
  })

  it('says that every answer is valid, and that nothing was sent', () => {
    const shell = preview(twoFields())
    press('canvas.validate')
    expect(note(shell)).toBe(sentence('preview.valid'))
    expectNoEnglish(shell)
    expect(act([emit('submit')])).toBe(sentence('preview.submitted'))
  })

  it('says that it cannot check every step', () => {
    const shell = preview(
      formWith(Array.from({ length: MAX_CONTEXT_VALUES + 1 }, (_unused, at) => page(at + 1, []))),
    )
    press('canvas.validate')
    expect(note(shell)).toBe(sentence('preview.tooManySteps', { count: MAX_CONTEXT_VALUES }))
    expectNoEnglish(shell)
  })

  it('says what the website would do, beside what the author wrote', () => {
    expect(
      act(
        [
          emit('open'),
          { type: 'builtin', name: 'announce', params: { message: '済' } },
          { type: 'builtin', name: 'clearValue', params: { address: 'two' } },
          { type: 'code', name: 'price' },
        ],
        { price: { name: 'price', body: '', params: {} } },
      ),
    ).toBe(
      joined(
        sentence('preview.event', { event: 'open' }),
        '済',
        sentence('preview.action', { action: sentence('actionName.clearValue') }),
        sentence('preview.codeAction', { action: 'price' }),
      ),
    )
  })

  it.each<[WordKey, unknown, unknown]>([
    ['actionProblem.unreadable', 5, {}],
    ['actionProblem.parameters', { type: 'builtin', name: 'emit', params: 5 }, {}],
    ['actionProblem.builtIn', { type: 'builtin', name: 'setValue' }, {}],
    ['actionProblem.type', { type: 'other', name: 'emit' }, {}],
    ['actionProblem.unknownCode', { type: 'code', name: 'price' }, {}],
    ['actionProblem.unreadableCode', { type: 'code', name: 'price' }, { price: { body: 5 } }],
  ])('says why an action could not run: %s', (problem, ref, actions) => {
    expect(act([ref], actions)).toBe(
      sentence('preview.actionFailed', { problem: sentence(problem) }),
    )
  })

  it('says that a code action failed, where the list that holds it cannot be read', () => {
    const actions = { price: { name: 'price', body: '', params: {} } }
    expect(act([{ type: 'code', name: 'price' }, null], actions)).toBe(
      sentence('preview.actionFailed', { problem: sentence('actionProblem.failed') }),
    )
  })

  it('marks as English the note on a code action, where the host left its words out', () => {
    const { 'preview.codeAction': _, ...words } = PRETEND.words
    const { shell } = open(
      {
        ...formWith([acting([{ type: 'code', name: 'price' }])]),
        actions: { price: { name: 'price', body: '', params: {} } },
      },
      { wording: { ...PRETEND, words } },
    )
    press('canvas.preview')
    fireEvent.click(onCanvas().getByRole('button', { name: '押' }))
    expect(shell.querySelector('.fs-canvas__notice [lang="en"]')?.textContent).toBe(
      'Code action “price” is for the website to run; Preview did not run it.',
    )
  })

  it('says that a code action was not run, without its name where two components share a key', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const shell = preview({
      ...formWith([{ ...leaf('one') }, acting([{ type: 'code', name: 'price' }])]),
      actions: { price: { name: 'price', body: '', params: {} } },
    })
    fireEvent.click(onCanvas().getByRole('button', { name: '押' }))
    expect(note(shell)).toBe(sentence('preview.codeActionUnnamed'))
    expectNoEnglish(shell)
  })

  it('shows the answers as JSON, and says what became of a copy', async () => {
    const shell = preview(twoFields())
    press('formData.json')
    expectNoEnglish(shell)
    press('formData.selectAll')
    const status = (): string =>
      within(screen.getByRole('dialog')).getByRole('status').textContent.trim()
    const copying = async (says: WordKey): Promise<void> => {
      press('formData.copy')
      await waitFor(() => {
        expect(status()).toContain(sentence(says))
      })
      expectNoEnglish(shell)
    }
    stubClipboard(undefined)
    await copying('formData.noClipboard')
    stubClipboardWrites(() => Promise.reject(new Error('no')))
    await copying('formData.clipboardRefused')
    stubClipboardWrites()
    await copying('formData.copied')
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: sentence('dialog.close') }),
    )
  })
})

/** Entries no test above can draw, each with what stands in the way. */
const UNREACHED: Partial<Record<WordKey, string>> = {
  'documentProblem.unsafe': 'nothing JSON.parse returns throws when it is read',
  'keyProblem.notText': 'a key typed into a box is text',
  'renameProblem.gone': 'the panel names the selected component, which is in the form',
  'actionProblem.notList': 'Preview answers for a code action with a list',
  'actionProblem.effect': 'Preview answers for a code action with an effect it can read',
}

// Reads what the tests above drew, so it fails when run alone.
it('HOST-DSGN-20: draws every entry of the table somewhere', () => {
  expect(KEYS.filter((key) => !seen.has(key)).sort()).toEqual(Object.keys(UNREACHED).sort())
})

const actingForm = (): FormDocument =>
  formWith([
    {
      key: 'send',
      type: 'Button',
      props: { text: fixed('押') },
      events: { onClick: [{ type: 'builtin', name: 'setValue', params: { address: 'email' } }] },
    },
    {
      ...leaf('email'),
      schema: {
        type: 'string',
        validations: [{ key: 'required' }, { key: 'minLength', value: 1 }],
      },
    },
  ])
/** Opens each tab for a button and a field, then Preview, and calls `look` at each. */
function tour({ shell, treeRow }: Harness, tabs: () => HTMLElement[], look: () => void): void {
  look()
  fireEvent.click(tabs()[2]!)
  look()
  fireEvent.click(tabs()[1]!)
  for (const key of ['send', 'email']) {
    fireEvent.click(treeRow(key))
    // The left pane has three tabs, and the inspector the rest.
    for (const at of tabs().keys()) {
      if (at < 3) continue
      fireEvent.click(tabs()[at]!)
      look()
    }
  }
  fireEvent.click(shell.querySelector('.fs-canvas__preview')!)
  look()
}

it('HOST-DSGN-21: marks each word the host left out as English, and nothing else', () => {
  for (const kept of [0, 1]) {
    const words = Object.fromEntries(
      Object.entries(PRETEND.words).filter((_entry, at) => at % 2 === kept),
    )
    const harness = open(actingForm(), { wording: { ...PRETEND, words } })
    learnJson(['ja', 'ko', 'send', 'onClick', 'onChange', 'onBlur', 'onFocus'])
    const wrong = new Set<string>()
    let marked = 0
    tour(
      harness,
      () => screen.getAllByRole('tab'),
      () => {
        const walker = document.createTreeWalker(harness.shell, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent ?? ''
          const element = walker.currentNode.parentElement!
          if (element.matches('style, script, textarea, pre') || CODE.includes(text)) continue
          const english = element.closest('[lang]')!.getAttribute('lang') === 'en'
          if (english) marked += 1
          if (english ? text.includes('⟦') : /[A-Za-z]/.test(withoutAuthored(text))) wrong.add(text)
        }
      },
    )
    expect([...wrong]).toEqual([])
    expect(marked).toBeGreaterThan(50)
  }
})

it('draws the English table, given as a wording, exactly as it draws no wording', () => {
  const drawn = (wording: DesignerWording | undefined): string[] => {
    const harness = open(actingForm(), { wording })
    const pages: string[] = []
    tour(
      harness,
      () => screen.getAllByRole('tab'),
      () => {
        const copy = harness.shell.cloneNode(true) as HTMLElement
        copy.removeAttribute('lang')
        // React numbers its generated ids over the whole page.
        pages.push(copy.outerHTML.replace(/(?::|«|_)r_?\w+(?::|»|_)/g, 'id'))
      },
    )
    return pages
  }
  const plain = drawn(undefined)
  expect(plain.length).toBeGreaterThan(8)
  expect(drawn({ language: 'en-GB', words: ENGLISH })).toEqual(plain)
})

it('HOST-DSGN-22: keeps the form, the selection and the undo history when the words change', () => {
  const { shell, treeRow, latest, rerender } = open()
  openTab('leftPane.tree')
  fireEvent.click(treeRow('email'))
  fireEvent.keyDown(treeRow('email'), { key: 'ArrowDown', altKey: true })
  const moved = latest()
  rerender({ wording: undefined })
  expect(shell.lang).toBe('en')
  expect(latest()).toBe(moved)
  expect(treeRow('email').getAttribute('aria-selected')).toBe('true')
  fireEvent.click(button('Undo'))
  expect(latest().root.children?.map((child) => child.key)).toEqual(['email', 'stack'])
})

it('stays in English when the words a host loads did not arrive', () => {
  const words = null as unknown as DesignerWording['words']
  const { shell } = open(twoFields(), { wording: { language: 'qaa', words } })
  expect(within(shell).getByText('Save').lang).toBe('en')
})

/**
 * Hosts keep tables of these keys and names, so a line that changes or goes breaks their
 * translation: say so in the changelog. A new line only shows in English until they add it.
 */
it('promises each key and the names in its sentence', () => {
  // Sorted, because the English sentence, and so the order in it, is not promised.
  const lines = KEYS.map((key) =>
    [key, ...[...new Set(pretendText(key).match(/\{\w+\}/g))].sort()].join(' '),
  )
  const promised = readFileSync(join(import.meta.dirname, 'designer-words.txt'), 'utf8')
  expect(lines.sort()).toEqual(promised.trim().split(/\r?\n/))
})

it('A11Y-SR-26: marks a tooltip the host left out as English, and not the name it describes', () => {
  const languagesOfPalette = (words: DesignerWording['words']): (string | undefined)[][] => {
    const { shell } = open(undefined, { wording: { language: 'qaa', words } })
    const items = [...shell.querySelectorAll<HTMLElement>('.fs-palette__item')]
    return items.map((item) => [
      item.title.startsWith('Add ') ? 'English' : 'translated',
      item.closest<HTMLElement>('[lang]')!.lang,
      within(item).getByText(/^名/).closest<HTMLElement>('[lang]')!.lang,
    ])
  }
  const each = (row: string[]): string[][] =>
    pretendKit.components.filter(({ root }) => !root).map(() => row)
  expect(languagesOfPalette({})).toEqual(each(['English', 'en', 'qab']))
  expect(languagesOfPalette(PRETEND.words)).toEqual(each(['translated', 'qaa', 'qab']))
})

it('marks a control that holds no text of its own, where the host left its words out', () => {
  const { shell, treeRow } = open(
    formWith([
      {
        ...node('Button', { text: fixed('押') }),
        events: { onClick: [{ type: 'builtin', name: 'halt' }] },
      },
      { ...node('Select', { options: fixed([{ label: '択', value: 1 }]) }), key: 'two' },
      {
        ...node('TextField', { label: fixed('電') }),
        key: 'three',
        schema: { type: 'string', validations: [{ key: 'custom', expression: '' }] },
      },
    ]),
    { wording: { language: 'qaa', words: {} } },
  )
  const checked = new Set<string>()
  const unmarked = new Set<string>()
  const look = (): void => {
    for (const control of shell.querySelectorAll('input, textarea, button')) {
      const holdsText =
        /\p{L}/u.test(control.textContent) ||
        (control.matches('[type="text"], [type="search"], input:not([type]), textarea') &&
          (control as HTMLInputElement).value !== '')
      if (holdsText) continue
      for (const name of ['aria-label', 'title', 'placeholder']) {
        const text = control.getAttribute(name)
        if (!text || CODE.includes(text)) continue
        checked.add(text)
        if (control.getAttribute('lang') !== 'en') unmarked.add(name + ': ' + text)
      }
    }
  }
  const tabs = (): HTMLElement[] => within(shell).getAllByRole('tab')
  look()
  fireEvent.click(tabs()[2]!)
  look()
  fireEvent.click(tabs()[1]!)
  for (const key of ['one', 'two', 'three']) {
    fireEvent.click(treeRow(key))
    // The left pane has three tabs, and the inspector the rest.
    for (const at of tabs().keys()) {
      if (at < 3) continue
      fireEvent.click(tabs()[at]!)
      look()
    }
  }
  expect([...unmarked]).toEqual([])
  expect([...checked]).toEqual(
    expect.arrayContaining([
      'Default language, 一',
      'Right to left, 一',
      'Choose Text color',
      'Search components',
      'Move option 1 down',
      'Move up Stop actions on onClick',
    ]),
  )
})

describe.each([
  ['htmlKit', htmlKit, htmlRendererKit],
  ['muiKit', muiKit, muiRendererKit],
])('the names of %s in a language that does not exist', (_name, shipped, rendererKit) => {
  const names = pretendNames(shipped)
  const keys = Object.keys(names)
  const kit = withKitNames(shipped, { language: 'qab', names })

  /** The text a new component starts with is the form's, and marked as such. */
  const starts = new Set(
    [names, kitNames(shipped)].flatMap((table) =>
      Object.entries(table).flatMap(([key, text]) => (key.includes('.text.') ? [text] : [])),
    ),
  )

  let form = (): string => ''

  /** Adds one of each component, and calls `look` at every tab of the inspector for each and the root. */
  function eachComponent(shownKit: Kit, look: (shell: HTMLElement) => void): void {
    const { shell, treeRow, latest } = open(formWith([]), { kit: shownKit, rendererKit })
    form = () => JSON.stringify(latest().root)
    learnJson(shownKit.components.map(({ events }) => events))
    look(shell)
    const inspect = (): void => {
      for (const at of [3, 4, 5, 6]) {
        fireEvent.click(within(shell).getAllByRole('tab')[at]!)
        look(shell)
      }
    }
    for (const def of shownKit.components.filter(({ root }) => !root)) {
      fireEvent.keyDown(shell, { key: 'Escape' })
      fireEvent.click(within(shell).getByRole('button', { name: def.label }))
      inspect()
    }
    openTab('leftPane.tree')
    look(shell)
    fireEvent.click(treeRow(latest().root.key))
    inspect()
  }

  it('KIT-CUST-17: shows no English, and draws every name in the table', () => {
    const drawn = new Set<string>()
    const english = new Set<string>()
    eachComponent(kit, (shell) => {
      for (const { text, where } of texts(shell)) {
        for (const [, at] of text.matchAll(/名(\d+)。/g)) drawn.add(keys[Number(at)]!)
        if (/[A-Za-z]/.test(withoutAuthored(text))) english.add(where + ': ' + text)
      }
    })
    expect([...english]).toEqual([])
    // A box's value is not among the texts, and the form holds what each component started with.
    for (const [, at] of form().matchAll(/名(\d+)。/g)) drawn.add(keys[Number(at)]!)
    expect(keys.filter((key) => !drawn.has(key))).toEqual([])
  })

  it('KIT-CUST-18: marks each name the host left out as English, and nothing else', () => {
    const originals = new Set(Object.values(kitNames(shipped)))
    for (const kept of [0, 1]) {
      const some = Object.fromEntries(Object.entries(names).filter((_entry, at) => at % 2 === kept))
      const wrong = new Set<string>()
      const marked = new Set<string>()
      eachComponent(withKitNames(shipped, { language: 'qab', names: some }), (shell) => {
        const walker = document.createTreeWalker(shell, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent ?? ''
          const element = walker.currentNode.parentElement!
          const { lang } = element.closest<HTMLElement>('[lang]')!
          if (element.closest(FORM) || (lang === 'ja' && starts.has(text))) continue
          const own = /^名\d+。$/.test(text)
          if (own ? lang !== 'qab' : originals.has(text) && lang !== 'en') wrong.add(lang + text)
          if (originals.has(text)) marked.add(text)
        }
      })
      expect([...wrong]).toEqual([])
      expect(marked.size).toBeGreaterThan(50)
    }
  })

  it('KIT-CUST-18: marks the name that follows the pointer in a drag', () => {
    const own = kit.components.filter(({ root }) => !root)
    const left = shipped.components.filter(({ root }) => !root)
    const labels = new Set(own.map(({ label }) => label))
    const others = Object.entries(names).filter(([, name]) => !labels.has(name))
    for (const [shown, language, given] of [
      [own, 'qab', names],
      [left, 'en', Object.fromEntries(others)],
    ] as const) {
      const { shell } = open(formWith([]), {
        kit: withKitNames(shipped, { language: 'qab', names: given }),
        rendererKit,
      })
      const dragged = shown.map(({ label }) => {
        const item = within(shell).getByRole('button', { name: label })
        fireEvent.pointerDown(item, { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
        fireEvent.pointerMove(window, { clientX: 14, clientY: 60, pointerId: 1 })
        const following = shell.querySelector<HTMLElement>('.fs-drag-label')!
        const drawn = [following.textContent, following.closest<HTMLElement>('[lang]')!.lang]
        fireEvent.keyDown(window, { key: 'Escape' })
        fireEvent.pointerUp(window, { pointerId: 1 })
        return drawn
      })
      expect(dragged).toEqual(shown.map(({ label }) => [label, language]))
    }
  })
})

it('keeps the form, the selection and the undo history when the names of the kit change', () => {
  const { shell, treeRow, latest, rerender } = open()
  openTab('leftPane.tree')
  fireEvent.click(treeRow('email'))
  fireEvent.keyDown(treeRow('email'), { key: 'ArrowDown', altKey: true })
  const moved = latest()
  const heading = (): string => shell.querySelector('.fs-properties h2')!.textContent
  expect(heading()).toBe(nameOfType('TextField'))
  rerender({ kit: htmlKit })
  expect(heading()).toBe('Text field')
  expect(within(treeRow('email')).getByText('Text field').lang).toBe('en')
  expect(latest()).toBe(moved)
  expect(treeRow('email').getAttribute('aria-selected')).toBe('true')
  press('toolbar.undo')
  expect(latest().root.children?.map((child) => child.key)).toEqual(['email', 'stack'])
})

it('takes a kit a host names again on every render', () => {
  const names = pretendNames(htmlKit)
  let renders = 0
  const Host = (): ReactElement => {
    const [form, setForm] = useState<FormDocument>()
    renders += 1
    return (
      <>
        <output>{form?.root.children?.[0]?.key}</output>
        <Designer
          initialDocument={twoFields()}
          kit={withKitNames(htmlKit, { language: 'qab', names })}
          rendererKit={htmlRendererKit}
          onChange={setForm}
        />
      </>
    )
  }
  const { container } = render(<Host />)
  fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
  fireEvent.click(container.querySelector('[data-fs-tree-row="email"]')!)
  const box = screen.getByLabelText<HTMLInputElement>('Key')
  box.focus()
  commit(box, 'mail')
  expect(container.querySelector('output')!.textContent).toBe('mail')
  expect(document.activeElement).toBe(box)
  expect(renders).toBeLessThan(5)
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
  const frame = shell.querySelector<HTMLElement>('.fs-selection__label')!
  expect(within(frame).getByText(nameOfType('TextField')).lang).toBe('en')
})
