import { describe, expect, it } from 'vitest'

import { createDocument, emptyRoot, instantiate, prop } from './factory.js'
import { toJsonSchema, unexportableRules } from './schema.js'
import { MAX_KEY_LENGTH, keyProblem } from './keys.js'
import { languagesOf } from './language.js'
import { validateForm } from './validation.js'
import type { ComponentDef } from './kit.js'
import type {
  ActionRef,
  CodeAction,
  ComponentNode,
  FormDocument,
  PropValue,
  ValidationRule,
} from './types.js'
import { MAX_TREE_DEPTH, childNodesOf, dataKeyOf } from './nodes.js'
import {
  collectKeys,
  duplicateNode,
  findNode,
  findParent,
  flatten,
  generateKey,
  insertNode,
  moveNode,
  pathTo,
  pruneActionRefs,
  removeNode,
  renameNode,
  setNodeDataKey,
  updateNode,
  validateDocument,
  walk,
} from './tree.js'
import { loadDocument } from './document.js'
import type { RenameNodeResult, StructuralError } from './tree.js'

function leaf(key: string): ComponentNode {
  return { key, type: 'TextField', props: {} }
}

function container(key: string, children: ComponentNode[]): ComponentNode {
  return { key, type: 'Stack', props: {}, children }
}

function fixture(): ComponentNode {
  return container('root', [container('stack', [leaf('a'), leaf('b')]), leaf('c')])
}

const made = (def: ComponentDef, root: ComponentNode): ComponentNode => {
  const node = instantiate(def, root)
  if (!node) throw new Error('instantiate refused a definition this test expects it to accept')
  return node
}

describe('traversal', () => {
  it('collects keys parents-first, depth-first', () => {
    expect(collectKeys(fixture())).toEqual(['root', 'stack', 'a', 'b', 'c'])
  })

  it('finds a nested node and its parent', () => {
    const root = fixture()
    expect(findNode(root, 'b')?.key).toBe('b')
    expect(findParent(root, 'b')?.key).toBe('stack')
  })

  it('reports the root as having no parent', () => {
    expect(findParent(fixture(), 'root')).toBeUndefined()
  })

  it('returns the full path to a node, and an empty path for a miss', () => {
    expect(pathTo(fixture(), 'b')).toEqual(['root', 'stack', 'b'])
    expect(pathTo(fixture(), 'nope')).toEqual([])
  })

  it('takes the object children of a node and leaves out arrays and other junk', () => {
    const kept = { key: 'f1', type: 'TextField', props: {} }
    const node = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [kept, [{ key: 'f2', type: 'TextField', props: {} }], null, 'f3', 4],
    } as unknown as ComponentNode

    expect(childNodesOf(node)).toEqual([kept])
  })
})

describe('generateKey', () => {
  it('uses the bare camelCase type when free', () => {
    expect(generateKey(emptyRoot(), 'TextField')).toBe('textField')
  })

  it('suffixes from 2 upward, skipping taken keys', () => {
    const root = container('root', [leaf('textField'), leaf('textField2')])
    expect(generateKey(root, 'TextField')).toBe('textField3')
  })

  it.each([
    ['Date-Picker', 'datePicker', 'a hyphen, which an expression would read as a subtraction'],
    ['2FA', 'field', 'a leading digit, which no key may start with'],
    ['Field Set', 'fieldSet', 'a space'],
    ['!!!', 'field', 'nothing usable at all'],
    ['__proto__', 'field', 'a name that is reserved rather than merely malformed'],
  ])('mints a legal key from %s', (type, expected) => {
    const key = generateKey(emptyRoot(), type)

    expect(key).toBe(expected)
    expect(keyProblem(key)).toBeUndefined()
  })

  it.each<[string, number, number[]]>([
    ['a 128-character base', MAX_KEY_LENGTH, []],
    ['a 127-character base needing two digits', MAX_KEY_LENGTH - 1, [2, 3, 4, 5, 6, 7, 8, 9]],
  ])('numbers %s within MAX_KEY_LENGTH', (_label, length, suffixes) => {
    const base = 'a'.repeat(length)
    const root = container('root', [leaf(base), ...suffixes.map((n) => leaf(base + String(n)))])
    const type = 'A' + 'a'.repeat(length - 1)

    const key = generateKey(root, type)

    expect(key.length).toBeLessThanOrEqual(MAX_KEY_LENGTH)
    expect(keyProblem(key)).toBeUndefined()
    expect(collectKeys(root)).not.toContain(key)
    expect(key.startsWith('a')).toBe(true)
  })
})

describe('mutations: what they return, and what they leave alone', () => {
  it('insertNode leaves the original tree untouched', () => {
    const before = fixture()
    const after = insertNode(before, 'stack', leaf('d'))
    expect(collectKeys(before)).toEqual(['root', 'stack', 'a', 'b', 'c'])
    expect(collectKeys(after)).toEqual(['root', 'stack', 'a', 'b', 'd', 'c'])
  })

  it('inserts at an explicit index', () => {
    const after = insertNode(fixture(), 'stack', leaf('d'), 0)
    expect(findNode(after, 'stack')?.children?.map((c) => c.key)).toEqual(['d', 'a', 'b'])
  })

  it('clamps an out-of-range index instead of producing holes', () => {
    const after = insertNode(fixture(), 'stack', leaf('d'), 99)
    expect(findNode(after, 'stack')?.children?.map((c) => c.key)).toEqual(['a', 'b', 'd'])
  })

  it('clamps a negative index to the front', () => {
    /*
     * `splice` already clamps a start below `-length` to 0, so only an index
     * between `-length` and 0 shows whether `Math.max` clamps.
     */
    const wide = container('root', [container('stack', [leaf('a'), leaf('b'), leaf('c')])])

    const after = insertNode(wide, 'stack', leaf('d'), -1)
    expect(findNode(after, 'stack')?.children?.map((c) => c.key)).toEqual(['d', 'a', 'b', 'c'])
  })

  it('appends for an index that is not a position at all', () => {
    for (const index of [NaN, Infinity, -Infinity]) {
      expect(
        findNode(insertNode(fixture(), 'stack', leaf('d'), index), 'stack')?.children?.map(
          (c) => c.key,
        ),
        String(index),
      ).toEqual(['a', 'b', 'd'])
    }
  })

  it('removes a nested node', () => {
    expect(collectKeys(removeNode(fixture(), 'a'))).toEqual(['root', 'stack', 'b', 'c'])
  })

  it('removeNode leaves the original tree untouched', () => {
    const before = fixture()
    const keysBefore = collectKeys(before)
    const stackBefore = findNode(before, 'stack')

    removeNode(before, 'a')

    expect(collectKeys(before)).toEqual(keysBefore)
    expect(findNode(before, 'a')).toBeDefined()
    expect(findNode(before, 'stack')).toBe(stackBefore)
    expect(stackBefore?.children?.map((child) => child.key)).toEqual(['a', 'b'])
  })

  it('refuses to remove the root', () => {
    expect(collectKeys(removeNode(fixture(), 'root'))).toEqual(['root', 'stack', 'a', 'b', 'c'])
  })

  it('updates one node and rebuilds only its ancestors', () => {
    const before = fixture()
    const after = updateNode(before, 'a', (n) => ({ ...n, props: { label: prop('Hi') } }))
    expect(findNode(after, 'a')?.props['label']).toEqual({ kind: 'static', value: 'Hi' })
    expect(findNode(after, 'c')).toBe(findNode(before, 'c'))
    expect(findNode(after, 'b')).toBe(findNode(before, 'b'))
    expect(findNode(after, 'stack')).not.toBe(findNode(before, 'stack'))
  })
})

describe('moveNode', () => {
  it('reparents a node', () => {
    const after = moveNode(fixture(), 'c', 'stack', 0)
    expect(findNode(after, 'stack')?.children?.map((n) => n.key)).toEqual(['c', 'a', 'b'])
    expect(after.children?.map((n) => n.key)).toEqual(['stack'])
  })

  it('ignores unknown source or target keys', () => {
    expect(collectKeys(moveNode(fixture(), 'ghost', 'stack'))).toEqual(collectKeys(fixture()))
    expect(collectKeys(moveNode(fixture(), 'a', 'ghost'))).toEqual(collectKeys(fixture()))
  })

  const order = (root: ComponentNode, parent: string): string[] | undefined =>
    findNode(root, parent)?.children?.map((child) => child.key)

  const three = (): ComponentNode =>
    container('root', [container('stack', [leaf('a'), leaf('b'), leaf('c')])])

  it('reorders within one parent, counting from the list without the node', () => {
    expect(order(moveNode(three(), 'a', 'stack', 2), 'stack')).toEqual(['b', 'c', 'a'])
    expect(order(moveNode(three(), 'a', 'stack', 1), 'stack')).toEqual(['b', 'a', 'c'])
  })

  it('reorders upwards by the same rule', () => {
    expect(order(moveNode(three(), 'c', 'stack', 0), 'stack')).toEqual(['c', 'a', 'b'])
    expect(order(moveNode(three(), 'c', 'stack', 1), 'stack')).toEqual(['a', 'c', 'b'])
  })

  it('keeps the node exactly once, wherever it lands', () => {
    for (const index of [0, 1, 2, 3, 99]) {
      expect(order(moveNode(three(), 'b', 'stack', index), 'stack')?.sort()).toEqual([
        'a',
        'b',
        'c',
      ])
    }
  })

  it('returns the same tree when the node already sits in that place', () => {
    const before = fixture()
    expect(moveNode(before, 'a', 'stack', 0)).toBe(before)
    expect(moveNode(before, 'b', 'stack', 1)).toBe(before)
    expect(moveNode(before, 'b', 'stack', 9), 'past the end is the end').toBe(before)
    expect(moveNode(before, 'b', 'stack'), 'no index is the end').toBe(before)
    expect(moveNode(before, 'a', 'stack', -1), 'before the start is the start').toBe(before)
  })

  it('still moves a node to the same index of another parent', () => {
    const after = moveNode(fixture(), 'a', 'root', 0)
    expect(after.children?.map((child) => child.key)).toEqual(['a', 'stack', 'c'])
  })

  it('moves to the end when no index is given', () => {
    expect(order(moveNode(three(), 'a', 'stack'), 'stack')).toEqual(['b', 'c', 'a'])
  })
})

