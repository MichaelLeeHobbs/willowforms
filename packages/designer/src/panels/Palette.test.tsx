/** @vitest-environment jsdom */

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { createDocument, prop } from '@willowforms/core'
import type { ComponentDef, FormDocument, Kit, PaletteGroup } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'

function Box({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const part = (type: string, label: string, group: PaletteGroup): ComponentDef => ({
  type,
  label,
  group,
  defaultProps: {},
  props: [],
  events: [],
})

const rating: ComponentDef = {
  ...part('StarRating', 'Score', 'inputs'),
  dataBound: true,
  dataType: 'number',
  defaultProps: { label: 'How was it?', stars: 5, half: false },
  props: [
    { name: 'label', label: 'Label', editor: 'string' },
    { name: 'stars', label: 'Stars', editor: 'number' },
    { name: 'half', label: 'Half stars', editor: 'boolean' },
  ],
}

// Out of group order, so that a palette listing them as they come would not pass.
const components: ComponentDef[] = [
  part('Trail', 'Breadcrumbs', 'navigation'),
  rating,
  part('Notice', 'Alert', 'feedback'),
  { ...part('Row', 'Side by side', 'layout'), container: true },
  part('PickOne', 'Radio group', 'selection'),
  part('Signature', 'Sign here', 'custom'),
  part('Picture', 'Image', 'display'),
  part('Column', 'Stacked', 'layout'),
]
const kit: Kit = { id: 'palette', label: 'Palette', components }
const rendererKit: RendererKit = {
  id: 'palette',
  renderers: Object.fromEntries(
    ['Screen', ...components.map((each) => each.type)].map((type) => [type, Box]),
  ),
}

function setup(): { user: ReturnType<typeof userEvent.setup>; latest: () => FormDocument } {
  let current = createDocument('Palette', 'palette')
  current.root.children = [
    { key: 'row', type: 'Row', props: {}, children: [] },
    { key: 'picture', type: 'Picture', props: {} },
  ]
  render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(next) => {
        current = next
      }}
    />,
  )
  return { user: userEvent.setup(), latest: () => current }
}

const palette = (): HTMLElement => screen.getByRole('tabpanel', { name: 'Components' })
/** The entries under each group heading, in the order drawn. */
const offered = (): Record<string, (string | null)[]> =>
  Object.fromEntries(
    within(palette())
      .queryAllByRole('group')
      .map((group) => [
        within(group).getByRole('heading').textContent ?? '',
        within(group)
          .getAllByRole('button')
          .map((entry) => entry.textContent),
      ]),
  )

describe('the palette', () => {
  it('BUILD-PAL-02: lists each component under the group it declares', () => {
    setup()

    expect(offered()).toEqual({
      Inputs: ['Score'],
      Selection: ['Radio group'],
      Layout: ['Side by side', 'Stacked'],
      Display: ['Image'],
      Feedback: ['Alert'],
      Navigation: ['Breadcrumbs'],
      Custom: ['Sign here'],
    })
  })

  it.each([
    ['part of a display name, in any case', 'DE BY', { Layout: ['Side by side'] }],
    ['part of a type name, in any case', 'arrat', { Inputs: ['Score'] }],
    [
      'text a display name and another type name hold',
      'ra',
      { Inputs: ['Score'], Selection: ['Radio group'], Navigation: ['Breadcrumbs'] },
    ],
    ['nothing a component holds', 'zebra', {}],
  ])('BUILD-PAL-03: narrows to the components that hold %s', async (_what, text, left) => {
    const { user } = setup()

    await user.type(within(palette()).getByRole('searchbox'), text)

    expect(offered()).toEqual(left)
  })

  it.each(['a click', 'Enter', 'Space'])(
    "BUILD-PAL-04, BUILD-PAL-07: %s adds the entry's component, with the kit's defaults, last in the form",
    async (by) => {
      const { user, latest } = setup()
      const entry = within(palette()).getByRole('button', { name: 'Score' })

      if (by === 'a click') await user.click(entry)
      else {
        entry.focus()
        await user.keyboard(by === 'Enter' ? '{Enter}' : ' ')
      }

      expect(latest().root.children?.map((each) => each.key)).toEqual([
        'row',
        'picture',
        'starRating',
      ])
      expect(latest().root.children?.[2]).toEqual({
        key: 'starRating',
        type: 'StarRating',
        props: { label: prop('How was it?'), stars: prop(5), half: prop(false) },
        schema: { type: 'number', validations: [] },
      })
    },
  )
})
