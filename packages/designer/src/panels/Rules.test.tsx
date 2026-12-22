/**
 * @vitest-environment jsdom
 */

import { createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { DEFAULT_MESSAGES, applyRule, autoValidateKeys, prop } from '@willowforms/core'
import type { ComponentNode, FormDocument, Kit, PropValue, ValidationRule } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'
import { Tabs } from './Tabs.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

function Field({ nodeProps, props }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{typeof props['label'] === 'string' ? props['label'] : ''}</div>
}

const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field, Note: Field } }

const kit: Kit = {
  id: 'fake',
  label: 'Fake',
  components: [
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
    {
      type: 'Note',
      label: 'Note',
      group: 'display',
      defaultProps: {},
      props: [{ name: 'label', label: 'Text', editor: 'string' }],
      events: [],
    },
  ],
}

function makeDocument(validations: ValidationRule[] = []): FormDocument {
  return {
    version: '1',
    id: 'doc',
    name: 'Test form',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        { key: 'email', type: 'Field', props: {}, schema: { type: 'string', validations } },
        { key: 'note', type: 'Note', props: {} },
      ],
    },
    actions: {},
    // `en-US`, as `createDocument` ships: a dialect-free fixture hides tag and
    // code mix-ups (write-tests skill, Trap 5).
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
  selectRow: (key: string) => Promise<void>
  openRules: () => Promise<void>
}

function setup(validations: ValidationRule[] = [], document?: FormDocument): Harness {
  const user = userEvent.setup()
  let current = document ?? makeDocument(validations)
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

  const selectRow = async (key: string): Promise<void> => {
    const row = view.container.querySelector<HTMLElement>(`[data-fs-tree-row="${key}"]`)
    if (!row) throw new Error(`no tree row for ${key}`)
    await user.click(row)
  }
  const openRules = async (): Promise<void> => {
    await user.click(screen.getByRole('tab', { name: 'Rules' }))
  }

  return { user, view, latest: () => current, selectRow, openRules }
}

function schemaOf(document: FormDocument, key: string): ComponentNode['schema'] {
  return document.root.children?.find((c) => c.key === key)?.schema
}

function rulesAt(document: FormDocument, key: string): ValidationRule[] {
  return document.root.children?.find((c) => c.key === key)?.schema?.validations ?? []
}

function rulesPanel(container: HTMLElement): HTMLElement {
  const panel = container.querySelector<HTMLElement>('.fs-rules')
  if (!panel) throw new Error('no Rules panel')
  return panel
}

function ruleRows(container: HTMLElement): [HTMLElement, HTMLElement, ...HTMLElement[]] {
  const rows = [...rulesPanel(container).querySelectorAll<HTMLElement>('.fs-rule')]
  const [first, second, ...rest] = rows
  if (!first || !second) throw new Error(`expected two rule rows, found ${rows.length}`)
  return [first, second, ...rest]
}

/** Not by label: the label gains a hidden "(modified)" once the message is the author's own. */
const messageBox = (scope: HTMLElement = document.body): HTMLInputElement =>
  within(scope).getByRole<HTMLInputElement>('textbox', { name: /^Message/ })

function removeNames(container: HTMLElement): (string | null)[] {
  return within(rulesPanel(container))
    .getAllByRole('button', { name: /^Remove / })
    .map((button) => button.getAttribute('aria-label'))
}