describe('validateDocument', () => {
  it('reports an unreadable object instead of throwing', () => {
    const unreadable = new Proxy(
      {},
      {
        get: () => {
          throw new Error('unreadable')
        },
      },
    )

    expect(validateDocument(unreadable)).toEqual([
      { code: 'malformed', message: 'The form document could not be read safely.' },
    ])
  })
  it('accepts a well-formed document', () => {
    const document = createDocument('Test', 'id-1')
    document.root = fixture()
    expect(validateDocument(document)).toEqual([])
  })

  it('reports duplicate keys', () => {
    const document = createDocument('Test', 'id-1')
    document.root = container('root', [leaf('dupe'), leaf('dupe')])
    const errors = validateDocument(document)
    expect(errors).toHaveLength(1)
    expect(errors[0]?.code).toBe('duplicate-key')
    expect(errors[0]?.key).toBe('dupe')
  })

  it('reports an empty key', () => {
    const document = createDocument('Test', 'id-1')
    document.root = container('root', [leaf('   ')])
    expect(validateDocument(document).map((e) => e.code)).toContain('empty-key')
  })

  it('reports an event referencing an undefined action', () => {
    const document = createDocument('Test', 'id-1')
    document.root = container('root', [
      {
        key: 'a',
        type: 'Button',
        props: {},
        events: { onClick: [{ name: 'ghost', type: 'code' }] },
      },
    ])
    expect(validateDocument(document).map((e) => e.code)).toContain('unknown-action')
  })

  it('accepts an event referencing a defined action', () => {
    const document = createDocument('Test', 'id-1')
    document.actions['submit'] = { name: 'submit', body: '', params: {} }
    document.root = container('root', [
      {
        key: 'a',
        type: 'Button',
        props: {},
        events: { onClick: [{ name: 'submit', type: 'code' }] },
      },
    ])
    expect(validateDocument(document)).toEqual([])
  })

  it('reports a defaultLanguage that is not in the language list', () => {
    const document = createDocument('Test', 'id-1')
    document.defaultLanguage = 'fr-FR'
    expect(validateDocument(document).map((e) => e.code)).toContain('unknown-language')
  })
})

describe('validateDocument against malformed input', () => {
  const wellFormed = (): FormDocument => ({
    version: '1',
    id: 'doc',
    name: 'Doc',
    root: { key: 'root', type: 'Screen', props: {}, children: [] },
    actions: {},
    // `en-US`, as `createDocument` produces: with no dialect, tag and code are
    // the same string and the language checks prove nothing.
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  })

  const judge = (mutate: (document: Record<string, unknown>) => void): StructuralError[] => {
    const document = wellFormed() as unknown as Record<string, unknown>
    mutate(document)
    return validateDocument(document)
  }

  it('accepts the fixture the table mutates', () => {
    expect(judge(() => undefined)).toEqual([])
  })

  it.each([
    [
      'a number for children',
      (d: Record<string, unknown>) => ((d['root'] as Record<string, unknown>)['children'] = 5),
      'root.children must be an array.',
    ],
    [
      'a string for children',
      (d: Record<string, unknown>) => ((d['root'] as Record<string, unknown>)['children'] = 'abc'),
      'root.children must be an array.',
    ],
    [
      'a root with no children',
      (d: Record<string, unknown>) => delete (d['root'] as Record<string, unknown>)['children'],
      'root needs a children array, even an empty one.',
    ],
    [
      'a null root',
      (d: Record<string, unknown>) => (d['root'] = null),
      'root is not a component node.',
    ],
    [
      'a missing root',
      (d: Record<string, unknown>) => delete d['root'],
      'root is not a component node.',
    ],
    [
      'a number for a key',
      (d: Record<string, unknown>) => ((d['root'] as Record<string, unknown>)['key'] = 7),
      'root needs a string key.',
    ],
    [
      'a missing type',
      (d: Record<string, unknown>) => delete (d['root'] as Record<string, unknown>)['type'],
      'root needs a string type.',
    ],
    [
      'a string for events',
      (d: Record<string, unknown>) => ((d['root'] as Record<string, unknown>)['events'] = 'go'),
      'root.events must be an object.',
    ],
    [
      'a non-array event list',
      (d: Record<string, unknown>) =>
        ((d['root'] as Record<string, unknown>)['events'] = { onClick: 1 }),
      'root.events must map each event to an array.',
    ],
    [
      'a null in an event list',
      (d: Record<string, unknown>) =>
        ((d['root'] as Record<string, unknown>)['events'] = { onClick: [null] }),
      'root.events contains an entry that is not an action reference.',
    ],
    [
      'a number for languages',
      (d: Record<string, unknown>) => (d['languages'] = 3),
      'languages must be an array.',
    ],
    [
      'a language with no code',
      (d: Record<string, unknown>) => (d['languages'] = [{ name: 'X' }]),
      'every language needs a code, as text.',
    ],
    [
      'a null for actions',
      (d: Record<string, unknown>) => (d['actions'] = null),
      'actions must be an object.',
    ],
    [
      'a nested non-node child',
      (d: Record<string, unknown>) => ((d['root'] as Record<string, unknown>)['children'] = [42]),
      'root.children[0] is not a component node.',
    ],
  ])('reports rather than throws on %s', (_label, mutate, expected) => {
    let errors: StructuralError[] = []
    expect(() => {
      errors = judge(mutate)
    }).not.toThrow()
    expect(errors.length, 'malformed input was accepted silently').toBeGreaterThan(0)
    expect(
      errors.map((error) => error.message),
      'reported, but not for the reason this row is about',
    ).toContain(expected)
  })

  it('reports a non-array root children once, not also as missing', () => {
    const errors = judge((d) => ((d['root'] as Record<string, unknown>)['children'] = null))
    expect(errors.map((error) => error.message)).toEqual(['root.children must be an array.'])
  })

  it('survives values that are not objects at all', () => {
    for (const value of [null, undefined, 42, 'text', [], true]) {
      expect(() => validateDocument(value)).not.toThrow()
      expect(validateDocument(value).length).toBeGreaterThan(0)
    }
  })

  it('still catches the ordinary structural mistakes', () => {
    const duplicates = wellFormed()
    duplicates.root.children = [
      { key: 'same', type: 'Field', props: {} },
      { key: 'same', type: 'Field', props: {} },
    ]
    expect(validateDocument(duplicates).map((e) => e.code)).toContain('duplicate-key')

    const badLanguage = wellFormed()
    badLanguage.defaultLanguage = 'fr'
    expect(validateDocument(badLanguage).map((e) => e.code)).toContain('unknown-language')
  })
})

describe('structural sharing', () => {
  const tree = (): ComponentNode => ({
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      {
        key: 'left',
        type: 'Stack',
        props: {},
        children: [leaf('a'), leaf('b')],
      },
      {
        key: 'right',
        type: 'Stack',
        props: {},
        children: [leaf('c')],
      },
    ],
  })

  it('keeps untouched subtrees identical after an update', () => {
    const before = tree()
    const after = updateNode(before, 'a', (n) => ({ ...n, type: 'Changed' }))

    expect(after).not.toBe(before)
    expect(after.children?.[0]).not.toBe(before.children?.[0])
    expect(after.children?.[1]).toBe(before.children?.[1])
    expect(after.children?.[0]?.children?.[1]).toBe(before.children?.[0]?.children?.[1])
  })

  it('updates the root itself', () => {
    const before = tree()
    const after = updateNode(before, 'root', (node) => ({ ...node, type: 'Wizard' }))

    expect(after.type).toBe('Wizard')
    expect(after.children).toBe(before.children)
  })

  it('returns the same tree when an update matches nothing', () => {
    const before = tree()
    expect(updateNode(before, 'missing', (n) => n)).toBe(before)
  })

  it('keeps untouched subtrees identical after a removal', () => {
    const before = tree()
    const after = removeNode(before, 'a')

    expect(after.children?.[0]?.children?.map((c) => c.key)).toEqual(['b'])
    expect(after.children?.[1]).toBe(before.children?.[1])
  })

  it('returns the same tree when a removal matches nothing', () => {
    const before = tree()
    expect(removeNode(before, 'missing')).toBe(before)
  })

  it('refuses to move a node into a leaf', () => {
    const before = tree()
    expect(moveNode(before, 'b', 'a'), 'a leaf is not a parent').toBe(before)
  })

  it('returns the same tree for an illegal move', () => {
    const before = tree()
    expect(moveNode(before, 'left', 'a'), 'a container moved into its own child').toBe(before)
    expect(moveNode(before, 'missing', 'root')).toBe(before)
    expect(moveNode(before, 'root', 'left'), 'the root cannot move').toBe(before)
  })
})

