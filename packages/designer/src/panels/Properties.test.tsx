/**
 * @vitest-environment jsdom
 */

import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import type { ComponentNode, FormDocument, Kit, PropValue } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'
import { PropRow } from './Properties.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}
function Field({ nodeProps }: NodeRendererProps): ReactNode {
  return <div {...nodeProps} />
}

function List({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field, List } }

const kit: Kit = {
  id: 'fake',
  label: 'Fake',
  components: [
    {
      type: 'Screen',
      label: 'Screen',
      icon: 'screen',
      group: 'layout',
      container: true,
      root: true,
      defaultProps: {},
      props: [],
      events: [],
    },
    {
      type: 'Field',
      label: 'Field',
      icon: 'text',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [
        { name: 'label', label: 'Label', editor: 'string' },
        { name: 'padding', label: 'Padding', editor: 'number' },
        { name: 'tint', label: 'Tint', editor: 'color' },
        { name: 'glyph', label: 'Glyph', editor: 'icon' },
        { name: 'script', label: 'Script', editor: 'code' },
        { name: 'notes', label: 'Notes', editor: 'multiline' },
        { name: 'extra', label: 'Extra', editor: 'json' },
        { name: 'locked', label: 'Locked', editor: 'boolean', conditional: true },
        {
          name: 'weight',
          label: 'Weight',
          editor: 'select',
          options: [
            { label: 'One', value: 1 },
            { label: 'Two', value: 2 },
            { label: 'Off', value: false },
          ],
        },
      ],
      events: ['onChange'],
    },
    {
      type: 'Picture',
      label: 'Picture',
      icon: 'image',
      group: 'display',
      defaultProps: { alt: '', decorative: false },
      props: [
        { name: 'alt', label: 'Alt text', editor: 'string', requiredUnless: 'decorative' },
        { name: 'decorative', label: 'Decorative', editor: 'boolean' },
      ],
      events: [],
    },
    {
      type: 'Meter',
      label: 'Meter',
      icon: 'text',
      group: 'display',
      defaultProps: { caption: 'Score', max: 5, shown: true, size: 'l' },
      props: [
        { name: 'caption', label: 'Caption', editor: 'string' },
        { name: 'max', label: 'Largest', editor: 'number' },
        { name: 'shown', label: 'Shown', editor: 'boolean' },
        {
          name: 'size',
          label: 'Size',
          editor: 'select',
          options: [
            { label: 'Small', value: 's' },
            { label: 'Large', value: 'l' },
          ],
        },
        { name: 'bare', label: 'Bare', editor: 'string' },
      ],
      events: [],
    },
    {
      type: 'Row',
      label: 'Row',
      icon: 'stack',
      group: 'layout',
      container: true,
      defaultProps: {},
      props: [],
      events: [],
    },
    {
      type: 'List',
      label: 'List',
      icon: 'stack',
      group: 'layout',
      container: true,
      dataBound: true,
      dataType: 'array',
      defaultProps: {},
      props: [],
      events: [],
    },
  ],
}

interface Harness {
  user: ReturnType<typeof userEvent.setup>
  latest: () => ComponentNode | undefined
  select: () => Promise<void>
  selectKey: (key: string) => Promise<void>
  node: (key: string) => ComponentNode | undefined
}

function setup(
  node: ComponentNode,
  siblings: ComponentNode[] = [],
  translations: FormDocument['translations'] = {},
): Harness {
  const user = userEvent.setup()
  let current: FormDocument = {
    version: '1',
    id: 'doc',
    name: 'Contact',
    root: { key: 'root', type: 'Screen', props: {}, children: [node, ...siblings] },
    actions: {},
    // `en-US`, as `createDocument` makes: without a dialect, a tag and its bare
    // code are the same string (Trap 5 in the write-tests skill).
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations,
    settings: {},
  }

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

  const clickRow = async (key: string): Promise<void> => {
    const row = view.container.querySelector<HTMLElement>('[data-fs-tree-row="' + key + '"]')
    if (!row) throw new Error('no tree row for ' + key)
    await user.click(row)
  }

  const find = (key: string, from: ComponentNode): ComponentNode | undefined => {
    if (from.key === key) return from
    for (const child of from.children ?? []) {
      const hit = find(key, child)
      if (hit) return hit
    }
    return undefined
  }

  return {
    user,
    latest: (): ComponentNode | undefined => current.root.children?.[0],
    select: (): Promise<void> => clickRow(node.key),
    selectKey: clickRow,
    node: (key: string): ComponentNode | undefined => find(key, current.root),
  }
}

const dataField = (): ComponentNode => ({
  key: 'emailField',
  type: 'Field',
  props: {},
  schema: { type: 'string', validations: [] },
})

it('CONF-PROP-02: shows a row for each declared property, in the kit order, beneath the key', async () => {
  const harness = setup(dataField())
  await harness.select()

  const panel = screen.getByRole('tabpanel', { name: 'Properties' })
  const names = [...panel.querySelectorAll('.fs-prop-row')].map(
    (row) => row.querySelector('label, .fs-prop-row__caption')?.textContent,
  )
  expect(names).toEqual([
    'Key',
    'Data key',
    'Show when',
    'Label',
    'Padding',
    'Tint',
    'Glyph',
    'Script',
    'Notes',
    'Extra',
    'Locked',
    'Weight',
  ])
})

describe('CONF-PROP-16: a property nobody has set', () => {
  const value = (name: string): string | boolean => {
    const control = screen.getByLabelText<HTMLInputElement | HTMLSelectElement>(name)
    return control instanceof HTMLInputElement && control.type === 'checkbox'
      ? control.checked
      : control.value
  }

  it('shows its default from the kit, unmarked and with no Reset', async () => {
    const harness = setup({ key: 'meter', type: 'Meter', props: {} })
    await harness.select()

    // An exact name: "(modified)" in it would not match.
    expect(value('Caption')).toBe('Score')
    expect(value('Largest')).toBe('5')
    expect(value('Shown')).toBe(true)
    expect(value('Size')).toBe('l')
    expect(value('Bare')).toBe('')
    const panel = screen.getByRole('tabpanel', { name: 'Properties' })
    expect(within(panel).queryAllByRole('button', { name: /^Reset/ })).toEqual([])
    expect(panel.querySelectorAll('.fs-prop-row__dot')).toHaveLength(0)
    expect(harness.latest()?.props).toEqual({})
  })

  it('is marked and gains a Reset once it is set, even to the default itself', async () => {
    const harness = setup({
      key: 'meter',
      type: 'Meter',
      props: { caption: { kind: 'static', value: 'Score' } },
    })
    await harness.select()

    expect(screen.queryByLabelText('Caption')).toBeNull()
    expect(screen.getByLabelText(/^Caption ?\(modified\)$/)).toHaveProperty('value', 'Score')
    await harness.user.click(screen.getByRole('button', { name: 'Reset Caption' }))
    expect(value('Caption')).toBe('Score')
    expect(harness.latest()?.props).toEqual({})
  })
})

describe('the key field', () => {
  const keyBox = (): HTMLElement => screen.getByRole('textbox', { name: /^Key/ })

  it('renames the component on Enter', async () => {
    const { user, select, node } = setup(dataField())
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'email{Enter}')

    expect(node('email')).toBeDefined()
    expect(node('emailField')).toBeUndefined()
  })

  it('keeps focus in the field it renamed from', async () => {
    // Keying `KeyField` by `node.key` would remount it on rename and drop focus
    // to `document.body`, outside `.fs-shell` and its keyboard shortcuts.
    const { user, select } = setup(dataField())
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'email{Enter}')

    expect(document.activeElement).toBe(keyBox())
  })

  it('is gone rather than stale after the rename is undone', async () => {
    /*
     * A stale draft here would redo the rename on the next blur. It cannot,
     * because undo removes `email`, the store drops the selection, and the
     * panel unmounts: safety that comes from two components agreeing.
     */
    const { user, select, node } = setup(dataField())
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'email{Enter}')
    expect(node('email')).toBeDefined()

    // The toolbar button: the shortcut deliberately does not fire while a text field has focus.
    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(node('emailField'), 'the undo did not take the rename back').toBeDefined()
    expect(node('email')).toBeUndefined()
    expect(screen.queryByRole('textbox', { name: /^Key/ })).toBeNull()
  })

  it('renames on blur as well, since leaving the field is a commit', async () => {
    const { user, select, node } = setup(dataField())
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'email')
    await user.tab()

    expect(node('email')).toBeDefined()
  })

  it('holds the draft while it is being typed, and changes nothing yet', async () => {
    const { user, select, node } = setup(dataField())
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'em')

    expect(keyBox()).toHaveProperty('value', 'em')
    expect(node('emailField'), 'the rename happened mid-word').toBeDefined()
    expect(node('em')).toBeUndefined()
  })

  it('refuses a key another component already has, and says which', async () => {
    const { user, select, node } = setup(dataField(), [{ key: 'taken', type: 'Field', props: {} }])
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'taken{Enter}')

    expect(screen.getByRole('alert').textContent).toMatch(/already used/)
    expect(keyBox().getAttribute('aria-invalid')).toBe('true')
    expect(keyBox()).toHaveProperty('value', 'emailField')
    expect(node('emailField')).toBeDefined()
    expect(node('taken')).toBeDefined()
  })

  it('refuses a key the grammar does not allow', async () => {
    const { user, select, node } = setup(dataField())
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), '2 fields{Enter}')

    expect(screen.getByRole('alert')).toBeTruthy()
    expect(node('emailField')).toBeDefined()
  })

  it('puts the real key back on Escape', async () => {
    const { user, select, node } = setup(dataField())
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'somethingElse{Escape}')

    expect(keyBox()).toHaveProperty('value', 'emailField')
    expect(node('emailField')).toBeDefined()
  })

  it("re-points the component's own condition, which names its own key", async () => {
    /*
     * A Step's `renderWhen` compares `context.step` with its own key, so a
     * rename must re-point it. Only its own: what a sibling names is a data
     * key, and a rename does not follow those.
     */
    const step: ComponentNode = {
      key: 'who',
      type: 'Field',
      props: {},
      renderWhen: {
        kind: 'condition',
        condition: {
          op: 'eq',
          left: { kind: 'context', path: 'step' },
          right: { kind: 'literal', value: 'who' },
        },
      },
    }
    const { user, select, node } = setup(step)
    await select()

    await user.clear(keyBox())
    await user.type(keyBox(), 'whoElse{Enter}')

    expect(node('whoElse')?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: 'whoElse' },
      },
    })
  })
})

