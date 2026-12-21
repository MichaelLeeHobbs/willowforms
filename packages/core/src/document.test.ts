import { describe, expect, it } from 'vitest'

import { runActions } from './actions.js'
import { loadDocument } from './document.js'
import { createDocument, prop } from './factory.js'
import { duplicateNode, insertNode } from './tree.js'

describe('loadDocument', () => {
  it('loads a current valid document without mutating it', () => {
    const input = createDocument('Contact', 'contact')
    const before = JSON.stringify(input)

    const result = loadDocument(input)

    expect(result).toEqual({ ok: true, document: input })
    expect(JSON.stringify(input)).toBe(before)
  })

  it('normalizes compatibility defaults accepted by version 1', () => {
    const input = createDocument('Contact', 'contact') as unknown as Record<string, unknown>
    delete input['actions']
    delete input['settings']

    const result = loadDocument(input)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.document.actions).toEqual({})
    expect(result.document.settings).toEqual({})
    expect(input).not.toHaveProperty('actions')
    expect(input).not.toHaveProperty('settings')
  })

  it('gives a code action saved without parameters the empty ones it needs to run', () => {
    const go = { name: 'go', body: 'return []' }
    const kept = { name: 'kept', body: 'return []', params: { target: 'status' } }
    const input = { ...createDocument('Contact', 'contact'), actions: { go, kept } }

    const result = loadDocument(input)

    if (!result.ok) throw new Error('loadDocument refused an action with no params')
    expect(result.document.actions).toEqual({ go: { ...go, params: {} }, kept })
    expect(go).not.toHaveProperty('params')
    expect(
      runActions(
        [{ type: 'code', name: 'go' }],
        result.document.actions,
        {},
        { event: 'onClick', nodeKey: 'button', address: 'button' },
        { evaluate: () => [{ kind: 'halt' }] },
      ),
    ).toEqual({ ok: true, effects: [{ kind: 'halt' }] })
  })

  it.each([
    ['a Map', new Map([['go', { name: 'go', body: '', params: {} }]])],
    ['a Date', new Date(0)],
    ['a Map as one action', { go: new Map([['name', 'go']]) }],
    [
      'a class instance as one action',
      {
        go: new (class {
          name = 'go'
          body = ''
        })(),
      },
    ],
  ])('refuses actions held as %s rather than loading without them', (_what, actions) => {
    expect(loadDocument({ ...createDocument('Contact', 'contact'), actions })).toEqual({
      ok: false,
      errors: [{ code: 'malformed', message: 'A form document must contain only JSON values.' }],
    })
  })

  it.each([null, 'go', []])('still rejects action params that are %j', (params) => {
    const input = {
      ...createDocument('Contact', 'contact'),
      actions: { go: { name: 'go', body: 'return []', params } },
    }

    expect(loadDocument(input)).toEqual({
      ok: false,
      errors: [{ code: 'malformed', message: 'actions.go has params that are not an object.' }],
    })
  })

  it.each([null, [], 'document'])('rejects a non-document value (%s)', (input) => {
    const result = loadDocument(input)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.map((error) => error.message)).toContain(
      'A form document must be an object.',
    )
  })

  it('DOC-LOAD-17: rejects a root with no children, which nothing could be added to', () => {
    const document = createDocument('Contact', 'contact')
    const { children: _children, ...childless } = document.root

    const result = loadDocument({ ...document, root: childless })

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.map((error) => error.message)).toEqual([
      'root needs a children array, even an empty one.',
    ])
  })

  it('DOC-LOAD-17: loads a root whose children array is empty', () => {
    const document = createDocument('Contact', 'contact')

    expect(loadDocument({ ...document, root: { ...document.root, children: [] } }).ok).toBe(true)
  })

  it('rejects a version for which no migration exists', () => {
    const input = { ...createDocument('Contact', 'contact'), version: '2' }

    const result = loadDocument(input)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors[0]?.message).toContain('this library writes version "1"')
  })

  it.each(['toString', 'valueOf', 'hasOwnProperty', 'constructor', '__proto__'])(
    'rejects version "%s" as an unknown version, not a migration',
    (version) => {
      const input = { ...createDocument('Contact', 'contact'), version }

      const result = loadDocument(input)

      expect(result.ok).toBe(false)
      if (result.ok) return
      expect(result.errors.map((error) => error.message)).toEqual([
        `version is ${JSON.stringify(version)}, and this library writes version "1".`,
      ])
    },
  )

  const withField = (part: Record<string, unknown>): unknown => {
    const document = createDocument('Contact', 'contact')
    const field = { key: 'field', type: 'TextField', props: {}, ...part }
    return { ...document, root: { ...document.root, children: [field] } }
  }
  const guarded = (condition: unknown): unknown =>
    withField({ renderWhen: { kind: 'condition', condition } })
  const ruled = (rule: unknown): unknown =>
    withField({ schema: { type: 'string', validations: [rule] } })
  const clicked = (ref: unknown): unknown => withField({ events: { onClick: [ref] } })
  const withLanguage = (bidi: unknown): unknown => ({
    ...createDocument('Contact', 'contact'),
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi }],
  })
  const operand = { kind: 'literal', value: 1 }

  const codesOf = (value: unknown): string[] => {
    const result = loadDocument(value)
    return result.ok ? [] : result.errors.map((error) => error.code)
  }

  it.each([
    ['a document setting', { ...createDocument('C', 'c'), settings: { theme: 'dark' } }],
    ['a later version', { ...createDocument('C', 'c'), version: '12' }],
    ['a binding kind', withField({ props: { label: { kind: 'template' } } })],
    ['a condition operator', guarded({ op: 'startsWith' })],
    ['an operand kind', guarded({ op: 'truthy', value: { kind: 'user' } })],
    [
      'an answer scope',
      guarded({ op: 'truthy', value: { kind: 'ref', dataKey: 'a', scope: 'up' } }),
    ],
    ['a rule', ruled({ key: 'phone' })],
    ['a rule scope', ruled({ key: 'matches', field: 'other', scope: 'up' })],
    ['a data type', withField({ schema: { type: 'duration', validations: [] } })],
    ['a css device', withField({ css: { watch: 'color: red' } })],
    ['an event', withField({ events: { onSwipe: [] } })],
    ['an action type', clicked({ name: 'go', type: 'remote' })],
    ['a built-in action', clicked({ name: 'print', type: 'builtin' })],
    ['a writing direction', withLanguage('auto')],
  ])(
    'DOC-LOAD-18: reports only unsupported for %s this version does not define',
    (_what, value) => {
      expect(codesOf(value)).toEqual(['unsupported'])
    },
  )

  it.each([
    ['settings that are not an object', { ...createDocument('C', 'c'), settings: 'dark' }],
    ['a null version', { ...createDocument('C', 'c'), version: null }],
    ['a version that is a number', { ...createDocument('C', 'c'), version: 2 }],
    ['a version that is not a whole number', { ...createDocument('C', 'c'), version: '1.1' }],
    ['a version below the first', { ...createDocument('C', 'c'), version: '0' }],
    ['a binding kind', withField({ props: { label: { kind: 7 } } })],
    ['a condition operator', guarded({ op: null, value: operand })],
    ['a rule', ruled({ key: 7 })],
    ['a rule scope', ruled({ key: 'after', field: 'other', scope: null })],
    ['an action type', clicked({ name: 'go' })],
    ['a writing direction', withLanguage(null)],
    ['an empty data type', withField({ schema: { type: '', validations: [] } })],
  ])('DOC-LOAD-18: calls %s malformed where no version could mean it', (_what, value) => {
    expect(codesOf(value)).toEqual(['malformed'])
  })

  it('refuses a document over the value limit and says why', () => {
    const input = {
      ...createDocument('Contact', 'contact'),
      settings: { padding: new Array<number>(1_000_000).fill(0) },
    }

    const result = loadDocument(input)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.map((error) => error.message)).toEqual([
      'A form document cannot contain more than 1,000,000 JSON values.',
    ])
  })

  it('DOC-LOAD-01: loads an edited document whose components share an object', () => {
    const document = createDocument('Contact', 'contact')
    const field = { key: 'field', type: 'TextField', props: { label: prop('Name') } }
    const one = insertNode(document.root, document.root.key, field)
    const copy = duplicateNode(one, 'field')
    if (!copy) throw new Error('duplicateNode refused a node it should copy')
    expect(copy.props['label']).toBe(field.props.label)
    const edited = { ...document, root: insertNode(one, document.root.key, copy) }

    expect(loadDocument(edited)).toEqual({ ok: true, document: edited })
  })

  it('rejects values that cannot cross a JSON boundary', () => {
    const document = createDocument('Contact', 'contact')
    const cyclic: Record<string, unknown> = { ...document }
    cyclic['self'] = cyclic

    // The message, because a missed cycle would still be refused, as too many values.
    expect(loadDocument(cyclic)).toEqual({
      ok: false,
      errors: [{ code: 'malformed', message: 'A form document must contain only JSON values.' }],
    })
    expect(
      loadDocument({
        ...document,
        actions: { go: { name: 'go', body: '', params: { fn: () => 1 } } },
      }).ok,
    ).toBe(false)
    expect(loadDocument({ ...document, settings: { score: Number.NaN } }).ok).toBe(false)
    expect(
      loadDocument({
        ...document,
        root: {
          ...document.root,
          props: { due: { kind: 'static', value: new Date(0) } },
        },
      }),
    ).toEqual({
      ok: false,
      errors: [{ code: 'malformed', message: 'A form document must contain only JSON values.' }],
    })
    expect(
      loadDocument(
        new Proxy(
          {},
          {
            get: () => {
              throw new Error('unreadable')
            },
          },
        ),
      ).ok,
    ).toBe(false)
  })
})
