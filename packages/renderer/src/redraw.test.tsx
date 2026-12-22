// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { applyChange, createDocument, jsonToString, prop, validateForm } from '@willowforms/core'
import type {
  ActionEvaluator,
  ComponentNode,
  FormData,
  FormDocument,
  PropValue,
} from '@willowforms/core'

import { FormRenderer } from './index.js'
import type { FormRendererProps, NodeRendererProps, RendererKit } from './index.js'

/** A kit that writes down each component it draws, by key and row. */
function recordingKit(): { rendererKit: RendererKit; drawn: () => string[] } {
  const record = vi.fn<(address: string) => void>()

  function Field({
    nodeProps,
    props,
    value,
    error,
    onChange,
    events,
  }: NodeRendererProps): ReactNode {
    record((nodeProps['data-fs-row'] ?? '') + '/' + nodeProps['data-fs-key'])
    return (
      <label {...nodeProps}>
        {jsonToString(props['label'])}
        <input
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => {
            onChange(event.target.value)
          }}
          onBlur={() => events?.onBlur?.()}
        />
        {error}
      </label>
    )
  }
  function Box({ nodeProps, navigation, children }: NodeRendererProps): ReactNode {
    record((nodeProps['data-fs-row'] ?? '') + '/' + nodeProps['data-fs-key'])
    return (
      <div {...nodeProps}>
        {children}
        {navigation?.next ? <button onClick={navigation.next}>Next</button> : null}
      </div>
    )
  }

  return {
    rendererKit: { id: 'recording', renderers: { Screen: Box, Box, Repeater: Box, Field } },
    drawn: () => {
      const addresses = record.mock.calls.map(([address]) => address)
      record.mockClear()
      return addresses
    },
  }
}

const field = (key: string, extra: Partial<ComponentNode> = {}): ComponentNode => ({
  key,
  type: 'Field',
  props: { label: prop('Label of ' + key) },
  schema: { type: 'string', validations: [] },
  ...extra,
})

const documentWith = (...children: ComponentNode[]): FormDocument => {
  const document = createDocument('Form', 'form')
  return { ...document, root: { ...document.root, children } }
}

const repeater = (key: string, ...children: ComponentNode[]): ComponentNode => ({
  key,
  type: 'Repeater',
  props: {},
  schema: { type: 'array', validations: [] },
  children,
})

const step = (name: string, ...children: ComponentNode[]): ComponentNode => ({
  key: 'step_' + name,
  type: 'Box',
  props: {},
  children,
  renderWhen: {
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'step' },
      right: { kind: 'literal', value: name },
    },
  },
})

const isAda: PropValue = {
  kind: 'condition',
  condition: {
    op: 'eq',
    left: { kind: 'ref', dataKey: 'name' },
    right: { kind: 'literal', value: 'Ada' },
  },
}

/** Everything a host may write inline is new on every render here. */
function Host({
  initial = {},
  ...props
}: Pick<FormRendererProps, 'document' | 'rendererKit'> &
  Partial<FormRendererProps> & { initial?: FormData }): ReactNode {
  const [data, setData] = useState(initial)
  return (
    <FormRenderer
      data={data}
      errors={validateForm(props.document.root, data)}
      context={{ user: { role: 'guest' } }}
      onEffects={() => undefined}
      onActionError={() => undefined}
      {...props}
      onChange={(address, value) => {
        setData((held) => applyChange(held, address, value))
      }}
    />
  )
}

const type = (label: string, value: string, at = 0): void => {
  const input = screen.getAllByLabelText(label, { exact: false })[at]
  if (!input) throw new Error('no such field: ' + label)
  fireEvent.change(input, { target: { value } })
}

