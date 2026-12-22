// @vitest-environment jsdom

/**
 * The designer in a language that does not exist: every entry of its table is a number in brackets,
 * so a Latin letter on the screen is English that no host could replace. The kit is translated the
 * same way, because its names are not the designer's.
 */

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_TREE_DEPTH, createDocument } from '@willowforms/core'
import type { ComponentNode, FormDocument, Kit } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { Designer } from '../packages/designer/src/Designer.js'
import type { DesignerProps } from '../packages/designer/src/Designer.js'
import { ENGLISH } from '../packages/designer/src/words/english.js'
import { WordingProvider } from '../packages/designer/src/words/Say.js'
import type { DesignerWording, WordKey } from '../packages/designer/src/words/words.js'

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

const pretendKit: Kit = {
  ...htmlKit,
  language: 'qab',
  components: htmlKit.components.map((def, at) => ({
    ...def,
    label: '名' + String(at),
    props: def.props.map((schema, index) => ({
      ...schema,
      label: '性' + String(at) + '.' + String(index),
      ...(schema.hint === undefined ? {} : { hint: '注' }),
    })),
  })),
}
const nameOfType = (type: string): string =>
  pretendKit.components.find((def) => def.type === type)!.label

/** Converted later: each part leaves this list with the pull request that translates it. */
const NOT_YET =
  '.fs-canvas > *, .fs-inspector, .fs-shell > dialog:not(.fs-drawer), .fs-form-settings'

const ATTRIBUTES = [
  'aria-label',
  'aria-description',
  'aria-roledescription',
  'aria-valuetext',
  'title',
  'placeholder',
  'alt',
  'data-label',
]

/** Everything a person sees or hears from an element, with where it stands. */
function texts(root: Element): { text: string; where: string }[] {
  const found: { text: string; where: string }[] = []
  const visit = (element: Element): void => {
    if (element.matches(NOT_YET) || element.matches('style, script')) return
    for (const name of ATTRIBUTES) {
      const text = element.getAttribute(name)
      if (text) found.push({ text, where: element.className + ' @' + name })
    }
    for (const child of element.childNodes) {
      if (child instanceof Element) visit(child)
      else if (child.textContent?.trim())
        found.push({ text: child.textContent, where: element.tagName + '.' + element.className })
    }
  }
  visit(root)
  return found
}

/** Keys the author gave and those the designer makes from a type, which are always ASCII. */
const KEYS_ON_SCREEN =
  /\b(root|email2?|stack|full|next|level\d+|(textField|heading|divider|stack|grid|numberField)\d*)\b/g

const seen = new Set<WordKey>()

function expectNoEnglish(root: Element): void {
  const found = texts(root)
  expect(found.length).toBeGreaterThan(0)
  const english: string[] = []
  for (const { text, where } of found) {
    for (const [, at] of text.matchAll(/⟦(\d+)⟧/g)) seen.add(KEYS[Number(at)]!)
    if (/[A-Za-z]/.test(text.replace(KEYS_ON_SCREEN, ''))) english.push(where + ': ' + text)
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
  let latest = document
  const { container } = render(
    <WordingProvider wording={PRETEND}>
      <Designer
        initialDocument={document}
        kit={pretendKit}
        rendererKit={htmlRendererKit}
        onSave={() => undefined}
        onChange={(next) => {
          latest = next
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

afterEach(() => {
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
    const starters = KEYS.filter((key) => key.startsWith('starterText.'))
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

/** Entries no test above can draw, each with what stands in the way. */
const UNREACHED: Partial<Record<WordKey, string>> = {
  'component.notDuplicated': 'converted later: the canvas',
  'action.remove': 'converted later: Actions and Settings',
  'choice.remove': 'converted later: Properties',
  'condition.remove': 'converted later: Properties',
  'language.remove': 'converted later: Settings',
  'rule.remove': 'converted later: Rules',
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
})
