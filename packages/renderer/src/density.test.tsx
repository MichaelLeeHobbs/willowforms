// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createDocument, prop } from '@willowforms/core'
import type { PropValue } from '@willowforms/core'
import type { ReactNode } from 'react'
import { FormRenderer } from './index.js'
import type { NodeRendererProps } from './index.js'

function Inspect({ nodeProps, density, children }: NodeRendererProps): ReactNode {
  return (
    <div {...nodeProps} data-density-value={density ?? 'host'}>
      {children}
    </div>
  )
}

it('inherits density through groups and repeated rows without leaking between forms', () => {
  const document = createDocument('Density', 'density')
  document.root.props['density'] = prop('compact')
  document.root.children = [
    {
      key: 'comfortable',
      type: 'Stack',
      props: { density: prop('comfortable') },
      children: [
        { key: 'inner', type: 'Stack', props: { density: prop('inherit') }, children: [] },
      ],
    },
    {
      key: 'rows',
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [{ key: 'entry', type: 'Stack', props: {}, children: [] }],
    },
  ]
  const other = createDocument('Other', 'other')
  const kit = { id: 'inspect', renderers: { Screen: Inspect, Stack: Inspect, Repeater: Inspect } }
  const { container } = render(
    <>
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{ rows: [{}, {}] }}
        onChange={() => {}}
      />
      <FormRenderer document={other} rendererKit={kit} data={{}} onChange={() => {}} />
    </>,
  )
  expect(container.querySelector('[data-fs-key="inner"]')?.getAttribute('data-density-value')).toBe(
    'comfortable',
  )
  const rows = [...container.querySelectorAll('[data-fs-key="entry"]')]
  expect(rows).toHaveLength(2)
  expect(rows.map((row) => row.getAttribute('data-density-value'))).toEqual(['compact', 'compact'])
  const roots = [...container.querySelectorAll('[data-fs-key="root"]')]
  expect(roots.map((root) => root.getAttribute('data-fs-density'))).toEqual(['compact', null])
})

it.each([[undefined], ['inherit'], ['cosy'], ['Compact'], [null]])(
  'CAT-LAY-16: keeps the density around a component whose own is %j, and the host default for the whole form',
  (density) => {
    const chosen = density === undefined ? {} : { density: prop(density) }
    const drawnAs = (root: PropValue | undefined, key: string): string | null | undefined => {
      const document = createDocument('Density', 'density')
      if (root) document.root.props['density'] = root
      document.root.children = [
        { key: 'section', type: 'Stack', props: chosen, children: [] },
        { key: 'rows', type: 'Repeater', props: chosen, children: [] },
      ]
      const kit = {
        id: 'inspect',
        renderers: { Screen: Inspect, Stack: Inspect, Repeater: Inspect },
      }
      const { container } = render(
        <FormRenderer document={document} rendererKit={kit} data={{}} onChange={() => {}} />,
      )
      return container.querySelector(`[data-fs-key="${key}"]`)?.getAttribute('data-density-value')
    }

    for (const key of ['section', 'rows']) {
      expect(drawnAs(prop('compact'), key)).toBe('compact')
      expect(drawnAs(prop('comfortable'), key)).toBe('comfortable')
    }
    expect(drawnAs(chosen.density, 'root')).toBe('host')
    expect(drawnAs(chosen.density, 'section')).toBe('host')
  },
)
