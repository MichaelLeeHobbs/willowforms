/**
 * Pure, so the browser and the server run the same rules.
 *
 * Core deliberately provides no JS evaluator. Without a host's, a rule with a `computed`
 * guard is skipped and a `custom` rule passes.
 */

import { RE2JS } from 're2js'

import { evaluateCondition, same } from './condition.js'
import { isEmpty, jsonToString, safeHref, valueOf } from './json.js'
import { optionItemsOf } from './options.js'
import { NO_ROWS, addressOf, expressionData, pushRow, rowContext, rowsOf } from './rows.js'
import type { RowContext } from './rows.js'
import { MAX_TREE_DEPTH, childNodesOf, dataKeyOf, isRowScope, rulesOf } from './nodes.js'
import { flatten } from './tree.js'
import { unreadableTag } from './exhaustive.js'
import { isRecord } from './guards.js'
import { isVisible } from './visibility.js'
import type {
  ComponentNode,
  FieldSchema,
  FormContext,
  FormData,
  FormErrors,
  JsonValue,
  PropValue,
  ValidationRule,
} from './types.js'

export type Evaluator = (expression: string, data: FormData, context?: FormContext) => JsonValue

export interface EvalOptions {
  evaluate?: Evaluator | undefined
  context?: FormContext | undefined
  messages?: Record<string, string> | undefined
  /** Set by the walk that enters a row, never by a host. */
  row?: RowContext | undefined
}

export { isRowScope }

export const DEFAULT_MESSAGES: Record<ValidationRule['key'], string> = {
  required: 'This field is required.',
  minLength: 'Too short.',
  maxLength: 'Too long.',
  minItems: 'Add more items.',
  maxItems: 'Remove some items.',
  min: 'Too small.',
  max: 'Too large.',
  matches: 'Values do not match.',
  after: 'Must be later.',
  pattern: 'Invalid format.',
  email: 'Enter a valid email address.',
  url: 'Enter a valid URL.',
  uuid: 'Enter a valid UUID.',
  custom: 'Invalid value.',
}

/** How many rows of one repeater will be validated. */
export const MAX_ROWS = 5000

export const TOO_MANY_ROWS = 'This list has too many rows to check.'

export const NOT_A_LIST = 'This list was not sent as a list.'

export const TOO_DEEP = 'This form is nested too deeply to check.'

export const UNREADABLE_RULE = 'This field could not be checked. The form has an unreadable rule.'
export const INVALID_TYPE = 'This value does not match the field type.'

const KNOWN_RULES: ReadonlySet<string> = new Set(Object.keys(DEFAULT_MESSAGES))

/** False for an entry `checkRule` answers with `UNREADABLE_RULE` whenever its guard passes. */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function isReadableRule(rule: unknown): rule is ValidationRule {
  return isRecord(rule) && typeof rule['key'] === 'string' && KNOWN_RULES.has(rule['key'])
}

const PATTERN_SOURCE_LIMIT = 1024
const PATTERN_INPUT_LIMIT = 4096
/*
 * Matching is linear in the input, but the cost per character grows with the
 * compiled program. Counted repeats expand it: `(a|b){999}` is ten characters of
 * source and about 3,000 instructions. This limit bounds the work one submitted
 * character can cause.
 */
const PATTERN_PROGRAM_LIMIT = 512
const PATTERN_CACHE_LIMIT = 256

type CompiledPattern = { regex: RE2JS } | { problem: string }

const compiledPatterns = new Map<string, CompiledPattern>()

function compilePattern(pattern: string): CompiledPattern {
  if (pattern.length > PATTERN_SOURCE_LIMIT) {
    return {
      problem: `A pattern cannot be longer than ${String(PATTERN_SOURCE_LIMIT)} characters.`,
    }
  }
  let regex: RE2JS
  try {
    regex = RE2JS.compile(pattern)
  } catch {
    return { problem: 'This pattern is invalid or uses syntax unsupported by the bounded matcher.' }
  }
  if (regex.programSize() > PATTERN_PROGRAM_LIMIT) {
    return {
      problem:
        'This pattern is too complex to check safely. Use fewer or smaller repeat counts, and a length rule for long values.',
    }
  }
  return { regex }
}

function compiledPattern(pattern: string): CompiledPattern {
  const cached = compiledPatterns.get(pattern)
  if (cached) return cached
  const result = compilePattern(pattern)
  if (compiledPatterns.size >= PATTERN_CACHE_LIMIT) {
    const oldest = compiledPatterns.keys().next()
    if (!oldest.done) compiledPatterns.delete(oldest.value)
  }
  compiledPatterns.set(pattern, result)
  return result
}