describe('the data key field', () => {
  it('shows the component key when nothing overrides it, and stores nothing', async () => {
    const { select, latest } = setup(dataField())
    await select()

    const input = screen.getByLabelText('Data key')
    expect(input).toHaveProperty('value', 'emailField')
    expect(input.getAttribute('placeholder')).toBe('emailField')

    // Displaying the key must not write it: an override that repeats the key would survive a
    // rename.
    expect(latest()?.dataKey).toBeUndefined()
  })

  it('stores an override on blur', async () => {
    const { user, select, latest } = setup(dataField())
    await select()

    const input = screen.getByLabelText('Data key')
    await user.clear(input)
    await user.type(input, 'email')
    await user.tab()

    expect(latest()?.dataKey).toBe('email')
    expect(latest()?.key).toBe('emailField')
  })

  it('leaves the component key alone', async () => {
    const { user, select, latest } = setup(dataField())
    await select()

    await user.clear(screen.getByLabelText('Data key'))
    await user.type(screen.getByLabelText('Data key'), 'email')
    await user.tab()

    expect(latest()?.key).toBe('emailField')
  })

  it('removes the override when cleared', async () => {
    const { user, select, latest } = setup({ ...dataField(), dataKey: 'email' })
    await select()

    await user.clear(screen.getByLabelText('Data key'))
    await user.tab()

    expect(latest()?.dataKey).toBeUndefined()
  })

  it('removes the override when it is set back to the component key', async () => {
    const { user, select, latest } = setup({ ...dataField(), dataKey: 'email' })
    await select()

    await user.clear(screen.getByLabelText('Data key'))
    await user.type(screen.getByLabelText('Data key'), 'emailField')
    await user.tab()

    expect(latest()?.dataKey).toBeUndefined()
  })

  it('trims what it stores, and shows what it stored', async () => {
    const { user, select, latest } = setup({ ...dataField(), dataKey: 'email' })
    await select()

    const input = screen.getByLabelText('Data key')
    await user.clear(input)
    await user.type(input, '  email  ')
    await user.tab()

    expect(latest()?.dataKey).toBe('email')
    expect(input).toHaveProperty('value', 'email')
  })

  it('trims a genuinely new data key before storing it', async () => {
    const { user, select, latest } = setup(dataField())
    await select()

    const input = screen.getByLabelText('Data key')
    await user.clear(input)
    await user.type(input, '  email  ')
    await user.tab()

    expect(latest()?.dataKey).toBe('email')
    expect(input).toHaveProperty('value', 'email')
  })

  it('says what the component submits when an override is set', async () => {
    const { select } = setup({ ...dataField(), dataKey: 'email' })
    await select()

    expect(screen.getByText(/Submitted as email rather than emailField/)).toBeTruthy()
  })

  it('is absent on a component that holds no form data', async () => {
    const { select } = setup({ key: 'row', type: 'Row', props: {}, children: [] })
    await select()

    expect(screen.queryByLabelText('Data key')).toBeNull()
  })
})

describe('the colour editor', () => {
  const open = async (): Promise<ReturnType<typeof setup>> => {
    const harness = setup(dataField())
    await harness.select()
    return harness
  }

  it('keeps the text as the value and the swatch as a convenience', async () => {
    // `<input type="color">` holds only #rrggbb, so a swatch that owned the value
    // would rewrite var(--brand), transparent or rgb(...) to hex.
    const { user, latest } = await open()
    const text = screen.getByLabelText('Tint')

    await user.type(text, 'var(--brand)')
    await user.tab()

    expect(latest()?.props['tint']).toEqual({ kind: 'static', value: 'var(--brand)' })
  })

  it('shows a hex value in the swatch', async () => {
    const { user } = await open()
    await user.type(screen.getByLabelText('Tint'), '#336699')
    await user.tab()

    expect(screen.getByLabelText('Choose tint')).toHaveProperty('value', '#336699')
  })

  it('leaves a value it cannot represent exactly where it was', async () => {
    // No `#000000` swatch assertion: jsdom shows that for any unparseable
    // value, so it cannot fail.
    const { user, latest } = await open()
    const text = screen.getByLabelText('Tint')
    await user.type(text, 'transparent')
    await user.tab()

    expect(text).toHaveProperty('value', 'transparent')
    expect(latest()?.props['tint']).toEqual({ kind: 'static', value: 'transparent' })
  })

  it('writes the hex through when somebody uses the swatch', async () => {
    const { user, latest } = await open()
    await user.type(screen.getByLabelText('Tint'), 'transparent')
    await user.tab()

    fireEvent.change(screen.getByLabelText('Choose tint'), { target: { value: '#ff0000' } })

    expect(latest()?.props['tint']).toEqual({ kind: 'static', value: '#ff0000' })
    expect(screen.getByRole('textbox', { name: /^Tint/ })).toHaveProperty('value', '#ff0000')
  })

  it('keeps a gradient, which a kit background may hold', async () => {
    const { user, latest } = await open()
    await user.type(screen.getByLabelText('Tint'), 'linear-gradient(red, blue)')
    await user.tab()

    expect(screen.queryByRole('alert')).toBeNull()
    expect(latest()?.props['tint']).toEqual({
      kind: 'static',
      value: 'linear-gradient(red, blue)',
    })
  })

  it('names the swatch, since the row label belongs to the text field', async () => {
    await open()
    expect(screen.getByLabelText('Choose tint')).toBeTruthy()
  })
})

describe('the icon editor', () => {
  it('offers the vocabulary and stores a name', async () => {
    const harness = setup(dataField())
    await harness.select()

    const select = screen.getByLabelText('Glyph')
    await harness.user.selectOptions(select, 'checkbox')

    expect(harness.latest()?.props['glyph']).toEqual({ kind: 'static', value: 'checkbox' })
  })

  it('previews the chosen glyph, and nothing for an unknown name', async () => {
    const harness = setup({
      ...dataField(),
      props: { glyph: { kind: 'static', value: 'not-an-icon' } },
    })
    await harness.select()

    const preview = document.querySelector('.fs-icon-picker__preview')
    expect(preview?.querySelector('svg')).toBeNull()

    await harness.user.selectOptions(screen.getByLabelText('Glyph (modified)'), 'text')
    expect(document.querySelector('.fs-icon-picker__preview svg')).not.toBeNull()
  })
})

describe('the code editor', () => {
  it('counts its lines', async () => {
    const harness = setup(dataField())
    await harness.select()

    const area = screen.getByLabelText('Script')
    expect(screen.getByText('0 lines')).toBeTruthy()

    await harness.user.type(area, 'a')
    expect(screen.getByText('1 line')).toBeTruthy()
  })

  it('stores what was typed', async () => {
    const harness = setup(dataField())
    await harness.select()

    await harness.user.type(screen.getByLabelText('Script'), 'return 1')

    expect(harness.latest()?.props['script']).toEqual({ kind: 'static', value: 'return 1' })
  })
})

describe('the multiline editor', () => {
  it('is a textarea, not a one-line box', async () => {
    const harness = setup(dataField())
    await harness.select()

    expect(screen.getByLabelText('Notes').tagName).toBe('TEXTAREA')
  })
})