describe('duplicateNode', () => {
  const tree = (): ComponentNode => ({
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      {
        key: 'stack',
        type: 'Stack',
        props: { direction: { kind: 'static', value: 'row' } },
        children: [
          { key: 'textField', type: 'TextField', props: {} },
          { key: 'textField2', type: 'TextField', props: {} },
        ],
      },
    ],
  })

  it('re-keys the copied node', () => {
    const copy = duplicateNode(tree(), 'stack')
    expect(copy?.key).toBe('stack2')
    expect(copy?.type).toBe('Stack')
  })

  it('re-keys every descendant, reserving each key as it goes', () => {
    const copy = duplicateNode(tree(), 'stack')
    const keys = copy?.children?.map((child) => child.key)
    expect(keys).toEqual(['textField3', 'textField4'])
    expect(new Set(keys).size).toBe(2)
  })

  it('produces a subtree whose keys are all free in the original', () => {
    const original = tree()
    const copy = duplicateNode(original, 'stack')
    const taken = new Set(collectKeys(original))

    expect(copy).toBeDefined()
    for (const key of collectKeys(copy as ComponentNode)) {
      expect(taken.has(key), key + ' collides with a key already in the document').toBe(false)
    }
  })

  it('validates once inserted', () => {
    const original = tree()
    const copy = duplicateNode(original, 'stack')
    const next = insertNode(original, 'root', copy as ComponentNode, 1)
    const document = { ...createDocument('Duplicated', 'doc'), root: next }

    expect(validateDocument(document)).toEqual([])
  })

  const copyKeyOf = (key: string, ...others: string[]): string | undefined =>
    duplicateNode(container('root', [key, ...others].map(leaf)), key)?.key

  it('BUILD-SEL-19: counts on from a number of any length', () => {
    expect(copyKeyOf('a1' + '0'.repeat(21))).toBe('a1' + '0'.repeat(20) + '1')
    expect(copyKeyOf('a9007199254740993')).toBe('a9007199254740994')
  })

  it('BUILD-SEL-20: skips a taken key past the largest exact number', () => {
    expect(copyKeyOf('a9007199254740992', 'a9007199254740993')).toBe('a9007199254740994')
  })

  it('BUILD-SEL-19: starts again from 2 when the next number would fill the whole key', () => {
    const longest = 'a' + '9'.repeat(MAX_KEY_LENGTH - 1)
    expect(copyKeyOf(longest)).toBe('a2')
    expect(copyKeyOf(longest, 'a2')).toBe('a3')

    const last = 'a' + '9'.repeat(MAX_KEY_LENGTH - 2) + '8'
    expect(copyKeyOf(last)).toBe(longest)
    expect(copyKeyOf(last, longest)).toBe('a2')
  })

  it('re-points a condition that named the copied node at the copy', () => {
    const original: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'step',
          type: 'Step',
          props: {},
          renderWhen: {
            kind: 'condition',
            condition: {
              op: 'eq',
              left: { kind: 'context', path: 'step' },
              right: { kind: 'literal', value: 'step' },
            },
          },
        },
      ],
    }

    const copy = duplicateNode(original, 'step')
    expect(copy?.key).toBe('step2')
    expect(copy?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: 'step2' },
      },
    })
  })

  it('leaves a literal that merely matches the copied key alone', () => {
    const original: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'panel',
          type: 'Stack',
          props: {},
          renderWhen: {
            kind: 'condition',
            condition: {
              op: 'eq',
              left: { kind: 'ref', dataKey: 'chosen' },
              right: { kind: 'literal', value: 'panel' },
            },
          },
        },
      ],
    }

    const copy = duplicateNode(original, 'panel')
    expect(copy?.key).toBe('panel2')
    expect(copy?.renderWhen).toEqual(original.children?.[0]?.renderWhen)
  })

  it('copies css and events without sharing the records that hold them', () => {
    const original: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'card',
          type: 'Box',
          props: {},
          css: { any: 'padding: 8px' },
          events: { onClick: [{ name: 'save', type: 'code' }] },
        },
      ],
    }

    const source = original.children?.[0]
    const copy = duplicateNode(original, 'card')

    expect(copy?.css).toEqual({ any: 'padding: 8px' })
    expect(copy?.css).not.toBe(source?.css)
    expect(copy?.events).toEqual({ onClick: [{ name: 'save', type: 'code' }] })
    expect(copy?.events).not.toBe(source?.events)
    expect(copy?.events?.['onClick']).not.toBe(source?.events?.['onClick'])
  })

  it('copies props and rules without sharing the records that hold them', () => {
    const original = tree()
    const withRules: ComponentNode = {
      ...original,
      children: [
        {
          key: 'email',
          type: 'TextField',
          props: { label: { kind: 'static', value: 'Email' } },
          schema: { type: 'string', validations: [{ key: 'required' }] },
        },
      ],
    }

    const copy = duplicateNode(withRules, 'email')
    expect(copy?.props['label']).toEqual({ kind: 'static', value: 'Email' })
    expect(copy?.schema?.validations).toEqual([{ key: 'required' }])
    expect(copy?.schema?.validations).not.toBe(withRules.children?.[0]?.schema?.validations)
    expect(copy?.props).not.toBe(withRules.children?.[0]?.props)
  })

  it('copies a leaf with no children as a leaf', () => {
    const copy = duplicateNode(tree(), 'textField')
    expect(copy?.key).toBe('textField3')
    expect(copy?.children).toBeUndefined()
  })

  it('does not stack digits when a copy is copied', () => {
    const named: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        { key: 'website', type: 'TextField', props: {} },
        { key: 'website2', type: 'TextField', props: {} },
      ],
    }

    expect(duplicateNode(named, 'website2')?.key).toBe('website3')
  })

  it('returns undefined for a key the tree does not hold', () => {
    expect(duplicateNode(tree(), 'nope')).toBeUndefined()
  })

  it('leaves the original untouched', () => {
    const original = tree()
    const before = JSON.stringify(original)
    duplicateNode(original, 'stack')
    expect(JSON.stringify(original)).toBe(before)
  })

  const step = (renderWhen: ComponentNode['renderWhen']): ComponentNode => ({
    key: 'root',
    type: 'Screen',
    props: {},
    children: [{ key: 'step', type: 'Step', props: {}, ...(renderWhen ? { renderWhen } : {}) }],
  })

  it('re-points a key nested inside a boolean condition', () => {
    const copy = duplicateNode(
      step({
        kind: 'condition',
        condition: {
          op: 'and',
          conditions: [
            {
              op: 'or',
              conditions: [
                {
                  op: 'eq',
                  left: { kind: 'context', path: 'step' },
                  right: { kind: 'literal', value: 'step' },
                },
              ],
            },
          ],
        },
      }),
      'step',
    )

    expect(copy?.key).toBe('step2')
    expect(copy?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'and',
        conditions: [
          {
            op: 'or',
            conditions: [
              {
                op: 'eq',
                left: { kind: 'context', path: 'step' },
                right: { kind: 'literal', value: 'step2' },
              },
            ],
          },
        ],
      },
    })
  })

  it('re-points a key nested inside a not', () => {
    const copy = duplicateNode(
      step({
        kind: 'condition',
        condition: {
          op: 'not',
          condition: {
            op: 'eq',
            left: { kind: 'context', path: 'step' },
            right: { kind: 'literal', value: 'step' },
          },
        },
      }),
      'step',
    )

    expect(copy?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'not',
        condition: {
          op: 'eq',
          left: { kind: 'context', path: 'step' },
          right: { kind: 'literal', value: 'step2' },
        },
      },
    })
  })

  it('re-points the copied key inside an in list, and leaves its neighbours', () => {
    const copy = duplicateNode(
      step({
        kind: 'condition',
        condition: {
          op: 'in',
          value: { kind: 'context', path: 'step' },
          options: ['welcome', 'step', 'done'],
        },
      }),
      'step',
    )

    expect(copy?.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'in',
        value: { kind: 'context', path: 'step' },
        options: ['welcome', 'step2', 'done'],
      },
    })
  })

  it('leaves an in list alone when nothing in the comparison reads the context', () => {
    const condition = {
      kind: 'condition' as const,
      condition: {
        op: 'in' as const,
        value: { kind: 'ref' as const, dataKey: 'chosen' },
        options: ['welcome', 'step', 'done'],
      },
    }

    expect(duplicateNode(step(condition), 'step')?.renderWhen).toEqual(condition)
  })
})

describe('dataKeyOf', () => {
  it('is the component key when nothing overrides it', () => {
    expect(dataKeyOf({ key: 'email', type: 'TextField', props: {} })).toBe('email')
  })

  it('is the override when there is one', () => {
    expect(dataKeyOf({ key: 'emailField', dataKey: 'email', type: 'TextField', props: {} })).toBe(
      'email',
    )
  })
})

describe('validateDocument and data keys', () => {
  const withDataKey = (dataKey: unknown): FormDocument =>
    ({
      ...createDocument('Contact', 'doc'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [{ key: 'email', dataKey, type: 'TextField', props: {} }],
      },
    }) as unknown as FormDocument

  it('accepts a data key shared by two components', () => {
    const document = {
      ...createDocument('Contact', 'doc'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [
          { key: 'personal', dataKey: 'email', type: 'TextField', props: {} },
          { key: 'work', dataKey: 'email', type: 'TextField', props: {} },
        ],
      },
    }

    expect(validateDocument(document)).toEqual([])
  })

  it('rejects a data key that is present but blank', () => {
    const errors = validateDocument(withDataKey('   '))
    expect(errors.map((e) => e.code)).toEqual(['empty-data-key'])
  })

  it('rejects a data key that is not a string, and says that is what is wrong', () => {
    const errors = validateDocument(withDataKey(7))
    expect(errors.map((e) => e.code)).toEqual(['invalid-data-key'])
    expect(errors[0]?.message).toContain('not text')
  })

  it('accepts an absent data key', () => {
    expect(validateDocument(withDataKey(undefined))).toEqual([])
  })

  it('rejects a data key the grammar does not allow', () => {
    expect(validateDocument(withDataKey('first-name')).map((e) => e.code)).toEqual([
      'invalid-data-key',
    ])
    expect(validateDocument(withDataKey('__proto__')).map((e) => e.code)).toEqual([
      'invalid-data-key',
    ])
  })

  it('rejects a component key the grammar does not allow', () => {
    const document: FormDocument = {
      ...createDocument('Keys', 'keys'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [{ key: 'first-name', type: 'TextField', props: {} }],
      },
    }

    const errors = validateDocument(document)
    expect(errors.map((e) => e.code)).toEqual(['invalid-key'])
    expect(errors[0]?.key).toBe('first-name')
  })
})

describe('a component that arrives with a visibility rule', () => {
  const stepDef: ComponentDef = {
    type: 'Step',
    label: 'Step',
    icon: 'box',
    group: 'layout',
    container: true,
    defaultRenderWhen: (key) => ({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: key },
      },
    }),
    defaultProps: {},
    props: [],
    events: [],
  }

  const root: ComponentNode = { key: 'root', type: 'Screen', props: {}, children: [] }

  it('names the node the rule is on, not the type', () => {
    const node = made(stepDef, root)

    expect(node.renderWhen).toEqual({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: node.key },
      },
    })
  })

  it('gives two steps different rules, so they are different steps', () => {
    const first = made(stepDef, root)
    const withFirst: ComponentNode = { ...root, children: [first] }
    const second = made(stepDef, withFirst)

    expect(second.key).not.toBe(first.key)
    expect(second.renderWhen).not.toEqual(first.renderWhen)
  })

  it('leaves a component that declares none without one', () => {
    const plain: ComponentDef = { ...stepDef, type: 'Box' }
    delete (plain as { defaultRenderWhen?: unknown }).defaultRenderWhen

    expect(made(plain, root).renderWhen).toBeUndefined()
  })
})