/**
 * Patterns use RE2 syntax: no backreferences, lookarounds, or anything else without a
 * linear-time implementation, and no compiled program over the complexity limit.
 */
export function patternProblem(pattern: string): string | undefined {
  const compiled = compiledPattern(pattern)
  return 'problem' in compiled ? compiled.problem : undefined
}

/**
 * False for a rule whose parameter `checkRule` cannot use, so it fails every non-empty answer.
 * `validateDocument` refuses a parameter of the wrong type, not a non-finite number or a pattern
 * the matcher refuses.
 */
export function hasUsableParameter(rule: ValidationRule): boolean {
  switch (rule.key) {
    case 'minLength':
    case 'maxLength':
    case 'minItems':
    case 'maxItems':
    case 'min':
    case 'max':
      return typeof rule.value === 'number' && Number.isFinite(rule.value)
    case 'pattern':
      return typeof rule.value === 'string' && patternProblem(rule.value) === undefined
    default:
      return true
  }
}

function matchesPattern(pattern: string, value: string): boolean {
  if (value.length > PATTERN_INPUT_LIMIT) return false
  const compiled = compiledPattern(pattern)
  return 'regex' in compiled && compiled.regex.test(value)
}
/**
 * Text, `@`, then text holding a `.` that is neither its first nor its last character. The domain
 * stops at its first such `.`, so the match cannot backtrack quadratically, as `[^\s@]+\.[^\s@]+`
 * does on `a@....@`. The JSON Schema export writes this source as its `pattern`, so it must
 * compile under the `u` flag.
 */
export const EMAIL = /^[^\s@]+@[^\s@][^\s@.]*\.[^\s@]+$/
/** Without the `i` flag, because the JSON Schema export writes this source as its `pattern`. */
export const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

/** What a date input writes, and what JSON Schema's `format: date` accepts (RFC 3339 full-date). */
const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function isCalendarDate(value: string): boolean {
  const parts = CALENDAR_DATE.exec(value)
  if (!parts) return false
  const year = Number(parts[1])
  const month = Number(parts[2])
  const day = Number(parts[3])
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const last = month === 2 && leap ? 29 : (DAYS_IN_MONTH[month - 1] ?? 0)
  return day >= 1 && day <= last
}

/**
 * Choices come from an `options` property, from children carrying a `value` (a custom kit's
 * items as well as Radio items), or from Radio items deeper in the group. A field with none is a box.
 */
export function offersOptions(node: ComponentNode): boolean {
  const owns = (props: unknown, name: string): boolean =>
    isRecord(props) && Object.hasOwn(props, name)
  return (
    owns(node.props, 'options') ||
    childNodesOf(node).some((child) => owns(child.props, 'value')) ||
    optionItemsOf(node).length > 0
  )
}

/**
 * An unchecked box is a non-answer, as with `<input type="checkbox" required>`; on a
 * field that offers choices, `false` is the answer No. Every other rule uses `isEmpty`,
 * where `false` is a value.
 */
function isMissing(value: JsonValue | undefined, choosing: boolean): boolean {
  return (value === false && !choosing) || isEmpty(value)
}

/** Counts code points, as JSON Schema's `minLength` and `maxLength` do, not UTF-16 code units. */
function lengthOf(value: JsonValue | undefined): number {
  return Array.isArray(value) ? value.length : [...jsonToString(value)].length
}

function asNumber(value: JsonValue | undefined): number {
  return typeof value === 'number' ? value : Number(value)
}