describe('the JSON editor', () => {
  it('uses product words when the JSON is invalid, and keeps the stored value', async () => {
    const extra: PropValue = { kind: 'static', value: { a: 1 } }
    const harness = setup({ ...dataField(), props: { extra } })
    await harness.select()

    const box = screen.getByRole('textbox', { name: /^Extra/ })
    await harness.user.clear(box)
    await harness.user.type(box, '{{"a":}')
    await harness.user.tab()

    expect(screen.getByRole('alert').textContent).toBe('Enter valid JSON.')
    expect(harness.latest()?.props['extra']).toEqual(extra)
  })
})

describe('the visibility row', () => {
  const pair = (): ComponentNode => ({
    key: 'website',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  const withSibling = async (): Promise<Harness> => {
    const harness = setup(pair(), [
      { key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ])
    await harness.select()
    return harness
  }

  it('starts at Always, which is what an absent renderWhen means', async () => {
    const harness = await withSibling()

    expect(screen.getByLabelText('Show when')).toHaveProperty('value', 'always')
    expect(harness.latest()?.renderWhen).toBeUndefined()
  })

  it('builds a condition against another field', async () => {
    const harness = await withSibling()

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'firstName' } },
    })
  })

  it('edits the operator through the picker', async () => {
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    await harness.user.selectOptions(screen.getByLabelText('Comparison'), 'empty')

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'empty', value: { kind: 'ref', dataKey: 'firstName' } },
    })
  })

  it('CONF-COND-02: offers every test by its name, and writes the one chosen', async () => {
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')
    const picker = (): HTMLSelectElement => {
      const [outer] = screen.getAllByLabelText<HTMLSelectElement>('Comparison')
      if (!outer) throw new Error('no operator picker')
      return outer
    }
    const tests = [
      ['is', 'eq'],
      ['is not', 'ne'],
      ['is more than', 'gt'],
      ['is at least', 'gte'],
      ['is less than', 'lt'],
      ['is at most', 'lte'],
      ['is empty', 'empty'],
      ['is not empty', 'notEmpty'],
      ['is on', 'truthy'],
      ['is off', 'falsy'],
      ['is one of', 'in'],
      ['is none of', 'notIn'],
      ['all of', 'and'],
      ['any of', 'or'],
      ['not', 'not'],
    ] as const
    expect([...picker().options].map((option) => option.textContent)).toEqual(
      tests.map(([name]) => name),
    )

    for (const [name, op] of tests) {
      await harness.user.selectOptions(picker(), name)
      expect(harness.latest()?.renderWhen, name).toMatchObject({
        kind: 'condition',
        condition: { op },
      })
    }
  })

  const morphTo = async (harness: Harness, ops: string[]): Promise<void> => {
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')
    for (const op of ops) {
      const pickers = screen.getAllByLabelText('Comparison')
      const outer = pickers[0]
      if (!outer) throw new Error('no operator picker')
      await harness.user.selectOptions(outer, op)
    }
  }

  it('carries the subject into a comparison, which needs a second operand', async () => {
    const harness = await withSibling()
    await morphTo(harness, ['eq'])

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'ref', dataKey: 'firstName' },
        right: { kind: 'literal', value: '' },
      },
    })
  })

  it('carries it into a membership test, which starts with no options', async () => {
    const harness = await withSibling()
    await morphTo(harness, ['in'])

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'in', value: { kind: 'ref', dataKey: 'firstName' }, options: [] },
    })
  })

  it('wraps the condition when it becomes a group, rather than dropping it', async () => {
    const harness = await withSibling()
    await morphTo(harness, ['and'])

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'and',
        conditions: [{ op: 'notEmpty', value: { kind: 'ref', dataKey: 'firstName' } }],
      },
    })
  })

  it('wraps it in a not the same way', async () => {
    const harness = await withSibling()
    await morphTo(harness, ['not'])

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'firstName' } },
        op: 'not',
      },
    })
  })

  it('carries the first inner condition back out when a group becomes a scalar', async () => {
    const harness = await withSibling()
    await morphTo(harness, ['and', 'empty'])

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'empty', value: { kind: 'ref', dataKey: 'firstName' } },
    })
  })

  it('carries the subject out of a not as well', async () => {
    const harness = await withSibling()
    await morphTo(harness, ['not', 'empty'])

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'empty', value: { kind: 'ref', dataKey: 'firstName' } },
    })
  })

  it('CONF-COND-08: carries the compared value out of a group, however deep', async () => {
    const compared = {
      op: 'gt',
      left: { kind: 'ref', dataKey: 'firstName' },
      right: { kind: 'literal', value: 18 },
    }
    const harness = setup(
      {
        ...pair(),
        renderWhen: {
          kind: 'condition',
          condition: { op: 'or', conditions: [{ op: 'not', condition: compared }] },
        } as PropValue,
      },
      [{ key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } }],
    )
    await harness.select()

    await harness.user.selectOptions(screen.getAllByLabelText('Comparison')[0]!, 'lt')

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { ...compared, op: 'lt' },
    })
  })

  it('CONF-COND-17: names an answer by its label, and by its name alone where two labels share it', async () => {
    const field = (key: string, label: string, dataKey = key): ComponentNode => ({
      key,
      dataKey,
      type: 'Field',
      props: { label: { kind: 'static', value: label } },
      schema: { type: 'string', validations: [] },
    })
    const harness = setup(
      {
        key: 'rows',
        type: 'List',
        props: {},
        schema: { type: 'array' },
        children: [pair(), field('inner', 'Licence number', 'textField')],
      },
      [
        field('textField', 'Full name'),
        field('home', 'Home phone', 'phone'),
        field('work', 'Work phone', 'phone'),
      ],
    )
    await harness.selectKey('website')
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    const texts = [...screen.getByLabelText<HTMLSelectElement>('Subject').options].map((option) => [
      option.value,
      option.textContent,
    ])
    expect(texts).toEqual(
      expect.arrayContaining([
        ['row:textField', 'Licence number — textField'],
        ['form:textField', 'Full name — textField'],
        ['form:phone', 'phone'],
      ]),
    )
  })

  describe('the test a condition starts with', () => {
    const answers: ComponentNode[] = [
      { key: 'agree', type: 'Field', props: {}, schema: { type: 'boolean', validations: [] } },
      { key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ]

    it('CONF-COND-15, CONF-COND-16: is "is on" for a yes or no answer, and follows the answer until one is chosen', async () => {
      const harness = setup(pair(), answers)
      await harness.select()
      await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')
      const test = (): string => screen.getByLabelText<HTMLSelectElement>('Comparison').value
      expect(test()).toBe('truthy')

      await harness.user.selectOptions(screen.getByLabelText('Subject'), 'form:firstName')
      expect(test()).toBe('notEmpty')
      await harness.user.selectOptions(screen.getByLabelText('Subject'), 'form:agree')
      expect(test()).toBe('truthy')

      await harness.user.selectOptions(screen.getByLabelText('Comparison'), 'falsy')
      await harness.user.selectOptions(screen.getByLabelText('Subject'), 'form:firstName')
      expect(test()).toBe('falsy')
    })

    it.each([
      ['the row with yes or no and the form with text', 'boolean', 'string'],
      ['the row with text and the form with yes or no', 'string', 'boolean'],
    ] as const)(
      'CONF-COND-15: reads the scope picked when one name is answered by %s',
      async (_what, row, form) => {
        const named = (key: string, type: 'boolean' | 'string'): ComponentNode => ({
          key,
          dataKey: 'agree',
          type: 'Field',
          props: {},
          schema: { type, validations: [] },
        })
        const harness = setup(
          {
            key: 'rows',
            type: 'List',
            props: {},
            schema: { type: 'array' },
            // One box down, so the row is not the picked component's direct parent.
            children: [
              { key: 'box', type: 'Row', props: {}, children: [pair()] },
              named('inner', row),
            ],
          },
          [named('outer', form)],
        )
        const startsWith = { boolean: 'truthy', string: 'notEmpty' }
        await harness.selectKey('website')
        await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

        await harness.user.selectOptions(screen.getByLabelText('Subject'), 'row:agree')
        expect(screen.getByLabelText('Comparison')).toHaveProperty('value', startsWith[row])
        await harness.user.selectOptions(screen.getByLabelText('Subject'), 'form:agree')
        expect(screen.getByLabelText('Comparison')).toHaveProperty('value', startsWith[form])
      },
    )

    it('CONF-COND-16: suits the answer picked for a condition that named none', async () => {
      const harness = setup(
        {
          ...pair(),
          renderWhen: {
            kind: 'condition',
            condition: { op: 'notEmpty', value: { kind: 'literal', value: '' } },
          },
        },
        answers,
      )
      await harness.select()
      await harness.user.selectOptions(screen.getByLabelText('Subject source'), 'ref')
      await harness.user.selectOptions(screen.getByLabelText('Subject'), 'form:agree')

      expect(screen.getByLabelText('Comparison')).toHaveProperty('value', 'truthy')
    })
  })

  it('A11Y-SR-25: groups each nested condition under its position', async () => {
    const test = { op: 'truthy', value: { kind: 'ref', dataKey: 'firstName' } }
    const harness = setup(
      {
        ...pair(),
        renderWhen: {
          kind: 'condition',
          condition: { op: 'and', conditions: [test, { op: 'not', condition: test }] },
        } as PropValue,
      },
      [{ key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } }],
    )
    await harness.select()

    for (const name of ['1', '2', '2, negated']) {
      const group = screen.getByRole('group', { name: 'Show when condition ' + name })
      expect(within(group).getByLabelText('Subject')).toBeTruthy()
    }
  })

  it('keeps all of, any of and not apart from the tests', async () => {
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    const group = within(screen.getByLabelText('Comparison')).getByRole('group', {
      name: 'Combine conditions',
    })
    expect(
      within(group)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['all of', 'any of', 'not'])
  })

  it('shows a subject the document names but the form no longer has', async () => {
    // A `<select>` with no matching option shows its first, so without the
    // extra option the panel would show a subject the document does not hold.
    const node = pair()
    const harness = setup(
      {
        ...node,
        renderWhen: {
          kind: 'condition',
          condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'renamedAway' } },
        },
      },
      [{ key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } }],
    )
    await harness.select()

    const subject = screen.getByLabelText<HTMLSelectElement>('Subject')
    expect(subject.value).toBe('form:renamedAway')
    expect([...subject.querySelectorAll('option')].map((o) => o.textContent)).toContain(
      'renamedAway',
    )

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'renamedAway' } },
    })
  })

  it('removes renderWhen when set back to Always', async () => {
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')
    expect(harness.latest()?.renderWhen).toBeDefined()

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'always')

    expect(harness.latest()?.renderWhen).toBeUndefined()
  })

  it('switches to an expression for what a condition cannot say', async () => {
    const harness = await withSibling()

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'computed')

    expect(harness.latest()?.renderWhen).toEqual({ kind: 'computed', expression: '' })
  })

  it('describes the expression box with what no evaluator does to visibility', async () => {
    const harness = await withSibling()

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'computed')

    const note = screen
      .getByRole('textbox', { name: 'Show when expression' })
      .getAttribute('aria-describedby')
    const text = window.document.getElementById(note ?? '')?.textContent
    expect(text).toMatch(/no evaluator/)
    expect(text).toMatch(/hides the component/)
    expect(text).not.toMatch(/still renders/)
  })

  it('refuses a condition when there is no other field to test', async () => {
    const harness = setup(pair())
    await harness.select()

    const option = screen
      .getByLabelText('Show when')
      .querySelector<HTMLOptionElement>('option[value="condition"]')

    expect(option?.disabled).toBe(true)
    expect(screen.getByText(/nothing to test against/)).toBeTruthy()
  })

  it.each([
    ['static true', { kind: 'static', value: true }, 'other'],
    ['static false', { kind: 'static', value: false }, 'never'],
    ['a translation key', { kind: 'i18n', key: 'x' }, 'other'],
    ['an expression', { kind: 'computed', expression: 'a' }, 'computed'],
  ])('reads %s out of a hand-edited document as %s', async (_label, renderWhen, expected) => {
    const harness = setup({ ...dataField(), renderWhen: renderWhen as PropValue }, [
      { key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ])
    await harness.select()

    expect(screen.getByLabelText('Show when')).toHaveProperty('value', expected)
  })

  it('lets an unrecognised rule be cleared, which is why it is not named Always', async () => {
    const harness = setup({ ...dataField(), renderWhen: { kind: 'i18n', key: 'x' } }, [
      { key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ])
    await harness.select()

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'always')

    expect(harness.latest()?.renderWhen).toBeUndefined()
  })

  it('sets a static false for Never, which is not the same as absent', async () => {
    const harness = await withSibling()

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'never')

    expect(harness.latest()?.renderWhen).toEqual({ kind: 'static', value: false })
  })

  it('offers every field to a component that has none of its own', async () => {
    // The sibling has to share the container's key, or the filter removes
    // nothing and the test passes against the bug it was written for.
    const container: ComponentNode = { key: 'country', type: 'Row', props: {}, children: [] }
    const harness = setup(container, [
      {
        key: 'countryField',
        dataKey: 'country',
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [] },
      },
    ])
    await harness.select()

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')
    const options = [...screen.getByLabelText('Subject').querySelectorAll('option')].map((o) =>
      o.value.replace(/^(form|row):/, ''),
    )

    expect(options).toContain('country')
  })

  it('CONF-COND-18: calls what the host supplies a website value', async () => {
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    const sources = within(screen.getByLabelText('Subject source')).getAllByRole('option')
    expect(sources.map((source) => source.textContent)).toEqual(['Field', 'Value', 'Website value'])
  })

  it('tests against something the host knows instead of a field', async () => {
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    await harness.user.selectOptions(screen.getByLabelText('Subject source'), 'context')
    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'context', path: '' } },
    })

    await harness.user.type(screen.getByLabelText('Subject'), 'user.role')
    await harness.user.tab()
    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'context', path: 'user.role' } },
    })
  })

  it('does not carry a data key across into a context path', async () => {
    // Field `email` becoming context path `email` reads plausibly and tests
    // something else; empty is visibly unfinished.
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    await harness.user.selectOptions(screen.getByLabelText('Subject source'), 'context')

    expect(screen.getByLabelText('Subject')).toHaveProperty('value', '')
  })

  it('shows a stored context operand as one, rather than as a blank value', async () => {
    const harness = setup(
      {
        key: 'website',
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [] },
        renderWhen: {
          kind: 'condition',
          condition: { op: 'truthy', value: { kind: 'context', path: 'user.role' } },
        },
      },
      [{ key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } }],
    )
    await harness.select()

    expect(screen.getByLabelText('Subject source')).toHaveProperty('value', 'context')
    expect(screen.getByLabelText('Subject')).toHaveProperty('value', 'user.role')
  })

  it('does not offer the component its own field', async () => {
    const harness = await withSibling()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    const options = [...screen.getByLabelText('Subject').querySelectorAll('option')].map((o) =>
      o.value.replace(/^(form|row):/, ''),
    )
    expect(options).toContain('firstName')
    expect(options).not.toContain('website')
  })
})