describe('inspector tabs', () => {
  it('exposes a real tablist with linked panels', () => {
    const { view } = setup()

    const tablist = screen.getByRole('tablist', { name: 'Component inspector' })
    const tabs = within(tablist).getAllByRole('tab')
    expect(tabs.map((t) => t.textContent)).toEqual(['Properties', 'Style', 'Actions', 'Rules'])

    const selected = tabs.find((t) => t.getAttribute('aria-selected') === 'true')
    expect(selected?.textContent).toBe('Properties')

    const panel = view.container.querySelector('.fs-inspector [role="tabpanel"]')
    expect(panel?.getAttribute('aria-labelledby')).toBe(selected?.id)
    expect(selected?.getAttribute('aria-controls')).toBe(panel?.id)
  })

  it('never points a tab at a panel that is not rendered', () => {
    const { view } = setup()

    // axe does not flag an unresolved `aria-controls` on an unselected tab.
    const tablist = screen.getByRole('tablist', { name: 'Component inspector' })
    for (const tab of within(tablist).getAllByRole('tab')) {
      const controls = tab.getAttribute('aria-controls')
      if (controls === null) continue
      expect(
        view.container.querySelector('[id="' + controls + '"]'),
        `the ${tab.textContent} tab controls #${controls}, which is not in the DOM`,
      ).not.toBeNull()
    }
  })

  it('keeps exactly one tab in the tab order', () => {
    setup()
    const tablist = screen.getByRole('tablist', { name: 'Component inspector' })
    const tabs = within(tablist).getAllByRole('tab')
    expect(tabs.map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1'])
  })

  it('moves between tabs with the arrow keys', async () => {
    const { user } = setup()

    const focused = (): string | null | undefined => document.activeElement?.textContent

    await user.click(screen.getByRole('tab', { name: 'Properties' }))
    await user.keyboard('{ArrowRight}')
    expect(focused()).toBe('Style')
    expect(screen.getByRole('tab', { name: 'Style' }).getAttribute('aria-selected')).toBe('true')

    await user.keyboard('{ArrowRight}')
    expect(focused()).toBe('Actions')

    await user.keyboard('{ArrowRight}')
    expect(focused()).toBe('Rules')

    await user.keyboard('{ArrowRight}')
    expect(focused()).toBe('Properties')
    await user.keyboard('{ArrowLeft}')
    expect(focused()).toBe('Rules')

    await user.keyboard('{Home}')
    expect(focused()).toBe('Properties')
    await user.keyboard('{End}')
    expect(focused()).toBe('Rules')
  })

  it('leaves focus alone when the strip has nowhere to go', () => {
    const onSelect = vi.fn()
    render(
      <Tabs
        label="One thing"
        tabs={[{ id: 'only', label: 'Only' }]}
        active="only"
        onSelect={onSelect}
      >
        <p>panel</p>
      </Tabs>,
    )

    const only = screen.getByRole('tab', { name: 'Only' })
    only.focus()

    const event = createEvent.keyDown(only, { key: 'End' })
    fireEvent(only, event)

    expect(event.defaultPrevented, 'the key was swallowed with nowhere to go').toBe(false)
    expect(onSelect).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(only)
  })
})

describe('rules editor', () => {
  it('says a component holding no data has nothing to validate', async () => {
    const { selectRow, openRules } = setup()

    await selectRow('note')
    await openRules()

    expect(screen.getByText(/holds no form data/)).toBeTruthy()
  })

  it('writes "Validate while typing" onto the field it belongs to', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    const box = screen.getByLabelText('Validate while typing')
    expect(box).toHaveProperty('checked', false)

    await user.click(box)

    expect(schemaOf(latest(), 'email')?.autoValidate).toBe(true)
    expect(autoValidateKeys(latest().root)).toEqual(new Set(['email']))
  })

  it('turns it off again, rather than only ever on', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    const box = screen.getByLabelText('Validate while typing')
    await user.click(box)
    await user.click(box)

    expect(schemaOf(latest(), 'email')?.autoValidate).toBe(false)
    expect(autoValidateKeys(latest().root)).toEqual(new Set())
  })

  it('adds a rule to the document', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Add a rule'), 'required')

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'required' }])
  })

  it('gives a parameterised rule a parameter the type demands', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Add a rule'), 'minLength')

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'minLength', value: 0 }])
  })

  it('edits a numeric parameter', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'minLength', value: 3 }])

    await selectRow('email')
    await openRules()
    const input = screen.getByLabelText('Value')
    await user.clear(input)
    await user.type(input, '8')
    await user.tab()

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'minLength', value: 8 }])
  })

  it('leaves the rule alone while the box is empty', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'minLength', value: 3 }])

    await selectRow('email')
    await openRules()
    await user.clear(screen.getByLabelText('Value'))

    expect(screen.getByLabelText('Value')).toHaveProperty('value', '')
    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'minLength', value: 3 }])
  })

  it('puts the stored number back when an empty box is left', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'minLength', value: 3 }])

    await selectRow('email')
    await openRules()
    await user.clear(screen.getByLabelText('Value'))
    await user.tab()

    expect(screen.getByLabelText('Value')).toHaveProperty('value', '3')
    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'minLength', value: 3 }])
  })

  it('edits a pattern, which is text rather than a number', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Add a rule'), 'pattern')
    const box = screen.getByLabelText(/regular expression|Value/i)
    await user.clear(box)
    // `fill`-style typing: userEvent reads `[` and `{` as keyboard descriptors.
    fireEvent.change(box, { target: { value: '^[A-Z]{3}$' } })

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'pattern', value: '^[A-Z]{3}$' }])
  })

  it('CONF-RULE-21, CONF-RULE-22: says beside a pattern in syntax only RE2 reads that the export leaves it out, and how to rewrite it', async () => {
    const { selectRow, openRules } = setup([{ key: 'pattern', value: '\\pL+' }])

    await selectRow('email')
    await openRules()
    const box = screen.getByLabelText('Regular expression', { exact: true })
    const row = box.closest('li')
    if (!row) throw new Error('no rule row around the pattern')
    const hint = within(row).getByText(/cannot read this pattern's syntax/)

    expect(box.getAttribute('aria-describedby')).toBe(hint.id)
    expect(hint.textContent).toContain('\\p{L} for \\pL')
    expect(hint.getAttribute('role')).toBeNull()
    expect(box.getAttribute('aria-invalid')).toBeNull()

    fireEvent.change(box, { target: { value: '\\p{L}+' } })

    expect(within(row).queryByText(/cannot read this pattern's syntax/)).toBeNull()
    expect(box.getAttribute('aria-describedby')).toBeNull()
  })

  it('gives a pattern the matcher refuses its reason, not the export hint', async () => {
    const { selectRow, openRules } = setup([{ key: 'pattern', value: '(?=a)a' }])

    await selectRow('email')
    await openRules()
    const box = screen.getByLabelText('Regular expression', { exact: true })
    const row = box.closest('li')
    if (!row) throw new Error('no rule row around the pattern')
    const alert = within(row).getByRole('alert')

    expect(box.getAttribute('aria-describedby')).toBe(alert.id)
    expect(within(row).queryByText(/cannot read this pattern's syntax/)).toBeNull()
  })

  it('edits a custom rule expression, and says it needs an evaluator', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Add a rule'), 'custom')
    const box = screen.getByRole('textbox', { name: /expression/i })
    await user.type(box, 'value.length > 2')

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'custom', expression: 'value.length > 2' }])
    expect(screen.getByText(/evaluator/i)).toBeTruthy()
  })

  it('authors a structured guard for a rule', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'required' }])

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Apply when'), 'condition')

    expect(rulesAt(latest(), 'email')).toEqual([
      {
        key: 'required',
        when: {
          kind: 'condition',
          condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'email' } },
        },
      },
    ])
    expect(screen.getByLabelText('Comparison')).toBeTruthy()
  })

  it("names each guard's nested Remove after its rule, so two guarded rules share no name", async () => {
    const group: PropValue = {
      kind: 'condition',
      condition: {
        op: 'and',
        conditions: [{ op: 'notEmpty', value: { kind: 'ref', dataKey: 'email' } }],
      },
    }
    const { user, selectRow, openRules, latest } = setup([
      { key: 'required', when: group },
      { key: 'minLength', value: 3, when: group },
    ])
    await selectRow('email')
    await openRules()

    const names = screen
      .getAllByRole('button', { name: /^Remove .*condition/ })
      .map((button) => button.getAttribute('aria-label'))
    expect(names).toEqual(['Remove Required condition 1', 'Remove Minimum length condition 1'])

    await user.click(screen.getByRole('button', { name: 'Remove Minimum length condition 1' }))

    const [required, minLength] = rulesAt(latest(), 'email')
    expect(required?.when).toEqual(group)
    expect(minLength?.when).toEqual({ kind: 'condition', condition: { op: 'and', conditions: [] } })
  })

  it('authors and removes an expression guard', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'required' }])

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Apply when'), 'computed')
    await user.type(screen.getByLabelText('Guard expression'), 'data.optedIn')

    expect(rulesAt(latest(), 'email')[0]?.when).toEqual({
      kind: 'computed',
      expression: 'data.optedIn',
    })

    await user.selectOptions(screen.getByLabelText('Apply when'), 'always')
    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'required' }])
  })

  it('CONF-RULE-12: says beside an expression guard that no evaluator skips the rule', async () => {
    const { user, selectRow, openRules } = setup([{ key: 'required' }])

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Apply when'), 'computed')

    const box = screen.getByLabelText('Guard expression')
    const described = (box.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
    expect(described).toMatch(/no evaluator/i)
    expect(described).toMatch(/skipped/i)
  })

  it.each([[false], [0], [''], [null]])(
    'reads a guard whose static value is %j as Never, since the rule never applies',
    async (value) => {
      const { selectRow, openRules } = setup([{ key: 'required', when: { kind: 'static', value } }])
      await selectRow('email')
      await openRules()

      expect(screen.getByLabelText<HTMLSelectElement>('Apply when').value).toBe('never')
    },
  )

  it.each([
    ['a truthy static value', { kind: 'static', value: 1 }],
    ['a translation key', { kind: 'i18n', key: 'x' }],
  ] as const)('names %s as Always, and lets Always clear it', async (_what, guard) => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'required', when: guard }])
    await selectRow('email')
    await openRules()

    const select = screen.getByLabelText<HTMLSelectElement>('Apply when')
    expect(select.selectedOptions[0]?.textContent).toBe('Always (unrecognised guard)')

    await user.selectOptions(select, 'always')
    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'required' }])
  })

  it('authors a cross-field comparison from document data keys', async () => {
    const document = makeDocument()
    document.root.children?.unshift({
      key: 'password',
      type: 'Field',
      props: {},
      schema: { type: 'string' },
    })
    const { user, selectRow, openRules, latest } = setup([], document)

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Add a rule'), 'matches')
    await user.selectOptions(screen.getByLabelText('Compare with'), 'form:password')

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'matches', field: 'password' }])
  })

  it('CONF-RULE-26: names the data types in words', async () => {
    const { selectRow, openRules } = setup()
    await selectRow('email')
    await openRules()
    const names = within(screen.getByLabelText('Data type'))
      .getAllByRole('option')
      .map((option) => option.textContent)
    expect(names).toEqual(['Text', 'Number', 'Yes / No', 'Date', 'List', 'Group', 'File'])
  })

  it('CONF-COND-17: shows a label beside the answer name in Compare with', async () => {
    const document = makeDocument()
    document.root.children?.unshift({
      key: 'textField2',
      type: 'Field',
      props: { label: { kind: 'static', value: 'Repeat your email' } },
      schema: { type: 'string' },
    })
    const { user, selectRow, openRules } = setup([], document)
    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Add a rule'), 'matches')
    expect(
      screen.getByLabelText<HTMLSelectElement>('Compare with').selectedOptions[0]?.textContent,
    ).toBe('Form: Repeat your email — textField2')
  })

  describe('the field a comparison names', () => {
    const date = (key: string): ComponentNode => ({
      key,
      type: 'Field',
      props: {},
      schema: { type: 'date' },
    })
    const offered = (): string[] =>
      within(screen.getByLabelText('Compare with'))
        .getAllByRole<HTMLOptionElement>('option')
        .map((option) => option.value)

    it.each(['matches', 'after'])(
      'CONF-RULE-24: is never offered as itself for %s',
      async (key) => {
        const document = makeDocument()
        document.root.children?.push(date('end'))
        const { user, selectRow, openRules, latest } = setup([], document)

        await selectRow('email')
        await openRules()
        await user.selectOptions(screen.getByLabelText('Add a rule'), key)

        expect(rulesAt(latest(), 'email')).toEqual([{ key, field: 'end' }])
        expect(offered()).toEqual(['form:', 'form:end'])
      },
    )

    it.each([
      ['the form has no other field', (email: ComponentNode) => [email]],
      [
        'only the list around it is left',
        (email: ComponentNode) => [
          { key: 'people', type: 'Box', props: {}, schema: { type: 'array' }, children: [email] },
        ],
      ],
    ] satisfies [string, (email: ComponentNode) => ComponentNode[]][])(
      'CONF-RULE-27: cannot be asked for while %s',
      async (_when, childrenWith) => {
        const document = makeDocument()
        document.root.children = childrenWith(document.root.children![0]!)
        const { selectRow, openRules } = setup([], document)

        await selectRow('email')
        await openRules()

        const disabled = within(screen.getByLabelText('Add a rule'))
          .getAllByRole<HTMLOptionElement>('option')
          .filter((option) => option.disabled)
          .map((option) => option.textContent)
        expect(disabled).toEqual([
          'Matches field (needs another field)',
          'After field (needs another field)',
        ])
      },
    )

    it('is shown when a stored rule names the field itself', async () => {
      const { selectRow, openRules } = setup([{ key: 'after', field: 'email' }])

      await selectRow('email')
      await openRules()

      expect(screen.getByLabelText('Compare with')).toHaveProperty('value', 'form:email')
    })

    it('starts at another field of the row, and offers the form its own name', async () => {
      const document = makeDocument()
      document.root.children?.push({
        key: 'trips',
        type: 'Box',
        props: {},
        schema: { type: 'array' },
        children: [date('start'), date('finish')],
      })
      const { user, selectRow, openRules, latest } = setup([], document)

      await selectRow('start')
      await openRules()
      await user.selectOptions(screen.getByLabelText('Add a rule'), 'after')

      const start = latest().root.children?.at(-1)?.children?.[0]
      expect(start?.schema?.validations).toEqual([{ key: 'after', field: 'finish', scope: 'row' }])
      expect(offered()).toEqual(['form:', 'form:email', 'form:trips', 'row:finish'])
    })

    it.each([
      ['a field that is an object', { field: { key: 'email' } }],
      ['a scope that names an object method', { field: 'end', scope: 'toString' }],
    ])('is drawn, and can be corrected, over %s', async (_what, stored) => {
      const document = makeDocument([{ key: 'after', ...stored } as unknown as ValidationRule])
      document.root.children?.push(date('end'), date('later'))
      const { user, selectRow, openRules, latest } = setup([], document)

      await selectRow('email')
      await openRules()
      await user.selectOptions(screen.getByLabelText('Compare with'), 'form:later')

      expect(rulesAt(latest(), 'email')).toEqual([{ key: 'after', field: 'later' }])
    })
  })

  it('shows a data type it does not list, and lets the author choose the first one it does', async () => {
    const document = makeDocument()
    const email = document.root.children?.find((c) => c.key === 'email')
    email!.schema = { type: 'colour' } as unknown as ComponentNode['schema'] & object
    const { user, selectRow, openRules, latest } = setup(undefined, document)

    await selectRow('email')
    await openRules()
    const type = screen.getByLabelText<HTMLSelectElement>('Data type')
    expect(type.selectedOptions[0]?.textContent).toBe('Other: colour')
    await user.selectOptions(type, 'string')

    expect(schemaOf(latest(), 'email')?.type).toBe('string')
  })

  it('CONF-RULE-01: offers the seven data types, and stores the one chosen', async () => {
    const { user, selectRow, openRules, latest } = setup()
    await selectRow('email')
    await openRules()
    const types = ['string', 'number', 'boolean', 'date', 'array', 'object', 'file']
    const picker = screen.getByLabelText<HTMLSelectElement>('Data type')
    expect([...picker.options].map((option) => option.value)).toEqual(types)

    // From the last to the first, so that every choice is a change.
    for (const type of types.reverse()) {
      await user.selectOptions(screen.getByLabelText('Data type'), type)
      expect(schemaOf(latest(), 'email')?.type).toBe(type)
    }
  })

  it('CONF-RULE-23, CONF-RULE-27: offers all fourteen rules, those for other data types apart', async () => {
    const document = makeDocument()
    document.root.children?.push({
      key: 'password',
      type: 'Field',
      props: {},
      schema: { type: 'string' },
    })
    const { user, selectRow, openRules } = setup([], document)
    await selectRow('email')
    await openRules()
    const names = (type: string): string[] => {
      const menu = screen.getByLabelText('Add a rule')
      const apart = within(within(menu).getByRole('group', { name: 'For other data types' }))
      const others = apart.getAllByRole('option').map((option) => option.textContent ?? '')
      const all = within(menu).getAllByRole('option').slice(1)
      expect(all, type).toHaveLength(14)
      return all.map((option) => option.textContent ?? '').filter((name) => !others.includes(name))
    }

    expect(names('string')).toEqual([
      'Required',
      'Minimum length',
      'Maximum length',
      'Matches field',
      'After field',
      'Pattern',
      'Email',
      'URL',
      'UUID',
      'Custom expression',
    ])
    await user.selectOptions(screen.getByLabelText('Data type'), 'array')
    expect(names('array')).toEqual([
      'Required',
      'Minimum length',
      'Maximum length',
      'Minimum items',
      'Maximum items',
      'Matches field',
      'Custom expression',
    ])
    await user.selectOptions(screen.getByLabelText('Data type'), 'number')
    expect(names('number')).toEqual([
      'Required',
      'Minimum',
      'Maximum',
      'Matches field',
      'After field',
      'Custom expression',
    ])
    await user.selectOptions(screen.getByLabelText('Data type'), 'boolean')
    expect(names('boolean')).toEqual(['Required', 'Matches field', 'Custom expression'])
  })

  it('CONF-RULE-07: offers the default message until the author writes their own, and Reset returns to it', async () => {
    const { user, view, selectRow, openRules, latest } = setup([{ key: 'required' }])

    await selectRow('email')
    await openRules()
    const rule = rulesPanel(view.container)
    const message = messageBox(rule)
    expect(message.value).toBe('')
    expect(message.placeholder).toBe(DEFAULT_MESSAGES.required)
    expect(within(rule).queryByRole('button', { name: 'Reset Message' })).toBeNull()

    await user.type(message, 'Tell us your email')
    expect(rulesAt(latest(), 'email')).toEqual([
      { key: 'required', message: { kind: 'static', value: 'Tell us your email' } },
    ])

    await user.click(within(rule).getByRole('button', { name: 'Reset Message' }))
    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'required' }])
    expect(messageBox(rule).value).toBe('')
  })

  it('reads a plain-text message as custom text and an empty one as the default', async () => {
    const { view, selectRow, openRules } = setup([
      { key: 'required', message: 'Needed' },
      { key: 'email', message: { kind: 'static', value: '' } },
    ])

    await selectRow('email')
    await openRules()
    const [required, email] = ruleRows(view.container)

    expect(messageBox(required).value).toBe('Needed')
    expect(within(required).getByRole('button', { name: 'Reset Message' })).toBeTruthy()
    expect(messageBox(email).value).toBe('')
    expect(within(email).queryByRole('button', { name: 'Reset Message' })).toBeNull()
  })

  it('VAL-MSG-09: reads a message of only spaces as the default, and does not store one', async () => {
    const { user, view, selectRow, openRules, latest } = setup([
      { key: 'required', message: '  ' },
      { key: 'email', message: { kind: 'static', value: '  ' } },
      { key: 'url' },
    ])

    await selectRow('email')
    await openRules()
    const [required, email, url] = ruleRows(view.container)
    for (const row of [required, email]) {
      expect(messageBox(row).value).toBe('')
      expect(within(row).queryByRole('button', { name: 'Reset Message' })).toBeNull()
    }

    await user.type(messageBox(url), ' ')
    expect(rulesAt(latest(), 'email')?.[2]).toEqual({ key: 'url' })
    await user.type(messageBox(url), 'A link')
    expect(rulesAt(latest(), 'email')?.[2]).toEqual({
      key: 'url',
      message: { kind: 'static', value: 'A link' },
    })
  })

  it('names a stored expression message in the picker rather than offering it as text', async () => {
    const { selectRow, openRules } = setup([
      { key: 'required', message: { kind: 'computed', expression: "'Needed'" } },
    ])

    await selectRow('email')
    await openRules()

    expect(screen.getByLabelText<HTMLSelectElement>('Message binding').value).toBe('computed')
  })

  it('drops the message key rather than storing an empty string', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'required', message: 'Needed' }])

    await selectRow('email')
    await openRules()
    await user.clear(messageBox())

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'required' }])
  })

  it('authors a translated validation message', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'required' }])

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Message binding'), 'i18n')
    await user.type(screen.getByLabelText('English'), 'Email is required')

    expect(rulesAt(latest(), 'email')).toEqual([
      { key: 'required', message: { kind: 'i18n', key: 'email_required_message' } },
    ])
    expect(latest().translations['en-US']).toEqual({
      email_required_message: 'Email is required',
    })
  })

  it('LOC-TRN-03: translates a message beside its rule in every language of the form', async () => {
    const start = makeDocument([{ key: 'required' }, { key: 'email' }])
    start.languages.push(
      { code: 'fr', name: 'French', bidi: 'ltr' },
      { code: 'ar', name: 'Arabic', bidi: 'rtl' },
    )
    const { user, view, selectRow, openRules, latest } = setup([], start)
    await selectRow('email')
    await openRules()
    const [, second] = ruleRows(view.container)
    await user.selectOptions(within(second).getByLabelText('Message binding'), 'i18n')
    for (const [language, text] of [
      ['English', 'Not an email'],
      ['French', 'Adresse invalide'],
      ['Arabic', 'بريد غير صالح'],
    ] as const)
      await user.type(within(second).getByLabelText(language), text)

    expect(rulesAt(latest(), 'email')).toEqual([
      { key: 'required' },
      { key: 'email', message: { kind: 'i18n', key: 'email_email_message' } },
    ])
    expect(latest().translations).toEqual({
      'en-US': { email_email_message: 'Not an email' },
      fr: { email_email_message: 'Adresse invalide' },
      ar: { email_email_message: 'بريد غير صالح' },
    })
  })

  it('LOC-TRN-19: gives each of two rules of one kind its own message key', async () => {
    const { user, view, selectRow, openRules, latest } = setup([
      { key: 'custom', expression: 'a' },
      { key: 'custom', expression: 'b' },
    ])

    await selectRow('email')
    await openRules()
    const [first, second] = ruleRows(view.container)
    await user.selectOptions(within(first).getByLabelText('Message binding'), 'i18n')
    await user.selectOptions(within(second).getByLabelText('Message binding'), 'i18n')
    await user.type(within(first).getByLabelText('English'), 'Too short')

    expect(rulesAt(latest(), 'email')).toEqual([
      { key: 'custom', expression: 'a', message: { kind: 'i18n', key: 'email_custom_message' } },
      { key: 'custom', expression: 'b', message: { kind: 'i18n', key: 'email_custom_message_2' } },
    ])
    expect(latest().translations['en-US']).toEqual({ email_custom_message: 'Too short' })
    expect(within(second).getByLabelText<HTMLInputElement>('English').value).toBe('')
  })

  it('LOC-TRN-19: seeds a message key past one another rule of the field holds', async () => {
    const { user, view, selectRow, openRules, latest } = setup([
      { key: 'custom', expression: 'a', message: { kind: 'i18n', key: 'email_custom_message_2' } },
      { key: 'custom', expression: 'b' },
    ])

    await selectRow('email')
    await openRules()
    await user.selectOptions(
      within(ruleRows(view.container)[1]).getByLabelText('Message binding'),
      'i18n',
    )

    expect(rulesAt(latest(), 'email')[1]?.message).toEqual({
      kind: 'i18n',
      key: 'email_custom_message_3',
    })
  })

  it('LOC-TRN-19: seeds a message key past one a removed rule left text under', async () => {
    const document = makeDocument([{ key: 'custom', expression: 'a' }])
    document.translations = { 'en-US': { email_custom_message: 'Left by a removed rule' } }
    const { user, selectRow, openRules, latest } = setup([], document)

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Message binding'), 'i18n')

    expect(rulesAt(latest(), 'email')[0]?.message).toEqual({
      kind: 'i18n',
      key: 'email_custom_message_2',
    })
    expect(screen.getByLabelText<HTMLInputElement>('English').value).toBe('')
  })

  it('LOC-TRN-19: seeds a message key past one another component uses', async () => {
    const document = makeDocument([{ key: 'required' }])
    const note = document.root.children?.[1]
    if (!note) throw new Error('no note')
    note.props['label'] = { kind: 'i18n', key: 'email_required_message' }
    const { user, selectRow, openRules, latest } = setup([], document)

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Message binding'), 'i18n')

    expect(rulesAt(latest(), 'email')[0]?.message).toEqual({
      kind: 'i18n',
      key: 'email_required_message_2',
    })
  })

  it('removes a rule', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'required' }, { key: 'email' }])

    await selectRow('email')
    await openRules()
    await user.click(screen.getByRole('button', { name: 'Remove Required' }))

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'email' }])
  })

  it('numbers two rules of one kind, so no two Remove buttons share a name', async () => {
    const guard: PropValue = {
      kind: 'condition',
      condition: {
        op: 'and',
        conditions: [{ op: 'notEmpty', value: { kind: 'ref', dataKey: 'email' } }],
      },
    }
    const { user, view, selectRow, openRules, latest } = setup([
      { key: 'custom', expression: 'first', when: guard },
      { key: 'required' },
      { key: 'custom', expression: 'second', when: guard },
    ])
    await selectRow('email')
    await openRules()

    const headings = Array.from(
      view.container.querySelectorAll('.fs-rule__name'),
      (n) => n.textContent,
    )
    expect(headings).toEqual(['Custom expression 1', 'Required', 'Custom expression 2'])
    expect(removeNames(view.container)).toEqual([
      'Remove Custom expression 1',
      'Remove Custom expression 1 condition 1',
      'Remove Required',
      'Remove Custom expression 2',
      'Remove Custom expression 2 condition 1',
    ])

    await user.click(
      within(rulesPanel(view.container)).getByRole('button', {
        name: 'Remove Custom expression 1',
      }),
    )

    expect(rulesAt(latest(), 'email')).toEqual([
      { key: 'required' },
      { key: 'custom', expression: 'second', when: guard },
    ])
    expect(removeNames(view.container)).toEqual([
      'Remove Required',
      'Remove Custom expression',
      'Remove Custom expression condition 1',
    ])
  })

  it('does not offer a rule that is already applied', async () => {
    const { selectRow, openRules } = setup([{ key: 'required' }])

    await selectRow('email')
    await openRules()

    const options = within(screen.getByLabelText('Add a rule')).getAllByRole('option')
    expect(options.map((o) => o.textContent)).not.toContain('Required')
    expect(options.map((o) => o.textContent)).toContain('Custom expression')
  })

  it('warns that rules other than required pass on an empty value', async () => {
    const { selectRow, openRules } = setup([{ key: 'url' }])

    await selectRow('email')
    await openRules()

    expect(screen.getByText(/stays valid while empty/)).toBeTruthy()
  })

  it('drops the warning once the field is required', async () => {
    const { selectRow, openRules } = setup([{ key: 'url' }, { key: 'required' }])

    await selectRow('email')
    await openRules()

    expect(screen.queryByText(/stays valid while empty/)).toBeNull()
  })

  it('says a custom rule cannot fail without an injected evaluator', async () => {
    const { selectRow, openRules } = setup([{ key: 'custom', expression: 'value.length > 2' }])

    await selectRow('email')
    await openRules()

    const note = screen
      .getByRole('textbox', { name: 'Expression' })
      .getAttribute('aria-describedby')
    const text = window.document.getElementById(note ?? '')?.textContent
    expect(text).toMatch(/no evaluator/)
    expect(text).toMatch(/passes rather than throwing/)
  })

  it('edits the field data type', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Data type'), 'number')

    expect(latest().root.children?.[0]?.schema?.type).toBe('number')
  })

  it('undoes a rule change in one step', async () => {
    const { user, selectRow, openRules, latest } = setup()

    await selectRow('email')
    await openRules()
    await user.selectOptions(screen.getByLabelText('Add a rule'), 'required')
    expect(rulesAt(latest(), 'email')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(rulesAt(latest(), 'email')).toEqual([])
  })
})

