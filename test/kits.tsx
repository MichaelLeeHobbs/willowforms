import { fireEvent, screen } from '@testing-library/react'
import { applyChange } from '@willowforms/core'
import type { ComponentNode, FormData, FormDocument, JsonValue, Kit } from '@willowforms/core'
import { useState } from 'react'
import type { ComponentProps, ReactElement } from 'react'
import { afterEach, beforeEach } from 'vitest'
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

/** A form of one component, telling `seen` each answer it reports and keeping it. */
export function Answering({
  renderers,
  node,
  saved,
  seen = [],
}: {
  renderers: RendererKit
  node: ComponentNode
  saved?: JsonValue
  seen?: JsonValue[]
}): ReactElement {
  const [data, setData] = useState<FormData>(saved === undefined ? {} : { [node.key]: saved })
  return (
    <FormUnderTest
      document={documentOf(node)}
      rendererKit={renderers}
      data={data}
      onChange={(address, value) => {
        if (address === node.key) seen.push(value)
        setData((now) => applyChange(now, address, value))
      }}
    />
  )
}

/** The options of the Select or Radio group in `element`. Material UI's menu holds none until it is opened. */
function optionsIn(element: HTMLElement): HTMLElement[] {
  const native = element.querySelector('select')
  if (native) return [...native.options]
  const menu = element.querySelector('[role="combobox"]')
  if (!menu) return [...element.querySelectorAll<HTMLElement>('input[type="radio"]')]
  if (!screen.queryByRole('listbox')) fireEvent.mouseDown(menu)
  return screen.getAllByRole('option')
}

const labelOf = (option: HTMLElement): string =>
  (option instanceof HTMLInputElement ? option.labels?.[0] : option)?.textContent ?? ''

/** The label of each option the Select or Radio group in `element` offers. */
export const offeredIn = (element: HTMLElement): string[] => optionsIn(element).map(labelOf)

/** Picks an option of the Select or Radio group in `element` as a respondent does, by its label. */
export function pickOption(element: HTMLElement, label: string): void {
  const option = optionsIn(element).find((each) => labelOf(each) === label)
  if (!option) throw new Error('no option labelled ' + label + ' was offered')
  if (option instanceof HTMLOptionElement)
    fireEvent.change(option.closest('select')!, { target: { value: option.value } })
  else fireEvent.click(option)
}
