// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { applyChange, createDocument } from '@willowforms/core'
import type { ComponentNode, FormData, FormDocument, JsonValue } from '@willowforms/core'

import { FormRenderer } from './index.js'
import type { NodeRendererProps, RendererKit } from './index.js'

afterEach(cleanup)

function Box({ node, nodeProps, navigation, children }: NodeRendererProps): ReactNode {
  return (
    <div {...nodeProps} data-testid={node.key}>
      {navigation && node.type === 'Step' && <button onClick={navigation.next}>Next</button>}
      {children}
    </div>
  )
}
const kit: RendererKit = {
  id: 'plain',
  renderers: {
    Screen: Box,
    Step: Box,
    Text: Box,
    Field: ({ node, nodeProps, onChange }) => (
      <input {...nodeProps} data-testid={node.key} onChange={(e) => onChange(e.target.value)} />
    ),
  },
}

const on = (step: string, type: string, key: string): ComponentNode => ({
  key,
  type,
  props: {},
  renderWhen: {
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'step' },
      right: { kind: 'literal', value: step },
    },
  },
})

function documentWith(...children: ComponentNode[]): FormDocument {
  const document = createDocument('Steps', 'steps')
  document.root.children = children
  return document
}

const plain = documentWith(on('one', 'Step', 'first'), on('two', 'Step', 'second'))

/** Holds the step it is asked for until `commit`, as a host that saves before it moves does. */
function Host({
  document = plain,
  slow = false,
}: {
  document?: FormDocument
  slow?: boolean
}): ReactNode {
  const [step, setStep] = useState<JsonValue>('one')
  const [asked, setAsked] = useState<JsonValue | null>(null)
  const [data, setData] = useState<FormData>({})
  return (
    <>
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={data}
        context={{ step }}
        navigation={{ onNavigate: slow ? setAsked : setStep }}
        onChange={(address, value) => setData((answers) => applyChange(answers, address, value))}
      />
      <input aria-label="search" />
      <button data-testid="commit" onClick={() => asked !== null && setStep(asked)} />
      <button data-testid="jump" onClick={() => setStep('two')} />
      <button data-testid="reveal" onClick={() => setData({ more: 'yes' })} />
    </>
  )
}

const pressNext = (): void => {
  const next = screen.getByRole('button', { name: 'Next' })
  act(() => next.focus())
  fireEvent.click(next)
}