describe('the choices a data type refuses', () => {
  it('names the first four and counts the rest, so the description stays short', async () => {
    const document = makeDocument()
    const words = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
    document.root.children![0] = {
      key: 'email',
      type: 'Field',
      props: { options: prop(words.map((value) => ({ label: value, value }))) },
      schema: { type: 'number', validations: [] },
    }
    const { selectRow, openRules } = setup([], document)
    await selectRow('email')
    await openRules()

    const note = screen.getByLabelText('Data type').getAttribute('aria-describedby')
    expect(window.document.getElementById(note ?? '')?.textContent).toMatch(
      /refuses “a”, “b”, “c”, “d” and 3 more: anyone who picks one/,
    )
  })
})

describe('the data type of a component that repeats', () => {
  const withRepeater = (): FormDocument => {
    const base = makeDocument()
    return {
      ...base,
      root: {
        ...base.root,
        children: [
          {
            key: 'addressList',
            type: 'Field',
            props: {},
            schema: { type: 'array', validations: [] },
            children: [{ key: 'street', type: 'Field', props: {} }],
          },
          ...(base.root.children ?? []),
        ],
      },
    }
  }

  it('warns that changing it stops the rows repeating', async () => {
    const { selectRow, openRules } = setup([], withRepeater())
    await selectRow('addressList')
    await openRules()

    const select = screen.getByLabelText('Data type')
    const note = select.getAttribute('aria-describedby')

    expect(note, 'the select points at no explanation').toMatch(/fs-field-type-note$/)
    expect(window.document.getElementById(note ?? '')?.textContent).toMatch(/once per row/)
  })

  it('does not read a row component that carries a value as a refused choice', async () => {
    // A Progress bar in a row has a `value`, as a Radio item does, but nothing picks it.
    const document = withRepeater()
    const repeater = document.root.children![0]!
    repeater.children!.push({ key: 'progress', type: 'Note', props: { value: prop(50) } })
    const { selectRow, openRules } = setup([], document)
    await selectRow('addressList')
    await openRules()

    const note = screen.getByLabelText('Data type').getAttribute('aria-describedby')
    expect(note).toMatch(/^\S+fs-field-type-note$/)
    expect(screen.queryByText(/refuses/)).toBeNull()
  })

  it('says nothing of the kind on a field that does not repeat', async () => {
    // The control: a note shown always would pass the test above.
    const { selectRow, openRules } = setup([], withRepeater())
    await selectRow('email')
    await openRules()

    expect(screen.getByLabelText('Data type').getAttribute('aria-describedby')).toBeNull()
    expect(screen.queryByText(/once per row/)).toBeNull()
  })

  it('still changes the type when asked', async () => {
    const { user, selectRow, openRules, latest } = setup([], withRepeater())
    await selectRow('addressList')
    await openRules()

    await user.selectOptions(screen.getByLabelText('Data type'), 'string')

    expect(schemaOf(latest(), 'addressList')?.type).toBe('string')
  })
})

