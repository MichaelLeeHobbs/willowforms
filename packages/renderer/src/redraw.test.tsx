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
  function Box({ nodeProps, children }: NodeRendererProps): ReactNode {
    record((nodeProps['data-fs-row'] ?? '') + '/' + nodeProps['data-fs-key'])
    return <div {...nodeProps}>{children}</div>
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
    render(<Host document={documentWith(box, field('note'))} rendererKit={rendererKit} />)
    expect(new Set(drawn())).toEqual(new Set(['/root', '/box', '/name', '/city', '/note']))

    type('Label of name', 'Ada')

    expect(drawn()).toEqual(['/name'])
  })

  it('HOST-REND-10: redraws only the repeater and the field inside a row', () => {
    const { rendererKit, drawn } = recordingKit()
    const people: ComponentNode = {
      key: 'people',
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [field('first'), field('last')],
    }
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

describe('a component that was not drawn again', () => {
  const save = field('save', { events: { onBlur: [{ type: 'code', name: 'read' }] } })
  const withAction = (...children: ComponentNode[]): FormDocument => ({
    ...documentWith(...children),
    actions: { read: { name: 'read', body: 'read', params: {} } },
  })

  it('still hands an action the latest answers', () => {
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

  it('still reports its answer to the handler of the latest render', () => {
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