describe('two lookups for one key', () => {
  // A host can render a document it never validated, so duplicate keys reach these.
  const twins: ComponentNode = {
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      { key: 'group', type: 'Stack', props: {}, children: [{ key: 'twin', type: 'A', props: {} }] },
      { key: 'other', type: 'Stack', props: {}, children: [{ key: 'twin', type: 'B', props: {} }] },
    ],
  }

  it('agrees with pathTo about which node a repeated key means', () => {
    expect(findNode(twins, 'twin')?.type).toBe('A')
    expect(pathTo(twins, 'twin')).toEqual(['root', 'group', 'twin'])
    expect(findParent(twins, 'twin')?.key).toBe('group')
  })

  it('still finds the root and a unique node', () => {
    expect(findNode(twins, 'root')?.key).toBe('root')
    expect(findNode(twins, 'other')?.type).toBe('Stack')
    expect(findNode(twins, 'nobody')).toBeUndefined()
    expect(findParent(twins, 'root')).toBeUndefined()
  })
})

describe('a key that only looks unique', () => {
  it('refuses a pasted key wearing whitespace, which its twin would not have', () => {
    const document: FormDocument = {
      ...createDocument('Keys', 'keys'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [
          { key: 'email', type: 'TextField', props: {} },
          { key: ' email ', type: 'TextField', props: {} },
        ],
      },
    }

    expect(validateDocument(document).map((e) => e.code)).toContain('invalid-key')
  })
})

describe('validateDocument and translations', () => {
  const withTranslations = (translations: unknown): FormDocument =>
    ({ ...createDocument('Contact', 'doc'), translations }) as unknown as FormDocument

  const codes = (translations: unknown): string[] =>
    validateDocument(withTranslations(translations)).map((e) => e.code)

  it('accepts the shape the factory produces', () => {
    expect(validateDocument(createDocument('Contact', 'doc'))).toEqual([])
    expect(codes({ 'en-US': { greeting: 'Hello' } })).toEqual([])
    expect(codes({ 'en-US': {} })).toEqual([])
  })

  it.each([
    ['missing', undefined],
    ['null', null],
    ['a string', 'nope'],
    ['an array', []],
    ['a number', 7],
  ])('rejects translations that are %s', (_what, translations) => {
    expect(codes(translations)).toContain('malformed')
  })

  it.each([
    ['a string', { 'en-US': 'nope' }],
    ['null', { 'en-US': null }],
    ['an array', { 'en-US': [] }],
  ])('rejects a language bundle that is %s', (_what, translations) => {
    expect(codes(translations)).toContain('malformed')
  })

  it('rejects a translation that is not text', () => {
    expect(codes({ 'en-US': { greeting: 7 } })).toContain('malformed')
    expect(codes({ 'en-US': { greeting: { nested: 'x' } } })).toContain('malformed')
  })

  it('does not care which languages the bundle names', () => {
    // Deleting a language must not make the document invalid.
    expect(codes({ fr: { greeting: 'Bonjour' } })).toEqual([])
  })
})

describe('validateDocument and unrecognised tags', () => {
  const documentWith = (node: Partial<ComponentNode>): FormDocument => ({
    ...createDocument('Contact', 'doc'),
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [{ key: 'field', type: 'TextField', props: {}, ...node }],
    },
  })

  const codes = (node: Partial<ComponentNode>): string[] =>
    validateDocument(documentWith(node)).map((e) => e.code)

  it('accepts every kind the union actually has', () => {
    expect(codes({ renderWhen: { kind: 'static', value: true } })).toEqual([])
    expect(codes({ renderWhen: { kind: 'computed', expression: 'x' } })).toEqual([])
    expect(codes({ renderWhen: { kind: 'i18n', key: 'x' } })).toEqual([])
    expect(
      codes({
        renderWhen: {
          kind: 'condition',
          condition: { op: 'truthy', value: { kind: 'literal', value: 1 } },
        },
      }),
    ).toEqual([])
  })

  it('rejects a renderWhen whose kind is not one of them', () => {
    expect(
      codes({ renderWhen: { kind: 'conditon' } } as unknown as Partial<ComponentNode>),
    ).toContain('unsupported')
  })

  it('rejects a rule guard whose kind is not one of them', () => {
    expect(
      codes({
        schema: {
          type: 'string',
          validations: [{ key: 'required', when: { kind: 'conditon' } }],
        },
      } as unknown as Partial<ComponentNode>),
    ).toContain('unsupported')
  })

  it('rejects a validation whose key is not a rule', () => {
    expect(
      codes({
        schema: { type: 'string', validations: [{ key: 'requird' }] },
      } as unknown as Partial<ComponentNode>),
    ).toContain('unsupported')
  })

  it('accepts the rules that do exist', () => {
    expect(
      codes({
        schema: {
          type: 'string',
          validations: [{ key: 'required' }, { key: 'minLength', value: 2 }, { key: 'email' }],
        },
      } as unknown as Partial<ComponentNode>),
    ).toEqual([])
  })
})