describe('the condition binding mode', () => {
  const field = (): ComponentNode => ({
    key: 'website',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  const sibling: ComponentNode = {
    key: 'firstName',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  }

  it('binds the property to a condition when chosen', async () => {
    const harness = setup(field(), [sibling])
    await harness.select()

    await harness.user.selectOptions(screen.getByLabelText('Locked binding'), 'condition')

    expect(harness.latest()?.props['locked']).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'website' } },
    })
  })

  it('CONF-PROP-14: marks a property bound to a condition as modified', async () => {
    const condition = { op: 'truthy', value: { kind: 'ref', dataKey: 'website' } } as const
    const harness = setup({ ...field(), props: { locked: { kind: 'condition', condition } } })
    await harness.select()

    const group = screen.getByRole('group', { name: /^Locked ?\(modified\)$/ })
    expect(within(group).getByLabelText('Comparison')).toBeTruthy()
  })

  it('names a stored kind the kit does not offer, and lets the author return to a value', async () => {
    const translated: PropValue = { kind: 'i18n', key: 'locked' }
    const harness = setup({ ...field(), props: { locked: translated } })
    await harness.select()

    const picker = screen.getByLabelText<HTMLSelectElement>('Locked binding')
    expect(picker.selectedOptions[0]?.textContent).toBe('Translation')
    await harness.user.selectOptions(picker, 'static')

    expect(harness.latest()?.props['locked']).toBeUndefined()
  })

  it('refuses the mode when no field is available to seed it', async () => {
    const harness = setup({ key: 'website', type: 'Field', props: {} })
    await harness.select()

    const option = screen
      .getByLabelText('Locked binding')
      .querySelector<HTMLOptionElement>('option[value="condition"]')

    expect(option?.disabled).toBe(true)
  })
})