describe('which components an answer redraws', () => {
  it('HOST-REND-10: redraws only the field that holds it', () => {
    const { rendererKit, drawn } = recordingKit()
    const box: ComponentNode = {
      key: 'box',
      type: 'Box',
      props: {},
      children: [field('name'), field('city')],
    }
    render(
      <Host
        document={documentWith(box, field('note'), repeater('people', field('first')))}
        rendererKit={rendererKit}
      />,
    )
    expect(new Set(drawn())).toEqual(
      new Set(['/root', '/box', '/name', '/city', '/note', '/people']),
    )

    type('Label of name', 'Ada')

    expect(drawn()).toEqual(['/name'])
  })

  it('HOST-REND-10: redraws only the repeater and the field inside a row', () => {
    const { rendererKit, drawn } = recordingKit()
    const people = repeater('people', field('first'), field('last'))
    render(
      <Host
        document={documentWith(people, field('note'))}
        rendererKit={rendererKit}
        initial={{ people: [{}, {}, {}] }}
      />,
    )
    const rowOf = document.querySelectorAll('[data-fs-key="last"]')[1]?.getAttribute('data-fs-row')
    drawn()

    type('Label of last', 'Lovelace', 1)

    expect(drawn()).toEqual(['/people', (rowOf ?? '') + '/last'])
  })

  it('HOST-REND-10: leaves alone a repeater inside the row that holds it', () => {
    const { rendererKit, drawn } = recordingKit()
    render(
      <Host
        document={documentWith(repeater('people', field('first'), repeater('pets', field('pet'))))}
        rendererKit={rendererKit}
        initial={{ people: [{ pets: [{}, {}] }] }}
      />,
    )
    drawn()

    type('Label of first', 'Ada')

    expect(drawn()).toEqual(['/people', 'people[0]/first'])
  })

  it('HOST-REND-10: leaves the step alone until the answer changes which step is next', () => {
    const { rendererKit, drawn } = recordingKit()
    const onNavigate = vi.fn()
    const forAda: ComponentNode = {
      key: 'forAda',
      type: 'Box',
      props: {},
      renderWhen: isAda,
      children: [step('two')],
    }
    render(
      <Host
        document={documentWith(step('one', field('name')), forAda, step('three'))}
        rendererKit={rendererKit}
        context={{ step: 'one' }}
        navigation={{ onNavigate }}
      />,
    )
    drawn()

    type('Label of name', 'Ad')
    expect(drawn()).toEqual(['/name'])

    type('Label of name', 'Ada')
    expect(drawn()).toEqual(['/step_one', '/name', '/forAda'])
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onNavigate.mock.calls).toEqual([['two']])
  })

  it('redraws a field whose error, condition or requiredness the answer changes, and no other', () => {
    const { rendererKit, drawn } = recordingKit()
    const required = field('city', {
      schema: { type: 'string', validations: [{ key: 'required', when: isAda }] },
    })
    const reads = field('shout', { props: { label: isAda } })
    render(
      <Host
        document={documentWith(field('name'), required, reads, field('note'))}
        rendererKit={rendererKit}
      />,
    )
    drawn()

    type('Label of name', 'Ad')
    expect(drawn()).toEqual(['/name'])

    type('Label of name', 'Ada')
    expect(drawn()).toEqual(['/name', '/city', '/shout'])
  })
})

describe('what an event acts on', () => {
  const save = field('save', { events: { onBlur: [{ type: 'code', name: 'read' }] } })
  const withAction = (...children: ComponentNode[]): FormDocument => ({
    ...documentWith(...children),
    actions: { read: { name: 'read', body: 'read', params: {} } },
  })

  it('is the latest answers, for a component that was not drawn again', () => {
    const { rendererKit, drawn } = recordingKit()
    const evaluateAction = vi.fn<ActionEvaluator>(() => [])
    render(
      <Host
        document={withAction(field('name'), save)}
        rendererKit={rendererKit}
        evaluateAction={evaluateAction}
      />,
    )
    drawn()
    type('Label of name', 'Ada')
    expect(drawn()).toEqual(['/name'])

    fireEvent.blur(screen.getByLabelText('Label of save'))

    expect(evaluateAction.mock.calls.map(([body, data]) => [body, data])).toEqual([
      ['read', { name: 'Ada' }],
    ])
  })

  it('is the answer that showed the component, for its mount action', () => {
    const { rendererKit } = recordingKit()
    const evaluateAction = vi.fn<ActionEvaluator>(() => [])
    const welcome = field('welcome', {
      renderWhen: isAda,
      events: { onMount: [{ type: 'code', name: 'read' }] },
    })
    render(
      <Host
        document={withAction(field('name'), welcome)}
        rendererKit={rendererKit}
        evaluateAction={evaluateAction}
      />,
    )

    type('Label of name', 'Ada')

    expect(evaluateAction.mock.calls.map(([body, data]) => [body, data])).toEqual([
      ['read', { name: 'Ada' }],
    ])
  })

  it('is its own form, for a component that leaves because the host shows another', () => {
    const { rendererKit } = recordingKit()
    const evaluateAction = vi.fn<ActionEvaluator>(() => [])
    const onActionError = vi.fn()
    const formOf = (name: string): FormDocument => ({
      ...documentWith(
        field('of' + name, { events: { onUnmount: [{ type: 'code', name: 'leave' }] } }),
      ),
      actions: { leave: { name: 'leave', body: 'leave ' + name, params: {} } },
    })
    const at = (name: string): ReactNode => (
      <FormRenderer
        document={formOf(name)}
        rendererKit={rendererKit}
        data={{ form: name }}
        context={{ form: name }}
        onChange={() => undefined}
        evaluateAction={evaluateAction}
        onActionError={onActionError}
      />
    )
    const view = render(at('A'))

    view.rerender(at('B'))

    const calls = evaluateAction.mock.calls.map(([body, data, context]) => [body, data, context])
    expect(calls).toEqual([['leave A', { form: 'A' }, { form: 'A' }]])
    expect(onActionError).not.toHaveBeenCalled()
  })

  it('is the handler of the latest render, for a component that was not drawn again', () => {
    const { rendererKit, drawn } = recordingKit()
    const before = vi.fn()
    const after = vi.fn()
    const form = documentWith(field('name'))
    const at = (onChange: FormRendererProps['onChange']): ReactNode => (
      <FormRenderer document={form} rendererKit={rendererKit} data={{}} onChange={onChange} />
    )
    const view = render(at(before))
    drawn()

    view.rerender(at(after))
    expect(drawn()).toEqual([])
    type('Label of name', 'Ada')

    expect(before).not.toHaveBeenCalled()
    expect(after.mock.calls).toEqual([['name', 'Ada']])
  })
})
