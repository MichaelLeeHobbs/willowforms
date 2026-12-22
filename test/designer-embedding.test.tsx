// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { createDocument, prop } from '@willowforms/core'
import type { ComponentNode, FormDocument } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { Designer } from '../packages/designer/src/Designer.js'

function open(
  children: ComponentNode[],
  wrapper?: (props: { children: ReactNode }) => ReactNode,
): ReturnType<typeof render> {
  const document = createDocument('Beta review', 'beta')
  document.root.children = children
  return render(
    <Designer initialDocument={document} kit={htmlKit} rendererKit={htmlRendererKit} />,
    { ...(wrapper ? { wrapper } : {}) },
  )
}

const email: ComponentNode = {
  key: 'emailField',
  dataKey: 'emailAddress',
  type: 'TextField',
  props: { label: prop('Email') },
  schema: { type: 'string', autoValidate: true, validations: [{ key: 'email' }] },
}

describe('embedded designers', () => {
  it('keeps labels and disclosure controls scoped to each embedded designer', () => {
    const first = open([email])
    const second = open([email])
    for (const view of [first, second]) {
      const shell = within(view.container)
      fireEvent.click(view.container.querySelector('[data-fs-key="emailField"]')!)
      for (const tab of ['Properties', 'Style', 'Rules', 'Settings']) {
        fireEvent.click(shell.getByRole('tab', { name: tab }))
        for (const label of view.container.querySelectorAll<HTMLLabelElement>('label[for]')) {
          expect(label.control, label.htmlFor).not.toBeNull()
          expect(view.container.contains(label.control), label.htmlFor).toBe(true)
        }
      }
    }
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("WORK-SHELL-14: keeps its shortcuts inside the host's own open dialog", () => {
    const { container } = open([email], ({ children }) => <dialog open>{children}</dialog>)
    const shell = container.querySelector('.fs-shell')!
    const drawn = (): Element | null => container.querySelector('[data-fs-key="emailField"]')
    fireEvent.click(drawn()!)

    fireEvent.keyDown(shell, { key: 'Delete' })
    expect(drawn()).toBeNull()
    fireEvent.keyDown(shell, { key: 'z', ctrlKey: true })
    expect(drawn()).not.toBeNull()
  })

  it('HOST-DSGN-01: keeps the form being edited when the host supplies a different starting document', () => {
    const form = (name: string, ...children: ComponentNode[]): FormDocument => {
      const document = createDocument(name, name)
      document.root.children = children
      return document
    }
    const city: ComponentNode = { ...email, key: 'cityField', props: { label: prop('City') } }
    const name: ComponentNode = { ...email, key: 'nameField', props: { label: prop('Name') } }
    const designer = (document: FormDocument): ReactElement => (
      <Designer initialDocument={document} kit={htmlKit} rendererKit={htmlRendererKit} />
    )
    const view = render(designer(form('First', email, city)))
    const shell = within(view.container)
    const drawn = (): (string | null)[] =>
      [...view.container.querySelectorAll('.fs-canvas__frame [data-fs-key$="Field"]')].map(
        (element) => element.getAttribute('data-fs-key'),
      )
    fireEvent.click(view.container.querySelector('[data-fs-key="cityField"]')!)
    fireEvent.keyDown(view.container.querySelector('.fs-shell')!, { key: 'Delete' })
    expect(drawn()).toEqual(['emailField'])

    view.rerender(designer(form('Second', name)))

    expect(drawn(), 'the form with its edit').toEqual(['emailField'])
    expect(shell.getByRole('heading', { level: 1 }).textContent).toBe('First')
    fireEvent.click(shell.getByRole('button', { name: 'Undo' }))
    expect(drawn(), 'its undo history').toEqual(['emailField', 'cityField'])
  })
})
