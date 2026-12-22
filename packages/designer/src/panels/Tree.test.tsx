/**
 * @vitest-environment jsdom
 */

import { readdirSync, readFileSync } from 'node:fs'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import type { FormDocument, Kit } from '@willowforms/core'
import { flatten } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'
import { Tree } from './Tree.js'
import { ENGLISH_WORDING } from '../words/words.js'
import type { TreeProps } from './Tree.js'

function Box({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Box, Stack: Box, Field: Box } }

const kit: Kit = {
  id: 'fake',
  label: 'Fake',
  components: [
    {
      type: 'Stack',
      label: 'Stack',
      group: 'layout',
      container: true,
      defaultProps: {},
      props: [],
      events: [],
    },
    {
      type: 'Field',
      label: 'Field',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [{ name: 'label', label: 'Label', editor: 'string' }],
      events: [],
    },
  ],
}

function makeDocument(): FormDocument {
  return {
    version: '1',
    id: 'doc',
    name: 'Test form',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        { key: 'heading', type: 'Field', props: {} },
        {
          key: 'stack',
          type: 'Stack',
          props: {},
          children: [{ key: 'first', type: 'Field', props: {} }],
        },
        { key: 'footer', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
      ],
    },
    actions: {},
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
}

interface Harness {
  user: ReturnType<typeof userEvent.setup>
  view: ReturnType<typeof render>
  latest: () => FormDocument
  row: (key: string) => HTMLElement
  focused: () => string | undefined
  live: () => string
  keys: () => string[]
}

function setup(): Harness {
  const user = userEvent.setup()
  let current = makeDocument()
  const view = render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(document) => {
        current = document
      }}
    />,
  )

  fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))

  const row = (key: string): HTMLElement => {
    const element = view.container.querySelector<HTMLElement>(`[data-fs-tree-row="${key}"]`)
    if (!element) throw new Error('no tree row for ' + key)
    return element
  }

  return {
    user,
    view,
    latest: () => current,
    row,
    focused: () =>
      document.activeElement instanceof HTMLElement
        ? document.activeElement.dataset['fsTreeRow']
        : undefined,
    live: () => {
      const region = view.container.querySelector('[aria-live="polite"]')
      return (region?.textContent ?? '').replace(new RegExp(String.fromCharCode(0x200b), 'g'), '')
    },
    keys: () =>
      Array.from(view.container.querySelectorAll('[data-fs-tree-row]')).map(
        (el) => (el as HTMLElement).dataset['fsTreeRow'] ?? '',
      ),
  }
}

function parentOf(document: FormDocument, key: string): string | undefined {
  return flatten(document.root).find((r) => r.node.key === key)?.parentKey
}

function childrenOf(document: FormDocument, key: string): string[] {
  const node = flatten(document.root).find((r) => r.node.key === key)?.node
  return (node?.children ?? []).map((c) => c.key)
}

it('BUILD-TREE-01: shows every component, hidden ones too, nested as the form nests them', () => {
  const never = { kind: 'static', value: false } as const
  const document = makeDocument()
  const [heading, stack] = document.root.children ?? []
  heading!.renderWhen = {
    kind: 'condition',
    condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'footer' } },
  }
  stack!.renderWhen = never
  stack!.children!.push({
    key: 'deep',
    type: 'Stack',
    props: {},
    children: [{ key: 'deepest', type: 'Field', props: {}, renderWhen: never }],
  })
  render(<Designer initialDocument={document} kit={kit} rendererKit={rendererKit} />)
  fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))

  const rows = within(screen.getByRole('tree')).getAllByRole('treeitem')
  expect(
    rows.map((row) => ({
      key: row.dataset['fsTreeRow'],
      level: Number(row.ariaLevel ?? row.getAttribute('aria-level')),
      under: row
        .closest('[role="group"]')
        ?.previousElementSibling?.getAttribute('data-fs-tree-row'),
    })),
  ).toEqual([
    { key: 'root', level: 1, under: undefined },
    { key: 'heading', level: 2, under: 'root' },
    { key: 'stack', level: 2, under: 'root' },
    { key: 'first', level: 3, under: 'stack' },
    { key: 'deep', level: 3, under: 'stack' },
    { key: 'deepest', level: 4, under: 'deep' },
    { key: 'footer', level: 2, under: 'root' },
  ])
})

