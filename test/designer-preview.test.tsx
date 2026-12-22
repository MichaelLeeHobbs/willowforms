// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { BoundFunctions, queries } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MAX_CONTEXT_VALUES, createDocument, prop } from '@willowforms/core'
import type { ActionRef, ComponentNode } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { Designer } from '../packages/designer/src/Designer.js'
import { stubClipboardWrites } from './clipboard.js'

function open(children: ComponentNode[]): ReturnType<typeof render> {
  const document = createDocument('Beta review', 'beta')
  document.root.children = children
  return render(<Designer initialDocument={document} kit={htmlKit} rendererKit={htmlRendererKit} />)
}

const email: ComponentNode = {
  key: 'emailField',
  dataKey: 'emailAddress',
  type: 'TextField',
  props: { label: prop('Email') },
  schema: { type: 'string', autoValidate: true, validations: [{ key: 'email' }] },
}

const required = (label: string): ComponentNode => ({
  key: label.toLowerCase() + 'Field',
  dataKey: label.toLowerCase(),
  type: 'TextField',
  props: { label: prop(label) },
  schema: { type: 'string', validations: [{ key: 'required' }] },
})

const page = (value: number, children: ComponentNode[]): ComponentNode => ({
  key: `step${value}`,
  type: 'Step',
  props: { title: prop(`Page ${value}`) },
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

describe('beta authoring regressions', () => {
  it('validates a touched field with a distinct data key before Validate is pressed', () => {
    open([email])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const input = within(screen.getByRole('main')).getByRole('textbox', { name: 'Email' })
    fireEvent.change(input, { target: { value: 'invalid' } })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    fireEvent.change(input, { target: { value: 'beta@example.com' } })
    expect(input.getAttribute('aria-invalid')).not.toBe('true')
  })

  it('validates custom data keys inside a repeater without marking untouched rows', () => {
    open([
      {
        key: 'contactList',
        dataKey: 'contacts',
        type: 'Repeater',
        props: { label: prop('contacts') },
        schema: { type: 'array', validations: [] },
        children: [email],
      },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    fireEvent.click(canvas.getByRole('button', { name: 'Add contacts' }))
    fireEvent.click(canvas.getByRole('button', { name: 'Add contacts' }))
    const inputs = canvas.getAllByRole('textbox', { name: 'Email' })
    fireEvent.change(inputs[1]!, { target: { value: 'invalid' } })
    expect(inputs[1]!.getAttribute('aria-invalid')).toBe('true')
    expect(inputs[0]!.getAttribute('aria-invalid')).not.toBe('true')
  })

  it('does not delete the selected component from a preview button', () => {
    const view = open([email, { key: 'send', type: 'Button', props: { text: prop('Send') } }])
    fireEvent.click(view.container.querySelector('[data-fs-key="emailField"]')!)
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    fireEvent.keyDown(within(screen.getByRole('main')).getByRole('button', { name: 'Send' }), {
      key: 'Delete',
    })
    expect(within(screen.getByRole('main')).getByRole('textbox', { name: 'Email' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('supports numeric step identities without turning them into strings', () => {
    open([page(1, []), page(2, [])])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = screen.getByRole('main')
    expect(canvas.querySelector('[data-fs-key="step1"]')).not.toBeNull()
    fireEvent.change(within(canvas).getByLabelText('Step'), { target: { value: '2' } })
    expect(canvas.querySelector('[data-fs-key="step2"]')).not.toBeNull()
    expect(canvas.querySelector('[data-fs-key="step1"]')).toBeNull()
  })

  it('changes the action note when the same action gives the same answer twice', () => {
    open([
      {
        key: 'send',
        type: 'Button',
        props: { text: prop('Send') },
        events: { onClick: [{ type: 'builtin', name: 'emit', params: { event: 'submit' } }] },
      },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    const note = canvas.getByRole('status')
    expect(note.textContent).toBe('')

    fireEvent.click(canvas.getByRole('button', { name: 'Send' }))
    const first = note.textContent
    expect(first).toContain('Form is valid.')

    fireEvent.click(canvas.getByRole('button', { name: 'Send' }))
    expect(note.textContent).toContain('Form is valid.')
    expect(note.textContent, 'an unchanged live region is never read out').not.toBe(first)
  })

  it('changes the action note when a field action repeats it, though the change clears it first', () => {
    open([
      {
        key: 'agree',
        type: 'Checkbox',
        props: { label: prop('Agree') },
        schema: { type: 'boolean', validations: [] },
        events: {
          onChange: [{ type: 'builtin', name: 'announce', params: { message: 'Saved.' } }],
        },
      },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    const note = canvas.getByRole('status')
    const agree = canvas.getByRole('checkbox', { name: 'Agree' })

    fireEvent.click(agree)
    const first = note.textContent
    expect(first).toContain('Saved.')

    fireEvent.click(agree)
    expect(note.textContent).toContain('Saved.')
    expect(note.textContent, 'an unchanged live region is never read out').not.toBe(first)
  })

  it('says what Validate found, and changes the note when it finds the same again', () => {
    open([required('Name'), required('City')])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    const note = canvas.getByRole('status')
    const validate = canvas.getByRole('button', { name: 'Validate' })

    for (const [answered, result] of [
      [undefined, 'Check 2 fields before submitting.'],
      ['Name', 'Check 1 field before submitting.'],
      ['City', 'All answers are valid.'],
    ] as const) {
      if (answered)
        fireEvent.change(canvas.getByRole('textbox', { name: answered }), {
          target: { value: 'Given' },
        })
      expect(note.textContent, 'the last result no longer holds').toBe('')

      fireEvent.click(validate)
      expect(note.textContent).toBe(result)

      fireEvent.click(validate)
      expect(note.textContent).toContain(result)
      expect(note.textContent, 'an unchanged live region is never read out').not.toBe(result)
    }
  })

  it('drops the note when the form is edited or Preview is left', () => {
    const view = open([required('Name')])
    fireEvent.click(view.container.querySelector('[data-fs-key="nameField"]')!)
    fireEvent.keyDown(view.container.querySelector('.fs-shell')!, { key: 'Delete' })
    expect(view.container.querySelector('[data-fs-key="nameField"]')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    fireEvent.click(canvas.getByRole('button', { name: 'Validate' }))
    expect(canvas.getByRole('status').textContent).toBe('All answers are valid.')

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(canvas.getByRole('textbox', { name: 'Name' }).getAttribute('aria-invalid')).toBe('true')
    expect(canvas.getByRole('status').textContent).toBe('')

    fireEvent.click(canvas.getByRole('button', { name: 'Validate' }))
    expect(canvas.getByRole('status').textContent).toBe('Check 1 field before submitting.')
    fireEvent.click(canvas.getByRole('button', { name: 'Back to editing' }))
    fireEvent.click(canvas.getByRole('button', { name: 'Preview' }))
    expect(canvas.getByRole('status').textContent).toBe('')
  })

  it('keeps a note that the edit itself raised', () => {
    const view = open([
      {
        ...required('Name'),
        events: {
          onMount: [{ type: 'builtin', name: 'announce', params: { message: 'Name is here.' } }],
        },
      },
    ])
    fireEvent.click(view.container.querySelector('[data-fs-key="nameField"]')!)
    fireEvent.keyDown(view.container.querySelector('.fs-shell')!, { key: 'Delete' })
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const note = within(screen.getByRole('main')).getByRole('status')
    expect(note.textContent).toBe('')

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(note.textContent).toBe('Name is here.')
  })

  it("checks a field's new value when the field's own action validates", () => {
    open([
      {
        ...required('Name'),
        events: { onChange: [{ type: 'builtin', name: 'validate', params: {} }] },
      },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    const name = canvas.getByRole('textbox', { name: 'Name' })

    fireEvent.change(name, { target: { value: 'Given' } })
    expect(canvas.getByRole('status').textContent).toBe('All answers are valid.')

    fireEvent.change(name, { target: { value: '' } })
    expect(canvas.getByRole('status').textContent).toBe('Check 1 field before submitting.')

    fireEvent.change(name, { target: { value: 'Given' } })
    fireEvent.click(canvas.getByRole('button', { name: 'Clear data' }))
    fireEvent.click(canvas.getByRole('button', { name: 'Validate' }))
    expect(canvas.getByRole('status').textContent).toBe('Check 1 field before submitting.')
  })

  // Unlike the Validate button, which stays on a page that has an error.
  it.each<[string, ActionRef]>([
    ['validate', { type: 'builtin', name: 'validate', params: {} }],
    ['submit', { type: 'builtin', name: 'emit', params: { event: 'submit' } }],
  ])('goes to the first page with an error on a %s action, even from one of them', (_, action) => {
    open([
      page(1, []),
      page(2, [required('Name')]),
      page(3, [
        required('City'),
        { key: 'act', type: 'Button', props: { text: prop('Act') }, events: { onClick: [action] } },
      ]),
      page(4, [required('Country')]),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    const step = canvas.getByLabelText<HTMLSelectElement>('Step')
    fireEvent.change(step, { target: { value: '3' } })

    fireEvent.click(canvas.getByRole('button', { name: 'Act' }))
    expect(step.value).toBe('2')
    expect(canvas.getByRole('status').textContent).toBe('Check 3 fields before submitting.')
  })

  const act = (event: 'onClick' | 'onChange', action: ActionRef): ComponentNode =>
    event === 'onClick'
      ? { key: 'act', type: 'Button', props: { text: prop('Act') }, events: { onClick: [action] } }
      : { ...required('Act'), events: { onChange: [action] } }
  const submit: ActionRef = { type: 'builtin', name: 'emit', params: { event: 'submit' } }
  const validate: ActionRef = { type: 'builtin', name: 'validate', params: {} }

  it.each<[string, ActionRef]>([
    ['validate', validate],
    ['submit', submit],
  ])(
    'PREV-RUN-35: a %s button that finds an error focuses the first question with one',
    (_, action) => {
      open([required('Name'), required('City'), act('onClick', action)])
      fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
      const canvas = within(screen.getByRole('main'))
      fireEvent.change(canvas.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada' } })
      const button = canvas.getByRole('button', { name: 'Act' })

      // Twice, because the second check finds nothing new.
      for (const _press of [1, 2]) {
        button.focus()
        fireEvent.click(button)
        expect(document.activeElement).toBe(canvas.getByRole('textbox', { name: 'City' }))
      }

      fireEvent.change(canvas.getByRole('textbox', { name: 'City' }), { target: { value: 'York' } })
      button.focus()
      fireEvent.click(button)
      expect(document.activeElement).toBe(button)
    },
  )

  it('PREV-RUN-35: focuses the question on the step already showing, in a form with steps', () => {
    open([page(1, [required('Name'), act('onClick', submit)]), page(2, [required('City')])])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))

    fireEvent.click(canvas.getByRole('button', { name: 'Act' }))

    expect(canvas.getByLabelText<HTMLSelectElement>('Step').value).toBe('1')
    expect(document.activeElement).toBe(canvas.getByRole('textbox', { name: 'Name' }))
  })

  it('PREV-RUN-35: leaves focus on the step switcher when the error is on another step', () => {
    open([page(1, [required('Name')]), page(2, [act('onClick', submit)])])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    const step = canvas.getByLabelText<HTMLSelectElement>('Step')
    fireEvent.change(step, { target: { value: '2' } })

    fireEvent.click(canvas.getByRole('button', { name: 'Act' }))

    expect(step.value).toBe('1')
    expect(document.activeElement).toBe(step)
  })

  it('PREV-RUN-35: does not take an author out of a field whose own change checks the form', () => {
    open([required('Name'), act('onChange', validate)])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    const typing = canvas.getByRole('textbox', { name: 'Act' })
    typing.focus()

    fireEvent.change(typing, { target: { value: 'a' } })

    expect(canvas.getByRole('status').textContent).toBe('Check 1 field before submitting.')
    expect(document.activeElement).toBe(typing)
  })

  it('PREV-RUN-34: simulates no submission of a form naming more steps than Preview checks', () => {
    const count = MAX_CONTEXT_VALUES + 1
    const send: ComponentNode = {
      key: 'send',
      type: 'Button',
      props: { text: prop('Send') },
      events: { onClick: [{ type: 'builtin', name: 'emit', params: { event: 'submit' } }] },
    }
    // The only required question is on the last page, past the ones Preview lists.
    open(
      Array.from({ length: count }, (_unused, index) =>
        page(index + 1, index === 0 ? [send] : index === count - 1 ? [required('Name')] : []),
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))

    fireEvent.click(canvas.getByRole('button', { name: 'Send' }))

    const note = canvas.getByRole('status').textContent
    expect(note).not.toContain('Form is valid.')
    expect(note).toContain(`Preview checks at most ${MAX_CONTEXT_VALUES} steps`)
  })

  it('shows guidance for an empty document only while editing', () => {
    open([])
    const canvas = within(screen.getByRole('main'))
    expect(canvas.getByText('Start building your form')).toBeTruthy()
    fireEvent.click(canvas.getByRole('button', { name: 'Preview' }))
    expect(canvas.queryByText('Start building your form')).toBeNull()
  })
})

const button = (text: string, ...actions: ActionRef[]): ComponentNode => ({
  key: text.toLowerCase().replace(' ', '') + 'Button',
  type: 'Button',
  props: { text: prop(text) },
  events: { onClick: actions },
})

const builtin = (name: string, params: ActionRef['params'] = {}): ActionRef => ({
  type: 'builtin',
  name,
  params,
})

const canvas = (): BoundFunctions<typeof queries> => within(screen.getByRole('main'))
const press = (name: string): void => {
  fireEvent.click(canvas().getByRole('button', { name }))
}
const answer = (label: string, value: string): void => {
  fireEvent.change(canvas().getByRole('textbox', { name: label }), { target: { value } })
}
const invalid = (label: string): boolean =>
  canvas().getByRole('textbox', { name: label }).getAttribute('aria-invalid') === 'true'
/** The first is Preview's own; a kit may draw others inside the form. */
const note = (): string | null => canvas().getAllByRole('status')[0]!.textContent

describe('what Preview shows and keeps', () => {
  const eager = (label: string): ComponentNode => ({
    ...required(label),
    schema: {
      type: 'string',
      autoValidate: true,
      validations: [{ key: 'required' }, { key: 'email' }],
    },
  })

  it('PREV-DATA-09: viewing and copying the answers checks, submits and changes nothing', async () => {
    const written = stubClipboardWrites()
    const onChange = vi.fn()
    const document = createDocument('Answers', 'answers')
    document.root.children = [required('Name'), required('City')]
    render(
      <Designer
        initialDocument={document}
        kit={htmlKit}
        rendererKit={htmlRendererKit}
        onChange={onChange}
      />,
    )
    press('Preview')
    answer('Name', 'Mira')
    onChange.mockClear()

    press('Form data JSON')
    const dialog = within(screen.getByRole('dialog', { name: 'Form data' }))
    fireEvent.click(dialog.getByRole('button', { name: 'Copy JSON' }))
    await waitFor(() =>
      expect(dialog.getByRole('status').textContent).toBe('Form data copied to the clipboard.'),
    )
    fireEvent.click(dialog.getByRole('button', { name: 'Close' }))

    expect(written).toEqual([JSON.stringify({ name: 'Mira' }, null, 2)])
    expect(note(), 'a check or a submission says what it found').toBe('')
    expect(invalid('City'), 'a check would reveal the missing answer').toBe(false)
    expect(canvas().getByRole<HTMLInputElement>('textbox', { name: 'Name' }).value).toBe('Mira')
    expect(canvas().getByRole<HTMLInputElement>('textbox', { name: 'City' }).value).toBe('')
    expect(onChange, 'the form document').not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('PREV-DATA-11: hides diagnostics on every entry, even when they were left open', () => {
    open([email])
    const data = (): HTMLElement | null => canvas().queryByRole('group', { name: 'Data' })

    press('Preview')
    expect(data()).toBeNull()
    press('Diagnostics')
    expect(data()).not.toBeNull()

    press('Back to editing')
    press('Preview')
    expect(data()).toBeNull()
    expect(
      canvas().getByRole('button', { name: 'Diagnostics' }).getAttribute('aria-expanded'),
    ).toBe('false')
  })

  it('PREV-RUN-03: pressing and moving over the form starts a drag only while editing', () => {
    const view = open([email])
    const drag = (): boolean => {
      const node = view.container.querySelector('[data-fs-key="emailField"]')!
      fireEvent.pointerDown(node, { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
      fireEvent.pointerMove(window, { clientX: 14, clientY: 60, pointerId: 1 })
      const started = view.container.querySelector('.fs-drag-label') !== null
      fireEvent.pointerUp(window, { clientX: 14, clientY: 60, pointerId: 1 })
      return started
    }

    expect(drag(), 'the same gesture while editing').toBe(true)
    press('Preview')
    expect(drag()).toBe(false)
  })

  it('PREV-RUN-04: hides a component whose condition does not hold, with everything inside it', () => {
    const view = open([
      {
        key: 'outer',
        type: 'Stack',
        props: {},
        renderWhen: { kind: 'static', value: false },
        children: [{ key: 'inner', type: 'Stack', props: {}, children: [required('Name')] }],
      },
      email,
    ])
    const drawn = (): string[] =>
      ['outer', 'inner', 'nameField', 'emailField'].filter(
        (key) => view.container.querySelector(`[data-fs-key="${key}"]`) !== null,
      )

    expect(drawn(), 'while editing').toEqual(['outer', 'inner', 'nameField', 'emailField'])
    press('Preview')
    expect(drawn()).toEqual(['emailField'])
    expect(canvas().queryByRole('textbox', { name: 'Name' })).toBeNull()
  })

  it.each([
    ['Ctrl+Z', { key: 'z', ctrlKey: true }, ['email', 'name']],
    ['Cmd+Z', { key: 'z', metaKey: true }, ['email', 'name']],
    ['Ctrl+Y', { key: 'y', ctrlKey: true }, ['email']],
    ['Ctrl+Shift+Z', { key: 'z', ctrlKey: true, shiftKey: true }, ['email']],
    ['Delete', { key: 'Delete' }, ['email']],
    ['Backspace', { key: 'Backspace' }, ['email']],
  ])(
    'PREV-RUN-07: %s edits the form from the keyboard while editing, never in Preview',
    (_name, shortcut, edited) => {
      const view = open([email, required('Name'), required('City')])
      const shell = view.container.querySelector<HTMLElement>('.fs-shell')!
      const fields = (): string[] =>
        ['email', 'name', 'city'].filter(
          (name) => view.container.querySelector(`[data-fs-key="${name}Field"]`) !== null,
        )
      const select = (key: string): void => {
        fireEvent.click(view.container.querySelector(`[data-fs-key="${key}"]`)!)
      }
      // Two removals and one undo leave a change to undo, one to redo, and a component to remove.
      for (const key of ['cityField', 'nameField']) {
        select(key)
        fireEvent.keyDown(shell, { key: 'Delete' })
      }
      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
      expect(fields()).toEqual(['email', 'name'])
      select('nameField')

      press('Preview')
      for (const target of [
        shell,
        canvas().getByRole('button', { name: 'Back to editing' }),
        view.container.querySelector('[data-fs-key="emailField"]')!,
      ])
        fireEvent.keyDown(target, shortcut)
      expect(fields()).toEqual(['email', 'name'])
      expect(screen.getByRole('button', { name: 'Redo' }).getAttribute('aria-disabled')).toBe(
        'false',
      )

      press('Back to editing')
      fireEvent.keyDown(shell, shortcut)
      expect(fields(), 'the shortcut works again once editing').toEqual(
        edited.length === 2 ? ['email', 'name', 'city'] : edited,
      )
    },
  )

  it('PREV-RUN-16: before Validate, shows an error only where the author asked for one and the answer changed', () => {
    const patient = (label: string): ComponentNode => ({
      ...required(label),
      schema: { type: 'string', validations: [{ key: 'email' }] },
    })
    open([eager('Changed'), eager('Untouched'), patient('Quiet'), required('Name')])
    press('Preview')

    // Holds the same wrong answer as "Changed", but its author asked for no check while typing.
    answer('Quiet', 'wrong')
    expect(invalid('Quiet')).toBe(false)
    answer('Changed', 'wrong')

    const shown = ['Changed', 'Untouched', 'Quiet', 'Name'].filter(invalid)
    expect(shown).toEqual(['Changed'])

    press('Validate')
    expect(invalid('Quiet'), 'the answer was wrong all along').toBe(true)
  })

  it('PREV-RUN-31: a new entry shows neither the errors nor the result of an earlier check', () => {
    open([required('Name')])
    press('Preview')
    press('Validate')
    expect(invalid('Name')).toBe(true)
    expect(note()).toBe('Check 1 field before submitting.')

    press('Back to editing')
    press('Preview')
    expect(invalid('Name')).toBe(false)
    expect(note()).toBe('')
  })

  it('PREV-RUN-33: Clear data hides revealed errors and the last result', () => {
    open([required('Name'), required('City'), eager('Email')])
    press('Preview')
    answer('Name', 'Mira')
    answer('Email', 'mira@example.com')
    press('Validate')
    expect(invalid('City')).toBe(true)
    expect(note()).toBe('Check 1 field before submitting.')

    press('Clear data')
    expect(canvas().getByRole<HTMLInputElement>('textbox', { name: 'Name' }).value).toBe('')
    expect(invalid('City')).toBe(false)
    expect(invalid('Name'), 'its answer is missing now').toBe(false)
    expect(invalid('Email'), 'the same, in a question checked while typing').toBe(false)
    expect(note()).toBe('')
  })
})

describe('steps and actions in Preview', () => {
  const step = (): string => canvas().getByLabelText<HTMLSelectElement>('Step').value

  it.each<[string, () => void]>([
    ['Next', () => press('Next')],
    [
      'the step switcher',
      () => fireEvent.change(canvas().getByLabelText('Step'), { target: { value: '3' } }),
    ],
    ['Validate', () => press('Validate')],
  ])(
    'PREV-RUN-08: opens on the first step in form order, also after %s left Preview on another',
    (_name, move) => {
      // Numbered out of order, so the lowest number and the first page differ.
      open([page(2, []), page(1, []), page(3, [required('Name')])])
      press('Preview')
      expect(step()).toBe('2')

      move()
      expect(step()).not.toBe('2')

      press('Back to editing')
      press('Preview')
      expect(step()).toBe('2')
    },
  )

  it('PREV-RUN-09: opens on the step the author picked in the switcher while editing', () => {
    open([page(1, []), page(2, [])])
    fireEvent.change(canvas().getByLabelText('Step'), { target: { value: '2' } })

    press('Preview')
    expect(step()).toBe('2')
    const drawn = screen.getByRole('main')
    expect(drawn.querySelector('[data-fs-key="step2"]')).not.toBeNull()
    expect(drawn.querySelector('[data-fs-key="step1"]')).toBeNull()
  })

  it('PREV-RUN-11: the switcher names the step each control moved Preview to', () => {
    open([page(1, [button('Act', builtin('validate'))]), page(2, []), page(3, [required('Name')])])
    press('Preview')
    expect(step()).toBe('1')

    press('Next')
    expect(step(), 'Next').toBe('2')
    press('Back')
    expect(step(), 'Back').toBe('1')
    press('Validate')
    expect(step(), 'Validate').toBe('3')

    press('Back')
    press('Back')
    expect(step()).toBe('1')
    press('Act')
    expect(step(), 'an action').toBe('3')
  })

  it.each(['step3', '3', 'nameField', 'no such scope'])(
    'PREV-RUN-23: a validate action naming the scope %j still checks every step',
    (scope) => {
      open([
        page(1, []),
        page(2, [required('Name')]),
        page(3, [required('City'), button('Act', builtin('validate', { scope }))]),
        page(4, [required('Country')]),
      ])
      press('Preview')
      fireEvent.change(canvas().getByLabelText('Step'), { target: { value: '3' } })

      press('Act')
      expect(note()).toBe('Check 3 fields before submitting.')
      expect(step(), 'the first step with an error').toBe('2')
    },
  )

  it('PREV-RUN-27: shows an announced message and the name of every event but submit', () => {
    open([
      button(
        'Act',
        builtin('announce', { message: 'Draft kept.' }),
        builtin('emit', { event: 'saveDraft' }),
        builtin('emit', { event: 'openHelp', payload: { topic: 'dates' } }),
      ),
      button('Send', builtin('emit', { event: 'submit' })),
    ])
    press('Preview')

    press('Act')
    expect(note()).toContain('Draft kept.')
    expect(note()).toContain('“saveDraft”')
    expect(note()).toContain('“openHelp”')

    press('Send')
    expect(note()).toBe('Form is valid. Submission simulated; no data was sent.')
  })

  it('PREV-RUN-28: names each action it does not apply as the Actions tab does, and applies none', () => {
    open([
      page(1, [
        required('Name'),
        button(
          'Act',
          builtin('setValue', { address: 'name', value: 'Changed' }),
          builtin('clearValue', { address: 'name' }),
          builtin('focus', { nodeKey: 'nameField' }),
          builtin('setContext', { path: 'step', value: 2 }),
        ),
      ]),
      page(2, []),
    ])
    press('Preview')
    answer('Name', 'Mira')
    const act = canvas().getByRole('button', { name: 'Act' })
    act.focus()

    fireEvent.click(act)

    expect(note()).toBe(
      ['Set field value', 'Clear field value', 'Focus component', 'Set website value']
        .map(
          (name) => `Action “${name}” is for the website to carry out; Preview did not apply it.`,
        )
        .join(' '),
    )
    expect(canvas().getByRole<HTMLInputElement>('textbox', { name: 'Name' }).value).toBe('Mira')
    expect(document.activeElement).toBe(act)
    expect(step()).toBe('1')
  })

  it.each([
    ['a built-in action missing its parameters', builtin('setValue'), 'Invalid built-in action.'],
    [
      'a code action the form does not define',
      { type: 'code', name: 'missing' } as const,
      'Unknown code action.',
    ],
  ])('PREV-RUN-29: reports %s, with the reason', (_name, action, reason) => {
    open([button('Act', action)])
    press('Preview')

    press('Act')
    expect(note()).toBe('Action could not run: ' + reason)
  })

  it('PREV-RUN-29: names each code action it does not run, and still shows the other actions', () => {
    const form = createDocument('Code', 'code')
    // The same source twice, so only the event's own order tells the two apart.
    form.actions = {
      quote: { name: 'quote', body: 'price()', params: {} },
      order: { name: 'order', body: 'price()', params: {} },
    }
    form.root.children = [
      button(
        'Act',
        { type: 'code', name: 'quote' },
        builtin('announce', { message: 'Draft kept.' }),
        { type: 'code', name: 'order' },
      ),
    ]
    render(<Designer initialDocument={form} kit={htmlKit} rendererKit={htmlRendererKit} />)
    press('Preview')

    const said =
      'Code action “quote” is for the website to run; Preview did not run it. Draft kept. ' +
      'Code action “order” is for the website to run; Preview did not run it.'
    press('Act')
    expect(note()).toBe(said)
    press('Clear data')
    press('Act')
    expect(note(), 'the next run starts over').toBe(said)
  })
})

describe('the simulated size', () => {
  const frame = (view: ReturnType<typeof render>): HTMLElement =>
    view.container.querySelector<HTMLElement>('.fs-canvas__frame')!
  const size = (name: string): void => {
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Viewport' })).getByRole('button', { name }),
    )
  }
  const custom = (axis: 'Width (px)' | 'Height (px)', value: number): void => {
    const box = screen.getByLabelText(axis)
    fireEvent.change(box, { target: { value: String(value) } })
    fireEvent.blur(box)
  }

  it('PREV-VIEW-07: changes neither the document, the answers nor the undo history', () => {
    const onChange = vi.fn()
    const document = createDocument('Sizes', 'sizes')
    document.root.children = [email, required('Name'), required('City')]
    const view = render(
      <Designer
        initialDocument={document}
        kit={htmlKit}
        rendererKit={htmlRendererKit}
        onChange={onChange}
      />,
    )
    // Two removals and one undo, so both directions of the history have something to lose.
    for (const key of ['cityField', 'nameField']) {
      fireEvent.click(view.container.querySelector(`[data-fs-key="${key}"]`)!)
      fireEvent.keyDown(view.container.querySelector('.fs-shell')!, { key: 'Delete' })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    press('Preview')
    answer('Name', 'Mira')
    press('Diagnostics')
    const data = (): string | null => canvas().getByRole('group', { name: 'Data' }).textContent
    const before = data()
    expect(before).toContain('Mira')
    onChange.mockClear()

    for (const name of ['Tablet', 'Mobile', 'Fixed size', 'Desktop', 'Fixed size']) size(name)
    const papers = [...screen.getByLabelText<HTMLSelectElement>('Size').options]
    expect(papers.length).toBeGreaterThan(4)
    for (const { value } of papers)
      fireEvent.change(screen.getByLabelText('Size'), { target: { value } })
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'a4' } })
    fireEvent.change(screen.getByLabelText('Orientation'), { target: { value: 'landscape' } })
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'custom' } })
    custom('Width (px)', 700)
    expect(frame(view).style.width, 'the sizes above took effect').toBe('700px')

    expect(onChange).not.toHaveBeenCalled()
    expect(data()).toBe(before)
    expect(canvas().getByRole<HTMLInputElement>('textbox', { name: 'Name' }).value).toBe('Mira')

    const has = (key: string): boolean =>
      view.container.querySelector(`[data-fs-key="${key}"]`) !== null
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect([has('nameField'), has('cityField')], 'one redo').toEqual([false, false])
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect([has('nameField'), has('cityField')], 'two undos').toEqual([true, true])
    expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('PREV-VIEW-09: takes a custom size from 100 to 10,000 pixels in each direction', () => {
    const view = open([email])
    size('Fixed size')
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'custom' } })

    for (const [axis, property] of [
      ['Width (px)', 'width'],
      ['Height (px)', 'minHeight'],
    ] as const) {
      for (const [entered, kept] of [
        [100, 100],
        [99, 100],
        [10000, 10000],
        [10001, 10000],
      ] as const) {
        custom(axis, entered)
        expect(frame(view).style[property], `${axis} ${String(entered)}`).toBe(`${String(kept)}px`)
      }
    }
  })

  it.each([
    [767, 'rgb(1, 0, 0)'],
    [768, 'rgb(0, 2, 0)'],
    [1023, 'rgb(0, 2, 0)'],
    [1024, 'rgb(0, 0, 3)'],
  ])('PREV-VIEW-13: a fixed width of %i pixels takes that width’s styling', (width, colour) => {
    const view = open([
      {
        ...email,
        css: {
          mobile: 'color: rgb(1, 0, 0)',
          tablet: 'color: rgb(0, 2, 0)',
          desktop: 'color: rgb(0, 0, 3)',
        },
      },
    ])
    size('Fixed size')
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'custom' } })
    custom('Width (px)', width)

    const node = view.container.querySelector('[data-fs-key="emailField"]')!
    expect(frame(view).style.width).toBe(`${String(width)}px`)
    expect(getComputedStyle(node).color).toBe(colour)
  })
})
