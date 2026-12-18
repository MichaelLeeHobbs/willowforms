/** @vitest-environment jsdom */

import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import type { FormDocument, Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'

function Node({ nodeProps }: NodeRendererProps): ReactNode {
  return <div {...nodeProps} />
}

const rendererKit: RendererKit = { id: 'json-test', renderers: { Screen: Node, Box: Node } }

const kit: Kit = {
  id: 'json-test',
  label: 'JSON test',
  components: [
    {
      type: 'Screen',
      label: 'Screen',
      group: 'layout',
      container: true,
      root: true,
      defaultProps: {},
      props: [],
      events: [],
    },
    {
      type: 'Box',
      label: 'Box',
      group: 'display',
      defaultProps: {},
      props: [{ name: 'extra', label: 'Extra', editor: 'json' }],
      events: [],
    },
  ],
}

function document(): FormDocument {
  return {
    version: '1',
    id: 'json-test',
    name: 'JSON test',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        { key: 'box', type: 'Box', props: { extra: { kind: 'static', value: { a: 1 } } } },
      ],
    },
    actions: {},
    languages: [{ code: 'en', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en',
    translations: {},
    settings: {},
  }
}

describe('the JSON property editor', () => {
  it('uses product words when the JSON is invalid', async () => {
    const user = userEvent.setup()
    let latest = document()
    const view = render(
      <Designer
        initialDocument={latest}
        kit={kit}
        rendererKit={rendererKit}
        onChange={(next) => {
          latest = next
        }}
      />,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
    const row = view.container.querySelector<HTMLElement>('[data-fs-tree-row="box"]')
    if (!row) throw new Error('no tree row for box')
    await user.click(row)
    await user.click(screen.getByRole('tab', { name: 'Properties' }))

    const boxes = screen.getAllByLabelText(/Extra/)
    const box = boxes.find((element) => element.tagName === 'TEXTAREA') ?? boxes[0]!
    await user.clear(box)
    await user.type(box, '{{"a":}')
    await user.tab()

    const alert = screen.getByRole('alert').textContent ?? ''
    expect(alert).toBe('Enter valid JSON.')
    expect(alert).not.toMatch(/Expected property name|position|Unexpected token/i)
    expect(latest.root.children?.[0]?.props['extra']).toEqual({ kind: 'static', value: { a: 1 } })
  })
})
