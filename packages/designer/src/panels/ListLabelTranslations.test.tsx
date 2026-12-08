/**
 * @vitest-environment jsdom
 */

import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import type { FormDocument, JsonValue, Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}
function Field({ nodeProps }: NodeRendererProps): ReactNode {
  return <div {...nodeProps} />
}

const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field } }

const kit: Kit = {
  id: 'fake',
  label: 'Fake',
  components: [
    {
      type: 'Field',
      label: 'Field',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [
        { name: 'options', label: 'Options', editor: 'options' },
        { name: 'items', label: 'Items', editor: 'json' },
      ],
      events: [],
    },
  ],
}

function setup(): { user: ReturnType<typeof userEvent.setup>; latest: () => FormDocument } {
  const user = userEvent.setup()
  let current: FormDocument = {
    version: '1',
    id: 'doc',
    name: 'Choices',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'colour',
          type: 'Field',
          props: {
            options: {
              kind: 'static',
              value: [
                { label: 'Red', value: 'red' },
                { label: 'Blue', value: 'blue' },
              ],
            },
            items: { kind: 'static', value: [{ label: 'Home', href: '/' }] },
          },
        },
      ],
    },
    actions: {},
    // `en-US`, as `createDocument` makes it: a bundle is keyed by tag.
    languages: [
      { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
      { code: 'fr', name: 'French', bidi: 'ltr' },
    ],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
  render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(doc) => {
        current = doc
      }}
    />,
  )
  fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
  const row = document.querySelector<HTMLElement>('[data-fs-tree-row="colour"]')
  if (!row) throw new Error('no tree row for colour')
  fireEvent.click(row)
  return { user, latest: () => current }
}

function listOf(doc: FormDocument, name: string): JsonValue[] {
  const value = doc.root.children?.[0]?.props[name]
  if (value?.kind !== 'static' || !Array.isArray(value.value)) throw new Error(name + ' is gone')
  return value.value
}

describe('translating the labels in a list', () => {
  it('LOC-TRN-02: lets a translator give each choice a label in another language', async () => {
    const { user, latest } = setup()

    await user.click(screen.getByRole('checkbox', { name: 'Translate the options labels' }))
    const keys = listOf(latest(), 'options').map((entry) =>
      entry && typeof entry === 'object' && !Array.isArray(entry) ? entry['labelKey'] : undefined,
    )
    expect(keys).toEqual(['colour_options_1', 'colour_options_2'])

    const red = screen.getByRole('group', { name: 'Red' })
    await user.type(within(red).getByLabelText('French'), 'Rouge')
    expect(latest().translations['fr']).toEqual({ colour_options_1: 'Rouge' })

    await user.click(screen.getByRole('checkbox', { name: 'Translate the options labels' }))
    expect(listOf(latest(), 'options')).toEqual([
      { label: 'Red', value: 'red' },
      { label: 'Blue', value: 'blue' },
    ])
    // Kept, so switching back on finds them again.
    expect(latest().translations['fr']).toEqual({ colour_options_1: 'Rouge' })
  })

  it('LOC-TRN-01: lets a translator translate a breadcrumb label without editing JSON', async () => {
    const { user, latest } = setup()

    await user.click(screen.getByRole('checkbox', { name: 'Translate the items labels' }))
    await user.type(
      within(screen.getByRole('group', { name: 'Home' })).getByLabelText('French'),
      'Accueil',
    )

    expect(listOf(latest(), 'items')).toEqual([
      { label: 'Home', href: '/', labelKey: 'colour_items_1' },
    ])
    expect(latest().translations['fr']).toEqual({ colour_items_1: 'Accueil' })
  })
})
