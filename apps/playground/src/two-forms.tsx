import { StrictMode, useState } from 'react'
import type { ReactNode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { applyChange, createDocument, prop } from '@willowforms/core'
import type { FormData, FormDocument } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import { htmlRendererKit } from '@willowforms/kit-html'

import '@willowforms/kit-html/styles.css'

/*
 * A host page that server-renders two forms independently and hydrates each in its own root,
 * as two widgets on one page would be. Rendered here rather than on a server so the bundle the
 * browser suite serves holds both halves. Client-only roots sharing one copy of React would not
 * show the problem: it numbers their ids from one counter, but a server numbers them by position
 * in each tree.
 *
 * Both documents use the keys `root` and `email`, and each styles one of them, so a scope the
 * two forms shared would let either stylesheet reach the other.
 *
 * Each root gets its own `identifierPrefix`, the same on the server and in the browser, as
 * docs/spec/12-api.md tells a host to: without it both forms' first field takes the same id.
 * `?ids=shared` leaves it out, so the scopes have only the stylesheet digest to keep them apart.
 */

const sharedIds = new URLSearchParams(window.location.search).get('ids') === 'shared'

function contactForm(
  id: string,
  name: string,
  css: { root?: string; email?: string },
): FormDocument {
  const document = createDocument(name, id)
  document.root.props['gap'] = prop(8)
  if (css.root) document.root.css = { any: css.root }
  document.root.children = [
    {
      key: 'email',
      type: 'TextField',
      props: { label: prop(name + ' email') },
      schema: { type: 'string', validations: [] },
      ...(css.email ? { css: { any: css.email } } : {}),
    },
  ]
  return document
}

const FIRST = contactForm('first', 'First', { root: 'background-color: rgb(1, 2, 3)' })
const SECOND = contactForm('second', 'Second', { email: 'color: rgb(4, 5, 6)' })

function Standalone({ document }: { document: FormDocument }): ReactNode {
  const [data, setData] = useState<FormData>({})
  return (
    <FormRenderer
      document={document}
      rendererKit={htmlRendererKit}
      data={data}
      onChange={(address, value) => setData((current) => applyChange(current, address, value))}
    />
  )
}

for (const [id, document] of [
  ['first-form', FIRST],
  ['second-form', SECOND],
] as const) {
  const container = window.document.getElementById(id)
  if (!container) throw new Error('Missing #' + id)
  const identifierPrefix = sharedIds ? '' : id + '-'
  container.innerHTML = renderToString(<Standalone document={document} />, { identifierPrefix })
  hydrateRoot(
    container,
    <StrictMode>
      <Standalone document={document} />
    </StrictMode>,
    { identifierPrefix },
  )
}
