// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MAX_CONTEXT_VALUES, createDocument, prop } from '@willowforms/core'
import type { ActionRef, ComponentNode } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { Designer } from '../packages/designer/src/Designer.js'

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
    expect(screen.getByRole('button', { name: 'Undo' }).hasAttribute('disabled')).toBe(true)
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

  it('PREV-RUN-28: names an action it does not apply as the Actions tab does', () => {
    open([
      {
        key: 'send',
        type: 'Button',
        props: { text: prop('Send') },
        events: {
          onClick: [
            { type: 'builtin', name: 'setContext', params: { path: 'theme', value: 'dark' } },
            { type: 'builtin', name: 'focus', params: { nodeKey: 'send' } },
          ],
        },
      },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    const canvas = within(screen.getByRole('main'))
    fireEvent.click(canvas.getByRole('button', { name: 'Send' }))

    expect(canvas.getByRole('status').textContent).toBe(
      'Action “Set website value” is for the website to carry out; Preview did not apply it. ' +
        'Action “Focus component” is for the website to carry out; Preview did not apply it.',
    )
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
