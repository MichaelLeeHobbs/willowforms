import type { ElementType } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { MAX_TREE_DEPTH, flatten, loadDocument } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import { htmlRendererKit } from '@willowforms/kit-html'
import { muiRendererKit } from '@willowforms/kit-mui'

import { deepForm } from './deep-form.js'

// Before React loads: its development build needs several times the stack for each level.
vi.hoisted(() => vi.stubEnv('NODE_ENV', 'production'))
// Vitest compiles JSX to the development call, which React's production build does not have.
vi.mock('react/jsx-dev-runtime', async () => {
  const { Fragment, createElement } = await import('react')
  const jsxDEV = (type: ElementType, props: object, key?: string): unknown =>
    createElement(type, { ...props, key })
  return { Fragment, jsxDEV }
})

describe.each([htmlRendererKit, muiRendererKit])('a form nested to the limit, in $id', (kit) => {
  it('is loaded, and drawn whole by a server', () => {
    const { document, data } = deepForm(['Box', 'Card', 'Stack', 'Grid', 'Repeater'])
    expect(Math.max(...flatten(document.root).map(({ depth }) => depth))).toBe(MAX_TREE_DEPTH)
    expect(loadDocument(document).ok).toBe(true)

    // React leaves out what overflows the stack without an error, so each field is looked for.
    const html = renderToString(
      <FormRenderer document={document} rendererKit={kit} data={data} onChange={() => undefined} />,
    )
    const drawn = [...html.matchAll(/data-fs-key="(field\d+)"/g)].map(([, key]) => key)
    expect(drawn).toEqual(Array.from({ length: MAX_TREE_DEPTH }, (_, i) => 'field' + String(i + 1)))
  })
})
