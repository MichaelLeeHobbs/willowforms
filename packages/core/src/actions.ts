import type {
  ActionRef,
  CodeAction,
  Effect,
  EventName,
  FormContext,
  FormData,
  JsonValue,
} from './types.js'
import { isPlainObject, isRecord } from './guards.js'

export interface ActionInvocation {
  event: EventName
  nodeKey: string
  /** Includes the repeated-row coordinate. */
  address: string
  value?: JsonValue
}

export type ActionEvaluator = (
  body: string,
  data: FormData,
  context: FormContext | undefined,
  params: Record<string, JsonValue>,
  invocation: ActionInvocation,
) => JsonValue

export type ActionRunResult =
  { ok: true; effects: Effect[] } | { ok: false; error: string; action?: string }

export const ACTION_PROBLEMS = {
  'actionProblem.unreadable': 'Unreadable action reference.',
  'actionProblem.parameters': 'Unreadable action parameters.',
  'actionProblem.builtIn': 'Invalid built-in action.',
  'actionProblem.type': 'Unknown action type.',
  'actionProblem.unknownCode': 'Unknown code action.',
  'actionProblem.unreadableCode': 'Unreadable code action.',
  'actionProblem.failed': 'Code action failed.',
  'actionProblem.notList': 'Code action did not return an effect list.',
  'actionProblem.effect': 'Code action returned an invalid effect.',
} as const

/** Most JSON values one action's whole parameter object, or one effect payload, may contain. */
const ACTION_VALUE_LIMIT = 10_000

export type JsonShape = 'json' | 'not-json' | 'too-large'

export function jsonShape(value: unknown, limit: number): JsonShape {
  try {
    return walkJson(value, limit)
  } catch {
    return 'not-json'
  }
}

function jsonValue(value: unknown): value is JsonValue {
  return walkJson(value, ACTION_VALUE_LIMIT) === 'json'
}

/* Unreachable from the value being walked, so no input can forge one. */
const LEAVE = Symbol('leave')

/*
 * Refuses a cycle but not an object reached twice: tree edits share structure (invariant 4), and
 * `limit` bounds the work a shared graph can cause. Values are counted when found, not when read, so
 * a list longer than the limit is refused without being walked.
 */
function walkJson(value: unknown, limit: number): JsonShape {
  const pending: unknown[] = [value]
  const ancestors = new Set<unknown>()
  let found = 1

  while (pending.length > 0) {
    const current = pending.pop()
    if (current === LEAVE) {
      ancestors.delete(pending.pop())
      continue
    }
    if (
      current === null ||
      typeof current === 'string' ||
      typeof current === 'boolean' ||
      (typeof current === 'number' && Number.isFinite(current))
    ) {
      continue
    }
    if (!current || typeof current !== 'object' || ancestors.has(current)) return 'not-json'
    ancestors.add(current)
    pending.push(current, LEAVE)
    // A Map, Date or typed array holds its data outside its own values, so it would serialize to `{}`.
    if (!Array.isArray(current) && !isPlainObject(current)) return 'not-json'
    const items: unknown[] = Array.isArray(current) ? current : Object.values(current)
    found += items.length
    if (found > limit) return 'too-large'
    for (const item of items) pending.push(item)
  }
  return 'json'
}

function isJsonValue(value: unknown): value is JsonValue {
  try {
    return jsonValue(value)
  } catch {
    return false
  }
}

function optionalText(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string'
}

export const BUILTIN_ACTION_NAMES = [
  'setValue',
  'clearValue',
  'focus',
  'announce',
  'setContext',
  'validate',
  'emit',
  'halt',
] as const

function effectOf(value: unknown): Effect | undefined {
  if (!isRecord(value) || typeof value['kind'] !== 'string') return undefined

  switch (value['kind']) {
    case 'setValue':
      return typeof value['address'] === 'string' && jsonValue(value['value'])
        ? { kind: 'setValue', address: value['address'], value: value['value'] }
        : undefined
    case 'clearValue':
      return typeof value['address'] === 'string'
        ? { kind: 'clearValue', address: value['address'] }
        : undefined
    case 'focus':
      return typeof value['nodeKey'] === 'string'
        ? { kind: 'focus', nodeKey: value['nodeKey'] }
        : undefined
    case 'announce':
      return typeof value['message'] === 'string'
        ? { kind: 'announce', message: value['message'] }
        : undefined
    case 'setContext':
      return typeof value['path'] === 'string' && jsonValue(value['value'])
        ? { kind: 'setContext', path: value['path'], value: value['value'] }
        : undefined
    case 'validate':
      return optionalText(value['scope'])
        ? { kind: 'validate', ...(value['scope'] ? { scope: value['scope'] } : {}) }
        : undefined
    case 'emit':
      return typeof value['event'] === 'string' &&
        (!Object.hasOwn(value, 'payload') || jsonValue(value['payload']))
        ? ({
            kind: 'emit',
            event: value['event'],
            ...(Object.hasOwn(value, 'payload') ? { payload: value['payload'] } : {}),
          } as Effect)
        : undefined
    case 'halt':
      return optionalText(value['reason'])
        ? { kind: 'halt', ...(value['reason'] ? { reason: value['reason'] } : {}) }
        : undefined
    default:
      return undefined
  }
}

function builtin(ref: ActionRef): Effect | undefined {
  try {
    return effectOf({ ...(ref.params ?? {}), kind: ref.name })
  } catch {
    return undefined
  }
}

export function runActions(
  refs: readonly ActionRef[],
  actions: Record<string, CodeAction>,
  data: FormData,
  invocation: ActionInvocation,
  options: {
    context?: FormContext | undefined
    evaluate?: ActionEvaluator | undefined
  } = {},
): ActionRunResult {
  const effects: Effect[] = []

  for (const ref of refs) {
    if (!ref || typeof ref !== 'object' || typeof ref.name !== 'string') {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.unreadable'] }
    }
    if (ref.params !== undefined && (!isRecord(ref.params) || !isJsonValue(ref.params))) {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.parameters'], action: ref.name }
    }

    if (ref.type === 'builtin') {
      const effect = builtin(ref)
      if (!effect)
        return { ok: false, error: ACTION_PROBLEMS['actionProblem.builtIn'], action: ref.name }
      effects.push(effect)
      if (effect.kind === 'halt') return { ok: true, effects }
      continue
    }

    if (ref.type !== 'code') {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.type'], action: ref.name }
    }
    if (!Object.hasOwn(actions, ref.name)) {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.unknownCode'], action: ref.name }
    }
    if (!options.evaluate) continue

    const action = actions[ref.name]
    if (
      !action ||
      typeof action.body !== 'string' ||
      !isRecord(action.params) ||
      !isJsonValue(action.params)
    ) {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.unreadableCode'], action: ref.name }
    }

    let returned: JsonValue
    try {
      const params = { ...action.params, ...(ref.params ?? {}) }
      returned = options.evaluate(action.body, data, options.context, params, invocation)
    } catch {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.failed'], action: ref.name }
    }
    if (!Array.isArray(returned)) {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.notList'], action: ref.name }
    }
    try {
      for (const candidate of returned) {
        const effect = effectOf(candidate)
        if (!effect)
          return { ok: false, error: ACTION_PROBLEMS['actionProblem.effect'], action: ref.name }
        effects.push(effect)
        if (effect.kind === 'halt') return { ok: true, effects }
      }
    } catch {
      return { ok: false, error: ACTION_PROBLEMS['actionProblem.effect'], action: ref.name }
    }
  }

  return { ok: true, effects }
}
