import { StrictMode, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { applyChange, contextValues, createDocument, prop } from '@willowforms/core'
import type { ComponentNode, FormData, JsonValue } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import { htmlRendererKit } from '@willowforms/kit-html'
import { muiRendererKit } from '@willowforms/kit-mui'

import '@willowforms/kit-html/styles.css'

/*
 * A host page that owns the current step and nothing else, drawn by `?kit=html` or `?kit=mui`. The
 * designer's Preview cannot stand in for it: Preview moves focus to its own step switcher.
 * `?root=shadow` draws it in an open shadow root, as a web component does, and `?root=frame` in a
 * frame. The page's stylesheets do not reach in there, so only its focus is worth looking at.
 */

const STEPS = ['about', 'address', 'review']

const step = (name: string): ComponentNode => ({
  key: name,
  type: 'Step',
  props: {},
  renderWhen: {
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'step' },
      right: { kind: 'literal', value: name },
    },
  },
  // Taller than the window, so Next is pressed with the top of the step out of view.
  children: Array.from({ length: 14 }, (_, index) => ({
    key: `${name}${String(index + 1)}`,
    type: 'TextField',
    props: { label: prop(`${name} ${String(index + 1)}`) },
    schema: { type: 'string' as const, validations: [] },
  })),
})

const form = createDocument('Steps', 'steps')
form.root.children = STEPS.map(step)
form.root.children[2]?.children?.push({
  key: 'guests',
  type: 'Repeater',
  props: { label: prop('Guest') },
  schema: { type: 'array', validations: [] },
  children: [
    {
      key: 'guestName',
      type: 'TextField',
      props: { label: prop('Name') },
      schema: { type: 'string', validations: [] },
    },
  ],
})
const values = contextValues(form.root, 'step')

const search = new URLSearchParams(window.location.search)
const kit = search.get('kit') === 'mui' ? muiRendererKit : htmlRendererKit

function Host(): ReactNode {
  const [data, setData] = useState<FormData>({})
  const [current, setCurrent] = useState<JsonValue>(values[0] ?? null)
  return (
    <FormRenderer
      document={form}
      rendererKit={kit}
      data={data}
      context={{ step: current }}
      navigation={{ onNavigate: setCurrent }}
      onChange={(address, value) => setData((answers) => applyChange(answers, address, value))}
    />
  )
}

const container = window.document.getElementById('host')
if (!container) throw new Error('Missing #host')
const root = search.get('root')
const page =
  root === 'frame'
    ? window.document.body.appendChild(window.document.createElement('iframe')).contentDocument
    : null
createRoot(root === 'shadow' ? container.attachShadow({ mode: 'open' }) : container).render(
  <StrictMode>{page ? createPortal(<Host />, page.body) : <Host />}</StrictMode>,
)