describe('a schema a paste can produce', () => {
  const malformed = (validations: unknown): FormDocument => {
    const base = makeDocument()
    return {
      ...base,
      root: {
        ...base.root,
        children: [
          {
            key: 'email',
            type: 'Field',
            props: {},
            schema: { type: 'string', validations },
          } as unknown as ComponentNode,
        ],
      },
    }
  }

  it.each([
    ['missing entirely', undefined],
    ['an object', { required: true }],
    ['a string', 'required'],
    ['a number', 5],
    ['null', null],
    /*
     * Arrays of junk pass `Array.isArray` but are not rules. `validateDocument`
     * rejects them, but `store.ts` only warns for a host's `initialDocument`.
     */
    ['a list holding null', [null]],
    ['a list holding a string', ['required']],
    ['a list holding a number', [5]],
    ['a list holding an object with no key', [{ message: 'nope' }]],
    ['a list mixing a real rule with junk', [{ key: 'required' }, null]],
  ])('opens the tab with validations %s', async (_what, validations) => {
    const { selectRow, openRules } = setup([], malformed(validations))
    await selectRow('email')
    await openRules()

    expect(screen.getByLabelText('Data type')).toBeTruthy()
    expect(screen.getByLabelText('Add a rule')).toBeTruthy()
  })

  it('still draws the rules a well-formed document has', async () => {
    // The control: dropping every entry would pass the rows above.
    const { selectRow, openRules } = setup([], malformed([{ key: 'required' }]))
    await selectRow('email')
    await openRules()

    expect(screen.getAllByRole('button', { name: /^Remove/ }).length).toBeGreaterThan(0)
  })

  it('keeps the real rule in a list that also holds junk', async () => {
    const { view, selectRow, openRules } = setup([], malformed([null, { key: 'required' }, 5]))
    await selectRow('email')
    await openRules()

    const names = Array.from(view.container.querySelectorAll('.fs-rule__name')).map(
      (name) => name.textContent,
    )
    expect(names).toContain('Required')
    expect(screen.getByLabelText('Message')).toBeTruthy()
  })

  it.each([
    ['a pattern whose value is null', { key: 'pattern', value: null }],
    ['a pattern whose value is a number', { key: 'pattern', value: 5 }],
    ['a pattern whose value is a list', { key: 'pattern', value: [] }],
    ['a key nothing recognises', { key: 'requird' }],
    ['a key that is a number', { key: 5 }],
  ])('opens the tab for a schema holding %s', async (_what, rule) => {
    /*
     * `patternProblem` reads `.length`, so a non-string pattern throws. An
     * unknown key is one `validateForm` refuses with `UNREADABLE_RULE`.
     */
    const view = setup([], malformed([rule, { key: 'required' }]))
    await view.selectRow('email')
    await view.openRules()

    expect(view.view.container.querySelectorAll('.fs-rule').length).toBe(2)
  })

  it('leaves a rule it cannot draw in the document', async () => {
    const { selectRow, openRules, latest } = setup(
      [],
      malformed([{ key: 'pattern', value: null }, { key: 'required' }]),
    )
    await selectRow('email')
    await openRules()

    expect(rulesAt(latest(), 'email')).toEqual([
      { key: 'pattern', value: null },
      { key: 'required' },
    ])
  })

  describe('a write beside rules the panel cannot draw', () => {
    // Core fails every answer under the middle two (`UNREADABLE_RULE`), so
    // dropping them would quietly make the field accept anything.
    const mixed = [
      { key: 'required' },
      { key: 'futureRule' },
      { key: 'pattern', value: null },
      { key: 'email' },
    ]

    const emailRow = (container: HTMLElement): HTMLElement => {
      const rows = container.querySelectorAll<HTMLElement>('.fs-rule')
      const row = Array.from(rows).find(
        (r) => r.querySelector('.fs-rule__name')?.textContent === 'Email',
      )
      if (!row) throw new Error('no Email rule row')
      return row
    }

    it('keeps them in place when another rule is edited', async () => {
      const { user, view, selectRow, openRules, latest } = setup([], malformed(mixed))
      await selectRow('email')
      await openRules()

      await user.type(messageBox(emailRow(view.container)), '!')

      expect(rulesAt(latest(), 'email')).toEqual([
        { key: 'required' },
        { key: 'futureRule' },
        { key: 'pattern', value: null },
        { key: 'email', message: { kind: 'static', value: '!' } },
      ])
    })

    it('keeps them in place when another rule is removed', async () => {
      const { user, view, selectRow, openRules, latest } = setup([], malformed(mixed))
      await selectRow('email')
      await openRules()

      await user.click(within(emailRow(view.container)).getByRole('button', { name: /^Remove/ }))

      expect(rulesAt(latest(), 'email')).toEqual([
        { key: 'required' },
        { key: 'futureRule' },
        { key: 'pattern', value: null },
      ])
    })

    it('keeps them in place when a rule is added', async () => {
      const { user, selectRow, openRules, latest } = setup([], malformed(mixed))
      await selectRow('email')
      await openRules()

      await user.selectOptions(screen.getByLabelText('Add a rule'), 'url')

      expect(rulesAt(latest(), 'email')).toEqual([...mixed, { key: 'url' }])
    })

    it('CONF-RULE-14: keeps an entry that is not an object too, which core also fails', async () => {
      const junk = [{ key: 'futureRule' }, null, 'required', { key: 'required' }]
      const { user, selectRow, openRules, latest } = setup([], malformed(junk))
      await selectRow('email')
      await openRules()

      await user.selectOptions(screen.getByLabelText('Add a rule'), 'url')

      expect(rulesAt(latest(), 'email')).toEqual([...junk, { key: 'url' }])
    })
  })

  describe('a rule the panel cannot draw', () => {
    const open = async (validations: unknown): Promise<Harness> => {
      const harness = setup([], malformed(validations))
      await harness.selectRow('email')
      await harness.openRules()
      return harness
    }

    const rows = (container: HTMLElement): HTMLElement[] =>
      Array.from(container.querySelectorAll<HTMLElement>('.fs-rule'))

    it.each([
      ['a key nothing recognises', { key: 'futureRule' }, /^Unrecognised rule futureRule$/],
      ['a pattern whose value is not text', { key: 'pattern', value: null }, /^Pattern$/],
      ['an entry that is not an object', null, /^Unrecognised rule$/],
    ])(
      'CONF-RULE-16, CONF-RULE-17, CONF-RULE-18: draws and counts %s as a row named for it',
      async (_what, rule, name) => {
        const { view } = await open([rule, { key: 'email' }])

        const [first, second] = rows(view.container)
        expect(first?.querySelector('.fs-rule__name')?.textContent).toMatch(name)
        expect(second?.querySelector('.fs-rule__name')?.textContent).toBe('Email')
        expect(view.container.querySelector('.fs-rules__count')?.textContent).toBe('2')
      },
    )

    it.each([
      ['a key nothing recognises', { key: 'futureRule' }],
      ['a pattern whose value is not text', { key: 'pattern', value: null }],
      ['a bound that is not a number', { key: 'minLength', value: '5' }],
      ['an entry that is not an object', null],
    ])('CONF-RULE-13: removes %s, and only it', async (_what, rule) => {
      const { user, view, latest } = await open([{ key: 'email' }, rule])

      const row = rows(view.container)[1]
      if (!row) throw new Error('no row for the rule')
      await user.click(within(row).getByRole('button', { name: /^Remove/ }))

      expect(rulesAt(latest(), 'email')).toEqual([{ key: 'email' }])
    })

    it.each([
      [
        'two of one unknown key',
        [{ key: 'futureRule' }, { key: 'futureRule' }],
        ['Unrecognised rule futureRule 1', 'Unrecognised rule futureRule 2'],
      ],
      [
        'two entries that are not objects',
        [null, 7],
        ['Unrecognised rule 1', 'Unrecognised rule 2'],
      ],
      [
        'two of one key beside a key that already reads like the first of them',
        [{ key: 'x' }, { key: 'x' }, { key: 'x 1' }],
        ['Unrecognised rule x 2', 'Unrecognised rule x 3', 'Unrecognised rule x 1'],
      ],
      [
        'a pattern it cannot read beside one it can',
        [
          { key: 'pattern', value: null },
          { key: 'pattern', value: '^a' },
        ],
        ['Pattern 1', 'Pattern 2'],
      ],
    ])('numbers %s, so their Remove buttons differ', async (_what, validations, expected) => {
      const { view } = await open(validations)

      expect(
        rows(view.container).map((row) => row.querySelector('.fs-rule__name')?.textContent),
      ).toEqual(expected)
      expect(removeNames(view.container)).toEqual(expected.map((name) => 'Remove ' + name))
    })

    it('CONF-RULE-19: does not say the field accepts any value while one is there', async () => {
      const empty = await open([])
      expect(screen.getByText(/accepts any value/), 'the control').toBeTruthy()
      empty.view.unmount()

      await open([{ key: 'futureRule' }])
      expect(screen.queryByText(/accepts any value/)).toBeNull()
    })

    it.each([
      ['a key nothing recognises', { key: 'futureRule' }],
      ['an entry that is not an object', null],
    ])(
      'CONF-RULE-20: says every answer fails under %s, and not that empty passes',
      async (_what, rule) => {
        const { view } = await open([rule, { key: 'email' }])

        expect(rows(view.container)[0]?.textContent).toMatch(/Every answer fails this rule/)
        expect(screen.queryByText(/stays valid while empty/)).toBeNull()
      },
    )

    it('says a pattern that is not text fails every answer but an empty one', async () => {
      const { view } = await open([{ key: 'pattern', value: null }])

      expect(rows(view.container)[0]?.textContent).toMatch(/Every answer that is not empty fails/)
      expect(screen.getByText(/stays valid while empty/)).toBeTruthy()
    })

    it('does not offer a second Pattern beside one it cannot draw', async () => {
      await open([{ key: 'pattern', value: null }])

      const options = within(screen.getByLabelText('Add a rule')).getAllByRole('option')
      expect(options.map((o) => o.textContent)).not.toContain('Pattern')
    })

    // Each answer would pass the rule if core read the bound '5' as the number 5.
    it.each([
      ['minLength', 'Minimum length', 'hello world'],
      ['maxLength', 'Maximum length', 'hi'],
      ['minItems', 'Minimum items', ['a', 'b', 'c', 'd', 'e', 'f']],
      ['maxItems', 'Maximum items', ['a']],
      ['min', 'Minimum', 7],
      ['max', 'Maximum', 3],
    ])(
      'draws a %s rule whose value is not a number as one it cannot read, since core fails answers under it',
      async (key, label, answer) => {
        const rule = { key, value: '5' }
        expect(applyRule(rule as ValidationRule, answer, {}), 'core').toBeDefined()

        const { view } = await open([rule])

        const [row] = rows(view.container)
        expect(row?.querySelector('.fs-rule__name')?.textContent).toBe(label)
        expect(row?.textContent).toMatch(/Every answer that is not empty fails this rule/)
        expect(row?.querySelector('input')).toBeNull()
        const options = within(screen.getByLabelText('Add a rule')).getAllByRole('option')
        expect(options.map((o) => o.textContent)).not.toContain(label)
      },
    )

    it.each([
      ['null', { key: 'min', value: null }],
      ['missing', { key: 'min' }],
      ['not finite', { key: 'min', value: Number.POSITIVE_INFINITY }],
    ])('draws a bound that is %s as one it cannot read', async (_what, rule) => {
      expect(applyRule(rule as ValidationRule, 7, {}), 'core').toBeDefined()

      const { view } = await open([rule])

      const [row] = rows(view.container)
      expect(row?.textContent).toMatch(/Every answer that is not empty fails this rule/)
      expect(row?.querySelector('input')).toBeNull()
    })

    it('still draws a negative fractional bound as a number, which core reads', async () => {
      const rule = { key: 'min', value: -2.5 }
      expect(applyRule(rule as ValidationRule, -1, {}), 'core').toBeUndefined()

      const { view } = await open([rule])

      const [row] = rows(view.container)
      if (!row) throw new Error('no row for the rule')
      expect(within(row).getByLabelText('Value')).toHaveProperty('value', '-2.5')
    })

    it('says a guarded one fails answers only while it applies', async () => {
      const never = { kind: 'static', value: false }
      const { view } = await open([
        { key: 'futureRule', when: never },
        { key: 'pattern', value: null, when: never },
        { key: 'futureRule' },
      ])

      const notes = rows(view.container).map((row) => row.querySelector('.fs-rule__note'))
      expect(notes[0]?.textContent).toMatch(/fails this rule while it applies/)
      expect(notes[1]?.textContent).toMatch(/fails this rule while it applies/)
      expect(notes[2]?.textContent).not.toMatch(/while it applies/)
    })
  })

  it.each([
    ['a string', 'required'],
    ['a list holding null', [null, { key: 'required' }]],
  ])('changes the data type and live checking with validations %s', async (_what, validations) => {
    const { user, selectRow, openRules, latest } = setup([], malformed(validations))
    await selectRow('email')
    await openRules()

    await user.selectOptions(screen.getByLabelText('Data type'), 'number')
    await user.click(screen.getByLabelText('Validate while typing'))

    expect(schemaOf(latest(), 'email')).toMatchObject({ type: 'number', autoValidate: true })
  })

  it('adds a rule to a schema whose validations were not a list', async () => {
    const { user, selectRow, openRules, latest } = setup([], malformed('required'))
    await selectRow('email')
    await openRules()

    await user.selectOptions(screen.getByLabelText('Add a rule'), 'required')

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'required' }])
  })
})