describe('a literal the plain grammar cannot spell', () => {
  const withCondition = (literal: unknown): ComponentNode =>
    ({
      ...dataField(),
      renderWhen: {
        kind: 'condition',
        condition: {
          op: 'eq',
          left: { kind: 'ref', dataKey: 'firstName' },
          right: { kind: 'literal', value: literal },
        },
      },
    }) as ComponentNode

  const open = async (literal: unknown): Promise<ReturnType<typeof setup>> => {
    const harness = setup(withCondition(literal), [
      { key: 'firstName', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ])
    await harness.select()
    return harness
  }

  it('shows an object literal as JSON rather than as an empty box', async () => {
    await open({ a: 1 })
    expect(screen.getByDisplayValue('{"a":1}')).toBeTruthy()
  })

  it('shows null as null', async () => {
    await open(null)
    expect(screen.getByDisplayValue('null')).toBeTruthy()
  })

  it('lets a quoted string be authored as a string', async () => {
    const harness = await open('x')
    const box = screen.getByDisplayValue('x')
    await harness.user.clear(box)
    await harness.user.type(box, '"true"')
    await harness.user.tab()

    const condition = harness.latest()?.renderWhen
    expect(condition).toMatchObject({
      condition: { right: { kind: 'literal', value: 'true' } },
    })
  })

  it('still reads an unquoted true as the boolean', async () => {
    const harness = await open('x')
    const box = screen.getByDisplayValue('x')
    await harness.user.clear(box)
    await harness.user.type(box, 'true')
    await harness.user.tab()

    expect(harness.latest()?.renderWhen).toMatchObject({
      condition: { right: { kind: 'literal', value: true } },
    })
  })
})

describe('the condition editor survives a hand-edited document', () => {
  const withRenderWhen = (condition: unknown): ComponentNode => ({
    key: 'website',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
    renderWhen: { kind: 'condition', condition } as PropValue,
  })

  const malformed: unknown[] = [
    { op: 'in', value: { kind: 'ref', dataKey: 'a' }, options: 'not-a-list' },
    { op: 'and', conditions: 'not-a-list' },
    { op: 'or', conditions: null },
    { op: 'not' },
    { op: 'eq' },
    { op: 'eq', left: null, right: { kind: 'literal', value: 1 } },
    { op: 'eq', left: 'nonsense', right: null },
    { op: 'truthy', value: null },
    { op: 'in', value: { kind: 'ref' }, options: [] },
    { op: 'and', conditions: [null] },
    { op: 'or', conditions: [{ op: 'truthy', value: { kind: 'ref', dataKey: 'a' } }, 'nonsense'] },
    { op: 'not', condition: null },
    { op: 'and', conditions: [{ op: 'and', conditions: [null] }] },
    { op: 'sorcery' },
    { op: 'and', conditions: [{ op: 'sorcery' }] },
  ]

  it('draws an operator it does not know as one it does', async () => {
    const harness = setup(withRenderWhen({ op: 'sorcery' }))
    await harness.select()

    // Not the select's value alone: React selects the first enabled option when none
    // matches. A real operator draws operands; `sorcery` draws none.
    expect(screen.getByLabelText('Subject')).toBeTruthy()
    expect(screen.getByLabelText('Comparison')).toHaveProperty('value', 'truthy')
  })

  it.each(['and', 'or'])('lets a condition be added to an %s that holds no list', async (op) => {
    const harness = setup(withRenderWhen({ op }), [
      { key: 'other', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ])
    await harness.select()

    await harness.user.click(screen.getByRole('button', { name: 'Add condition' }))

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op, conditions: [{ op: 'notEmpty', value: { kind: 'ref', dataKey: 'other' } }] },
    })
  })

  it('draws the test a not leaves out, so it can be filled in', async () => {
    const harness = setup(withRenderWhen({ op: 'not' }))
    await harness.select()

    await harness.user.type(screen.getByLabelText('Subject'), 'yes')
    await harness.user.tab()

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'not',
        condition: { op: 'truthy', value: { kind: 'literal', value: 'yes' } },
      },
    })
  })

  it('keeps a test it cannot draw when the not around it becomes a group', async () => {
    const unknown = { op: 'sorcery', value: { kind: 'ref', dataKey: 'website' } }
    const harness = setup(withRenderWhen({ op: 'not', condition: unknown }))
    await harness.select()

    await harness.user.selectOptions(screen.getAllByLabelText('Comparison')[0]!, 'and')

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'and', conditions: [{ op: 'not', condition: unknown }] },
    })
  })

  it('finds the test to keep past a group that holds none', async () => {
    const kept = {
      op: 'gt',
      left: { kind: 'ref', dataKey: 'website' },
      right: { kind: 'literal', value: 3 },
    }
    const harness = setup(
      withRenderWhen({ op: 'and', conditions: [{ op: 'or', conditions: [] }, kept] }),
    )
    await harness.select()

    await harness.user.selectOptions(screen.getAllByLabelText('Comparison')[0]!, 'lt')

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { ...kept, op: 'lt' },
    })
  })

  it.each(malformed.map((c) => [JSON.stringify(c), c] as const))(
    'renders %s without crashing',
    async (_label, condition) => {
      const harness = setup(withRenderWhen(condition))
      await harness.select()

      expect(screen.getByLabelText('Show when')).toHaveProperty('value', 'condition')
    },
  )
})

describe('membership options', () => {
  const listy = (): ComponentNode => ({
    key: 'website',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
    renderWhen: {
      kind: 'condition',
      condition: { op: 'in', value: { kind: 'ref', dataKey: 'website' }, options: [] },
    },
  })

  it('lets a newline be typed at all', async () => {
    const harness = setup(listy())
    await harness.select()

    const box = screen.getByLabelText('Options, one per line')
    await harness.user.clear(box)
    await harness.user.type(box, 'a{enter}b')

    expect(box).toHaveProperty('value', 'a\nb')
  })

  it('keeps an empty and a many-line option when another one is edited', async () => {
    const harness = setup({
      ...listy(),
      renderWhen: {
        kind: 'condition',
        condition: {
          op: 'in',
          value: { kind: 'ref', dataKey: 'website' },
          options: ['', 'one\ntwo', ' padded ', null, 'null', 'last'],
        },
      },
    })
    await harness.select()

    const box = screen.getByLabelText('Options, one per line')
    expect(box).toHaveProperty('value', '""\n"one\\ntwo"\n" padded "\nnull\n"null"\nlast')
    await harness.user.type(box, '!')
    await harness.user.tab()

    expect(harness.latest()?.renderWhen).toMatchObject({
      condition: { options: ['', 'one\ntwo', ' padded ', null, 'null', 'last!'] },
    })
  })

  it('drops blank lines and trims the rest', async () => {
    const harness = setup(listy())
    await harness.select()

    const box = screen.getByLabelText('Options, one per line')
    await harness.user.clear(box)
    await harness.user.type(box, ' GB {enter}   {enter}IE{enter}')
    await harness.user.tab()

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'in', value: { kind: 'ref', dataKey: 'website' }, options: ['GB', 'IE'] },
    })
  })

  it('reads a number as a number, so an ordering test can work', async () => {
    const harness = setup(listy())
    await harness.select()

    const box = screen.getByLabelText('Options, one per line')
    await harness.user.clear(box)
    await harness.user.type(box, '18{enter}21')
    await harness.user.tab()

    const condition = harness.latest()?.renderWhen
    expect(condition?.kind === 'condition' && condition.condition).toMatchObject({
      options: [18, 21],
    })
  })

  it('re-syncs when the document changes underneath', async () => {
    const harness = setup(listy())
    await harness.select()

    const box = screen.getByLabelText('Options, one per line')
    await harness.user.clear(box)
    await harness.user.type(box, 'GB{enter}IE')
    await harness.user.tab()
    expect(box).toHaveProperty('value', 'GB\nIE')

    await harness.user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(screen.getByLabelText('Options, one per line')).toHaveProperty('value', '')
  })
})

describe('removing a nested condition', () => {
  const twoLists = (): ComponentNode => ({
    key: 'website',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'or',
        conditions: [
          { op: 'in', value: { kind: 'ref', dataKey: 'website' }, options: ['first'] },
          { op: 'in', value: { kind: 'ref', dataKey: 'website' }, options: ['second'] },
        ],
      },
    },
  })

  it('adds a row when Add condition is clicked', async () => {
    const harness = setup(twoLists(), [
      { key: 'other', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ])
    await harness.select()

    expect(screen.getAllByRole('button', { name: /^Remove Show when condition/ })).toHaveLength(2)

    await harness.user.click(screen.getByRole('button', { name: 'Add condition' }))

    expect(screen.getAllByRole('button', { name: /^Remove Show when condition/ })).toHaveLength(3)

    const held = harness.latest()?.renderWhen
    const condition = held?.kind === 'condition' ? held.condition : undefined
    expect(
      condition && 'conditions' in condition && Array.isArray(condition.conditions)
        ? condition.conditions.length
        : 0,
    ).toBe(3)

    const clauses =
      condition && 'conditions' in condition && Array.isArray(condition.conditions)
        ? condition.conditions
        : []
    const added = clauses[2] as { value?: { dataKey?: string }; left?: { dataKey?: string } }
    expect(added?.left?.dataKey ?? added?.value?.dataKey).toBe('other')
  })

  it('offers no way to add a clause when there is no field to read', async () => {
    const harness = setup(twoLists())
    await harness.select()

    const add = screen.getByRole('button', { name: 'Add condition' })
    expect(add.hasAttribute('disabled')).toBe(true)
  })

  it('leaves the surviving row showing its own options', async () => {
    const harness = setup(twoLists())
    await harness.select()

    const boxes = screen.getAllByLabelText('Options, one per line')
    expect(boxes.map((b) => (b as HTMLTextAreaElement).value)).toEqual(['first', 'second'])

    await harness.user.click(screen.getByRole('button', { name: 'Remove Show when condition 1' }))

    const remaining = screen.getAllByLabelText('Options, one per line')
    expect(remaining).toHaveLength(1)
    expect(remaining[0]).toHaveProperty('value', 'second')
  })

  it('does not carry an uncommitted draft onto the surviving row', async () => {
    const harness = setup(twoLists())
    await harness.select()

    const boxes = screen.getAllByLabelText('Options, one per line')
    await harness.user.clear(boxes[0] as HTMLElement)
    await harness.user.type(boxes[0] as HTMLElement, 'typed-but-not-committed')

    expect(boxes[0]).toHaveProperty('value', 'typed-but-not-committed')

    await harness.user.click(screen.getByRole('button', { name: 'Remove Show when condition 1' }))

    const remaining = screen.getAllByLabelText('Options, one per line')
    expect(remaining[0]).toHaveProperty('value', 'second')
  })

  it("names a group's Remove apart from the Remove of each condition inside it", async () => {
    const age = { kind: 'ref', dataKey: 'age' } as const
    const harness = setup({
      ...twoLists(),
      renderWhen: {
        kind: 'condition',
        condition: {
          op: 'and',
          conditions: [
            {
              op: 'not',
              condition: {
                op: 'or',
                conditions: [
                  { op: 'notEmpty', value: age },
                  { op: 'in', value: age, options: ['inner'] },
                ],
              },
            },
            { op: 'in', value: age, options: ['outer'] },
          ],
        },
      },
    })
    await harness.select()

    const names = screen
      .getAllByRole('button', { name: /^Remove Show when condition/ })
      .map((button) => button.getAttribute('aria-label'))
    expect(names).toEqual([
      'Remove Show when condition 1',
      'Remove Show when condition 1.1',
      'Remove Show when condition 1.2',
      'Remove Show when condition 2',
    ])

    await harness.user.click(screen.getByRole('button', { name: 'Remove Show when condition 1.2' }))

    const boxes = screen.getAllByLabelText('Options, one per line')
    expect(boxes.map((b) => (b as HTMLTextAreaElement).value)).toEqual(['outer'])
    expect(screen.getByRole('button', { name: 'Remove Show when condition 1' })).toBeTruthy()
  })
})