// The gate refuses what is malformed (a shape no version of this library wrote), not what is
// merely unusual.
describe('validateDocument over the whole document', () => {
  const docWith = (patch: Record<string, unknown>): FormDocument => ({
    ...createDocument('Contact', 'doc'),
    ...patch,
  })

  const nodeWith = (patch: Record<string, unknown>): FormDocument =>
    docWith({
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [{ key: 'field', type: 'TextField', props: {}, ...patch }],
      },
    })

  const codes = (document: FormDocument): string[] => validateDocument(document).map((e) => e.code)

  describe('the document envelope', () => {
    it('rejects a version this library did not write', () => {
      expect(codes(docWith({ version: '2' }))).toContain('unsupported')
      expect(codes(docWith({ version: undefined }))).toContain('malformed')
    })

    it('rejects an id or a name that is not text', () => {
      expect(codes(docWith({ id: 7 }))).toContain('malformed')
      expect(codes(docWith({ name: null }))).toContain('malformed')
    })

    it('accepts an empty name, which is a form nobody has titled yet', () => {
      expect(codes(docWith({ name: '' }))).toEqual([])
    })

    it('rejects settings that are not an object or are not defined by version 1', () => {
      expect(codes(docWith({ settings: 'nope' }))).toContain('malformed')
      expect(codes(docWith({ settings: { errorType: 'Alert' } }))).toContain('unsupported')
    })

    it('accepts the reserved empty settings object', () => {
      expect(codes(docWith({ settings: {} }))).toEqual([])
    })

    it('LOC-LANG-23: accepts a language whose name is empty', () => {
      const languages = [{ code: 'en', name: '', bidi: 'ltr' }]
      expect(codes(docWith({ languages, defaultLanguage: 'en' }))).toEqual([])
    })

    it('LOC-LANG-23: rejects a language with no name, or with another writing direction', () => {
      const languages = [{ code: 'en', name: 'English', bidi: 'sideways' }]
      expect(codes(docWith({ languages, defaultLanguage: 'en' }))).toContain('unsupported')
      expect(
        codes(docWith({ languages: [{ code: 'en', bidi: 'ltr' }], defaultLanguage: 'en' })),
      ).toContain('malformed')
    })

    it.each([
      ['an empty code', { code: '' }, 'every language needs a code, as text.'],
      ['a dialect that is a number', { dialect: 7 }, 'language en has a dialect that is not text.'],
      ['a null dialect', { dialect: null }, 'language en has a dialect that is not text.'],
    ])('LOC-LANG-23: rejects a language with %s, which no reader would list', (_n, part, said) => {
      const language = { code: 'en', name: 'English', bidi: 'ltr', ...part }
      const document = docWith({ languages: [language], defaultLanguage: language.code })

      expect(languagesOf(document)).toEqual([])
      expect(validateDocument(document).map((error) => error.message)).toContain(said)
    })

    it('DOC-LOAD-06: reports what else is wrong with a language that has no code', () => {
      const languages = [{ code: '', dialect: 7, bidi: 'sideways' }]

      expect(validateDocument(docWith({ languages })).map((error) => error.message)).toEqual([
        'a language with no code has a dialect that is not text.',
        'every language needs a name.',
        'a language with no code is "sideways", and a language reads left to right or right to left.',
        'every language needs a code, as text.',
        'defaultLanguage en-US is not in languages.',
      ])
    })

    it('rejects an action that is not one', () => {
      expect(codes(docWith({ actions: { go: 'nope' } }))).toContain('malformed')
      expect(codes(docWith({ actions: { go: { name: 'go' } } }))).toContain('malformed')
    })

    it('accepts a well-formed action', () => {
      expect(
        codes(docWith({ actions: { go: { name: 'go', body: 'return 1', params: {} } } })),
      ).toEqual([])
    })
  })

  describe('a component property', () => {
    it('rejects props that are not an object', () => {
      expect(codes(nodeWith({ props: 'nope' }))).toContain('malformed')
      expect(codes(nodeWith({ props: [] }))).toContain('malformed')
    })

    it('rejects a binding whose payload does not match its kind', () => {
      expect(codes(nodeWith({ props: { label: { kind: 'i18n' } } }))).toContain('malformed')
      expect(codes(nodeWith({ props: { label: { kind: 'computed' } } }))).toContain('malformed')
      expect(codes(nodeWith({ props: { label: { kind: 'computed', expression: 7 } } }))).toContain(
        'malformed',
      )
      expect(codes(nodeWith({ props: { label: { kind: 'condition' } } }))).toContain('malformed')
    })

    it('accepts a static binding holding any JSON at all', () => {
      for (const value of ['x', 7, true, null, [1, 2], { a: { b: 'c' } }]) {
        expect(codes(nodeWith({ props: { label: { kind: 'static', value } } }))).toEqual([])
      }
    })

    it('rejects a static binding with no value field at all', () => {
      expect(codes(nodeWith({ props: { label: { kind: 'static' } } }))).toContain('malformed')
    })
  })

  describe('a condition', () => {
    const renderWhen = (condition: unknown): FormDocument =>
      nodeWith({ renderWhen: { kind: 'condition', condition } })

    it('accepts the operators it has', () => {
      expect(codes(renderWhen({ op: 'truthy', value: { kind: 'literal', value: 1 } }))).toEqual([])
      expect(
        codes(
          renderWhen({
            op: 'eq',
            left: { kind: 'ref', dataKey: 'a' },
            right: { kind: 'context', path: 'user.role' },
          }),
        ),
      ).toEqual([])
      expect(codes(renderWhen({ op: 'and', conditions: [] }))).toEqual([])
    })

    it('rejects an operator it does not have', () => {
      expect(codes(renderWhen({ op: 'equals', left: {}, right: {} }))).toContain('unsupported')
    })

    it('rejects an operand that is not one', () => {
      expect(codes(renderWhen({ op: 'truthy', value: { kind: 'field', dataKey: 'a' } }))).toContain(
        'unsupported',
      )
      expect(codes(renderWhen({ op: 'truthy', value: { kind: 'ref' } }))).toContain('malformed')
      expect(codes(renderWhen({ op: 'truthy', value: 'a' }))).toContain('malformed')
    })

    it('rejects a scope that is not a scope', () => {
      expect(
        codes(
          renderWhen({ op: 'truthy', value: { kind: 'ref', dataKey: 'a', scope: 'sideways' } }),
        ),
      ).toContain('unsupported')
    })

    it('rejects a membership test whose options are not a list', () => {
      expect(
        codes(renderWhen({ op: 'in', value: { kind: 'ref', dataKey: 'a' }, options: 'ab' })),
      ).toContain('malformed')
    })

    it('reaches a condition nested inside a group', () => {
      expect(
        codes(
          renderWhen({
            op: 'and',
            conditions: [{ op: 'not', condition: { op: 'equals', left: {}, right: {} } }],
          }),
        ),
      ).toContain('unsupported')
    })
  })

  describe('a field schema', () => {
    it('rejects a data type this library does not have', () => {
      expect(codes(nodeWith({ schema: { type: 'integer', validations: [] } }))).toContain(
        'unsupported',
      )
    })

    it('accepts every data type it does have', () => {
      for (const type of ['string', 'number', 'boolean', 'date', 'array', 'object', 'file']) {
        expect(codes(nodeWith({ schema: { type, validations: [] } })), type).toEqual([])
      }
    })

    it('rejects a rule whose parameter is the wrong kind of thing', () => {
      const rule = (r: unknown): FormDocument =>
        nodeWith({ schema: { type: 'string', validations: [r] } })

      expect(codes(rule({ key: 'minLength' }))).toContain('malformed')
      expect(codes(rule({ key: 'minLength', value: '3' }))).toContain('malformed')
      expect(codes(rule({ key: 'pattern', value: 3 }))).toContain('malformed')
      expect(codes(rule({ key: 'custom' }))).toContain('malformed')
      expect(codes(rule({ key: 'required', message: 7 }))).toContain('malformed')
    })

    it('accepts the rules as they are actually written', () => {
      expect(
        codes(
          nodeWith({
            schema: {
              type: 'string',
              autoValidate: true,
              validations: [
                { key: 'required', message: 'Needed.' },
                { key: 'minLength', value: 3 },
                { key: 'pattern', value: '^a' },
                { key: 'custom', expression: 'value.length > 0' },
              ],
            },
          }),
        ),
      ).toEqual([])
    })

    it('rejects an autoValidate that is not a yes or a no', () => {
      expect(
        codes(nodeWith({ schema: { type: 'string', validations: [], autoValidate: 'yes' } })),
      ).toContain('malformed')
    })
  })

  describe('per-component CSS', () => {
    it('rejects css that is not an object of text', () => {
      expect(codes(nodeWith({ css: 'color: red' }))).toContain('malformed')
      expect(codes(nodeWith({ css: { any: 7 } }))).toContain('malformed')
    })

    it('rejects a device this library does not have', () => {
      expect(codes(nodeWith({ css: { widescreen: 'color: red' } }))).toContain('unsupported')
    })

    it('accepts the devices it does have', () => {
      expect(
        codes(nodeWith({ css: { any: 'color: red', mobile: '', tablet: 'x', desktop: 'y' } })),
      ).toEqual([])
    })

    it('does not refuse CSS that `safeDeclarations` will drop', () => {
      expect(codes(nodeWith({ css: { any: 'color: red}html{display:none}' } }))).toEqual([])
    })
  })

  describe('events', () => {
    it('rejects an action reference whose type is neither kind', () => {
      expect(codes(nodeWith({ events: { onChange: [{ name: 'go', type: 'magic' }] } }))).toContain(
        'unsupported',
      )
    })

    it('rejects an event this library does not raise', () => {
      expect(
        codes(nodeWith({ events: { onTelepathy: [{ name: 'go', type: 'builtin' }] } })),
      ).toContain('unsupported')
    })

    it('accepts a known builtin reference', () => {
      expect(
        codes(nodeWith({ events: { onChange: [{ name: 'announce', type: 'builtin' }] } })),
      ).toEqual([])
    })

    it('rejects an unknown builtin reference', () => {
      expect(
        codes(nodeWith({ events: { onChange: [{ name: 'submit', type: 'builtin' }] } })),
      ).toContain('unsupported')
    })
  })
})

describe('the tree and keys that repeat or are quoted', () => {
  const node = (key: string, children?: ComponentNode[]): ComponentNode => ({
    key,
    type: 'Field',
    props: {},
    ...(children ? { children } : {}),
  })

  const twice = (): ComponentNode => ({
    key: 'root',
    type: 'Screen',
    props: {},
    children: [node('same'), node('other'), node('same')],
  })

  it('updates the first match only, like every read path', () => {
    const next = updateNode(twice(), 'same', (n) => ({ ...n, type: 'Changed' }))
    const kinds = (next.children ?? []).map((c) => c.type)

    expect(kinds).toEqual(['Changed', 'Field', 'Field'])
  })

  it('stops at the first match even when that update changes nothing', () => {
    const before = twice()
    const seen: ComponentNode[] = []
    const next = updateNode(before, 'same', (n) => {
      seen.push(n)
      return n
    })

    expect(seen, 'the update ran on more than the first match').toHaveLength(1)
    expect(next, 'a no-op update rebuilt the tree').toBe(before)
  })

  it('removes the first match only', () => {
    const next = removeNode(twice(), 'same')

    expect((next.children ?? []).map((c) => c.key)).toEqual(['other', 'same'])
  })

  it('inserts into the first match only', () => {
    const holder: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [node('box', []), node('box', [])],
    }

    const next = insertNode(holder, 'box', node('added'))

    expect((next.children ?? []).map((c) => c.children?.length ?? 0)).toEqual([1, 0])
  })

  it('still edits a unique key wherever it is', () => {
    const deep: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [node('a'), node('wrapper', [node('target')])],
    }

    const next = updateNode(deep, 'target', (n) => ({ ...n, type: 'Changed' }))
    expect(next.children?.[1]?.children?.[0]?.type).toBe('Changed')
  })

  it('re-points a duplicated node at its own key', () => {
    const stepped: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'step1',
          type: 'Step',
          props: {},
          children: [],
          renderWhen: {
            kind: 'condition',
            condition: {
              op: 'eq',
              left: { kind: 'context', path: 'step' },
              right: { kind: 'literal', value: 'step1' },
            },
          },
        },
      ],
    }

    const copy = duplicateNode(stepped, 'step1')
    expect(copy?.key).toBe('step2')

    const visibility = copy?.renderWhen
    const right =
      visibility?.kind === 'condition' && 'right' in visibility.condition
        ? visibility.condition.right
        : undefined
    expect(right).toEqual({ kind: 'literal', value: copy?.key })
  })

  it('leaves a condition that names something else alone', () => {
    const guarded: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'spouse',
          type: 'Field',
          props: {},
          renderWhen: {
            kind: 'condition',
            condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'married' } },
          },
        },
      ],
    }

    const copy = duplicateNode(guarded, 'spouse')
    expect(copy?.renderWhen).toEqual(guarded.children?.[0]?.renderWhen)
  })
})

describe('validateDocument and inherited properties', () => {
  it('reports an action reference naming something only Object has', () => {
    const document = {
      ...createDocument('Contact', 'doc'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [
          {
            key: 'field',
            type: 'TextField',
            props: {},
            events: { onChange: [{ name: 'toString', type: 'code' }] },
          },
        ],
      },
    } as unknown as FormDocument

    expect(validateDocument(document).map((e) => e.code)).toContain('unknown-action')
  })

  it('reads an empty dialect the way languageTag does', () => {
    const document = {
      ...createDocument('Contact', 'doc'),
      languages: [{ code: 'en', dialect: '', name: 'English', bidi: 'ltr' }],
      defaultLanguage: 'en',
    } as unknown as FormDocument

    expect(validateDocument(document)).toEqual([])
  })
})

describe('validateDocument and an unusable context path', () => {
  const reading = (path: unknown): FormDocument =>
    ({
      ...createDocument('Contact', 'doc'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [
          {
            key: 'secret',
            type: 'TextField',
            props: {},
            renderWhen: {
              kind: 'condition',
              condition: { op: 'truthy', value: { kind: 'context', path } },
            },
          },
        ],
      },
    }) as unknown as FormDocument

  it('refuses an empty path', () => {
    expect(validateDocument(reading('')).map((e) => e.code)).toContain('malformed')
  })

  it('names the component, because an empty path names nothing', () => {
    expect(
      validateDocument(reading(''))
        .map((e) => e.message)
        .join(' '),
    ).toContain('secret')
  })

  it('accepts a path the host may or may not supply', () => {
    expect(validateDocument(reading('user.role'))).toEqual([])
  })
})

