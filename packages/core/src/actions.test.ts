import { runInNewContext } from 'node:vm'

import { describe, expect, it, vi } from 'vitest'

import { jsonShape, runActions } from './actions.js'
import type { ActionEvaluator } from './actions.js'
import type { ActionRef, CodeAction, Effect, JsonValue } from './types.js'

const invocation = { event: 'onClick' as const, nodeKey: 'submit', address: 'items[2].submit' }

describe('runActions', () => {
  it('turns built-in references into a validated effect batch', () => {
    const refs: ActionRef[] = [
      { type: 'builtin', name: 'setValue', params: { address: 'status', value: 'ready' } },
      { type: 'builtin', name: 'announce', params: { message: 'Ready' } },
    ]

    expect(runActions(refs, {}, {}, invocation)).toEqual({
      ok: true,
      effects: [
        { kind: 'setValue', address: 'status', value: 'ready' },
        { kind: 'announce', message: 'Ready' },
      ],
    })
  })

  it.each<[string, string, NonNullable<ActionRef['params']>, Effect]>([
    [
      'ACT-EFF-02: to clear the answer at an address',
      'clearValue',
      { address: 'items[2].note' },
      { kind: 'clearValue', address: 'items[2].note' },
    ],
    [
      'ACT-EFF-03: to move focus to a component, by its key',
      'focus',
      { nodeKey: 'email' },
      { kind: 'focus', nodeKey: 'email' },
    ],
    ['ACT-EFF-06: to validate the whole form', 'validate', {}, { kind: 'validate' }],
    [
      'ACT-EFF-06: to validate one scope',
      'validate',
      { scope: 'contact' },
      { kind: 'validate', scope: 'contact' },
    ],
  ])('asks the host, for %s', (_what, name, params, effect) => {
    expect(runActions([{ type: 'builtin', name, params }], {}, {}, invocation)).toEqual({
      ok: true,
      effects: [effect],
    })
  })

  it('ACT-EFF-13: asks the host to set the context value at a path', () => {
    const params = { path: 'theme', value: 'dark' }
    expect(
      runActions([{ type: 'builtin', name: 'setContext', params }], {}, {}, invocation),
    ).toEqual({ ok: true, effects: [{ kind: 'setContext', path: 'theme', value: 'dark' }] })
  })

  it('runs code only through the injected action evaluator', () => {
    const actions: Record<string, CodeAction> = {
      prepare: { name: 'prepare', body: 'return effects', params: { target: 'status' } },
    }
    const evaluate = vi.fn(() => [{ kind: 'setValue', address: 'status', value: 'prepared' }])
    const result = runActions(
      [{ type: 'code', name: 'prepare', params: { source: 'button' } }],
      actions,
      { name: 'Ada' },
      invocation,
      { context: { role: 'editor' }, evaluate },
    )

    expect(result).toEqual({
      ok: true,
      effects: [{ kind: 'setValue', address: 'status', value: 'prepared' }],
    })
    expect(evaluate).toHaveBeenCalledWith(
      'return effects',
      { name: 'Ada' },
      { role: 'editor' },
      { target: 'status', source: 'button' },
      invocation,
    )
  })

  it("ACT-CODE-04: lets a reference's parameters override the action's defaults for that run", () => {
    const actions = { greet: { name: 'greet', body: '', params: { tone: 'plain', lang: 'en' } } }
    const evaluate = vi.fn<ActionEvaluator>(() => [])
    runActions(
      [
        { type: 'code', name: 'greet', params: { tone: 'warm' } },
        { type: 'code', name: 'greet' },
      ],
      actions,
      {},
      invocation,
      { evaluate },
    )

    expect(evaluate.mock.calls.map(([, , , params]) => params)).toEqual([
      { tone: 'warm', lang: 'en' },
      { tone: 'plain', lang: 'en' },
    ])
  })

  it.each<[string, unknown]>([
    ['one effect outside a list', { kind: 'announce', message: 'Hi' }],
    ['nothing', undefined],
    ['null', null],
    ['text', 'announce'],
    ['an object with a length', { length: 0 }],
  ])('ACT-CODE-05: refuses an evaluator that returns %s', (_what, returned) => {
    const result = runActions(
      [{ type: 'code', name: 'go' }],
      { go: { name: 'go', body: '', params: {} } },
      {},
      invocation,
      { evaluate: () => returned as JsonValue },
    )
    expect(result).toEqual({
      ok: false,
      error: 'Code action did not return an effect list.',
      action: 'go',
    })
  })

  it('ACT-CODE-06: skips only the code action when no evaluator is supplied', () => {
    const actions = { prepare: { name: 'prepare', body: 'return []', params: {} } }
    const announce = (message: string): ActionRef => ({
      type: 'builtin',
      name: 'announce',
      params: { message },
    })
    const refs: ActionRef[] = [
      announce('Before'),
      { type: 'code', name: 'prepare' },
      announce('After'),
    ]
    expect(runActions(refs, actions, {}, invocation)).toEqual({
      ok: true,
      effects: [
        { kind: 'announce', message: 'Before' },
        { kind: 'announce', message: 'After' },
      ],
    })
  })

  it('rejects the whole batch when any effect is unreadable', () => {
    const actions = { broken: { name: 'broken', body: 'return value', params: {} } }
    const result = runActions(
      [
        { type: 'builtin', name: 'announce', params: { message: 'Starting' } },
        { type: 'code', name: 'broken' },
      ],
      actions,
      {},
      invocation,
      { evaluate: () => [{ kind: 'unknown' }] },
    )

    expect(result).toEqual({
      ok: false,
      error: 'Code action returned an invalid effect.',
      action: 'broken',
    })
  })

  it('stops after a halt effect', () => {
    const refs: ActionRef[] = [
      { type: 'builtin', name: 'announce', params: { message: 'First' } },
      { type: 'builtin', name: 'halt', params: { reason: 'Done' } },
      { type: 'builtin', name: 'announce', params: { message: 'Never' } },
    ]
    expect(runActions(refs, {}, {}, invocation)).toEqual({
      ok: true,
      effects: [
        { kind: 'announce', message: 'First' },
        { kind: 'halt', reason: 'Done' },
      ],
    })
  })

  it('does not evaluate or validate actions after halt', () => {
    const evaluate = vi.fn(() => {
      throw new Error('must not run')
    })
    const result = runActions(
      [
        { type: 'builtin', name: 'halt' },
        { type: 'code', name: 'later' },
        { type: 'builtin', name: 'unknown' },
      ],
      { later: { name: 'later', body: '', params: {} } },
      {},
      invocation,
      { evaluate },
    )
    expect(result).toEqual({ ok: true, effects: [{ kind: 'halt' }] })
    expect(evaluate).not.toHaveBeenCalled()
  })

  it('cannot replace a built-in action kind through its parameters', () => {
    const result = runActions(
      [{ type: 'builtin', name: 'unknown', params: { kind: 'announce', message: 'Unexpected' } }],
      {},
      {},
      invocation,
    )
    expect(result).toEqual({ ok: false, error: 'Invalid built-in action.', action: 'unknown' })
  })

  it('rejects cyclic or non-JSON effect values', () => {
    const cyclic: { self?: unknown } = {}
    cyclic.self = cyclic
    const actions = { broken: { name: 'broken', body: 'return value', params: {} } }
    const result = runActions([{ type: 'code', name: 'broken' }], actions, {}, invocation, {
      evaluate: () => [{ kind: 'setValue', address: 'x', value: cyclic }] as never,
    })
    expect(result.ok).toBe(false)
  })

  const returning = (value: unknown): ReturnType<typeof runActions> =>
    runActions(
      [{ type: 'code', name: 'go' }],
      { go: { name: 'go', body: 'return value', params: {} } },
      {},
      invocation,
      { evaluate: () => [{ kind: 'setValue', address: 'x', value }] as never },
    )

  it.each([
    ['a Map', new Map([['k', 1]])],
    ['a Date', new Date(0)],
    ['a typed array', new Uint8Array(3)],
    ['a Map inside a plain object', { held: new Map([['k', 1]]) }],
  ])('rejects %s, whose data JSON would drop', (_name, value) => {
    expect(returning(value)).toEqual({
      ok: false,
      error: 'Code action returned an invalid effect.',
      action: 'go',
    })
  })

  it('accepts a plain object from another realm, which is what a sandbox returns', () => {
    const foreign: unknown = runInNewContext('({ line1: "one", tags: ["a"] })')
    expect(Object.getPrototypeOf(foreign)).not.toBe(Object.prototype)

    expect(returning(foreign)).toEqual({
      ok: true,
      effects: [{ kind: 'setValue', address: 'x', value: foreign }],
    })
  })

  it('accepts a value that holds one object twice', () => {
    const shared = { a: 1 }

    expect(returning([shared, { again: shared }])).toEqual({
      ok: true,
      effects: [{ kind: 'setValue', address: 'x', value: [{ a: 1 }, { again: { a: 1 } }] }],
    })
  })

  it('rejects a cycle that closes below the value and beside a shared object', () => {
    const shared = { a: 1 }
    const inner: Record<string, unknown> = { shared }
    inner['list'] = [shared, { back: inner }]

    expect(returning({ shared, inner }).ok).toBe(false)
    expect(jsonShape({ shared, inner }, 10_000)).toBe('not-json')
  })

  it('bounds the work of a small value that shares itself at every level', () => {
    let doubled: unknown = 1
    for (let i = 0; i < 40; i += 1) doubled = [doubled, doubled]

    expect(returning(doubled).ok).toBe(false)
  })

  it('refuses a list longer than the limit without reading its items', () => {
    let read = 0
    const list = new Proxy(new Array<unknown>(5), {
      get(target, name, receiver) {
        if (name === '3') read += 1
        return name === 'length' ? 1_000_000 : (Reflect.get(target, name, receiver) as unknown)
      },
    })

    expect(jsonShape(list, 10)).toBe('too-large')
    expect(read).toBe(0)
  })

  it('counts every value, the outermost included, and takes exactly the limit', () => {
    const value = { a: [1, 2], b: { c: null } }

    expect(jsonShape(value, 6)).toBe('json')
    expect(jsonShape(value, 5)).toBe('too-large')
  })

  it('accepts an object with no prototype', () => {
    const bare = Object.assign(Object.create(null) as object, { a: 1 })

    expect(returning(bare).ok).toBe(true)
  })

  it('rejects non-JSON parameters before calling the evaluator', () => {
    const evaluate = vi.fn(() => [])
    const cyclic: Record<string, unknown> = {}
    cyclic['self'] = cyclic
    const result = runActions(
      [{ type: 'code', name: 'broken', params: cyclic as never }],
      { broken: { name: 'broken', body: 'return []', params: {} } },
      {},
      invocation,
      { evaluate },
    )

    expect(result.ok).toBe(false)
    expect(evaluate).not.toHaveBeenCalled()
  })
})
