// @vitest-environment jsdom
import { act, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createDocument, findNode, flatten, indexKit, loadDocument, prop } from '@willowforms/core'
import type { ComponentDef, Kit } from '@willowforms/core'
import { findParent } from '@willowforms/core/internal'
import { htmlKit } from '@willowforms/kit-html'
import { muiKit } from '@willowforms/kit-mui'
import { Palette } from '../packages/designer/src/panels/Palette.js'
import { useDesigner } from '../packages/designer/src/store.js'
import type { DesignerApi } from '../packages/designer/src/store.js'
import { availablePresets } from '../packages/designer/src/presets.js'

const NEEDS = {
  section: { Stack: ['gap'], Heading: ['text', 'level'], Divider: [], TextField: ['label'] },
  statistics: {
    Grid: ['columns', 'minColumnWidth', 'fillWidth', 'density', 'gap'],
    NumberField: ['label'],
  },
  entry: {
    Repeater: ['label', 'density', 'gap'],
    Grid: ['columns', 'minColumnWidth', 'fillWidth', 'gap'],
    TextField: ['label'],
    NumberField: ['label'],
  },
}
const LABELS = {
  section: 'Ruled section',
  statistics: 'Statistics row',
  entry: 'Repeatable entry',
}

for (const kit of [htmlKit, muiKit]) {
  describe(`${kit.id} authoring presets`, () => {
    it('reserves node and answer names across same-tick insertions and undoes whole compositions', () => {
      const initial = createDocument('Presets', 'presets')
      initial.root.children = [
        {
          key: 'existing',
          dataKey: 'numberField',
          type: 'NumberField',
          props: {},
          schema: { type: 'number' },
        },
      ]
      const { result } = renderHook(() => useDesigner(initial))
      act(() => {
        expect(result.current.addPreset('statistics', kit, 'root')).toBe(true)
        expect(result.current.addPreset('statistics', kit, 'root')).toBe(true)
      })
      const inserted = result.current.document
      expect(initial.root.children).toHaveLength(1)
      expect(inserted.root.children).toHaveLength(3)
      const first = inserted.root.children![1]!
      const second = inserted.root.children![2]!
      expect(first.children?.map((child) => child.key)).toEqual([
        'numberField2',
        'numberField3',
        'numberField4',
      ])
      expect(second.children?.map((child) => child.key)).toEqual([
        'numberField5',
        'numberField6',
        'numberField7',
      ])
      expect(result.current.selectedKey).toBe(second.key)
      const keys = flatten(inserted.root).map(({ node }) => node.key)
      expect(new Set(keys).size).toBe(keys.length)
      act(() => result.current.undo())
      expect(result.current.document.root.children).toEqual([initial.root.children[0], first])
      act(() => result.current.redo())
      expect(result.current.document).toEqual(inserted)
    })

    it('BUILD-PAL-11: omits just the layouts that need what the kit lacks', () => {
      const lacking = (
        type: string,
        change: (def: ComponentDef) => ComponentDef | undefined,
      ): Kit => ({
        ...kit,
        components: kit.components.flatMap((def) =>
          def.type === type ? (change(def) ?? []) : def,
        ),
      })
      const offered = (kitWith: Kit): string[] => {
        const view = render(
          <Palette
            kit={kitWith}
            query="a"
            onQuery={() => {}}
            onAdd={() => {}}
            onAddPreset={() => {}}
            onDragStart={() => {}}
            consumeClick={() => false}
          />,
        )
        const names = Object.values(LABELS).filter((name) => screen.queryByRole('button', { name }))
        view.unmount()
        return names
      }
      const without = (type: string, needed: (needs: string[]) => boolean): string[] =>
        Object.entries(NEEDS)
          .filter(([, parts]) => !needed((parts as Record<string, string[]>)[type] ?? ['-']))
          .map(([id]) => LABELS[id as keyof typeof LABELS])

      expect(offered(kit)).toEqual(Object.values(LABELS))
      const types = new Set(Object.values(NEEDS).flatMap((parts) => Object.keys(parts)))
      for (const type of types) {
        const uses = (needs: string[]): boolean => needs[0] !== '-'
        expect(offered(lacking(type, () => undefined)), 'no ' + type).toEqual(without(type, uses))
        const names = new Set(
          Object.values(NEEDS).flatMap((parts) => (parts as Record<string, string[]>)[type] ?? []),
        )
        for (const name of names) {
          const stripped = lacking(type, (def) => ({
            ...def,
            props: def.props.filter((each) => each.name !== name),
          }))
          expect(offered(stripped), type + ' without ' + name).toEqual(
            without(type, (needs) => needs.includes(name)),
          )
        }
      }
      for (const [type, dataType] of [
        ['TextField', 'number'],
        ['NumberField', 'string'],
        ['Repeater', 'object'],
      ] as const) {
        const uses = (needs: string[]): boolean => needs[0] !== '-'
        expect(
          offered(lacking(type, (def) => ({ ...def, dataType }))),
          type + ' as ' + dataType,
        ).toEqual(without(type, uses))
        expect(
          offered(lacking(type, (def) => ({ ...def, dataBound: false }))),
          type + ' holding no answer',
        ).toEqual(without(type, uses))
      }
    })

    const nested = (): ReturnType<typeof createDocument> => {
      const document = createDocument('Placed', 'placed')
      document.root.children = [
        { key: 'leaf', type: 'Divider', props: {} },
        {
          key: 'box',
          type: 'Stack',
          props: {},
          children: [
            { key: 'inner', type: 'Divider', props: {} },
            { key: 'last', type: 'Divider', props: {} },
          ],
        },
        { key: 'end', type: 'Divider', props: {} },
      ]
      return document
    }
    const place = (api: DesignerApi): [string | undefined, number | undefined] => {
      const parent = findParent(api.document.root, api.selectedKey!)
      return [parent?.key, parent?.children?.findIndex((each) => each.key === api.selectedKey)]
    }

    it.each([
      [undefined, ['root', 3]],
      ['root', ['root', 3]],
      ['leaf', ['root', 1]],
      ['box', ['box', 2]],
      ['inner', ['box', 1]],
    ])(
      'BUILD-PAL-12: puts a whole layout where a component would go, with %s selected',
      (selected, at) => {
        const layout = renderHook(() => useDesigner(nested())).result
        const component = renderHook(() => useDesigner(nested())).result
        act(() => {
          layout.current.addPreset('statistics', kit, selected)
          component.current.addComponent(indexKit(kit).get('Divider')!, selected)
        })

        expect(place(layout.current)).toEqual(at)
        expect(place(component.current)).toEqual(at)
        const group = layout.current.selectedNode
        expect([group, ...(group?.children ?? [])].map((each) => each?.type)).toEqual([
          'Grid',
          'NumberField',
          'NumberField',
          'NumberField',
        ])
      },
    )

    it.each<[string, (api: DesignerApi) => unknown]>([
      ['an addition', (api) => api.addComponent(indexKit(kit).get('TextField')!, 'box')],
      ['a starting layout', (api) => api.addPreset('entry', kit, 'leaf')],
      ['a move', (api) => api.moveComponent('leaf', 'box', 1)],
      ['a duplicate', (api) => api.duplicateComponent('box')],
      ['a removal', (api) => api.removeComponent('box')],
    ])('BUILD-UNDO-11: records %s as one undo step', (_what, run) => {
      const { result } = renderHook(() => useDesigner(nested()))
      const before = result.current.document
      const copy = structuredClone(before)
      act(() => {
        run(result.current)
      })
      const after = result.current.document
      expect(after).not.toEqual(before)

      act(() => result.current.undo())
      expect(result.current.document).toBe(before)
      expect(before, 'the version already handed out').toEqual(copy)
      expect(result.current.canUndo).toBe(false)
      act(() => result.current.redo())
      expect(result.current.document).toBe(after)
      expect(result.current.canRedo).toBe(false)
    })

    it('goes ahead of the button that sends the form', () => {
      const initial = createDocument('Presets', 'presets')
      initial.root.children = [
        {
          key: 'send',
          type: 'Button',
          props: {},
          events: { onClick: [{ type: 'builtin', name: 'emit', params: { event: 'submit' } }] },
        },
      ]
      const { result } = renderHook(() => useDesigner(initial))
      act(() => {
        result.current.addPreset('statistics', kit)
      })
      const { selectedKey, document } = result.current
      expect(document.root.children?.map((child) => child.key)).toEqual([selectedKey, 'send'])
    })

    it('keeps preset parts editable and loadable as ordinary versioned JSON', () => {
      const { result } = renderHook(() => useDesigner(createDocument('Presets', 'presets')))
      act(() => {
        for (const preset of availablePresets(kit))
          expect(result.current.addPreset(preset.id, kit, 'root')).toBe(true)
      })
      expect(result.current.document.root.children).toHaveLength(3)
      const nodes = flatten(result.current.document.root).map(({ node }) => node)
      const heading = nodes.find((node) => node.type === 'Heading')!
      const divider = nodes.find((node) => node.type === 'Divider')!
      act(() => {
        result.current.setProp(heading.key, 'text', prop('Vitals'))
        result.current.removeComponent(divider.key)
      })
      expect(findNode(result.current.document.root, heading.key)?.props['text']).toEqual(
        prop('Vitals'),
      )
      expect(findNode(result.current.document.root, divider.key)).toBeUndefined()
      const loaded = loadDocument(JSON.parse(JSON.stringify(result.current.document)))
      expect(loaded.ok).toBe(true)
      if (!loaded.ok) throw new Error('Preset document did not load')
      expect(loaded.document).toEqual(result.current.document)
      expect(new Set(flatten(loaded.document.root).map(({ node }) => node.type))).toEqual(
        new Set(['Screen', 'Stack', 'Heading', 'TextField', 'Grid', 'NumberField', 'Repeater']),
      )
    })

    it('omits incompatible presets and leaves history and selection unchanged when refused', () => {
      const partial = { ...kit, components: kit.components.filter((def) => def.type !== 'Grid') }
      expect(availablePresets(partial).map((preset) => preset.id)).toEqual(['section'])
      const nonContainer = {
        ...kit,
        components: kit.components.map((def) =>
          def.type === 'Stack' ? { ...def, container: false } : def,
        ),
      }
      expect(availablePresets(nonContainer).map((preset) => preset.id)).toEqual([
        'statistics',
        'entry',
      ])
      const initial = createDocument('Presets', 'presets')
      const { result } = renderHook(() => useDesigner(initial))
      act(() => result.current.select('root'))
      act(() => expect(result.current.addPreset('statistics', partial, 'root')).toBe(false))
      expect(result.current.document).toBe(initial)
      expect(result.current.selectedKey).toBe('root')
      expect(result.current.canUndo).toBe(false)
    })
  })
}