describe('tree keyboard navigation', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('BUILD-TREE-06: %s selects the component whose row has focus', async (_name, key) => {
    const { user, row, focused } = setup()
    const chosen = (): (string | undefined)[] =>
      screen.queryAllByRole('treeitem', { selected: true }).map((each) => each.dataset['fsTreeRow'])

    await user.click(row('footer'))
    // Focus alone, so that the row with focus and the selected one differ.
    act(() => row('first').focus())
    expect(focused()).toBe('first')
    expect(chosen()).toEqual(['footer'])
    await user.keyboard(key)

    expect(chosen()).toEqual(['first'])
    expect(screen.getByLabelText('Key')).toHaveProperty('value', 'first')
  })

  it.each([
    ['Ctrl', '{Control>}d{/Control}'],
    ['Cmd', '{Meta>}d{/Meta}'],
  ])(
    'BUILD-TREE-13: %s with D duplicates the focused component after itself',
    async (_name, keys) => {
      const { user, row, latest } = setup()
      await user.click(row('footer'))
      act(() => row('heading').focus())

      await user.keyboard(keys)

      expect(childrenOf(latest(), 'root')).toEqual(['heading', 'heading2', 'stack', 'footer'])
      const [heading, copy] = latest().root.children ?? []
      expect(copy).toEqual({ ...heading, key: 'heading2' })
      expect(childrenOf(latest(), 'stack')).toEqual(['first'])
    },
  )

  it('exposes exactly one tab stop for the whole tree', () => {
    const { view } = setup()
    const rows = Array.from(view.container.querySelectorAll('[data-fs-tree-row]'))
    const stops = rows.filter((r) => r.getAttribute('tabindex') === '0')

    expect(stops).toHaveLength(1)
    expect((stops[0] as HTMLElement).dataset['fsTreeRow']).toBe('root')
  })

  it('moves the tab stop to whatever is selected', async () => {
    const { user, row, view } = setup()

    await user.click(row('footer'))

    const stops = Array.from(view.container.querySelectorAll('[data-fs-tree-row]')).filter(
      (r) => r.getAttribute('tabindex') === '0',
    )
    expect(stops).toHaveLength(1)
    expect((stops[0] as HTMLElement).dataset['fsTreeRow']).toBe('footer')
  })

  it('walks down the flattened tree, stepping into containers', async () => {
    const { user, row, focused } = setup()

    row('root').focus()
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('heading')
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('stack')
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('first')
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('footer')
  })

  it('stops at the last row rather than wrapping', async () => {
    const { user, row, focused } = setup()

    row('footer').focus()
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('footer')
  })

  it('steps right into the first child and left back out to the parent', async () => {
    const { user, row, focused } = setup()

    row('stack').focus()
    await user.keyboard('{ArrowRight}')
    expect(focused()).toBe('first')
    await user.keyboard('{ArrowLeft}')
    expect(focused()).toBe('stack')
  })

  it('jumps to the ends with Home and End', async () => {
    const { user, row, focused } = setup()

    row('stack').focus()
    await user.keyboard('{End}')
    expect(focused()).toBe('footer')
    await user.keyboard('{Home}')
    expect(focused()).toBe('root')
  })

  it('selects the row it moves to, so the panels follow', async () => {
    const { user, row } = setup()

    row('root').focus()
    await user.keyboard('{ArrowDown}')

    expect(row('heading').getAttribute('aria-selected')).toBe('true')
  })
})

