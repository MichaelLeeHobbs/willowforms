/**
 * @vitest-environment jsdom
 */

import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { isRecord } from '@willowforms/core'
import type { ComponentNode, FormDocument, JsonValue, Kit } from '@willowforms/core'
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

const COLOURS: JsonValue[] = [
  { label: 'Red', value: 'red' },
  { label: 'Blue', value: 'blue' },
]

interface Start {
  options?: JsonValue[]
  items?: JsonValue[]
  translations?: FormDocument['translations']
  others?: ComponentNode[]
}

function setup(start: Start = {}): {
  user: ReturnType<typeof userEvent.setup>
  latest: () => FormDocument
} {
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
            options: { kind: 'static', value: start.options ?? COLOURS },
            items: { kind: 'static', value: start.items ?? [{ label: 'Home', href: '/' }] },
          },
        },
        ...(start.others ?? []),
      ],
    },
    actions: {},
    // A dialect on both, as `createDocument` makes them: bundles are keyed by tag, not code.
    languages: [
      { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
      { code: 'fr', dialect: 'CA', name: 'French', bidi: 'ltr' },
    ],
    defaultLanguage: 'en-US',
    translations: start.translations ?? {},
    settings: {},
  }
  render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(document) => {
        current = document
      }}
    />,
  )
  fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
  const row = document.querySelector<HTMLElement>('[data-fs-tree-row="colour"]')
  if (!row) throw new Error('no tree row for colour')
  fireEvent.click(row)
  return { user, latest: () => current }
}

function listOf(document: FormDocument, name: string): JsonValue[] {
  const value = document.root.children?.[0]?.props[name]
  if (value?.kind !== 'static' || !Array.isArray(value.value)) throw new Error(name + ' is gone')
  return value.value
}

function keysOf(document: FormDocument, name: string): unknown[] {
  return listOf(document, name).map((entry) => (isRecord(entry) ? entry['labelKey'] : undefined))
}

const optionsSwitch = (): HTMLElement =>
  screen.getByRole('checkbox', { name: 'Translate each label in Options' })

describe('translating the labels in a list', () => {
  it('LOC-TRN-02: lets a translator give each choice a label in another language', async () => {
    const { user, latest } = setup()

    await user.click(optionsSwitch())
    expect(keysOf(latest(), 'options')).toEqual(['colour_options_1', 'colour_options_2'])

    const red = screen.getByRole('group', { name: '1. Red' })
    expect(within(red).queryByLabelText('English')).toBeNull()
    await user.type(within(red).getByLabelText('French'), 'Rouge')
    expect(latest().translations['fr-CA']).toEqual({ colour_options_1: 'Rouge' })

    await user.click(optionsSwitch())
    expect(listOf(latest(), 'options')).toEqual(COLOURS)
    expect(latest().translations['fr-CA']).toEqual({ colour_options_1: 'Rouge' })
  })

  it('never hands a key that still has text to another choice', async () => {
    const { user, latest } = setup({
      options: [
        { label: 'Red', value: 'red', labelKey: 'colour_options_2' },
        { label: 'Blue', value: 'blue' },
      ],
      translations: { 'fr-CA': { colour_options_3: 'Vert' } },
    })

    await user.type(
      within(screen.getByRole('group', { name: '2. Blue' })).getByLabelText('French'),
      'B',
    )

    expect(keysOf(latest(), 'options')).toEqual(['colour_options_2', 'colour_options_4'])
    expect(latest().translations['fr-CA']).toEqual({
      colour_options_3: 'Vert',
      colour_options_4: 'B',
    })
  })

  it('LOC-TRN-19: never seeds a key another component binds', async () => {
    const { user, latest } = setup({
      others: [
        { key: 'size', type: 'Field', props: { label: { kind: 'i18n', key: 'colour_options_1' } } },
      ],
    })

    await user.click(optionsSwitch())

    expect(keysOf(latest(), 'options')).toEqual(['colour_options_2', 'colour_options_3'])
  })

  it('makes a new key when the document holds one numbered past what a number can count', async () => {
    const { user, latest } = setup({
      translations: {
        'fr-CA': { colour_options_9007199254740993: 'Vert', colour_options_1: 'Bleu' },
      },
    })

    await user.click(optionsSwitch())

    expect(keysOf(latest(), 'options')).toEqual(['colour_options_2', 'colour_options_3'])
  })

  it('gives a copied entry a key of its own when it is translated', async () => {
    const { user, latest } = setup({
      items: [
        { label: 'Home', href: '/', labelKey: 'colour_items_1' },
        { label: 'Shop', href: '/shop', labelKey: 'colour_items_1' },
      ],
      translations: { 'fr-CA': { colour_items_1: 'Accueil' } },
    })

    const shop = within(screen.getByRole('group', { name: '2. Shop' })).getByLabelText('French')
    expect(shop).toHaveProperty('value', '')
    await user.type(shop, 'Boutique')

    expect(keysOf(latest(), 'items')).toEqual(['colour_items_1', 'colour_items_2'])
    expect(latest().translations['fr-CA']).toEqual({
      colour_items_1: 'Accueil',
      colour_items_2: 'Boutique',
    })
  })

  it('LOC-TRN-01: lets a translator translate a breadcrumb label without editing JSON', async () => {
    const { user, latest } = setup()

    await user.click(screen.getByRole('checkbox', { name: 'Translate each label in Items' }))
    await user.type(
      within(screen.getByRole('group', { name: '1. Home' })).getByLabelText('French'),
      'Accueil',
    )

    expect(listOf(latest(), 'items')).toEqual([
      { label: 'Home', href: '/', labelKey: 'colour_items_1' },
    ])
    expect(latest().translations['fr-CA']).toEqual({ colour_items_1: 'Accueil' })
  })
})