describe('validateDocument and a document nested too deep', () => {
  const deep = (n: number): FormDocument => {
    let node: ComponentNode = { key: 'leaf', type: 'TextField', props: {} }
    for (let i = 0; i < n; i += 1) {
      node = { key: 'wrap' + String(i), type: 'Screen', props: {}, children: [node] }
    }
    return { ...createDocument('Deep', 'deep'), root: node }
  }

  it('reports rather than throwing', () => {
    expect(() => validateDocument(deep(20_000))).not.toThrow()
  })

  it('says what it refused', () => {
    expect(validateDocument(deep(20_000)).map((e) => e.code)).toContain('malformed')
  })

  it('DOC-LOAD-19: loads a document nested 16 deep, and refuses one nested 17 deep', () => {
    expect(loadDocument(deep(16)).ok).toBe(true)
    expect(loadDocument(deep(17))).toMatchObject({
      ok: false,
      errors: [{ code: 'malformed', message: expect.stringContaining('nested deeper') as string }],
    })
  })
})

describe('toJsonSchema and a shared data key', () => {
  const shared = (): FormDocument =>
    ({
      ...createDocument('Contact', 'doc'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [
          {
            key: 'personal',
            dataKey: 'email',
            type: 'TextField',
            props: {},
            schema: { type: 'string', validations: [{ key: 'email' }] },
          },
          {
            key: 'work',
            dataKey: 'email',
            type: 'TextField',
            props: {},
            schema: { type: 'string', validations: [{ key: 'minLength', value: 5 }] },
          },
        ],
      },
    }) as unknown as FormDocument

  it('reports the component whose schema the collapse discards', () => {
    expect(toJsonSchema(shared()).properties['email']?.anyOf?.at(-1)?.minLength).toBe(5)
    expect(unexportableRules(shared()).map((entry) => entry.key)).toEqual(['personal'])
  })
})

describe('a field whose schema has no validations', () => {
  const document_ = (): FormDocument =>
    JSON.parse(
      JSON.stringify({
        ...createDocument('No rules', 'no-rules'),
        root: {
          key: 'root',
          type: 'Screen',
          props: {},
          children: [{ key: 'email', type: 'TextField', props: {}, schema: { type: 'string' } }],
        },
      }),
    ) as FormDocument

  it('is a document the gate accepts', () => {
    expect(validateDocument(document_())).toEqual([])
  })

  it('can be duplicated', () => {
    const root = document_().root
    expect(() => duplicateNode(root, 'email')).not.toThrow()
    expect(duplicateNode(root, 'email')?.key).toBe('email2')
  })

  it('can be validated', () => {
    const root = document_().root
    expect(() => validateForm(root, {})).not.toThrow()
    expect(validateForm(root, {})).toEqual({})
  })

  it('can be exported as JSON Schema', () => {
    const document = document_()
    expect(() => toJsonSchema(document)).not.toThrow()
    expect(toJsonSchema(document).properties).toHaveProperty('email')
  })

  it('is still read as having no rules when the field holds something that is not a list', () => {
    // A string `validations` would pass `?? []`, so readers check `Array.isArray`.
    const document = JSON.parse(
      JSON.stringify({
        ...createDocument('Not a list', 'not-a-list'),
        root: {
          key: 'root',
          type: 'Screen',
          props: {},
          children: [
            {
              key: 'email',
              type: 'TextField',
              props: {},
              schema: { type: 'string', validations: 'required' },
            },
          ],
        },
      }),
    ) as FormDocument

    expect(() => validateForm(document.root, {})).not.toThrow()
    expect(() => toJsonSchema(document)).not.toThrow()
    expect(() => duplicateNode(document.root, 'email')).not.toThrow()
  })
})

describe('naming a copy of a copy', () => {
  const withKeys = (...keys: string[]): ComponentNode =>
    container(
      'root',
      keys.map((key) => leaf(key)),
    )

  it('never names a copy below its source', () => {
    expect(duplicateNode(withKeys('website2'), 'website2')?.key).toBe('website3')
    expect(duplicateNode(withKeys('step1'), 'step1')?.key).toBe('step2')
  })

  it('skips the numbers already taken', () => {
    expect(duplicateNode(withKeys('website2', 'website3'), 'website2')?.key).toBe('website4')
  })

  it('still numbers a copy of an unnumbered key from two', () => {
    expect(duplicateNode(withKeys('website'), 'website')?.key).toBe('website2')
    expect(duplicateNode(withKeys('website', 'website2'), 'website')?.key).toBe('website3')
  })
})

describe('validateDocument and a node with no usable key', () => {
  const broken = (key: unknown): FormDocument => ({
    ...createDocument('Broken', 'broken'),
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [{ key, type: 'Field', props: { label: { kind: 'conditon' } } } as never],
    },
  })

  it.each([
    ['an empty key', ''],
    ['a key that is not text', 42],
  ])('reports the misspelled binding as well as %s', (_what, key) => {
    const codes = validateDocument(broken(key)).map((problem) => problem.code)

    expect(codes.length).toBeGreaterThan(1)
    expect(codes).toContain('unsupported')
  })

  it('still reports nothing for a node that is fine', () => {
    const fine: FormDocument = {
      ...createDocument('Fine', 'fine'),
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [{ key: 'email', type: 'Field', props: { label: prop('Email') } }],
      },
    }

    expect(validateDocument(fine)).toEqual([])
  })
})

describe('flatten', () => {
  it('reports every node with its parent, index and depth, in document order', () => {
    expect(flatten(fixture())).toEqual([
      { node: expect.objectContaining({ key: 'root' }), parentKey: undefined, index: 0, depth: 0 },
      { node: expect.objectContaining({ key: 'stack' }), parentKey: 'root', index: 0, depth: 1 },
      { node: expect.objectContaining({ key: 'a' }), parentKey: 'stack', index: 0, depth: 2 },
      { node: expect.objectContaining({ key: 'b' }), parentKey: 'stack', index: 1, depth: 2 },
      { node: expect.objectContaining({ key: 'c' }), parentKey: 'root', index: 1, depth: 1 },
    ])
  })

  it('gives the nodes themselves, not copies of them', () => {
    const tree = fixture()
    expect(flatten(tree)[0]?.node).toBe(tree)
  })
})

describe('walk', () => {
  it('visits parents before children, with the parent it came from', () => {
    const seen: string[] = []
    walk(fixture(), (node, parent) => seen.push(node.key + '<' + (parent?.key ?? '-')))

    expect(seen).toEqual(['root<-', 'stack<root', 'a<stack', 'b<stack', 'c<root'])
  })

  it('passes over an array where a component belongs, and what it holds', () => {
    const root = {
      ...container('root', []),
      children: [[leaf('nested')], leaf('a')],
    } as unknown as ComponentNode
    const seen: unknown[] = []
    walk(root, (node) => seen.push(node))

    expect(seen).toEqual([root, leaf('a')])
    expect(collectKeys(root)).toEqual(['root', 'a'])
  })

  it('visits a leaf it is handed directly', () => {
    const seen: string[] = []
    walk(leaf('only'), (node) => seen.push(node.key))

    expect(seen).toEqual(['only'])
  })
})

describe('tree edits at the depth bound', () => {
  /** `from` is the outermost key's number, so the node keyed `n7` of `chain('n', 0, 9)` is at depth 7. */
  const chain = (prefix: string, from: number, to: number): ComponentNode => {
    let node = container(prefix + String(to), [])
    for (let i = to - 1; i >= from; i -= 1) node = container(prefix + String(i), [node])
    return node
  }
  const n = (depth: number): string => 'n' + String(depth)

  it('BUILD-TREE-16: inserts at the deepest level a walker reads, and refuses the one below it', () => {
    const root = chain('n', 0, MAX_TREE_DEPTH)

    const deepest = insertNode(root, n(MAX_TREE_DEPTH - 1), leaf('z'))
    expect(findParent(deepest, 'z')?.key).toBe(n(MAX_TREE_DEPTH - 1))
    expect(insertNode(root, n(MAX_TREE_DEPTH), leaf('z'))).toBe(root)
  })

  it('measures an inserted subtree by its deepest branch', () => {
    const root = chain('n', 0, MAX_TREE_DEPTH - 3)
    const branches = (deepest: number): ComponentNode =>
      container('z', [leaf('short'), chain('b', 1, deepest)])

    expect(findNode(insertNode(root, n(MAX_TREE_DEPTH - 3), branches(2)), 'b2')?.key).toBe('b2')
    expect(insertNode(root, n(MAX_TREE_DEPTH - 3), branches(3))).toBe(root)
  })

  it('leaves alone a node too deep to look up', () => {
    const root = chain('n', 0, MAX_TREE_DEPTH + 1)
    expect(findNode(root, n(MAX_TREE_DEPTH + 1))).toBeUndefined()
    expect(findParent(root, n(MAX_TREE_DEPTH + 1))).toBeUndefined()
    expect(findParent(root, n(MAX_TREE_DEPTH))?.key).toBe(n(MAX_TREE_DEPTH - 1))

    expect(removeNode(root, n(MAX_TREE_DEPTH + 1))).toBe(root)
    expect(updateNode(root, n(MAX_TREE_DEPTH + 1), (node) => ({ ...node, type: 'X' }))).toBe(root)
    expect(findNode(removeNode(root, n(MAX_TREE_DEPTH)), n(MAX_TREE_DEPTH))).toBeUndefined()
  })

  it('updates the node a lookup finds when a deeper one, out of reach, holds its key', () => {
    const buried = insertNode(chain('n', 0, 10), 'n10', leaf('spare'))
    const root = container('top', [
      updateNode(buried, 'spare', () => chain('m', 11, MAX_TREE_DEPTH + 1)),
      leaf('m' + String(MAX_TREE_DEPTH)),
    ])

    // The control: the document holds the key twice.
    expect(JSON.stringify(root).split('"m' + String(MAX_TREE_DEPTH) + '"')).toHaveLength(3)

    const next = updateNode(root, 'm' + String(MAX_TREE_DEPTH), (node) => ({ ...node, type: 'X' }))

    expect(findNode(root, 'm' + String(MAX_TREE_DEPTH))).toBe(root.children?.[1])
    expect(next.children?.[1]?.type).toBe('X')
  })

  it('BUILD-TREE-16: moves a subtree as deep as a document may nest, and keeps it when the move goes deeper', () => {
    const last = MAX_TREE_DEPTH - 10
    const root = container('top', [chain('n', 1, 10), chain('m', 0, last)])

    const moved = moveNode(root, 'm0', 'n9')
    expect(pathTo(moved, 'm' + String(last))).toHaveLength(MAX_TREE_DEPTH + 1)
    expect(validateDocument({ ...createDocument('Deep', 'deep'), root: moved })).toEqual([])

    expect(moveNode(root, 'm0', 'n10')).toBe(root)
  })

  it('BUILD-SEL-20: mints no key that a node past the bound already holds', () => {
    const deep = chain('n', 1, MAX_TREE_DEPTH)
    const holding = updateNode(deep, n(MAX_TREE_DEPTH), (node) => ({
      ...node,
      children: [leaf('a2'), leaf('textField')],
    }))
    const root = container('top', [leaf('a'), holding])
    expect(findNode(root, 'a2')).toBeUndefined()

    expect(duplicateNode(root, 'a')?.key).toBe('a3')
    expect(generateKey(root, 'TextField')).toBe('textField2')
  })

  it('mints a key for a tree that contains itself', () => {
    const root = container('top', [leaf('a')])
    root.children?.push(root)

    expect(duplicateNode(root, 'a')?.key).toBe('a2')
  })

  it('BUILD-TREE-16: duplicates down to the bound and refuses a subtree that goes past it', () => {
    const atBound = chain('n', 0, MAX_TREE_DEPTH)
    const copy = duplicateNode(atBound, 'n1')
    expect(copy && flatten(copy)).toHaveLength(MAX_TREE_DEPTH)

    expect(duplicateNode(chain('n', 0, MAX_TREE_DEPTH + 1), 'n1')).toBeUndefined()
    expect(duplicateNode(chain('n', 0, 20_000), 'n1')).toBeUndefined()
  })
})