describe('moving a component from the keyboard', () => {
  it('reorders among siblings with Alt and the arrows', async () => {
    const { user, row, keys } = setup()

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')

    expect(keys()).toEqual(['root', 'heading', 'footer', 'stack', 'first'])
  })

  it('moves into the container above it', async () => {
    const { user, row, latest } = setup()

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}')

    // The flattened order is unchanged by this move, so parentage is the only
    // thing that shows it happened at all.
    expect(parentOf(latest(), 'footer')).toBe('stack')
    expect(childrenOf(latest(), 'stack')).toEqual(['first', 'footer'])
  })

  it('moves out one level, landing after the parent it left', async () => {
    const { user, row, latest } = setup()

    expect(parentOf(latest(), 'first')).toBe('stack')

    row('first').focus()
    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}')

    expect(parentOf(latest(), 'first')).toBe('root')
    expect(childrenOf(latest(), 'root')).toEqual(['heading', 'stack', 'first', 'footer'])
  })

  it('refuses an impossible move and says so rather than doing nothing', async () => {
    const { user, row, keys, live } = setup()

    row('heading').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')

    expect(keys()).toEqual(['root', 'heading', 'stack', 'first', 'footer'])
    expect(live()).toMatch(/cannot move/)
  })

  it('never moves the root', async () => {
    const { user, row, keys } = setup()

    row('root').focus()
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}')

    expect(keys()).toEqual(['root', 'heading', 'stack', 'first', 'footer'])
  })

  it('removes a component with Delete', async () => {
    const { user, row, keys, live } = setup()

    row('footer').focus()
    await user.keyboard('{Delete}')

    expect(keys()).not.toContain('footer')
    expect(live()).toMatch(/footer removed/)
  })

  const nextFrame = async (): Promise<void> => {
    await act(async () => {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve())
      })
    })
  }

  it('leaves focus on the next row after a delete', async () => {
    const { user, row, focused } = setup()

    row('stack').focus()
    await user.keyboard('{Delete}')
    await nextFrame()

    expect(focused()).toBe('footer')
  })

  it('falls back to the previous row when the last one is deleted', async () => {
    const { user, row, focused } = setup()

    row('footer').focus()
    await user.keyboard('{Delete}')
    await nextFrame()

    expect(focused()).toBe('first')
  })

  it('keeps focus somewhere in the tree, never on the body', async () => {
    const { user, row } = setup()

    row('heading').focus()
    await user.keyboard('{Delete}')
    await nextFrame()

    expect(document.activeElement).not.toBe(document.body)
  })
})

describe('what a row says', () => {
  const rowText = (key: string): string | null | undefined =>
    document.querySelector(`[data-fs-tree-row="${key}"]`)?.textContent

  it('BUILD-TREE-17: shows the words on the component and what the palette calls it', () => {
    const form = makeDocument()
    form.root.children = [
      { key: 'textField', type: 'Field', props: { label: { kind: 'i18n', key: 'who' } } },
      { key: 'textField2', type: 'Field', props: {} },
      { key: 'gone', type: 'Unknown', props: {} },
    ]
    form.translations = { 'en-US': { who: 'Full name' } }
    const named: Kit = {
      ...kit,
      components: kit.components.map((def) =>
        def.type === 'Field' ? { ...def, label: 'Text field' } : def,
      ),
    }
    render(<Designer initialDocument={form} kit={named} rendererKit={rendererKit} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))

    expect(rowText('textField')).toBe('textField Full name · Text field')
    expect(rowText('textField2')).toBe('textField2 Text field')
    expect(rowText('gone')).toBe('gone Unknown')
  })
})

