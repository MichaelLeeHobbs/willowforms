import { afterEach, beforeEach } from 'vitest'
import type { ComponentProps, ReactElement } from 'react'
import type { ComponentNode, FormDocument, Kit } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import type { RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

/** The kits every kit suite runs against. A new kit is added here and nothing else. */
export const KITS: { name: string; kit: Kit; renderers: RendererKit }[] = [
  { name: '@willowforms/kit-mui', kit: muiKit, renderers: muiRendererKit },
  { name: '@willowforms/kit-html', kit: htmlKit, renderers: htmlRendererKit },
]

/**
 * Errors the renderer's boundary caught. Its fallback also emits `data-fs-key`,
 * `data-fs-type` and `data-fs-scope`, so without this a kit that throws passes
 * the rules that read them.
 */
const caught: { key: string; error: Error }[] = []

/** Called once at the top of a suite that renders through `FormUnderTest`. */
export function failOnCaughtErrors(): void {
  beforeEach(() => {
    caught.length = 0
  })

  afterEach(() => {
    if (caught.length === 0) return
    // Thrown, not asserted: `vitest/no-standalone-expect`, and the message names
    // what threw.
    throw new Error(
      'The renderer caught an error, so a kit renderer did not render. Whatever this test ' +
        'asserted about the DOM, it was reading the fallback. ' +
        caught.map((failure) => failure.key + ': ' + failure.error.message).join('; '),
    )
  })
}

/**
 * Render through this, not `FormRenderer`, so a new rule inherits the boundary
 * check. A caller's own `onError` is still called.
 */
export function FormUnderTest(props: ComponentProps<typeof FormRenderer>): ReactElement {
  const { onError, ...rest } = props
  return (
    <FormRenderer
      {...rest}
      onError={(error, key) => {
        caught.push({ key, error })
        onError?.(error, key)
      }}
    />
  )
}

export function documentOf(root: ComponentNode): FormDocument {
  return {
    version: '1',
    id: 'contract',
    name: 'Contract',
    root,
    actions: {},
    // `en-US` as `createDocument` makes it: without a dialect, a bundle keyed by
    // tag and one keyed by bare code look the same.
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
}
