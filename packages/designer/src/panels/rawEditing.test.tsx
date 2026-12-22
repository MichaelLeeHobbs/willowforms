/** @vitest-environment jsdom */

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import type { ComponentNode, FormDocument, JsonValue, Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { stubClipboardWrites } from '../../../../test/clipboard.js'
import { Designer } from '../Designer.js'
import { PropRow } from './Properties.js'
import { RawEditing } from './rawEditing.js'

function Node({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const kit: Kit = {
  id: 'raw-test',
  label: 'Raw test',
  components: [
    {
      type: 'Field',
      label: 'Field',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [
        { name: 'label', label: 'Label', editor: 'string', localizable: true },
        { name: 'tip', label: 'Tip', editor: 'string' },
        { name: 'extra', label: 'Extra', editor: 'json', computable: false },
        { name: 'spare', label: 'Spare', editor: 'json', computable: false },
        { name: 'options', label: 'Options', editor: 'options' },
      ],
      events: ['onChange'],
    },
  ],
}
const rendererKit: RendererKit = { id: 'raw-test', renderers: { Screen: Node, Field: Node } }

const rawField = (): ComponentNode => ({
  key: 'email',
  type: 'Field',
  props: {
    label: { kind: 'computed', expression: 'data.name' },
    extra: { kind: 'static', value: { depth: 2 } },
    options: {
      kind: 'static',
      value: [
        { label: 'Plain', value: 'plain' },
        { label: 'Held', value: { id: 7 } },
      ],
    },
  },
  renderWhen: { kind: 'computed', expression: 'data.shown' },
  css: { any: 'width: calc(100% - 3px); letter-spacing: 2px' },
  schema: {
    type: 'string',
    validations: [
      { key: 'custom', expression: 'value > 1' },
      { key: 'required', when: { kind: 'computed', expression: 'data.strict' } },
    ],
  },
  events: {
    onChange: [
      { type: 'code', name: 'prepare', params: { mode: 'fast' } },
      { type: 'builtin', name: 'emit', params: { event: 'saved', payload: { id: 7 } } },
      { type: 'builtin', name: 'setContext', params: { path: 'theme', value: 'dark' } },
    ],
  },
})

const plainField = (): ComponentNode => ({
  key: 'plain',
  type: 'Field',
  props: {},
  schema: { type: 'string', validations: [] },
  events: { onChange: [{ type: 'builtin', name: 'halt', params: {} }] },
})

function makeDocument(): FormDocument {
  return {
    version: '1',
    id: 'raw',
    name: 'Raw values',
    root: { key: 'root', type: 'Screen', props: {}, children: [rawField(), plainField()] },
    actions: { prepare: { name: 'prepare', body: 'return 1', params: { mode: 'slow' } } },
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
}

function setup(
  rawEditing?: boolean,
  change: (document: FormDocument) => void = () => {},
): {
  user: ReturnType<typeof userEvent.setup>
  latest: () => FormDocument
  inspect: (key: string, tab: string) => Promise<void>
} {
  const user = userEvent.setup()
  let current = makeDocument()
  change(current)
  const view = render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      {...(rawEditing === undefined ? {} : { rawEditing })}
      onChange={(next) => {
        current = next
      }}
    />,
  )
  return {
    user,
    latest: () => current,
    inspect: async (key, tab) => {
      fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
      await user.click(view.container.querySelector<HTMLElement>(`[data-fs-tree-row="${key}"]`)!)
      await user.click(screen.getByRole('tab', { name: tab }))
    },
  }
}

const box = (name: string | RegExp): HTMLTextAreaElement =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name })

const describedBy = (field: HTMLElement): string =>
  (field.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')

function expectReadOnly(field: HTMLTextAreaElement, value: string, what: string): void {
  expect(field.readOnly).toBe(true)
  expect(field.value).toBe(value)
  expect(describedBy(field)).toContain(`Read-only: editing ${what} is turned off here`)
}

const optionsOf = (name: string): string[] =>
  within(screen.getByRole('combobox', { name }))
    .getAllByRole('option', { hidden: true })
    .map((option) => option.textContent ?? '')

const openSettings = (): void =>
  void fireEvent.click(screen.getAllByRole('tab', { name: 'Settings' }).at(-1)!)

describe('a designer with raw editing left on', () => {
  it('HOST-DSGN-08: lets an author edit raw CSS, expressions and JSON', async () => {
    const { inspect } = setup()

    await inspect('email', 'Properties')
    expect(box('Label expression').readOnly).toBe(false)
    expect(box(/^Extra/).readOnly).toBe(false)
    await inspect('email', 'Style')
    expect(screen.getByText('Advanced CSS')).toBeTruthy()
    await inspect('email', 'Rules')
    expect(box('Expression').readOnly).toBe(false)
    expect(screen.queryByText(/^Read-only/)).toBeNull()
  })
})

describe('a designer with raw editing turned off', () => {
  it('HOST-DSGN-09: offers no Advanced CSS section', async () => {
    const { inspect } = setup(false)
    await inspect('email', 'Style')

    expect(screen.queryByText('Advanced CSS')).toBeNull()
    expect(screen.queryByText(/Edit in Advanced CSS/)).toBeNull()
    expect(screen.getByText(/Enter a size to replace it/)).toBeTruthy()
  })

  it('refuses a size over an unclosed quote without naming Advanced CSS', async () => {
    const { inspect } = setup(false, (document) => {
      document.root.children![0]!.css = { any: 'font-family: "Arial' }
    })
    await inspect('email', 'Style')
    const size = screen.getByLabelText('Text size')
    fireEvent.change(size, { target: { value: '20' } })
    fireEvent.blur(size)

    expect(describedBy(size)).toMatch(/unclosed quote or bracket, so nothing can be added/)
  })

  it('HOST-DSGN-10, CONF-RULE-27: offers no expression for a property, a condition or a rule', async () => {
    const { inspect, user } = setup(false)
    await inspect('plain', 'Properties')
    expect(optionsOf('Label binding')).not.toContain('Expression')
    expect(optionsOf('Label binding')).toContain('Translation')
    expect(optionsOf('Show when')).toEqual(['Always', 'Never', 'A condition'])

    await user.click(screen.getByRole('tab', { name: 'Rules' }))
    expect(optionsOf('Add a rule')).not.toContain('Custom expression')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Add a rule' }), 'required')
    expect(optionsOf('Apply when')).toEqual(['Always', 'Never', 'A condition'])
  })

  it('HOST-DSGN-11: offers no JSON editor for a property that has no value', async () => {
    const { inspect } = setup(false)
    await inspect('plain', 'Properties')

    expect(screen.queryByText('Extra')).toBeNull()
    expect(screen.queryByText('Spare')).toBeNull()
    expect(screen.getByText('Tip')).toBeTruthy()
  })

  it('HOST-DSGN-11: names a JSON property it keeps for its translation, without its editor', () => {
    render(
      <RawEditing.Provider value={false}>
        <PropRow
          schema={{
            name: 'x',
            label: 'Thing',
            editor: 'json',
            computable: false,
            localizable: true,
          }}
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
        />
      </RawEditing.Provider>,
    )

    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Thing binding' })).toBeTruthy()
    expect(screen.getByText('Thing').closest('label')).toBeNull()
  })

  it('HOST-DSGN-13: shows the expressions and JSON a component holds, and why they are read-only', async () => {
    const { inspect } = setup(false)
    await inspect('email', 'Properties')

    expectReadOnly(box('Label expression'), 'data.name', 'expressions')
    expectReadOnly(box(/^Extra/), JSON.stringify({ depth: 2 }, null, 2), 'JSON')
    expectReadOnly(box('Show when expression'), 'data.shown', 'expressions')
    for (const picker of ['Label binding', 'Show when'])
      expect(screen.getByRole<HTMLSelectElement>('combobox', { name: picker }).disabled).toBe(true)
    for (const name of ['Reset Label', 'Reset Extra', 'Reset Options'])
      expect(screen.queryByRole('button', { name })).toBeNull()

    await inspect('email', 'Rules')
    expectReadOnly(box('Expression'), 'value > 1', 'expressions')
    expectReadOnly(box('Guard expression'), 'data.strict', 'expressions')
  })

  it('HOST-DSGN-13: locks an option value held as JSON and leaves the others', async () => {
    const { inspect } = setup(false)
    await inspect('email', 'Properties')

    const [plain, held] = screen.getAllByRole<HTMLTextAreaElement>('textbox', { name: 'Value' })
    expect(plain!.readOnly).toBe(false)
    expectReadOnly(held!, '{"id":7}', 'JSON')
    const types = screen.getAllByRole<HTMLSelectElement>('combobox', { name: 'Value type' })
    expect(types.map((type) => type.disabled)).toEqual([false, true])
  })

  it('HOST-DSGN-13: sends no author to the JSON dialog to correct a rule', async () => {
    const { inspect } = setup(false, (document) => {
      document.root.children![1]!.schema!.validations = [{ key: 'futureRule' }] as never
    })
    await inspect('plain', 'Rules')

    expect(screen.getByText(/because the form cannot read it\. Remove it\.$/)).toBeTruthy()
  })

  it('HOST-DSGN-15: offers no JSON editor for action parameters', async () => {
    const { inspect, user, latest } = setup(false)
    await inspect('plain', 'Actions')
    expect(screen.queryByLabelText('Parameters')).toBeNull()

    await inspect('email', 'Actions')
    const code = within(screen.getByRole('group', { name: 'prepare on onChange' }))
    expectReadOnly(
      code.getByLabelText<HTMLTextAreaElement>('Parameters'),
      JSON.stringify({ mode: 'fast' }, null, 2),
      'JSON',
    )
    expectReadOnly(box('Payload (JSON)'), JSON.stringify({ id: 7 }, null, 2), 'JSON')
    expect(screen.queryByRole('button', { name: 'Clear payload' })).toBeNull()
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Payload type' }).disabled).toBe(
      true,
    )
    expect(optionsOf('Value type')).toEqual(['Text', 'Number', 'Yes / No'])

    const context = within(screen.getByRole('group', { name: 'Set website value on onChange' }))
    const value = context.getByRole<HTMLTextAreaElement>('textbox', { name: 'Value' })
    await user.clear(value)
    await user.type(value, 'light{Enter}')
    expect(latest().root.children![0]!.events!['onChange']![2]!.params).toEqual({
      path: 'theme',
      value: 'light',
    })
  })

  const targeting = (address: string, value: JsonValue) => (document: FormDocument) => {
    const field = (key: string, type: 'boolean' | 'number' | 'array'): ComponentNode => ({
      key,
      type: 'Field',
      props: {},
      schema: { type, validations: [] },
    })
    document.root.children!.push(
      field('agreed', 'boolean'),
      field('count', 'number'),
      field('tags', 'array'),
    )
    document.root.children![1]!.events = {
      onChange: [{ type: 'builtin', name: 'setValue', params: { address, value } }],
    }
  }

  it.each([
    ['a field with choices', 'email', ['a', 'b']],
    ['a yes or no field', 'agreed', { id: 7 }],
    ['a number field', 'count', { id: 7 }],
    ['a list field', 'tags', ['a', 'b']],
    ['a field that is gone', 'missing', { id: 7 }],
  ] as [string, string, JsonValue][])(
    'HOST-DSGN-12: keeps the JSON value an action sets on %s',
    async (_what, address, value) => {
      const { inspect } = setup(false, targeting(address, value))
      await inspect('plain', 'Actions')

      const target = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Target field' })
      expect(target.disabled).toBe(true)
      expect(describedBy(target)).toMatch(/Another target would clear the value/)
      expect(screen.queryByRole('button', { name: 'Clear value' })).toBeNull()
      if (address !== 'missing')
        expectReadOnly(box('Value (JSON)'), JSON.stringify(value, null, 2), 'JSON')
    },
  )

  it('HOST-DSGN-15: leaves a JSON value that is one of the choices to pick from', async () => {
    const { inspect, user, latest } = setup(false, targeting('email', { id: 7 }))
    await inspect('plain', 'Actions')
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Target field' }).disabled).toBe(
      false,
    )

    await user.selectOptions(screen.getByRole('combobox', { name: 'Value' }), 'Plain')

    expect(latest().root.children![1]!.events!['onChange']![0]!.params!['value']).toBe('plain')
  })

  it('HOST-DSGN-13: shows a plain value set on a list field, which has no editor here', async () => {
    const { inspect } = setup(false, targeting('tags', 'red'))
    await inspect('plain', 'Actions')

    expect(screen.queryByRole('textbox', { name: /^Value/ })).toBeNull()
    expect(
      screen.getByText(/Current value: "red"\. A list or object is entered as JSON/),
    ).toBeTruthy()
  })

  it("HOST-DSGN-16: keeps a code action's source and default parameters read-only", () => {
    setup(false)
    openSettings()

    const action = within(screen.getByRole('group', { name: 'prepare' }))
    const source = action.getByRole<HTMLTextAreaElement>('textbox', { name: 'Body' })
    expect(source.readOnly).toBe(true)
    expectReadOnly(source, 'return 1', 'code')
    expectReadOnly(
      action.getByLabelText<HTMLTextAreaElement>('Default parameters'),
      JSON.stringify({ mode: 'slow' }, null, 2),
      'JSON',
    )
  })

  it('HOST-DSGN-12: keeps every raw value through edits beside it', async () => {
    const { inspect, user, latest } = setup(false)
    await inspect('email', 'Properties')
    const tip = box('Tip')
    await user.type(tip, 'Work address{Enter}')
    fireEvent.change(screen.getAllByRole('textbox', { name: 'Label' })[0]!, {
      target: { value: 'Simple' },
    })
    await inspect('email', 'Rules')
    const required = within(screen.getByRole('group', { name: 'Required' }))
    await user.type(required.getByRole('textbox', { name: /^Message/ }), 'Needed')
    await inspect('email', 'Actions')
    await user.type(box('Website value name'), 's{Enter}')
    await inspect('email', 'Style')
    await user.click(screen.getByRole('button', { name: 'Center' }))
    openSettings()
    fireEvent.change(screen.getByLabelText('Form name'), { target: { value: 'Renamed' } })
    fireEvent.blur(screen.getByLabelText('Form name'))

    const before = makeDocument()
    before.name = 'Renamed'
    const email = before.root.children![0]!
    email.props['tip'] = { kind: 'static', value: 'Work address' }
    email.props['options'] = {
      kind: 'static',
      value: [
        { label: 'Simple', value: 'plain' },
        { label: 'Held', value: { id: 7 } },
      ],
    }
    email.schema!.validations![1]!.message = { kind: 'static', value: 'Needed' }
    email.events!['onChange']![2]!.params!['path'] = 'themes'
    email.css = { any: 'width: calc(100% - 3px);\nletter-spacing: 2px;\ntext-align: center' }
    expect(latest()).toEqual(before)
  })

  it('HOST-DSGN-18: keeps the document text in the JSON dialog read-only', async () => {
    const { user } = setup(false)
    await user.click(screen.getByRole('button', { name: 'JSON' }))

    const text = screen.getByLabelText<HTMLTextAreaElement>('Form document JSON')
    expect(text.readOnly).toBe(true)
    expectReadOnly(text, JSON.stringify(makeDocument(), null, 2), 'JSON')
  })

  it('HOST-DSGN-19: still imports a file and copies the document out', async () => {
    const { user, latest } = setup(false)
    const copied = stubClipboardWrites()
    await user.click(screen.getByRole('button', { name: 'JSON' }))
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect((JSON.parse(copied.at(-1)!) as { id: JsonValue }).id).toBe('raw')

    const imported = JSON.stringify({ ...makeDocument(), name: 'Imported' })
    await user.upload(
      screen.getByLabelText<HTMLInputElement>('Import file'),
      new File([imported], 'form.json', { type: 'application/json' }),
    )
    await waitFor(() =>
      expect(screen.getByLabelText<HTMLTextAreaElement>('Form document JSON').value).toContain(
        'Imported',
      ),
    )
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(latest().name).toBe('Imported')
  })
})