describe('the live region', () => {
  it('is a polite status region, hidden from sight', () => {
    const { view } = setup()
    const region = view.container.querySelector('[aria-live="polite"]')

    expect(region).not.toBeNull()
    expect(region?.getAttribute('role')).toBe('status')
    expect(region?.className).toContain('fs-visually-hidden')
  })

  it('announces a canvas selection, which moves no focus', async () => {
    const { user, view, live } = setup()

    const node = view.container.querySelector<HTMLElement>('[data-fs-key="heading"]')
    if (!node) throw new Error('no canvas node')
    await user.click(node)

    expect(live()).toMatch(/heading selected/)
  })

  it('says nothing extra for tree navigation, which is read on arrival', async () => {
    const { user, row, live } = setup()

    row('root').focus()
    await user.keyboard('{ArrowDown}')

    expect(live()).toBe('')
  })

  it('announces a keyboard move', async () => {
    const { user, row, live } = setup()

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')

    expect(live()).toMatch(/footer moved up/)
  })

  it('repeats an identical announcement rather than falling silent', async () => {
    const { user, row, view } = setup()
    const region = (): string =>
      view.container.querySelector('[aria-live="polite"]')?.textContent ?? ''

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')
    const first = region()

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')

    expect(region()).not.toBe(first)
    expect(region().replace(new RegExp(String.fromCharCode(0x200b), 'g'), '')).toMatch(
      /footer moved up/,
    )
  })

  it("announces a removal by a row's Remove button, and moves focus to the next row", async () => {
    const { user, row, focused, live, keys } = setup()

    await user.click(within(row('heading')).getByRole('button', { name: 'Remove heading' }))

    expect(keys()).toEqual(['root', 'stack', 'first', 'footer'])
    expect(live()).toBe('heading removed.')
    await waitFor(() => expect(focused()).toBe('stack'))
  })

  it("moves focus to the row before when the last row's Remove button is pressed", async () => {
    const { user, row, focused } = setup()

    await user.click(within(row('footer')).getByRole('button', { name: 'Remove footer' }))

    await waitFor(() => expect(focused()).toBe('first'))
  })

  it.each([
    ['Remove heading', 'heading removed.'],
    ['Duplicate heading', 'heading duplicated as heading2.'],
    ['Add a sibling after heading', 'Field added.'],
    ['Move down heading', 'heading moved down.'],
    ['Move up heading', 'heading cannot move that way.'],
  ])('announces %s on the canvas toolbar', async (name, said) => {
    const { user, view, row, live } = setup()

    await user.click(row('heading'))
    const toolbar = view.container.querySelector<HTMLElement>('.fs-selection__toolbar')
    if (!toolbar) throw new Error('no selection toolbar')
    await user.click(within(toolbar).getByRole('button', { name }))

    expect(live()).toBe(said)
  })

  it('announces a palette addition', async () => {
    const { user, live } = setup()

    await user.click(screen.getByRole('tab', { name: 'Components' }))
    await user.click(screen.getByTitle('Add Field, or drag it onto the canvas'))

    expect(live()).toMatch(/Field added/)
  })
})