describe('focus after Back or Next', () => {
  it('goes to the step that opened, for as long as it stays there', () => {
    render(<Host />)
    pressNext()

    const second = screen.getByTestId('second')
    expect(document.activeElement).toBe(second)
    act(() => second.blur())
    expect(second.hasAttribute('tabindex')).toBe(false)
  })

  it('goes to a page that holds no Step at its first component', () => {
    render(
      <Host document={documentWith(on('one', 'Step', 'first'), on('two', 'Text', 'thanks'))} />,
    )
    pressNext()

    expect(document.activeElement).toBe(screen.getByTestId('thanks'))
  })

  it('leaves a control that takes focus itself without a tabindex of ours', () => {
    render(
      <Host document={documentWith(on('one', 'Step', 'first'), on('two', 'Field', 'answer'))} />,
    )
    pressNext()

    expect(document.activeElement).toBe(screen.getByTestId('answer'))
    expect(screen.getByTestId('answer').hasAttribute('tabindex')).toBe(false)
  })

  it('waits for a host that moves later', () => {
    render(<Host slow />)
    pressNext()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }))

    fireEvent.click(screen.getByTestId('commit'))
    expect(document.activeElement).toBe(screen.getByTestId('second'))
  })

  it('stays where the person has put it since', () => {
    render(<Host slow />)
    pressNext()
    const search = screen.getByRole('textbox', { name: 'search' })
    act(() => search.focus())

    fireEvent.click(screen.getByTestId('commit'))
    expect(screen.getByTestId('second')).toBeTruthy()
    expect(document.activeElement).toBe(search)
  })

  it('does not go to a component the same step reveals while the host has yet to move', () => {
    const more = on('one', 'Text', 'more')
    more.renderWhen = {
      kind: 'condition',
      condition: {
        op: 'and',
        conditions: [
          {
            op: 'eq',
            left: { kind: 'context', path: 'step' },
            right: { kind: 'literal', value: 'one' },
          },
          {
            op: 'eq',
            left: { kind: 'ref', dataKey: 'more' },
            right: { kind: 'literal', value: 'yes' },
          },
        ],
      },
    }
    render(<Host slow document={documentWith(...plain.root.children!, more)} />)
    pressNext()
    act(() => screen.getByRole('button', { name: 'Next' }).blur())

    fireEvent.click(screen.getByTestId('reveal'))
    expect(screen.getByTestId('more')).toBeTruthy()
    expect(document.activeElement).toBe(document.body)

    fireEvent.click(screen.getByTestId('commit'))
    expect(document.activeElement).toBe(screen.getByTestId('second'))
  })

  it('is left alone when the host refused, an answer followed and the host then moves', () => {
    const question: ComponentNode = { key: 'question', type: 'Field', props: {} }
    render(<Host slow document={documentWith(question, ...plain.root.children!)} />)
    pressNext()
    const field = screen.getByTestId('question')
    act(() => field.focus())
    fireEvent.change(field, { target: { value: 'Ada' } })
    act(() => field.blur())

    fireEvent.click(screen.getByTestId('jump'))
    expect(screen.getByTestId('second')).toBeTruthy()
    expect(document.activeElement).toBe(document.body)
  })

  it('is left alone when the host changes the step by itself', () => {
    render(<Host />)
    fireEvent.click(screen.getByTestId('jump'))

    expect(screen.getByTestId('second')).toBeTruthy()
    expect(document.activeElement).toBe(document.body)
  })

  it('goes to the form whose control was pressed when a page holds the same form twice', () => {
    render(
      <>
        <Host />
        <Host />
      </>,
    )
    const [, next] = screen.getAllByRole('button', { name: 'Next' })
    act(() => next!.focus())
    fireEvent.click(screen.getAllByTestId('jump')[0]!)
    fireEvent.click(next!)

    const [first, second] = screen.getAllByTestId('second')
    expect(first).toBeTruthy()
    expect(document.activeElement).toBe(second)
  })

  it('goes to the step that opened in a frame the host draws the form in', () => {
    const frame = document.body.appendChild(document.createElement('iframe'))
    const page = frame.contentDocument!
    render(createPortal(<Host />, page.body))
    const next = within(page.body).getByRole('button', { name: 'Next' })
    act(() => next.focus())
    fireEvent.click(next)

    expect(page.activeElement).toBe(within(page.body).getByTestId('second'))
    cleanup()
    frame.remove()
  })

  it.each(['shadow root', 'frame'])(
    'stays with a control outside the %s the form is in',
    (kind) => {
      const host = document.body.appendChild(
        document.createElement(kind === 'frame' ? 'iframe' : 'div'),
      )
      const outside = document.body.appendChild(document.createElement('input'))
      const inside =
        host instanceof HTMLIFrameElement
          ? host.contentDocument!.body
          : host.attachShadow({ mode: 'closed' }).appendChild(document.createElement('div'))
      render(createPortal(<Host slow />, inside))
      const form = within(inside)
      act(() => form.getByRole('button', { name: 'Next' }).focus())
      fireEvent.click(form.getByRole('button', { name: 'Next' }))
      act(() => outside.focus())
      fireEvent.click(form.getByTestId('commit'))

      const second = form.getByTestId('second')
      expect(document.activeElement).toBe(outside)
      expect(second.ownerDocument.activeElement).not.toBe(second)
      cleanup()
      host.remove()
      outside.remove()
    },
  )
})