/**
 * A `ref` with no scope reads the top level, so a row condition left at that
 * default hides its component and `validateForm` skips every rule beneath it.
 */
describe('a condition authored inside a row', () => {
  // No key equals its data key, so addressing by key and by data key differ.
  const field = (key: string, dataKey: string): ComponentNode => ({
    key,
    type: 'Field',
    props: {},
    dataKey,
    schema: { type: 'string', validations: [] },
  })

  const list = (renderWhen?: ComponentNode['renderWhen']): ComponentNode => ({
    key: 'contactList',
    type: 'List',
    props: {},
    dataKey: 'contacts',
    schema: { type: 'array', validations: [] },
    children: [
      { ...field('rowEmail', 'email'), ...(renderWhen ? { renderWhen } : {}) },
      field('rowKind', 'kind'),
      field('rowNote', 'note'),
    ],
  })

  const topLevel = field('nameField', 'fullName')

  const rowScoped = (dataKey: string): ComponentNode['renderWhen'] => ({
    kind: 'condition',
    condition: { op: 'truthy', value: { kind: 'ref', dataKey, scope: 'row' } },
  })

  const subject = (): HTMLElement => screen.getByLabelText('Subject')

  it('keeps the row scope when the field it tests is changed', async () => {
    const harness = setup(list(rowScoped('kind')), [topLevel])
    await harness.selectKey('rowEmail')

    await harness.user.selectOptions(subject(), 'row:note')

    expect(harness.node('rowEmail')?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'note', scope: 'row' } },
    })
  })

  it('can author the row scope in the first place', async () => {
    // Starting from a form-scoped condition, so the assertion is that the
    // picker *wrote* the scope rather than that it was already there.
    const harness = setup(
      list({
        kind: 'condition',
        condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'fullName' } },
      }),
      [topLevel],
    )
    await harness.selectKey('rowEmail')

    await harness.user.selectOptions(subject(), 'row:kind')

    expect(harness.node('rowEmail')?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'kind', scope: 'row' } },
    })
  })

  it('seeds a fresh condition on the row rather than on the form', async () => {
    const harness = setup(list(), [topLevel])
    await harness.selectKey('rowEmail')

    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    expect(harness.node('rowEmail')?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'kind', scope: 'row' } },
    })
  })

  it('writes no scope for a field at the top level, because absent means the form', async () => {
    const harness = setup(list(rowScoped('kind')), [topLevel])
    await harness.selectKey('rowEmail')

    await harness.user.selectOptions(subject(), 'form:fullName')

    expect(harness.node('rowEmail')?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'fullName' } },
    })
  })

  it('separates the row from the form in the list it offers', async () => {
    const harness = setup(list(rowScoped('kind')), [topLevel])
    await harness.selectKey('rowEmail')

    const groups = Array.from(subject().querySelectorAll('optgroup')).map((group) => [
      group.label,
      Array.from(group.querySelectorAll('option')).map((option) => option.value),
    ])

    expect(groups).toEqual([
      ['This row', ['row:kind', 'row:note']],
      // The repeater's own key is a top-level answer: it holds the list, which `is empty` is a fair
      // thing to test.
      ['This form', ['form:contacts', 'form:fullName']],
    ])
  })

  it('offers no groups at all outside a row', async () => {
    const harness = setup(topLevel, [field('other', 'phone')])
    await harness.select()
    await harness.user.selectOptions(screen.getByLabelText('Show when'), 'condition')

    expect(subject().querySelectorAll('optgroup')).toHaveLength(0)
    expect(harness.node('nameField')?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'phone' } },
    })
  })
})

describe('moving focus through a membership condition', () => {
  const stored = (options: unknown[]): ComponentNode => ({
    key: 'website',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'in',
        value: { kind: 'ref', dataKey: 'website' },
        options: options as never,
      },
    },
  })

  it('leaves the stored options byte-identical', async () => {
    // Both survive a render and are changed by a parse.
    const harness = setup(stored(['007', ' x ']))
    await harness.select()

    const box = screen.getByLabelText('Options, one per line')
    box.focus()
    await harness.user.tab()

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'in', value: { kind: 'ref', dataKey: 'website' }, options: ['007', ' x '] },
    })
  })

  it('records no edit at all', async () => {
    const harness = setup(stored([18, 21]))
    await harness.select()

    const before = harness.latest()

    const box = screen.getByLabelText('Options, one per line')
    box.focus()
    await harness.user.tab()

    // Same object, not merely an equal one: tree operations are immutable, so a
    // commit that changed nothing would still hand back a new document.
    expect(harness.latest()).toBe(before)
  })

  it('still commits an edit that was actually made', async () => {
    const harness = setup(stored(['007']))
    await harness.select()

    const box = screen.getByLabelText('Options, one per line')
    await harness.user.clear(box)
    await harness.user.type(box, 'GB')
    await harness.user.tab()

    expect(harness.latest()?.renderWhen).toEqual({
      kind: 'condition',
      condition: { op: 'in', value: { kind: 'ref', dataKey: 'website' }, options: ['GB'] },
    })
  })
})

describe('the data key field and undo', () => {
  const named = (): ComponentNode => ({
    key: 'emailField',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  it('shows the key the document holds after an undo', async () => {
    const harness = setup(named())
    await harness.select()

    const input = screen.getByLabelText('Data key')
    await harness.user.clear(input)
    await harness.user.type(input, 'primaryEmail')
    await harness.user.tab()
    expect(harness.node('emailField')?.dataKey).toBe('primaryEmail')

    await harness.user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(screen.getByLabelText('Data key')).toHaveProperty('value', 'emailField')
  })

  it('does not write the stale text back on the next blur', async () => {
    const harness = setup(named())
    await harness.select()

    const input = screen.getByLabelText('Data key')
    await harness.user.clear(input)
    await harness.user.type(input, 'primaryEmail')
    await harness.user.tab()

    await harness.user.click(screen.getByRole('button', { name: 'Undo' }))
    await harness.user.click(screen.getByLabelText('Data key'))
    await harness.user.tab()

    expect(harness.node('emailField')?.dataKey).toBeUndefined()
  })

  it('keeps an edit in progress when the document changes elsewhere', async () => {
    const harness = setup(named())
    await harness.select()

    const input = screen.getByLabelText('Data key')
    await harness.user.clear(input)
    await harness.user.type(input, 'halfTyped')

    expect(input).toHaveProperty('value', 'halfTyped')
    expect(harness.node('emailField')?.dataKey).toBeUndefined()
  })
})

describe('typing a literal into a condition', () => {
  const listy = (): ComponentNode => ({
    key: 'website',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'ref', dataKey: 'website' },
        right: { kind: 'literal', value: '' },
      },
    },
  })

  const stored = (harness: Harness): unknown => {
    const visibility = harness.node('website')?.renderWhen
    return visibility?.kind === 'condition' && 'right' in visibility.condition
      ? visibility.condition.right
      : undefined
  }

  it.each([
    ['a postcode with a leading zero', '01234', '01234'],
    ['a phone number', '+441234567890', '+441234567890'],
    ['a version', '1.50', '1.50'],
    ['something in exponent form', '1e3', '1e3'],
    ['a word JSON cannot hold as a number', 'Infinity', 'Infinity'],
  ])('keeps %s as text', async (_what, typed, expected) => {
    const harness = setup(listy())
    await harness.select()

    const right = screen.getByLabelText('Right')
    await harness.user.clear(right)
    await harness.user.type(right, typed)
    await harness.user.tab()

    expect(stored(harness)).toEqual({ kind: 'literal', value: expected })
  })

  it.each([
    ['a whole number', '18', 18],
    ['a negative', '-4', -4],
    ['a decimal', '1.5', 1.5],
    ['zero', '0', 0],
  ])('still reads %s as a number', async (_what, typed, expected) => {
    const harness = setup(listy())
    await harness.select()

    const right = screen.getByLabelText('Right')
    await harness.user.clear(right)
    await harness.user.type(right, typed)
    await harness.user.tab()

    expect(stored(harness)).toEqual({ kind: 'literal', value: expected })
  })

  it('still reads true and false as booleans', async () => {
    const harness = setup(listy())
    await harness.select()

    const right = screen.getByLabelText('Right')
    await harness.user.clear(right)
    await harness.user.type(right, 'true')
    await harness.user.tab()

    expect(stored(harness)).toEqual({ kind: 'literal', value: true })
  })
})