describe('landmarks and names', () => {
  it('A11Y-SR-10: names each palette group by its heading', () => {
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Components' }))

    const inputs = screen.getByRole('group', { name: 'Inputs' })
    expect(within(inputs).getByRole('heading', { name: 'Inputs' })).toBeTruthy()
    expect(within(inputs).getByRole('button', { name: 'Field' })).toBeTruthy()
    expect(within(inputs).queryByRole('button', { name: 'Stack' })).toBeNull()
  })

  it('says how to move a component, and ties the hint to the tree', () => {
    setup()

    const hint = screen.getByText(
      /^Select a row here, then press Alt .* and an arrow key to move it/,
    )
    expect(screen.getByRole('tree').getAttribute('aria-describedby')).toBe(hint.id)
  })

  it('gives every region an accessible name', () => {
    setup()

    expect(screen.getByRole('tree', { name: 'Structure tree' })).toBeTruthy()
    expect(screen.getByRole('main', { name: 'Form canvas' })).toBeTruthy()
    expect(screen.getByRole('complementary', { name: 'Components and structure' })).toBeTruthy()
    expect(screen.getByRole('complementary', { name: 'Component properties' })).toBeTruthy()
  })

  const STATES: [string, (harness: Harness) => Promise<void>][] = [
    ['at rest', (): Promise<void> => Promise.resolve()],
    [
      'with a component selected',
      async ({ user, row }) => {
        await user.click(row('heading'))
      },
    ],
    [
      'on the Style tab',
      async ({ user, row }) => {
        await user.click(row('heading'))
        await user.click(screen.getByRole('tab', { name: 'Style' }))
      },
    ],
    [
      'on the Rules tab, with a rule on the field',
      async ({ user, row }) => {
        await user.click(row('footer'))
        await user.click(screen.getByRole('tab', { name: 'Rules' }))
        await user.selectOptions(screen.getByLabelText('Add a rule'), 'pattern')
      },
    ],
    [
      'with a condition being edited',
      async ({ user, row }) => {
        await user.click(row('heading'))
        await user.selectOptions(screen.getByLabelText('Show when'), 'condition')
      },
    ],
    [
      'on the Settings tab',
      async ({ user }) => {
        await user.click(screen.getByRole('tab', { name: 'Settings' }))
      },
    ],
    [
      'with the palette open',
      async ({ user }) => {
        await user.click(screen.getByRole('tab', { name: 'Components' }))
      },
    ],
  ]

  it.each(STATES)('names every button in the shell, %s', async (_label, drive) => {
    const harness = setup()
    await drive(harness)

    const unnamed = Array.from(harness.view.container.querySelectorAll('button')).filter(
      (button) => {
        const name = button.getAttribute('aria-label') ?? button.textContent ?? ''
        return name.trim() === ''
      },
    )

    expect(unnamed.map((b) => b.outerHTML)).toEqual([])
  })

  const controlsIn = (harness: Harness): Element[] =>
    Array.from(harness.view.container.querySelectorAll('input, select, textarea'))

  const atRestCount = (): number => {
    const harness = setup()
    const count = controlsIn(harness).length
    harness.view.unmount()
    return count
  }

  it.each(STATES)('labels every form control in the shell, %s', async (label, drive) => {
    const atRest = atRestCount()

    const harness = setup()
    await drive(harness)

    const controls = controlsIn(harness)

    const floor = label === 'at rest' ? 0 : atRest
    expect(
      controls.length,
      'this state sweeps nothing it did not already have before the driver ran',
    ).toBeGreaterThan(floor)

    const unlabelled = controls.filter((control) => {
      if (control.getAttribute('aria-label')) return false
      const id = control.getAttribute('id')
      if (id && harness.view.container.querySelector(`label[for="${id}"]`)) return false
      return !control.closest('label')
    })

    expect(unlabelled.map((c) => c.outerHTML)).toEqual([])
  })
})

/**
 * `data-fs-row` is a repeater coordinate on the canvas (`addresses[1]`), written by the renderer
 * and part of the public `NodeAttributes`. `data-fs-tree-row` is the key of a row in this panel.
 *
 * Under one name, the queries that find tree rows would also match canvas elements once a document
 * holds a repeater, and would measure a longer list without failing.
 */
