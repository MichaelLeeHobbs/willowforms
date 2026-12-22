/** @vitest-environment jsdom */

// Repeater rows and steps as a respondent meets them, through both standard kits.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { applyChange, createDocument, prop, submittedData } from '@willowforms/core'
import type {
  ComponentNode,
  FormContext,
  FormData,
  FormDocument,
  JsonValue,
} from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import type { RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Designer } from '../packages/designer/src/Designer.js'

const KITS = [
  { name: 'kit-html', kit: htmlKit, renderers: htmlRendererKit },
  { name: 'kit-mui', kit: muiKit, renderers: muiRendererKit },
]

const question = (key: string, label: string): ComponentNode => ({
  key,
  type: 'TextField',
  props: { label: prop(label) },
  schema: { type: 'string', validations: [] },
})

const documentWith = (...children: ComponentNode[]): FormDocument => {
  const document = createDocument('Flow', 'flow')
  document.root.children = children
  return document
}

describe.each(KITS)('$name', ({ kit, renderers }) => {
  describe('a Repeater', () => {
    const guests = documentWith({
      key: 'guests',
      type: 'Repeater',
      props: { label: prop('Guest') },
      schema: { type: 'array', validations: [] },
      children: [question('name', 'Name')],
    })
    const GUESTS = [{ name: 'Ana' }, { name: 'Bo' }, { name: 'Cy' }]

    function Guests({ onRows }: { onRows: (rows: JsonValue) => void }): ReactNode {
      const [data, setData] = useState<FormData>({ guests: GUESTS })
      return (
        <FormRenderer
          document={guests}
          rendererKit={renderers}
          data={data}
          onChange={(address, value) => {
            onRows(value)
            setData((now) => applyChange(now, address, value))
          }}
        />
      )
    }

    const names = (): string[] =>
      screen.getAllByRole<HTMLInputElement>('textbox', { name: 'Name' }).map(({ value }) => value)

    it('FLOW-REP-12: adds an empty row after the rows already there', () => {
      const onRows = vi.fn()
      render(<Guests onRows={onRows} />)

      fireEvent.click(screen.getByRole('button', { name: 'Add Guest' }))

      expect(onRows.mock.calls).toEqual([[[...GUESTS, {}]]])
      expect(names()).toEqual(['Ana', 'Bo', 'Cy', ''])
    })

    it.each([
      [1, ['Bo', 'Cy']],
      [2, ['Ana', 'Cy']],
      [3, ['Ana', 'Bo']],
    ])('FLOW-REP-13: removes row %i, and only that row, by its own control', (row, left) => {
      const onRows = vi.fn()
      render(<Guests onRows={onRows} />)

      const remove = screen.getByRole('button', { name: `Remove Guest item ${String(row)}` })
      // Beside the row it removes, not only named after it.
      const controls = screen.getAllByRole('button', { name: /^Remove Guest item/ })
      expect(controls.indexOf(remove)).toBe(row - 1)
      fireEvent.click(remove)

      expect(onRows.mock.calls).toEqual([[left.map((name) => ({ name }))]])
      expect(names()).toEqual(left)
    })

    it('FLOW-REP-21: keeps its contents in the document once, however many rows are added', () => {
      const saved = vi.fn<(document: FormDocument) => void>()
      render(
        <Designer
          initialDocument={structuredClone(guests)}
          kit={kit}
          rendererKit={renderers}
          onSave={saved}
        />,
      )
      fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
      const form = within(screen.getByRole('main'))
      for (let rows = 0; rows < 3; rows++)
        fireEvent.click(form.getByRole('button', { name: 'Add Guest' }))
      expect(form.getAllByRole('textbox', { name: 'Name' })).toHaveLength(3)

      fireEvent.click(screen.getByRole('button', { name: 'Save' }))

      expect(saved.mock.lastCall?.[0].root.children).toEqual(guests.root.children)
    })
  })

  describe('a form in steps', () => {
    const stepOf = (path: string, name: string): ComponentNode => ({
      key: 'step_' + name,
      type: 'Step',
      props: {},
      renderWhen: {
        kind: 'condition',
        condition: {
          op: 'eq',
          left: { kind: 'context', path },
          right: { kind: 'literal', value: name },
        },
      },
      children: [question(name + 'Answer', 'Question ' + name)],
    })
    const inSteps = (path = 'step'): FormDocument =>
      documentWith(...['one', 'two', 'three'].map((name) => stepOf(path, name)))

    const shown = (): string[] =>
      screen.getAllByRole('textbox').map((box) => (box as HTMLInputElement).labels![0]!.textContent)

    it('FLOW-STEP-03: leaves the current step out of the answers', () => {
      const document = inSteps()
      let answered: FormData = {}
      function Host(): ReactNode {
        const [data, setData] = useState<FormData>({})
        const [step, setStep] = useState<JsonValue>('one')
        answered = data
        return (
          <FormRenderer
            document={document}
            rendererKit={renderers}
            data={data}
            context={{ step }}
            navigation={{ onNavigate: setStep }}
            onChange={(address, value) => setData((now) => applyChange(now, address, value))}
          />
        )
      }
      render(<Host />)

      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'First' } })
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
      fireEvent.change(screen.getByRole('textbox', { name: 'Question two' }), {
        target: { value: 'Second' },
      })

      expect(answered).toEqual({ oneAnswer: 'First', twoAnswer: 'Second' })
      expect(submittedData(document.root, answered, { context: { step: 'two' } })).toEqual({
        twoAnswer: 'Second',
      })
    })

    const form = (props: {
      document?: FormDocument
      context: FormContext
      data?: FormData
      onNavigate?: (step: JsonValue) => void
      path?: string
      revealHidden?: boolean
      renderers?: RendererKit
    }): ReactNode => (
      <FormRenderer
        document={props.document ?? inSteps()}
        rendererKit={renderers}
        data={props.data ?? {}}
        context={props.context}
        onChange={() => undefined}
        {...(props.revealHidden ? { revealHidden: true } : {})}
        {...(props.onNavigate
          ? {
              navigation: {
                onNavigate: props.onNavigate,
                ...(props.path === undefined ? {} : { path: props.path }),
              },
            }
          : {})}
      />
    )

    it('FLOW-STEP-04: shows another step only once the host names it', () => {
      const onNavigate = vi.fn()
      const document = inSteps()
      const view = render(form({ document, context: { step: 'one' }, onNavigate }))

      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
      expect(onNavigate.mock.calls).toEqual([['two']])
      expect(shown()).toEqual(['Question one'])

      view.rerender(
        form({
          document,
          context: { step: 'one', plan: 'gold' },
          data: { oneAnswer: 'two' },
          onNavigate,
        }),
      )
      expect(shown()).toEqual(['Question one'])

      view.rerender(form({ document, context: { step: 'three' }, onNavigate }))
      expect(shown()).toEqual(['Question three'])
    })

    it('FLOW-STEP-06: draws Back and Next on the current step, and only under controlled navigation', () => {
      const controls = (): (string | null | undefined)[] =>
        screen
          .queryAllByRole('button', { name: /^(Back|Next)$/ })
          .map(
            (button) =>
              button.closest('[data-fs-type="Step"]')?.getAttribute('data-fs-key') +
              ' ' +
              button.textContent,
          )
      const document = inSteps()
      // Every step is drawn, so a control on another one would be found.
      const all = { document, context: { step: 'two' }, revealHidden: true }
      const view = render(form({ ...all, onNavigate: () => undefined }))
      expect(shown()).toHaveLength(3)
      expect(controls()).toEqual(['step_two Back', 'step_two Next'])

      view.rerender(form(all))
      expect(shown()).toHaveLength(3)
      expect(controls()).toEqual([])
    })

    it.each([
      { from: 'the context value the host names', path: 'wizard.page' },
      { from: 'the value named step when the host names none', path: undefined },
    ])('FLOW-STEP-14: reads the current step from $from', ({ path }) => {
      const onNavigate = vi.fn()
      // Each context value names a different step, so reading the wrong one goes elsewhere.
      const context = path ? { step: 'one', wizard: { page: 'two' } } : { step: 'two', page: 'one' }
      render(
        form({
          document: inSteps(path),
          context,
          onNavigate,
          ...(path === undefined ? {} : { path }),
        }),
      )

      expect(shown()).toEqual(['Question two'])
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
      fireEvent.click(screen.getByRole('button', { name: 'Back' }))
      expect(onNavigate.mock.calls).toEqual([['three'], ['one']])
    })
  })
})
