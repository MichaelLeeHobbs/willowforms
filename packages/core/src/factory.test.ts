import { describe, expect, it } from 'vitest'

import { instantiate } from './factory.js'
import { groupKit, indexKit } from './kit.js'
import { isRowScope } from './nodes.js'
import type { ComponentDef, Kit } from './kit.js'
import type { ComponentNode } from './types.js'

function made(def: ComponentDef, root: ComponentNode): ComponentNode {
  const node = instantiate(def, root)
  if (!node) throw new Error('instantiate refused a definition this test expects it to accept')
  return node
}

describe('a component definition a kit got wrong', () => {
  const base: ComponentDef = {
    type: 'Field',
    label: 'Field',
    group: 'inputs',
    defaultProps: {},
    props: [],
    events: [],
  }

  const root: ComponentNode = { key: 'root', type: 'Screen', props: {}, children: [] }

  it.each([
    ['missing entirely', undefined],
    ['null', null],
    ['a string', 'nope'],
    ['a list', ['label']],
  ])('instantiates with defaultProps %s', (_what, defaultProps) => {
    const def = { ...base, defaultProps } as unknown as ComponentDef

    const node = made(def, root)
    expect(node.type).toBe('Field')
    expect(node.props).toEqual({})
  })

  it('still reads defaults a kit really declared', () => {
    const def: ComponentDef = { ...base, defaultProps: { label: 'Email' } }

    expect(made(def, root).props['label']).toEqual({ kind: 'static', value: 'Email' })
  })

  it('seeds new controls without replacing runtime defaults for saved controls', () => {
    const def: ComponentDef = {
      ...base,
      defaultProps: { label: 'Email', fillWidth: false },
      initialProps: { fillWidth: true },
    }
    expect(made(def, root).props).toEqual({
      label: { kind: 'static', value: 'Email' },
      fillWidth: { kind: 'static', value: true },
    })
    expect(def.defaultProps['fillWidth']).toBe(false)
  })

  it('hands a throw from defaultRenderWhen to the caller instead of building a node without it', () => {
    const def: ComponentDef = {
      ...base,
      defaultRenderWhen: () => {
        throw new Error('kit exploded')
      },
    }

    expect(() => instantiate(def, root)).toThrow('kit exploded')
  })

  it('still takes a condition a kit really supplies', () => {
    const def: ComponentDef = {
      ...base,
      defaultRenderWhen: (key) => ({
        kind: 'condition',
        condition: {
          op: 'eq',
          left: { kind: 'context', path: 'step' },
          right: { kind: 'literal', value: key },
        },
      }),
    }

    expect(made(def, root).renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: 'field' },
      },
    })
  })
})

describe('the prototype-pollution defence the restructure was for', () => {
  const base: ComponentDef = {
    type: 'Field',
    label: 'Field',
    icon: 'text',
    group: 'inputs',
    defaultProps: {},
    props: [],
    events: [],
  }
  const root: ComponentNode = { key: 'root', type: 'Screen', props: {}, children: [] }

  it('gives the props no prototype from a defaultProps key of __proto__', () => {
    // Parsed, as a kit loaded from JSON is: a literal's `__proto__` sets the
    // literal's prototype and leaves no own key to copy.
    const defaultProps = JSON.parse('{"__proto__": {"polluted": true}}') as object
    expect(Object.hasOwn(defaultProps, '__proto__'), 'the fixture lost its key').toBe(true)

    const node = made({ ...base, defaultProps } as unknown as ComponentDef, root)

    expect(Object.getPrototypeOf(node.props)).toBe(Object.prototype)
    expect('kind' in node.props, 'the props inherit from the wrapped default').toBe(false)
  })

  it.each(['__proto__', 'constructor', 'prototype'])(
    'keeps %s as an own property rather than losing it',
    (name) => {
      const def = { ...base, defaultProps: { [name]: 'x' } } as unknown as ComponentDef

      expect(Object.hasOwn(made(def, root).props, name)).toBe(true)
    },
  )

  it('does not offer a definition with no usable type in the palette', () => {
    const kit: Kit = {
      id: 'k',
      label: 'K',
      components: [
        { ...base, type: '' },
        { ...base, type: 'Real' },
      ],
    }

    expect(indexKit(kit).get('')).toBeUndefined()
    expect(indexKit(kit).get('Real'), 'the usable one was filtered too').toBeDefined()
    expect(
      groupKit(kit)
        .flatMap((group) => group.components)
        .map((c) => c.type),
    ).toEqual(['Real'])
  })

  it('refuses a definition with no usable type', () => {
    for (const type of [undefined, null, 42, '']) {
      const def = { ...base, type } as unknown as ComponentDef

      expect(() => instantiate(def, root), JSON.stringify(type)).not.toThrow()
      expect(instantiate(def, root), JSON.stringify(type)).toBeUndefined()
    }
  })

  it('still instantiates a definition that is fine', () => {
    expect(made(base, root).type).toBe('Field')
  })

  it('gives a container its children and a data-bound node its schema', () => {
    const container = made({ ...base, container: true }, root)
    const bound = made({ ...base, dataBound: true }, root)
    const list = made({ ...base, container: true, dataBound: true, dataType: 'array' }, root)

    expect(container.children).toEqual([])
    expect(bound.schema?.type).toBe('string')
    expect(list.schema?.type).toBe('array')
    expect(isRowScope(list)).toBe(true)
  })
})

describe('a kit that declares one type twice', () => {
  const declare = (type: string, label: string): ComponentDef => ({
    type,
    label,
    icon: 'text',
    group: 'inputs',
    defaultProps: {},
    props: [],
    events: [],
  })
  const own = declare('Field', "The host's")
  const kit: Kit = {
    id: 'k',
    label: 'K',
    components: [declare('Field', "The kit's"), declare('Other', 'Other'), own],
  }

  it('KIT-CUST-13: describes the type by the later declaration', () => {
    expect(indexKit(kit).get('Field')).toBe(own)
  })

  it('KIT-CUST-13: offers the later declaration once, where the first one stood', () => {
    expect(groupKit(kit)).toEqual([
      { group: 'inputs', components: [own, declare('Other', 'Other')] },
    ])
    expect(groupKit({ ...kit, components: [own, own] })).toEqual([
      { group: 'inputs', components: [own] },
    ])
  })
})

describe('a kit whose component list is not one', () => {
  it.each([
    ['absent', undefined],
    ['an object', {}],
    ['a number', 5],
    ['a list holding null', [null]],
    ['a list of things that are not definitions', ['Field']],
  ])('does not throw when components are %s', (_what, components) => {
    const kit = { id: 'broken', label: 'Broken', components } as unknown as Kit

    expect(() => indexKit(kit)).not.toThrow()
    expect(() => groupKit(kit)).not.toThrow()
  })

  it('still indexes and groups a kit that is fine', () => {
    const kit: Kit = {
      id: 'ok',
      label: 'OK',
      components: [
        {
          type: 'Field',
          label: 'Field',
          icon: 'text',
          group: 'inputs',
          defaultProps: {},
          props: [],
          events: [],
        },
      ],
    }

    expect(indexKit(kit).get('Field')).toBeDefined()
    expect(groupKit(kit).length).toBeGreaterThan(0)
  })
})