describe('the select editor and a value that is not a string', () => {
  const weightSelect = (): HTMLSelectElement => {
    const element = document.querySelector('[id$="fs-prop-weight"]')
    if (!(element instanceof HTMLSelectElement)) throw new Error('no Weight select')
    return element
  }

  const withSelect = (): ComponentNode => ({
    key: 'field',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  it('stores the number the kit declared, not its spelling', async () => {
    const { user, latest, select } = setup(withSelect())
    await select()

    await user.selectOptions(weightSelect(), '2')

    expect(latest()?.props?.['weight']).toEqual({ kind: 'static', value: 2 })
  })

  it('stores a boolean the same way', async () => {
    const { user, latest, select } = setup(withSelect())
    await select()

    await user.selectOptions(weightSelect(), 'false')

    expect(latest()?.props?.['weight']).toEqual({ kind: 'static', value: false })
  })

  it('shows the stored value as selected when it comes back', async () => {
    const { user, latest, select } = setup(withSelect())
    await select()

    await user.selectOptions(weightSelect(), '2')
    expect(latest()?.props?.['weight']).toEqual({ kind: 'static', value: 2 })
    expect(weightSelect().value).toBe('2')
  })

  it('still clears back to no value at all', async () => {
    const { user, latest, select } = setup(withSelect())
    await select()

    await user.selectOptions(weightSelect(), '2')
    await user.selectOptions(weightSelect(), '')

    expect(latest()?.props?.['weight']).toBeUndefined()
  })
})

describe('a visibility condition and the undo stack', () => {
  const sibling = (): ComponentNode => ({
    key: 'other',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  it('is reachable by undo after choosing Always, and by redo after that', async () => {
    // Authored, not loaded: coalescing only replaces an entry a labelled edit
    // wrote, so a preloaded condition could not fail this.
    const { user, latest, select } = setup(
      { key: 'field', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
      [sibling()],
    )
    await select()

    await user.selectOptions(screen.getByLabelText('Show when'), 'condition')
    const authored = latest()?.renderWhen
    expect(authored).toBeDefined()

    await user.selectOptions(screen.getByLabelText('Show when'), 'always')
    expect(latest()?.renderWhen).toBeUndefined()

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(latest()?.renderWhen, 'the condition was destroyed rather than undone').toEqual(authored)

    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(latest()?.renderWhen).toBeUndefined()
  })

  it('still folds a run of typing into one entry rather than one per keystroke', async () => {
    const { user, latest, select } = setup(
      { key: 'field', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
      [sibling()],
    )
    await select()

    await user.selectOptions(screen.getByLabelText('Show when'), 'computed')
    await user.type(screen.getByLabelText('Show when expression'), 'abc')
    expect(latest()?.renderWhen).toEqual({ kind: 'computed', expression: 'abc' })

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(latest()?.renderWhen).toBeUndefined()
  })
})

describe('the options a membership condition holds', () => {
  const withOptions = (options: unknown[]): ComponentNode => ({
    key: 'field',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'in',
        value: { kind: 'ref', dataKey: 'other' },
        options: options as never,
      },
    },
  })

  const sibling = (): ComponentNode => ({
    key: 'other',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  const optionsBox = (): HTMLTextAreaElement =>
    screen.getByLabelText<HTMLTextAreaElement>('Options, one per line')

  it('shows an object option rather than a blank line', async () => {
    const { select } = setup(withOptions([{ a: 1 }, 'GB']), [sibling()])
    await select()

    expect(optionsBox().value.split('\n')).toEqual(['{"a":1}', 'GB'])
  })

  it('keeps an object option when an unrelated line is edited', async () => {
    const { user, latest, select } = setup(withOptions([{ a: 1 }, 'GB']), [sibling()])
    await select()

    await user.click(optionsBox())
    await user.keyboard('{End}X')
    await user.tab()

    const condition = latest()?.renderWhen
    expect(condition?.kind).toBe('condition')
    expect(condition?.kind === 'condition' ? condition.condition : undefined).toMatchObject({
      options: [{ a: 1 }, 'GBX'],
    })
  })

  it('keeps a stored string that is spelled like a number', async () => {
    const { user, latest, select } = setup(withOptions(['18', 'GB']), [sibling()])
    await select()

    expect(optionsBox().value.split('\n')).toEqual(['"18"', 'GB'])

    await user.click(optionsBox())
    await user.keyboard('{End}X')
    await user.tab()

    const condition = latest()?.renderWhen
    expect(condition?.kind === 'condition' ? condition.condition : undefined).toMatchObject({
      options: ['18', 'GBX'],
    })
  })

  it('still writes a number as a number, and a plain string plainly', async () => {
    const { select } = setup(withOptions([18, 'GB', true]), [sibling()])
    await select()

    expect(optionsBox().value.split('\n')).toEqual(['18', 'GB', 'true'])
  })
})

describe('a data key that breaks the key grammar', () => {
  const field = (): ComponentNode => ({
    key: 'emailField',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  const dataKeyInput = (): HTMLInputElement => screen.getByLabelText<HTMLInputElement>('Data key')

  it.each([
    ['first-name', 'a hyphen, which an expression reads as a subtraction'],
    ['__proto__', 'a name that changes an object rather than filling it in'],
    ['1st', 'a name no expression can mention'],
  ])('refuses %s — %s', async (bad) => {
    const { user, latest, select } = setup(field())
    await select()

    await user.clear(dataKeyInput())
    await user.type(dataKeyInput(), bad)
    await user.tab()

    expect(latest()?.dataKey, 'the panel stored a data key its own gate refuses').toBeUndefined()
  })

  it('says why, rather than silently reverting', async () => {
    const { user, select } = setup(field())
    await select()

    await user.clear(dataKeyInput())
    await user.type(dataKeyInput(), 'first-name')
    await user.tab()

    expect(screen.getByRole('alert').textContent).toMatch(/subtraction/)
  })

  it('still accepts an ordinary data key, and still clears back to the key', async () => {
    const { user, latest, select } = setup(field())
    await select()

    await user.clear(dataKeyInput())
    await user.type(dataKeyInput(), 'email')
    await user.tab()
    expect(latest()?.dataKey).toBe('email')

    await user.clear(dataKeyInput())
    await user.tab()
    expect(latest()?.dataKey).toBeUndefined()
  })
})

describe('the Rules tab and a pattern nobody can run', () => {
  const withPattern = (): ComponentNode => ({
    key: 'field',
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [{ key: 'pattern', value: '' }] },
  })

  it('accepts nested repeats because the pattern engine has linear-time semantics', async () => {
    const { user, select } = setup(withPattern())
    await select()
    await user.click(screen.getByRole('tab', { name: 'Rules' }))

    const field = document.querySelector('input[id$="-value"]')
    if (!(field instanceof HTMLInputElement)) throw new Error('no pattern field')
    await user.clear(field)
    await user.type(field, '(a+)+$')

    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('reports syntax the bounded pattern engine does not support', async () => {
    const { user, select } = setup(withPattern())
    await select()
    await user.click(screen.getByRole('tab', { name: 'Rules' }))

    const field = document.querySelector('input[id$="-value"]')
    if (!(field instanceof HTMLInputElement)) throw new Error('no pattern field')
    await user.clear(field)
    await user.type(field, '(?=a)')

    expect(screen.getByRole('alert').textContent).toMatch(/unsupported/i)
  })

  it('says nothing about a pattern the engine will run', async () => {
    const { user, select } = setup(withPattern())
    await select()
    await user.click(screen.getByRole('tab', { name: 'Rules' }))

    const field = document.querySelector('input[id$="-value"]')
    if (!(field instanceof HTMLInputElement)) throw new Error('no pattern field')
    await user.clear(field)
    // No brackets or braces: `userEvent.type` reads those as its own key syntax.
    await user.type(field, '^abc')

    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('moving the selection from one component to another', () => {
  const keyBox = (): HTMLElement => screen.getByRole('textbox', { name: /^Key/ })

  const two = (): [ComponentNode, ComponentNode[]] => [
    { key: 'email', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    [{ key: 'phone', type: 'Field', props: {}, schema: { type: 'string', validations: [] } }],
  ]

  it('shows the newly selected component key, not the one before it', async () => {
    const [first, rest] = two()
    const { selectKey } = setup(first, rest)

    await selectKey('email')
    expect((keyBox() as HTMLInputElement).value).toBe('email')

    await selectKey('phone')

    expect((keyBox() as HTMLInputElement).value).toBe('phone')
  })

  it('does not rename the new component to the old one when the old one is gone', async () => {
    const [first, rest] = two()
    const { user, selectKey, node } = setup(first, rest)

    await selectKey('email')
    await selectKey('phone')

    await user.click(screen.getByRole('button', { name: 'Remove email' }))
    expect(node('email'), 'the fixture did not actually remove email').toBeUndefined()

    keyBox().focus()
    await user.keyboard('{Enter}')

    expect(node('phone'), 'phone was renamed out from under the selection').toBeDefined()
    expect(
      node('email'),
      'the deleted key came back on a component that never had it',
    ).toBeUndefined()
  })

  it('carries no refusal message across from the component before it', async () => {
    const [first, rest] = two()
    const { user, selectKey } = setup(first, rest)

    await selectKey('email')
    await user.clear(keyBox())
    await user.type(keyBox(), 'phone{Enter}')
    expect(screen.getByRole('alert')).toBeTruthy()

    await selectKey('phone')

    expect(screen.queryByRole('alert')).toBeNull()
  })

  /*
   * Reads every textbox rather than naming editors, so a new editor without an `if (value !==
   * committed)` guard fails here.
   */
  it('leaves no editor in the panel showing the previous selection value', async () => {
    // Types nothing: a missing guard shows the old value without interaction,
    // and typing in the Key box would rename and remount the editors.
    const marker = 'zzfirst'
    const { selectKey } = setup(
      { key: marker, type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
      [{ key: 'zzsecond', type: 'Field', props: {}, schema: { type: 'string', validations: [] } }],
    )

    await selectKey(marker)
    const before = screen.getAllByRole('textbox')
    expect(before.length, 'no editors were read, so this proves nothing').toBeGreaterThan(0)
    expect(
      before.filter((box) => (box as HTMLInputElement).value.includes(marker)).length,
      'the first selection never showed its own value, so the check below cannot fail',
    ).toBeGreaterThan(0)

    await selectKey('zzsecond')

    const stale = screen
      .getAllByRole('textbox')
      .filter((box) => (box as HTMLInputElement).value.includes(marker))
      .map((box) => box.getAttribute('id') ?? 'an editor with no id')

    expect(stale, 'these editors kept the previous selection value').toEqual([])
  })
})

describe('the number editor, which the fixture kit declares and nothing drove', () => {
  const numberBox = (): HTMLInputElement => {
    const box = screen.getByRole('spinbutton')
    if (!(box instanceof HTMLInputElement)) {
      throw new Error('the panel number editor is not an input')
    }
    return box
  }

  it('stores a number the author types', async () => {
    const { user, select, latest } = setup(dataField())
    await select()

    await user.clear(numberBox())
    await user.type(numberBox(), '24')

    expect(latest()?.props['padding']).toEqual({ kind: 'static', value: 24 })
  })

  /*
   * The `Number.isFinite` arm is not covered here: a browser hands `1e999` to
   * the handler, but jsdom sanitises it to '' first, so it needs `e2e/`.
   */

  it('clears the property when the box is emptied', async () => {
    const { user, select, latest } = setup(dataField())
    await select()

    await user.clear(numberBox())
    await user.type(numberBox(), '24')
    await user.clear(numberBox())

    expect(latest()?.props['padding']).toBeUndefined()
  })
})

/** The text a screen reader reads after the control's name. */
const describedBy = (control: HTMLElement): string =>
  (control.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
    .trim()

it('draws a property a host document holds as null', async () => {
  const { select } = setup({ ...dataField(), props: { label: null as unknown as PropValue } })
  await select()

  expect(screen.getByRole('textbox', { name: /^Label/ })).toHaveProperty('value', '')
})

describe('a hint beside a control', () => {
  it.each([
    'string',
    'multiline',
    'number',
    'boolean',
    'select',
    'image',
    'options',
    'json',
    'color',
    'icon',
    'code',
  ] as const)('from the kit describes the %s editor, after a missing-text warning', (editor) => {
    render(
      <PropRow
        schema={{ name: 'x', label: 'Thing', editor, hint: 'Kept short.', computable: false }}
        missing="Thing is empty."
        value={undefined}
        defaultValue={undefined}
        componentKey="art"
        taken={new Set()}
        dataKeys={[]}
        languages={[]}
        defaultLanguage="en-US"
        translations={{}}
        onChange={() => {}}
        onTranslate={() => {}}
        batch={(run) => run()}
      />,
    )

    const control =
      editor === 'options'
        ? screen.getByRole('group', { name: 'Thing' })
        : screen.getByLabelText('Thing')
    expect(describedBy(control)).toContain('Thing is empty. Kept short.')
  })

  it('names nothing when the kit leaves it empty', () => {
    render(
      <PropRow
        schema={{ name: 'x', label: 'Thing', editor: 'string', hint: '', computable: false }}
        value={undefined}
        defaultValue={undefined}
        componentKey="art"
        taken={new Set()}
        dataKeys={[]}
        languages={[]}
        defaultLanguage="en-US"
        translations={{}}
        onChange={() => {}}
        onTranslate={() => {}}
        batch={(run) => run()}
      />,
    )

    expect(screen.getByLabelText('Thing').hasAttribute('aria-describedby')).toBe(false)
  })

  it('says beside Show when that nothing holds data, while nothing does', async () => {
    const alone = setup({ key: 'website', type: 'Field', props: {} })
    await alone.select()

    expect(describedBy(screen.getByLabelText('Show when'))).toMatch(/nothing to test against/)
  })
})

describe('A11Y-FORM-27: a property the kit requires unless a switch waives it', () => {
  const picture = (props: Record<string, PropValue> = {}): ComponentNode => ({
    key: 'art',
    type: 'Picture',
    props,
  })
  const altBox = (): HTMLElement => screen.getByRole('textbox', { name: /^Alt text/ })
  const flag = (): string | undefined => {
    const ids = altBox().getAttribute('aria-describedby')?.split(' ') ?? []
    return ids
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .find((text) => text.includes('is empty'))
  }

  it('flags it while it is empty and the switch is off', async () => {
    const { select } = setup(picture())
    await select()

    expect(flag()).toBe('Alt text is empty. Fill it in, or turn on Decorative.')
    expect(altBox().getAttribute('aria-invalid')).toBe('true')
  })

  it('stops flagging it once it has a value', async () => {
    const { user, select } = setup(picture())
    await select()

    expect(flag()).toBeDefined()
    await user.type(altBox(), 'A heron')

    expect(flag()).toBeUndefined()
    expect(altBox().hasAttribute('aria-invalid')).toBe(false)
  })

  it('stops flagging it once the switch is on', async () => {
    const { user, select } = setup(picture())
    await select()

    expect(flag()).toBeDefined()
    await user.click(screen.getByRole('checkbox', { name: /^Decorative/ }))

    expect(flag()).toBeUndefined()
  })

  it('flags a value that is only spaces', async () => {
    const { select } = setup(picture({ alt: { kind: 'static', value: '   ' } }))
    await select()

    expect(flag()).toBe('Alt text is empty. Fill it in, or turn on Decorative.')
  })

  const flagText = (): string | undefined =>
    [...document.querySelectorAll('.fs-prop-row__hint.is-error')]
      .map((element) => element.textContent ?? '')
      .find((text) => text.includes('is empty'))

  it('flags a translated value with no text in the default language', async () => {
    const { select } = setup(picture({ alt: { kind: 'i18n', key: 'art.alt' } }))
    await select()

    expect(flagText()).toBe('Alt text is empty. Fill it in, or turn on Decorative.')
    const box = screen.getByLabelText('English')
    expect(box.getAttribute('aria-invalid')).toBe('true')
    expect(describedBy(box)).toBe(flagText())
    expect(describedBy(screen.getByLabelText('Translation key'))).toBe('')
  })

  it('does not flag a translated value with text in the default language', async () => {
    const { select } = setup(picture({ alt: { kind: 'i18n', key: 'art.alt' } }), [], {
      'en-US': { 'art.alt': 'A heron' },
    })
    await select()

    expect(flagText()).toBeUndefined()
  })

  it('does not flag a computed value, which only the running form can read', async () => {
    const { select } = setup(picture({ alt: { kind: 'computed', expression: 'name' } }))
    await select()

    expect(flagText()).toBeUndefined()
  })
})