describe('the tree rows and the canvas rows are told apart', () => {
  function withRepeater(): FormDocument {
    return {
      ...makeDocument(),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [
          {
            key: 'addressList',
            dataKey: 'addresses',
            type: 'Stack',
            props: {},
            schema: { type: 'array', validations: [] },
            children: [
              {
                key: 'street',
                dataKey: 'line1',
                type: 'Field',
                props: {},
                schema: { type: 'string', validations: [] },
              },
            ],
          },
        ],
      },
    }
  }

  function renderBoth(): ReturnType<typeof render> {
    const view = render(
      <Designer
        initialDocument={withRepeater()}
        kit={kit}
        rendererKit={rendererKit}
        onChange={() => undefined}
      />,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
    return view
  }

  it('puts both attributes in the DOM, so this is not measuring an empty page', () => {
    const view = renderBoth()

    expect(view.container.querySelectorAll('[data-fs-tree-row]').length).toBeGreaterThan(0)
    expect(view.container.querySelectorAll('[data-fs-row]').length).toBeGreaterThan(0)
  })

  it('never puts both on one element', () => {
    const view = renderBoth()

    const both = Array.from(view.container.querySelectorAll('[data-fs-row][data-fs-tree-row]'))
    expect(both).toEqual([])
  })

  it('is never written by the designer, which owns only the tree one', () => {
    // From the repository root: this file runs under jsdom, where
    // `import.meta.url` is not a file URL and cannot be resolved against.
    const src = process.cwd() + '/packages/designer/src/'
    const offenders: string[] = []

    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = dir + entry.name
        if (entry.isDirectory()) {
          walk(path + '/')
          continue
        }
        if (!/\.tsx?$/.test(entry.name)) continue
        if (/\.test\.tsx?$/.test(entry.name)) continue
        const source = readFileSync(path, 'utf8')
        const writes =
          /(?<!\[)data-fs-row\s*=\s*[{'"`]/.test(source) || /['"`]data-fs-row['"`]\s*:/.test(source)
        if (writes) offenders.push(entry.name)
      }
    }
    walk(src)

    expect(offenders).toEqual([])
  })

  it('gives the canvas a coordinate and the tree a key', () => {
    const view = renderBoth()

    const canvas = Array.from(view.container.querySelectorAll('[data-fs-row]')).map((el) =>
      el.getAttribute('data-fs-row'),
    )
    const tree = Array.from(view.container.querySelectorAll('[data-fs-tree-row]')).map((el) =>
      el.getAttribute('data-fs-tree-row'),
    )

    expect(canvas).toContain('addresses[0]')
    expect(tree).toEqual(['root', 'addressList', 'street'])
    expect(tree.filter((key) => canvas.includes(key))).toEqual([])
  })
})

/*
 * The drag threshold is smaller than a trackpad right-click's wander, so an armed right-press would
 * move the component under its own context menu.
 */
describe('a right-press on a tree row', () => {
  it('does not arm a drag, so the tree is unchanged', () => {
    const harness = setup()
    const before = harness.keys()

    act(() => {
      fireEvent.pointerDown(harness.row('first'), { button: 2, clientX: 100, clientY: 100 })
      window.dispatchEvent(
        new PointerEvent('pointermove', { clientX: 140, clientY: 160, bubbles: true }),
      )
    })

    // The drag label, not the document: jsdom has no layout, so the drop
    // resolves nowhere either way.
    expect(
      harness.view.container.querySelector('.fs-drag-label'),
      'a right-press armed a drag',
    ).toBeNull()

    act(() => {
      window.dispatchEvent(
        new PointerEvent('pointerup', { clientX: 140, clientY: 160, bubbles: true }),
      )
    })
    expect(harness.keys()).toEqual(before)
  })

  it('still arms one for the primary button', () => {
    const harness = setup()

    act(() => {
      fireEvent.pointerDown(harness.row('first'), { button: 0, clientX: 100, clientY: 100 })
      window.dispatchEvent(
        new PointerEvent('pointermove', { clientX: 140, clientY: 160, bubbles: true }),
      )
    })

    expect(harness.view.container.querySelector('.fs-drag-label')).not.toBeNull()

    act(() => {
      window.dispatchEvent(
        new PointerEvent('pointerup', { clientX: 140, clientY: 160, bubbles: true }),
      )
    })
  })
})

/*
 * Backspace is a typo correction, and in some browsers the back gesture, so it
 * deletes only where nothing else can be meant.
 */
describe('Backspace and where it is aimed', () => {
  it('BUILD-SEL-14: edits the text and removes nothing when it is pressed in a text field', async () => {
    const harness = setup()
    const before = harness.keys()
    await harness.user.click(harness.row('first'))

    for (const [tab, name] of [
      ['Properties', 'Label'],
      ['Properties', 'Key'],
      ['Settings', 'Form name'],
    ] as const) {
      fireEvent.click(screen.getByRole('tab', { name: tab }))
      const field = screen.getByLabelText<HTMLInputElement>(name)
      await harness.user.type(field, 'ab{Backspace}')
      expect(field.value, name).toMatch(/a$/)
    }
    fireEvent.click(screen.getByRole('tab', { name: 'Components' }))
    await harness.user.type(screen.getByRole('searchbox'), '{Backspace}')
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))

    expect(harness.keys()).toHaveLength(before.length)
  })

  it('BUILD-SEL-14: removes nothing when it is pressed on a designer button', () => {
    const harness = setup()
    const before = harness.keys()
    fireEvent.click(harness.row('first'))

    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThan(5)
    for (const button of buttons) {
      act(() => button.focus())
      fireEvent.keyDown(button, { key: 'Backspace', bubbles: true })
    }

    expect(harness.keys()).toEqual(before)
  })

  it('does not delete when focus is on a toolbar button', () => {
    const harness = setup()
    const before = harness.keys()

    fireEvent.click(harness.row('first'))
    const undo = screen.getByRole('button', { name: 'Undo' })
    act(() => {
      undo.focus()
    })
    fireEvent.keyDown(undo, { key: 'Backspace', bubbles: true })

    expect(harness.keys(), 'Backspace on a toolbar button deleted a component').toEqual(before)
  })

  it('still deletes from a tree row, where it can only mean one thing', () => {
    const harness = setup()

    const row = harness.row('first')
    act(() => {
      row.focus()
    })
    fireEvent.keyDown(row, { key: 'Backspace', bubbles: true })

    expect(harness.keys()).not.toContain('first')
  })

  it('still deletes with Delete from a toolbar button', () => {
    const harness = setup()

    fireEvent.click(harness.row('first'))
    const undo = screen.getByRole('button', { name: 'Undo' })
    act(() => {
      undo.focus()
    })
    fireEvent.keyDown(undo, { key: 'Delete', bubbles: true })

    expect(harness.keys()).not.toContain('first')
  })
})

describe('what a row promises the keyboard', () => {
  it('marks every row that has children as expanded', async () => {
    const { user, view } = setup()
    await user.click(screen.getByRole('tab', { name: 'Tree' }))

    const rows = [...view.container.querySelectorAll('[data-fs-tree-row]')]
    expect(rows.length, 'no rows were drawn, so this proves nothing').toBeGreaterThan(1)

    const withChildren = rows.filter((row) => row.getAttribute('aria-expanded') !== null)
    expect(withChildren.length, 'no row claims to be expandable at all').toBeGreaterThan(0)

    const collapsed = withChildren
      .filter((row) => row.getAttribute('aria-expanded') !== 'true')
      .map((row) => row.getAttribute('data-fs-tree-row'))

    expect(collapsed, 'these rows say they are collapsed and nothing can open them').toEqual([])
  })

  it('does not claim expandability on a row with no children', async () => {
    const { user, view } = setup()
    await user.click(screen.getByRole('tab', { name: 'Tree' }))

    const leaf = view.container.querySelector('[data-fs-tree-row="heading"]')
    expect(leaf, 'the fixture has no heading row').not.toBeNull()
    expect(leaf?.getAttribute('aria-expanded')).toBeNull()
  })
})

describe('moving with clicks alone', () => {
  const moves = (): HTMLElement =>
    screen.getByRole('group', { name: 'Move the selected component' })
  const possible = (place: HTMLElement): string[] =>
    within(place)
      .getAllByRole('button', { name: /^Move / })
      .filter(
        (button) =>
          !button.hasAttribute('disabled') && button.getAttribute('aria-disabled') === 'false',
      )
      .map((button) => button.getAttribute('aria-label') ?? '')

  it('BUILD-TREE-18: buttons below the tree move the selected component as Alt and the arrows do', async () => {
    const { user, row, latest, live } = setup()
    expect(possible(moves()), 'the root cannot move').toEqual([])

    await user.click(row('footer'))
    expect(possible(moves())).toEqual(['Move up footer', 'Move in footer'])
    for (const [label, said, root, stack] of [
      ['In', 'footer moved into the component above it.', 'heading stack', 'first footer'],
      ['Up', 'footer moved up.', 'heading stack', 'footer first'],
      ['Down', 'footer moved down.', 'heading stack', 'first footer'],
      ['Out', 'footer moved out one level.', 'heading stack footer', 'first'],
      ['Down', 'footer cannot move that way.', 'heading stack footer', 'first'],
    ] as const) {
      const button = within(moves()).getByText(label)
      await user.click(button)
      expect(live()).toBe(said)
      expect(childrenOf(latest(), 'root').join(' ')).toBe(root)
      expect(childrenOf(latest(), 'stack').join(' ')).toBe(stack)
      expect(document.activeElement, 'focus stays for the next step').toBe(button)
    }
  })

  it('BUILD-SEL-24: the canvas toolbar moves the selected component up and down', async () => {
    const { user, row, latest, view } = setup()
    const toolbar = (): HTMLElement => {
      const element = view.container.querySelector<HTMLElement>('.fs-selection__toolbar')
      if (!element) throw new Error('no selection toolbar')
      return element
    }

    await user.click(row('heading'))
    expect(possible(toolbar())).toEqual(['Move down heading'])
    await user.click(within(toolbar()).getByRole('button', { name: 'Move down heading' }))
    expect(childrenOf(latest(), 'root')).toEqual(['stack', 'heading', 'footer'])
    expect(possible(toolbar())).toEqual(['Move up heading', 'Move down heading'])
    await user.click(within(toolbar()).getByRole('button', { name: 'Move down heading' }))
    expect(possible(toolbar())).toEqual(['Move up heading'])
    await user.click(within(toolbar()).getByRole('button', { name: 'Move up heading' }))
    expect(childrenOf(latest(), 'root')).toEqual(['stack', 'heading', 'footer'])
  })
})

describe('a keyboard move the tree refuses', () => {
  function drawTree(onMove: (key: string, parentKey: string, index: number) => boolean): {
    user: ReturnType<typeof userEvent.setup>
    row: (key: string) => HTMLElement
    said: string[]
  } {
    const said: string[] = []
    const user = userEvent.setup()
    const view = render(
      <Tree
        root={makeDocument().root}
        kit={kit}
        textOf={() => ''}
        language="en"
        selectedKey={undefined}
        onSelect={() => undefined}
        onRemove={() => false}
        onMove={onMove}
        onDuplicate={() => undefined}
        announce={(message) => said.push(ENGLISH_WORDING.say(message))}
        drag={
          {
            begin: () => undefined,
            state: undefined,
            registerZone: () => () => undefined,
          } as unknown as TreeProps['drag']
        }
      />,
    )

    return {
      user,
      row: (key) => {
        const element = view.container.querySelector<HTMLElement>(`[data-fs-tree-row="${key}"]`)
        if (!element) throw new Error('no tree row for ' + key)
        return element
      },
      said,
    }
  }

  it('says it cannot move rather than announcing a move that did not happen', async () => {
    const { user, row, said } = drawTree(() => false)

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')

    expect(said, 'nothing was announced at all').not.toEqual([])
    expect(said.join(' ')).not.toMatch(/footer moved/)
    expect(said.join(' ')).toMatch(/cannot move/)
  })

  it('still announces a move that does happen', async () => {
    const { user, row, said } = drawTree(() => true)

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')

    expect(said.join(' ')).toMatch(/footer moved up/)
  })

  it('asks before it announces, with the target the keyboard chose', async () => {
    const asked: [string, string, number][] = []
    const { user, row } = drawTree((key, parentKey, index) => {
      asked.push([key, parentKey, index])
      return true
    })

    row('footer').focus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}')

    expect(asked).toHaveLength(1)
    expect(asked[0]?.[0]).toBe('footer')
  })
})
