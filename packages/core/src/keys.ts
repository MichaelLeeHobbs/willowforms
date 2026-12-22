import { problemText, problemsOf } from './problems.js'
import type { Problem } from './problems.js'

export const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

/**
 * `KEY_PATTERN` does not bound the length, and a key reaches `data-fs-key`, a CSS selector,
 * `FormData` and the exported JSON Schema.
 */
export const MAX_KEY_LENGTH = 128

/**
 * The second lock, never the first: nothing on the render or validate path calls
 * `validateDocument`, so an accumulator keyed by a document's names also needs a null
 * prototype. Written out, so a document's validity does not depend on the engine running it.
 */
export const RESERVED_KEYS: readonly string[] = Object.freeze([
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
  '__proto__',
  'constructor',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'prototype',
  'toLocaleString',
  'toString',
  'valueOf',
])

export const KEY_PROBLEMS = {
  'keyProblem.notText': 'A key must be text.',
  'keyProblem.empty': 'A key cannot be empty.',
  'keyProblem.tooLong': 'A key can be at most {count} characters.',
  'keyProblem.reserved':
    '{key} is reserved, because assigning it changes an object rather than filling it in.',
  'keyProblem.characters':
    'A key must start with a letter or underscore and hold only letters, numbers and underscores. Expressions are JavaScript, so a hyphen in a key reads as a subtraction.',
} as const

const refused = /* @__PURE__ */ problemsOf(KEY_PROBLEMS)

export function whyKeyRefused(key: unknown): Problem | undefined {
  if (typeof key !== 'string') return refused('keyProblem.notText')
  const trimmed = key.trim()
  if (!trimmed) return refused('keyProblem.empty')
  if (trimmed.length > MAX_KEY_LENGTH)
    return refused('keyProblem.tooLong', { count: MAX_KEY_LENGTH })
  if (RESERVED_KEYS.includes(trimmed)) return refused('keyProblem.reserved', { key: trimmed })
  if (!KEY_PATTERN.test(key)) return refused('keyProblem.characters')
  return undefined
}

export function keyProblem(key: unknown): string | undefined {
  const problem = whyKeyRefused(key)
  return problem && problemText(problem)
}