describe('a rule number and undo', () => {
  const box = (): HTMLInputElement => screen.getByLabelText<HTMLInputElement>('Value')

  it('shows the number the document holds after an undo', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'minLength', value: 3 }])
    await selectRow('email')
    await openRules()

    await user.clear(box())
    await user.type(box(), '8')
    await user.tab()
    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'minLength', value: 8 }])

    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'minLength', value: 3 }])
    expect(box()).toHaveProperty('value', '3')
  })

  it('does not write the stale number back on the next blur', async () => {
    const { user, selectRow, openRules, latest } = setup([{ key: 'minLength', value: 3 }])
    await selectRow('email')
    await openRules()

    await user.clear(box())
    await user.type(box(), '8')
    await user.tab()

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await user.click(box())
    await user.tab()

    expect(rulesAt(latest(), 'email')).toEqual([{ key: 'minLength', value: 3 }])
  })
})

describe('a rule as a group', () => {
  it('A11Y-SR-24: puts every control of a rule in a group named for the rule', async () => {
    const validations = [
      {
        key: 'minLength',
        value: 3,
        message: { kind: 'i18n', key: 'email_minLength_message' },
        when: {
          kind: 'condition',
          condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'email' } },
        },
      },
      { key: 'pattern', value: '^a' },
      { key: 'required', message: 'Needed' },
      { key: 'custom', expression: 'a', when: { kind: 'computed', expression: 'x' } },
      { key: 'custom', expression: 'b' },
      { key: 'futureRule' },
    ] as unknown as ValidationRule[]
    const { view, selectRow, openRules } = setup(validations)
    await selectRow('email')
    await openRules()

    const rows = [...rulesPanel(view.container).querySelectorAll<HTMLElement>('.fs-rule')]
    const names = rows.map((row) => row.querySelector('.fs-rule__name')?.textContent ?? '')
    expect(names).toEqual([
      'Minimum length',
      'Pattern',
      'Required',
      'Custom expression 1',
      'Custom expression 2',
      'Unrecognised rule futureRule',
    ])

    rows.forEach((row) => {
      const name = row.querySelector('.fs-rule__name')?.textContent ?? ''
      const group = within(row).getByRole('group', { name })
      const controls = row.querySelectorAll('input, select, textarea, button')
      expect(controls.length).toBeGreaterThan(0)
      for (const control of controls) expect(group.contains(control)).toBe(true)
    })

    const second = screen.getByRole('group', { name: 'Custom expression 2' })
    expect(within(second).getByLabelText<HTMLTextAreaElement>('Expression').value).toBe('b')
  })

  it('draws a rule whose message a host document holds as null', async () => {
    const { selectRow, openRules } = setup([
      { key: 'required', message: null },
    ] as unknown as ValidationRule[])
    await selectRow('email')
    await openRules()

    const rule = screen.getByRole('group', { name: 'Required' })
    expect(within(rule).getByRole('textbox', { name: /^Message/ })).toHaveProperty('value', '')
  })
})