describe('the lookup and mutation family on a document nothing gated', () => {
  const broken = (children: unknown): ComponentNode =>
    ({ key: 'root', type: 'Screen', props: {}, children }) as unknown as ComponentNode

  const SHAPES: [string, unknown][] = [
    ['an object map', { '0': { key: 'a', type: 'Field', props: {} } }],
    ['a number', 5],
    ['a string', 'ab'],
    ['a list holding null', [null]],
    ['a list holding a number', [7]],
  ]

  const CALLS: [string, (root: ComponentNode) => unknown][] = [
    ['flatten', (root) => flatten(root)],
    ['findNode', (root) => findNode(root, 'x')],
    ['findParent', (root) => findParent(root, 'x')],
    ['pathTo', (root) => pathTo(root, 'x')],
    ['updateNode', (root) => updateNode(root, 'x', (n) => n)],
    ['removeNode', (root) => removeNode(root, 'x')],
    ['duplicateNode', (root) => duplicateNode(root, 'root')],
  ]

  it.each(
    CALLS.flatMap(([name, call]) =>
      SHAPES.map((shape) => [name, shape[0], call, shape[1]] as const),
    ),
  )('%s survives children that are %s', (_name, _shape, call, children) => {
    expect(() => call(broken(children))).not.toThrow()
  })

  it('and none of them is bounded only by the stack', () => {
    let deep: ComponentNode = { key: 'leaf', type: 'Field', props: {} }
    for (let i = 0; i < 50_000; i += 1) {
      deep = { key: 'box' + String(i), type: 'Screen', props: {}, children: [deep] }
    }

    for (const [name, call] of CALLS) {
      expect(() => call(deep), name + ' overflowed').not.toThrow()
    }
  })

  it('duplicates a malformed children value without changing its shape', () => {
    for (const children of [{}, 'ab', 5]) {
      const source = { key: 'odd', type: 'Field', props: {}, children } as unknown as ComponentNode
      const root: ComponentNode = {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [source],
      }

      const copy = duplicateNode(root, 'odd')

      expect(copy?.children, JSON.stringify(children)).toEqual(children)
    }
  })

  it('trims a copied key that would exceed the length bound', () => {
    const long = 'a'.repeat(MAX_KEY_LENGTH)
    const root: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [{ key: long, type: 'Field', props: {} }],
    }

    const copy = duplicateNode(root, long)
    if (!copy) throw new Error('nothing was duplicated')

    expect(copy.key.length).toBeLessThanOrEqual(MAX_KEY_LENGTH)
    expect(copy.key, 'the copy kept its source key').not.toBe(long)
    expect(keyProblem(copy.key), 'the copy is a key the gate refuses').toBeUndefined()
  })

  it('keeps trimming until it finds a free one', () => {
    const long = 'b'.repeat(MAX_KEY_LENGTH)
    let root: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [{ key: long, type: 'Field', props: {} }],
    }

    const keys = new Set<string>([long])
    for (let i = 0; i < 3; i += 1) {
      const copy = duplicateNode(root, long)
      if (!copy) throw new Error('nothing was duplicated')
      expect(copy.key.length).toBeLessThanOrEqual(MAX_KEY_LENGTH)
      expect(keys.has(copy.key), 'minted a key already taken: ' + copy.key).toBe(false)
      keys.add(copy.key)
      root = { ...root, children: [...(root.children ?? []), copy] }
    }

    expect(keys.size).toBe(4)
  })

  it('still copies a real list of children', () => {
    const root: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'box',
          type: 'Stack',
          props: {},
          children: [{ key: 'in', type: 'Field', props: {} }],
        },
      ],
    }

    const copy = duplicateNode(root, 'box')

    expect(copy?.children).toHaveLength(1)
    expect(copy?.children?.[0]?.key, 'the copy shares its source key').not.toBe('in')
  })

  it('still walks a document that is fine', () => {
    const root: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [{ key: 'x', type: 'Field', props: {} }],
    }

    expect(flatten(root).map((row) => row.node.key)).toEqual(['root', 'x'])
    expect(findNode(root, 'x')?.key).toBe('x')
    expect(findParent(root, 'x')?.key).toBe('root')
    expect(pathTo(root, 'x')).toEqual(['root', 'x'])
    expect(removeNode(root, 'x').children).toEqual([])
  })
})

describe('the gate branches nothing ever drove', () => {
  // Asserted on the message: any other problem in the fixture would also satisfy `malformed`.
  const documentWith = (root: unknown): FormDocument =>
    ({ ...createDocument('Gate', 'gate'), root }) as unknown as FormDocument

  const node = (extra: Record<string, unknown>): unknown => ({
    key: 'root',
    type: 'Screen',
    props: {},
    ...extra,
  })

  const CASES: [string, unknown, RegExp][] = [
    ['children that are not an array', node({ children: 5 }), /children must be an array/],
    ['a schema that is not an object', node({ schema: 'string' }), /schema must be an object/],
    [
      'validations that are not an array',
      node({ schema: { type: 'string', validations: 'required' } }),
      /validations must be an array/,
    ],
    [
      'a validations entry that is not a rule',
      node({ schema: { type: 'string', validations: [null] } }),
      /validations holds an entry that is not a rule/,
    ],
  ]

  it.each(CASES)('reports %s', (_what, root, says) => {
    const messages = validateDocument(documentWith(root)).map((error) => error.message)

    expect(messages.join(' | ')).toMatch(says)
  })

  it('reports params that are not an object on an action', () => {
    const document = {
      ...createDocument('Gate', 'gate'),
      actions: { save: { kind: 'submit', params: 5 } },
    } as unknown as FormDocument

    expect(
      validateDocument(document)
        .map((error) => error.message)
        .join(' | '),
    ).toMatch(/has params that are not an object/)
  })

  it('says nothing about a document that is fine', () => {
    expect(validateDocument(documentWith(node({ children: [] })))).toEqual([])
  })
})

describe('invariant 4 on the operations that had no assertion for it', () => {
  const tree = (): ComponentNode => ({
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      { key: 'box', type: 'Screen', props: {}, children: [{ key: 'x', type: 'Field', props: {} }] },
      { key: 'y', type: 'Field', props: {} },
    ],
  })

  it('moveNode leaves its input alone on a move that succeeds', () => {
    const before = tree()
    const snapshot = JSON.stringify(before)

    const after = moveNode(before, 'y', 'box')

    expect(after, 'the move was refused, so this proves nothing').not.toBe(before)
    expect(JSON.stringify(before)).toBe(snapshot)
  })

  it('duplicateNode does not alias the records it copies', () => {
    const source: ComponentNode = {
      key: 'rich',
      type: 'Field',
      props: {},
      css: { any: 'color:red' },
      events: { onChange: [{ name: 'save', type: 'code' }] },
      schema: { type: 'string', validations: [{ key: 'required' }] },
    }
    const root: ComponentNode = { key: 'root', type: 'Screen', props: {}, children: [source] }

    const copy = duplicateNode(root, 'rich')
    if (!copy) throw new Error('nothing was duplicated')
    expect(copy.key, 'the copy kept its source key').not.toBe('rich')

    const events = copy.events?.onChange
    const validations = copy.schema?.validations
    const css = copy.css

    expect(events, 'events were not copied at all').toBeDefined()
    expect(validations, 'the schema was not copied at all').toBeDefined()
    expect(css, 'css was not copied at all').toBeDefined()
    expect(events).toEqual([{ name: 'save', type: 'code' }])
    expect(validations).toEqual([{ key: 'required' }])
    expect(css?.['any']).toBe('color:red')

    // No optional chaining: it would swallow a missing record.
    ;(events as { name: string; type: string }[]).push({ name: 'other', type: 'code' })
    ;(validations as { key: string }[]).push({ key: 'email' })
    ;(css as Record<string, string>)['any'] = 'color:blue'

    expect(source.events?.onChange).toEqual([{ name: 'save', type: 'code' }])
    expect(source.schema?.validations).toEqual([{ key: 'required' }])
    expect(source.css?.['any']).toBe('color:red')
  })
})

