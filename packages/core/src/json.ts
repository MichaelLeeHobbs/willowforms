import type { FormData, JsonValue } from './types.js'
import { isRecord } from './guards.js'

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function jsonToString(value: JsonValue | undefined): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return ''
}

/**
 * Own properties only, so a polluted `Object.prototype.value` cannot supply a
 * value. A declared `null` is declared, distinct from absent.
 */
export const declaredOf = (option: unknown): { declared: JsonValue } | undefined => {
  if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
    return { declared: option }
  }
  if (!isRecord(option)) return undefined
  if (!Object.hasOwn(option, 'value')) return undefined

  const declared = (option as Record<string, JsonValue | undefined>)['value']
  return declared === undefined ? undefined : { declared }
}

/**
 * Each option's spelling as a control's value. An option renders by position, and `optionValue`
 * still returns its value, when it declares none or has no spelling of its own: an object or
 * array, `null` or blank text, whose `''` is an unanswered control's value, or a value spelled
 * like an earlier option's of another type, as `'1'` is after `1`.
 */
export function optionValues(options: readonly unknown[]): string[] {
  const first = new Map<string, JsonValue>()
  const declared = Array.from(options, (option) => {
    const entry = declaredOf(option)
    const spelled = jsonToString(entry?.declared)
    if (!entry || spelled === '') return undefined
    if (!first.has(spelled)) first.set(spelled, entry.declared)
    return first.get(spelled) === entry.declared ? entry : undefined
  })

  const out: string[] = []

  // Two positions never meet: digits then dots spell only their own index.
  for (let index = 0; index < options.length; index += 1) {
    const entry = declared[index]
    if (entry) {
      out[index] = jsonToString(entry.declared)
      continue
    }

    let candidate = String(index)
    while (first.has(candidate)) candidate += '.'
    out[index] = candidate
  }

  return out
}

/**
 * `submitted` is a value `optionEntry` rendered from the same list. One that matches
 * nothing, such as the empty placeholder, is returned as it is.
 */
export function optionValue(options: readonly unknown[], submitted: string): JsonValue {
  const values = optionValues(options)
  const at = values.indexOf(submitted)

  if (at !== -1) {
    const entry = declaredOf(options[at])
    return entry ? entry.declared : submitted
  }

  return submitted
}

const tables = new WeakMap<readonly unknown[], string[]>()

export function valuesFor(all: readonly unknown[]): string[] {
  const held = tables.get(all)
  if (held) return held

  const computed = optionValues(all)
  tables.set(all, computed)
  return computed
}

export function optionEntry(
  option: JsonValue | undefined,
  index: number,
  /** Without it, an option with no declared value can render the same value as another. */
  all?: readonly unknown[],
): { value: string; label: string } {
  const written = isRecord(option) ? option['label'] : undefined
  const declared = declaredOf(option)?.declared
  const spelled = jsonToString(declared)

  const value = (all && valuesFor(all)[index]) ?? (spelled || String(index))

  const label =
    written !== undefined && typeof written !== 'object'
      ? jsonToString(written)
      : declared === null || declared === ''
        ? spelled
        : spelled || value

  return { value, label }
}

/**
 * A form author is not always the person deploying the form, and `javascript:` in an `href`
 * runs on click with the page's privileges. See docs/THREAT_MODEL.md.
 */
const SAFE_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:'])

export function safeHref(value: JsonValue | undefined): string | undefined {
  const raw = jsonToString(value).trim()
  if (!raw) return undefined

  // The URL parser strips control characters, so "java\tscript:" parses as
  // `javascript:`. Rejecting them all is simpler than tracking which survive.
  // eslint-disable-next-line no-control-regex -- matching them is the point
  if (/[\u0000-\u001f\u007f]/.test(raw)) return undefined

  // Network-path references are not relative to the current origin.
  if (/^[/\\]{2}/.test(raw)) return undefined

  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) return raw

  const parsed = URL.parse ? URL.parse(raw) : null
  if (parsed) return SAFE_SCHEMES.has(parsed.protocol) ? raw : undefined

  const scheme = raw.slice(0, raw.indexOf(':') + 1).toLowerCase()
  return SAFE_SCHEMES.has(scheme) ? raw : undefined
}

/**
 * Validation and conditions share this: two definitions would let a field be empty enough
 * to skip `minLength` and not empty enough to satisfy a condition. `false` and `0` are
 * answers.
 */
export function isEmpty(value: JsonValue | undefined): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  // An array's keys are its indexes, so this covers arrays too.
  if (typeof value === 'object') return Object.keys(value).length === 0
  return false
}

/**
 * Own properties only: a data key of `toString` or `constructor` would otherwise hold a
 * function, which is present and truthy and not an answer.
 */
export function valueOf(data: FormData, dataKey: string): JsonValue | undefined {
  return Object.hasOwn(data, dataKey) ? data[dataKey] : undefined
}

/**
 * Own properties only, at every step, and never a string's or an array's:
 * `constructor.prototype` is a path somebody can type.
 *
 * A key containing a dot, and a step through an array, are unreachable on purpose: an
 * escape syntax is a parser in the middle of a security boundary, and rows have their own
 * checked addresses. `missingContext` reports both as absent.
 */
export function readPath(source: JsonValue | undefined, path: string): JsonValue | undefined {
  if (typeof path !== 'string') return undefined

  let current: JsonValue | undefined = source

  for (const step of path.split('.')) {
    if (step === '') return undefined
    if (!isRecord(current)) return undefined
    if (!Object.hasOwn(current, step)) return undefined
    current = current[step]
  }

  return current
}