export function matchesFieldType(type: FieldSchema['type'], value: JsonValue | undefined): boolean {
  if (isEmpty(value)) return true

  switch (type) {
    case 'string':
    case 'file':
      return typeof value === 'string'
    case 'date':
      return typeof value === 'string' && isCalendarDate(value)
    case 'number':
      return typeof value === 'number' && Number.isFinite(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'array':
      return Array.isArray(value)
    case 'object':
      return isRecord(value)
    default:
      return false
  }
}

function isUrl(value: string): boolean {
  return URL.canParse(value) && safeHref(value) !== undefined
}

function comparableNumber(value: JsonValue | undefined): number | undefined {
  const asNum = asNumber(value)
  return Number.isNaN(asNum) ? undefined : asNum
}

function guardPasses(guard: PropValue | undefined, data: FormData, options: EvalOptions): boolean {
  if (!guard) return true
  switch (guard.kind) {
    case 'static':
      return Boolean(guard.value)
    case 'computed':
      if (!options.evaluate) return false

      try {
        const scoped = expressionData(data, options.row)
        return Boolean(options.evaluate(guard.expression, scoped, options.context))
      } catch {
        return true
      }
    // A translation key expresses no guard, so the rule applies, matching
    // `isVisible` for the same kind.
    case 'i18n':
      return true
    case 'condition':
      return evaluateCondition(guard.condition, data, options.context, options.row)

    // An unreadable guard has not said no. Skipping the rule would make a
    // required answer optional on the server over a mistyped tag.
    default:
      return unreadableTag(guard, true)
  }
}

/** Knows no component, so `required` reads `false` as an unchecked box. */
export function applyRule(
  rule: ValidationRule,
  value: JsonValue | undefined,
  data: FormData,
  options: EvalOptions = {},
): string | undefined {
  return checkRule(rule, value, data, options, false)
}

function checkRule(
  rule: ValidationRule,
  value: JsonValue | undefined,
  data: FormData,
  options: EvalOptions,
  choosing: boolean,
): string | undefined {
  if (!rule || typeof rule !== 'object') return UNREADABLE_RULE

  if (!guardPasses(rule.when, data, options)) return undefined

  // Before the empty short-circuit: a mistyped `required` arrives with an empty
  // value and must still fail.
  if (!isReadableRule(rule)) return UNREADABLE_RULE

  const fail = (): string => {
    const fallback = DEFAULT_MESSAGES[rule.key]
    const message = rule.message
    if (typeof message === 'string') return message || fallback
    if (!message || typeof message !== 'object') return fallback

    if (message.kind === 'static') {
      return typeof message.value === 'string' && message.value ? message.value : fallback
    }
    if (message.kind === 'i18n') {
      if (typeof message.key !== 'string' || !message.key) return fallback
      const translated =
        options.messages && Object.hasOwn(options.messages, message.key)
          ? options.messages[message.key]
          : undefined
      return typeof translated === 'string' && translated ? translated : message.key
    }
    if (message.kind === 'computed' && options.evaluate) {
      try {
        const scoped = expressionData(data, options.row)
        const resolved = options.evaluate(message.expression, scoped, options.context)
        return typeof resolved === 'string' && resolved ? resolved : fallback
      } catch {
        return fallback
      }
    }
    return fallback
  }

  if (rule.key === 'required') return isMissing(value, choosing) ? fail() : undefined
  if (isEmpty(value)) return undefined
  if (!hasUsableParameter(rule)) return fail()

  switch (rule.key) {
    case 'minLength':
      return lengthOf(value) < rule.value ? fail() : undefined
    case 'maxLength':
      return lengthOf(value) > rule.value ? fail() : undefined
    case 'minItems':
      if (!Array.isArray(value)) return fail()
      return value.length < rule.value ? fail() : undefined
    case 'maxItems':
      if (!Array.isArray(value)) return fail()
      return value.length > rule.value ? fail() : undefined
    case 'min': {
      const held = comparableNumber(value)
      return held === undefined || held < rule.value ? fail() : undefined
    }
    case 'max': {
      const held = comparableNumber(value)
      return held === undefined || held > rule.value ? fail() : undefined
    }
    case 'matches': {
      const source = rule.scope === 'row' ? options.row?.values : data
      const other =
        source && typeof rule.field === 'string' ? valueOf(source, rule.field) : undefined
      return same(value, other) ? undefined : fail()
    }
    case 'after': {
      const source = rule.scope === 'row' ? options.row?.values : data
      const other =
        source && typeof rule.field === 'string' ? valueOf(source, rule.field) : undefined
      if (typeof value === 'number' && typeof other === 'number') {
        return value > other ? undefined : fail()
      }
      if (typeof value === 'string' && typeof other === 'string') {
        return value > other ? undefined : fail()
      }
      return fail()
    }
    case 'pattern':
      return matchesPattern(rule.value, jsonToString(value)) ? undefined : fail()
    case 'email':
      return EMAIL.test(jsonToString(value)) ? undefined : fail()
    case 'url':
      // `URL.canParse` accepts any scheme, `javascript:` and `data:` included;
      // `isUrl` adds the `safeHref` allowlist.
      return isUrl(jsonToString(value)) ? undefined : fail()
    case 'uuid':
      return UUID.test(jsonToString(value)) ? undefined : fail()
    case 'custom':
      if (!options.evaluate) return undefined
      /*
       * A throw fails the rule: a rule that cannot be run has not been
       * satisfied. No evaluator passes instead, because failing every custom
       * rule would make core unusable without a sandbox.
       */
      try {
        const scoped = expressionData(data, options.row)
        return options.evaluate(rule.expression, scoped, options.context) ? undefined : fail()
      } catch {
        return fail()
      }

    default:
      return unreadableTag(rule, UNREADABLE_RULE)
  }
}

/** Without runtime data, only unconditional required rules can be established. */
export function isRequired(
  node: ComponentNode,
  data?: FormData,
  options: EvalOptions = {},
): boolean {
  const rules = rulesOf(node)
  return rules.some(
    (rule) =>
      rule?.key === 'required' &&
      (data === undefined ? !rule.when : guardPasses(rule.when, data, options)),
  )
}

/** The whole counts a length or item bound admits: 2.5 asks for 3 at least and 2 at most. */
export const lowestCount = (bound: number): number => Math.max(0, Math.ceil(bound))
export const highestCount = (bound: number): number => Math.max(0, Math.floor(bound))

export function itemLimits(
  node: ComponentNode,
  data?: FormData,
  options: EvalOptions = {},
): { min: number; max: number } {
  let min = 0
  let max = Number.POSITIVE_INFINITY
  for (const rule of rulesOf(node)) {
    if (rule?.key !== 'minItems' && rule?.key !== 'maxItems') continue
    if (!hasUsableParameter(rule)) continue
    if (data === undefined ? rule.when : !guardPasses(rule.when, data, options)) continue
    if (rule.key === 'minItems') min = Math.max(min, lowestCount(rule.value))
    else max = Math.min(max, highestCount(rule.value))
  }
  return { min, max }
}

export function validateField(
  node: ComponentNode,
  data: FormData,
  options: EvalOptions = {},
): string | undefined {
  if (!node.schema) return undefined
  const held = valueOf(options.row?.values ?? data, dataKeyOf(node))
  if (!matchesFieldType(node.schema.type, held)) return INVALID_TYPE
  const choosing = offersOptions(node)
  for (const rule of rulesOf(node)) {
    const error = checkRule(rule, held, data, options, choosing)
    if (error) return error
  }
  return undefined
}

/**
 * An empty object means the form is valid. Skips hidden components and everything beneath
 * them: a required field the user cannot see must never block a submit.
 */
export function validateForm(
  root: ComponentNode,
  data: FormData,
  options: EvalOptions = {},
): FormErrors {
  /*
   * No prototype: `validateDocument` is not on this path, and on a plain object
   * `errors['__proto__'] = message` runs the setter and adds no key, which reads
   * as a valid form.
   */
  const errors: FormErrors = Object.create(null) as FormErrors

  const visit = (node: ComponentNode, scope: EvalOptions, depth = 0): void => {
    if (!isVisible(node, data, scope)) return

    const path = scope.row?.path ?? NO_ROWS

    // Reported, not returned silently: an unchecked subtree would read as valid.
    if (depth > MAX_TREE_DEPTH) {
      const at = addressOf(path, node.key)
      if (!Object.hasOwn(errors, at)) errors[at] = TOO_DEEP
      return
    }
    const error = validateField(node, data, scope)
    if (error) errors[addressOf(path, node.key)] = error

    if (isRowScope(node)) {
      const stored = valueOf(rowData(data, scope), dataKeyOf(node))

      // Reported rather than read as no rows, which would make every required
      // field inside optional.
      if (stored !== undefined && stored !== null && !Array.isArray(stored)) {
        const at = addressOf(path, node.key)
        if (!Object.hasOwn(errors, at) || errors[at] === INVALID_TYPE) errors[at] = NOT_A_LIST
        return
      }

      const all = rowsOf(stored)

      // Rows come from the data, never from a count the client sends, so the request body
      // decides the work and rows nest multiplicatively. Over the limit the form fails rather
      // than validating a prefix.
      if (all.length > MAX_ROWS) {
        // Keep the repeater's own rule failure, the message a person can act on.
        const at = addressOf(path, node.key)
        if (!Object.hasOwn(errors, at)) errors[at] = TOO_MANY_ROWS
        return
      }

      const rows = all
      rows.forEach((row, index) => {
        const inner: EvalOptions = {
          ...scope,
          row: rowContext(pushRow(path, { key: dataKeyOf(node), index }), row),
        }
        for (const child of childNodesOf(node)) visit(child, inner, depth + 1)
      })
      return
    }

    for (const child of childNodesOf(node)) visit(child, scope, depth + 1)
  }

  visit(root, options)
  return errors
}

function rowData(data: FormData, scope: EvalOptions): FormData {
  return scope.row?.values ?? data
}

export function autoValidateKeys(root: ComponentNode): Set<string> {
  const keys = new Set<string>()
  for (const { node } of flatten(root)) {
    if (node.schema?.autoValidate === true) keys.add(node.key)
  }
  return keys
}

/**
 * Only the answers the form's visible fields hold. Apply when submitting, not to the data
 * as it is held: hiding is often temporary, and must not destroy what someone typed.
 */
export function submittedData(
  root: ComponentNode,
  data: FormData,
  options: EvalOptions = {},
): FormData {
  const collect = (node: ComponentNode, scope: EvalOptions, into: FormData, depth = 0): void => {
    if (depth > MAX_TREE_DEPTH) return
    if (!isVisible(node, data, scope)) return

    const held = scope.row?.values ?? data

    // No row is dropped: a filled-in row is an answer, not a question the form
    // stopped asking. Each row keeps only the answers it still asks for.
    if (isRowScope(node)) {
      const key = dataKeyOf(node)
      const stored = valueOf(held, key)
      const rows = rowsOf(stored)
      const path = scope.row?.path ?? NO_ROWS

      if (!Array.isArray(stored)) return

      // Over the limit `validateForm` fails the form; a projected prefix would pass for the
      // whole list.
      if (rows.length > MAX_ROWS) return

      into[key] = rows.map((row, index) => {
        const inner: EvalOptions = {
          ...scope,
          row: rowContext(pushRow(path, { key: dataKeyOf(node), index }), row),
        }
        const kept: FormData = Object.create(null) as FormData
        for (const child of childNodesOf(node)) collect(child, inner, kept, depth + 1)
        return { ...kept }
      })
      return
    }

    if (node.schema) {
      const key = dataKeyOf(node)
      const value = valueOf(held, key)
      if (value !== undefined) into[key] = value
    }
    for (const child of childNodesOf(node)) collect(child, scope, into, depth + 1)
  }

  const kept: FormData = Object.create(null) as FormData
  collect(root, options, kept)
  return { ...kept }
}

/** No scope checks no question, so an empty list would read as a valid form. */
function assertScopes(scopes: EvalOptions[]): void {
  if (scopes.length === 0) {
    throw new RangeError(
      'No scopes to check the form under. Pass one per step, or [{ context }] for a form with no steps.',
    )
  }
}

/** The answers `submittedData` keeps under any of `scopes`. Throws on an empty list, as `validateAcross` does. */
export function submittedAcross(
  root: ComponentNode,
  data: FormData,
  scopes: EvalOptions[],
): FormData {
  assertScopes(scopes)
  // No prototype, for the reason `validateAcross` has none.
  const merged: FormData = Object.create(null) as FormData

  for (const scope of scopes) {
    for (const [key, value] of Object.entries(submittedData(root, data, scope))) {
      merged[key] ??= value
    }
  }

  return { ...merged }
}

/**
 * Runs `validateForm` under each of `scopes` and merges the errors; where two report one
 * key, the first wins. For submitting a multi-step form, where `validateForm` would skip
 * the steps not on screen and accept the form with their required answers missing.
 *
 * The server builds one scope per step the document names, `contextValues(root, 'step')`,
 * never from the request: a client that names one step would leave the rest unchecked. A form
 * with no steps still needs one scope, `[{ context }]`; an empty list throws.
 */
export function validateAcross(
  root: ComponentNode,
  data: FormData,
  scopes: EvalOptions[],
): FormErrors {
  assertScopes(scopes)
  /*
   * No prototype: `??=` reads before it writes, so on a plain object a field
   * keyed `toString` finds `Object.prototype.toString` and its message is
   * dropped. `validateDocument`'s `RESERVED_KEYS` is not on this path.
   */
  const merged: FormErrors = Object.create(null) as FormErrors

  for (const scope of scopes) {
    for (const [key, message] of Object.entries(validateForm(root, data, scope))) {
      merged[key] ??= message
    }
  }

  return merged
}