describe('renaming a component, or the answer it writes', () => {
  const reads = (dataKey: string, scope: 'form' | 'row' = 'form'): PropValue => ({
    kind: 'condition',
    condition: { op: 'notEmpty', value: { kind: 'ref', dataKey, scope } },
  })
  const field = (key: string, more: Partial<ComponentNode> = {}): ComponentNode => ({
    ...leaf(key),
    schema: { type: 'string', validations: [] },
    ...more,
  })
  const repeater = (key: string, children: ComponentNode[]): ComponentNode => ({
    ...container(key, children),
    schema: { type: 'array', validations: [] },
  })
  /** Reads the answer in every place a reference can sit. */
  const reader = (key: string, dataKey: string, scope: 'form' | 'row' = 'form'): ComponentNode =>
    field(key, {
      props: { label: { kind: 'static', value: dataKey }, disabled: reads(dataKey, scope) },
      renderWhen: reads(dataKey, scope),
      schema: {
        type: 'string',
        validations: [
          { key: 'required', when: reads(dataKey, scope) },
          { key: 'matches', field: dataKey, scope },
          { key: 'after', field: dataKey, scope },
        ],
      },
    })
  const rooted = (result: RenameNodeResult): ComponentNode => {
    if (!result.ok) throw new Error(result.reason)
    return result.root
  }

  const OPERATIONS = [
    { name: 'renameNode', run: renameNode, renamed: 'contact' },
    { name: 'setNodeDataKey', run: setNodeDataKey, renamed: 'email' },
  ]

  for (const { name, run, renamed } of OPERATIONS) {
    describe(`${name} and the answer it renames`, () => {
      it('moves every reference to the answer, in the form and inside a repeater', () => {
        const root = rooted(
          run(
            container('root', [
              field('email'),
              reader('note', 'email'),
              repeater('people', [reader('inRow', 'email')]),
            ]),
            'email',
            'contact',
          ),
        )

        expect(findNode(root, 'note')).toEqual({
          ...reader('note', 'contact'),
          props: { label: { kind: 'static', value: 'email' }, disabled: reads('contact') },
        })
        expect(findNode(root, 'inRow')?.renderWhen).toEqual(reads('contact'))
        const writer = findNode(root, renamed)
        expect(writer && dataKeyOf(writer)).toBe('contact')
      })

      it('moves row references only in the repeater that holds the answer', () => {
        const before = container('root', [
          repeater('people', [
            field('email'),
            reader('ownRow', 'email', 'row'),
            reader('ownForm', 'email'),
          ]),
          repeater('pets', [
            field('petEmail', { dataKey: 'email' }),
            reader('other', 'email', 'row'),
          ]),
        ])
        const root = rooted(run(before, 'email', 'contact'))

        expect(findNode(root, 'ownRow')?.renderWhen).toEqual(reads('contact', 'row'))
        expect(findNode(root, 'ownForm')?.renderWhen).toEqual(reads('email'))
        expect(root.children?.[1]).toBe(before.children?.[1])
      })

      it('leaves the rows of a repeater inside the one that holds the answer alone', () => {
        const inner = repeater('pets', [reader('innerRow', 'email', 'row')])
        const before = container('root', [
          repeater('people', [field('email'), reader('outerRow', 'email', 'row'), inner]),
        ])
        const root = rooted(run(before, 'email', 'contact'))

        expect(findNode(root, 'outerRow')?.renderWhen).toEqual(reads('contact', 'row'))
        expect(findNode(root, 'pets')).toBe(inner)
      })

      it('leaves references alone while another component in the scope writes the old name', () => {
        const before = container('root', [
          field('email'),
          field('emailAgain', { dataKey: 'email' }),
          reader('note', 'email'),
        ])
        const root = rooted(run(before, 'email', 'contact'))

        expect(findNode(root, 'note')).toBe(findNode(before, 'note'))
        const writer = findNode(root, renamed)
        expect(writer && dataKeyOf(writer)).toBe('contact')
      })

      it('moves them when the other writer of that name is in another scope', () => {
        const root = rooted(
          run(
            container('root', [
              field('email'),
              repeater('people', [field('rowEmail', { dataKey: 'email' })]),
              reader('note', 'email'),
            ]),
            'email',
            'contact',
          ),
        )
        expect(findNode(root, 'note')?.renderWhen).toEqual(reads('contact'))
      })

      it('keeps every component it had nothing to change in as the same object', () => {
        const before = container('root', [
          container('stack', [field('email'), field('phone')]),
          container('aside', [reader('other', 'phone')]),
        ])
        const root = rooted(run(before, 'email', 'contact'))

        expect(findNode(root, 'phone')).toBe(findNode(before, 'phone'))
        expect(root.children?.[1]).toBe(before.children?.[1])
      })

      it('keeps a rule that is not an object, and reads a node with no props', () => {
        const rules = [null, { key: 'matches', field: 'email' }] as unknown as ValidationRule[]
        const { props: _none, ...bare } = field('bare', { renderWhen: reads('email') })
        const root = rooted(
          run(
            container('root', [
              field('email'),
              field('note', { schema: { type: 'string', validations: rules } }),
              bare as ComponentNode,
              null as unknown as ComponentNode,
            ]),
            'email',
            'contact',
          ),
        )

        expect(findNode(root, 'note')?.schema?.validations).toEqual([
          null,
          { key: 'matches', field: 'contact' },
        ])
        expect(findNode(root, 'bare')).toEqual({ ...bare, renderWhen: reads('contact') })
      })

      it('refuses a name the key grammar does not allow, and a component that is not there', () => {
        const before = container('root', [field('email')])
        expect(run(before, 'email', 'first-name')).toEqual({
          ok: false,
          reason: keyProblem('first-name'),
        })
        expect(run(before, 'gone', 'contact')).toEqual({
          ok: false,
          reason: 'There is no component keyed gone any more.',
        })
      })

      it('returns the same tree for the name it already has', () => {
        const before = container('root', [field('email'), reader('note', 'email')])
        expect(run(before, 'email', 'email')).toEqual({ ok: true, root: before })
        expect(rooted(run(before, 'email', 'email'))).toBe(before)
      })
    })
  }

  it('renameNode refuses a key another component holds', () => {
    expect(renameNode(container('root', [field('a'), field('b')]), 'a', 'b')).toEqual({
      ok: false,
      reason: 'b is already used by another component.',
    })
  })

  it('renameNode leaves an answer with a name of its own, and what reads it, alone', () => {
    const before = container('root', [
      field('email', { dataKey: 'contact' }),
      reader('note', 'contact'),
    ])
    const root = rooted(renameNode(before, 'email', 'address'))

    expect(findNode(root, 'address')?.dataKey).toBe('contact')
    expect(findNode(root, 'note')).toBe(findNode(before, 'note'))
  })

  it('renameNode moves no reference for a component that writes no answer', () => {
    const before = container('root', [container('email', []), reader('note', 'email')])
    const root = rooted(renameNode(before, 'email', 'contact'))
    expect(findNode(root, 'note')).toBe(findNode(before, 'note'))
  })

  it('renameNode re-points a step’s own condition at its new key', () => {
    const onStep = (value: string): PropValue => ({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value },
      },
    })
    const step = { ...container('one', []), renderWhen: onStep('one') }
    const root = rooted(renameNode(container('root', [step]), 'one', 'details'))
    expect(findNode(root, 'details')?.renderWhen).toEqual(onStep('details'))
  })

  it('setNodeDataKey removes the name when it is set back to the key, and references follow', () => {
    const before = container('root', [
      field('email', { dataKey: 'contact' }),
      reader('note', 'contact'),
    ])
    const root = rooted(setNodeDataKey(before, 'email', 'email'))

    expect(findNode(root, 'email')).toEqual(field('email'))
    expect(findNode(root, 'note')?.renderWhen).toEqual(reads('email'))
  })

  it('setNodeDataKey accepts a name another component already writes', () => {
    const root = rooted(
      setNodeDataKey(
        container('root', [field('email'), field('phone'), reader('note', 'email')]),
        'email',
        'phone',
      ),
    )
    expect(findNode(root, 'note')?.renderWhen).toEqual(reads('phone'))
  })
})

describe('pruneActionRefs', () => {
  const kept: CodeAction = { name: 'kept', body: '', params: {} }
  const code = (name: string): ActionRef => ({ type: 'code', name })
  const builtin: ActionRef = { type: 'builtin', name: 'clearValue' }

  it('removes references to actions that are gone, and an event left with none', () => {
    const root = pruneActionRefs(
      container('root', [
        { ...leaf('a'), events: { onClick: [code('gone'), code('kept'), builtin] } },
        { ...leaf('b'), events: { onClick: [code('gone')], onChange: [builtin] } },
        { ...leaf('c'), events: { onClick: [code('gone')] } },
      ]),
      { kept },
    )

    expect(findNode(root, 'a')?.events).toEqual({ onClick: [code('kept'), builtin] })
    expect(findNode(root, 'b')?.events).toEqual({ onChange: [builtin] })
    expect(findNode(root, 'c')).toEqual(leaf('c'))
  })

  it('keeps every component that held no such reference as the same object', () => {
    const before = container('root', [
      container('left', [{ ...leaf('a'), events: { onClick: [code('gone')] } }, leaf('b')]),
      container('right', [{ ...leaf('c'), events: { onClick: [code('kept')] } }]),
    ])
    const after = pruneActionRefs(before, { kept })

    expect(findNode(after, 'a')?.events).toBeUndefined()
    expect(findNode(after, 'b')).toBe(findNode(before, 'b'))
    expect(after.children?.[1]).toBe(before.children?.[1])
    expect(pruneActionRefs(after, { kept })).toBe(after)
  })

  it('leaves an event that is not a list, and an entry that is not a reference, as they are', () => {
    const events = { onClick: 'broken', onChange: [null, code('gone')] }
    const root = pruneActionRefs(
      container('root', [{ ...leaf('a'), events } as unknown as ComponentNode]),
      {},
    )
    expect(findNode(root, 'a')?.events).toEqual({ onClick: 'broken', onChange: [null] })
  })
})
