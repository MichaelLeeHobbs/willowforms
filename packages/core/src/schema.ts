/**
 * A one-way projection of the submitted data, never storage. See
 * [the document model](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/ARCHITECTURE.md#the-document-model).
 */

import { MAX_TREE_DEPTH, childNodesOf, dataKeyOf, labelOf, rulesOf } from './nodes.js'
import { problemText, problemsOf } from './problems.js'
import type { Problem } from './problems.js'
import { FIELD_TYPES, flatten, walk } from './tree.js'
import {
  dateBoundsOf,
  EMAIL,
  MAX_ROWS,
  PATTERN_INPUT_LIMIT,
  UUID,
  hasUsableParameter,
  highestCount,
  isReadableRule,
  isRowScope,
  lowestCount,
  offersOptions,
  patternProblem,
} from './validation.js'
import type { ComponentNode, FieldSchema, FormDocument, ValidationRule } from './types.js'

export interface JsonSchemaProperty {
  type?: string
  const?: boolean
  format?: string
  title?: string
  minLength?: number
  maxLength?: number

  minItems?: number
  maxItems?: number
  minProperties?: number
  maxProperties?: number
  minimum?: number
  maximum?: number
  pattern?: string
  /** Holds each pattern after the first, as `{ pattern }`. */
  allOf?: { pattern: string }[]
  /** On a question that may be left empty: an empty answer of any type, or the typed property. */
  anyOf?: JsonSchemaProperty[]
  items?: JsonSchemaProperty
  properties?: Record<string, JsonSchemaProperty>
  required?: string[]
  /** For host-authored schemas; not inferred from a file field. */
  contentEncoding?: string
}

export interface JsonSchema {
  $schema: string
  type: 'object'
  title?: string
  properties: Record<string, JsonSchemaProperty>
  required?: string[]
}

const DRAFT = 'https://json-schema.org/draft/2020-12/schema'

/**
 * A host's document reaches the export ungated, so an entry may be unreadable: not an
 * object, or a key core does not know. Validation fails every answer under one, and JSON
 * Schema has no keyword for it, so the export leaves it out and reports it.
 */
function readableRulesOf(node: ComponentNode): ValidationRule[] {
  return rulesOf(node).filter(isReadableRule)
}

export const SCHEMA_LOSSES = {
  'schemaLoss.rule': 'an unreadable rule',
  'schemaLoss.type': 'an unreadable data type',
  'schemaLoss.earliest': 'an earliest date',
  'schemaLoss.latest': 'a latest date',
  'schemaLoss.replaced': 'a schema for {dataKey}',
} as const

const lost = /* @__PURE__ */ problemsOf(SCHEMA_LOSSES)

/** JSON Schema's `minimum` and `maximum` apply only to numbers, and it has none for a date. */
const DATE_BOUND_LOSSES = { min: lost('schemaLoss.earliest'), max: lost('schemaLoss.latest') }

interface SchemaLoss {
  key: string
  /** A rule's key, or what the export leaves out that is no rule. */
  rule: string | Problem
}

/**
 * Asks the running engine, as ajv's default `u` flag does, so it is only as strict as that engine.
 * Scoped modifiers such as `(?i:…)` are ES2025: they compile on Node 24 and fail on Node 22 and
 * older browsers, so they are refused whatever this engine says. Compiled, never run, so the
 * matcher's bounds are not needed here.
 */
const SCOPED_MODIFIER = /(?:^|[^\\])(?:\\\\)*\(\?[a-zA-Z-]+:/

function compilesAsEcma(pattern: string): boolean {
  if (SCOPED_MODIFIER.test(pattern)) return false
  try {
    new RegExp(pattern, 'u')
    return true
  } catch {
    return false
  }
}

/**
 * RE2's `.` excludes only a line feed and its `\s` is `[\t\n\f\r ]`; ECMA-262's `.` also excludes
 * `\r`, U+2028 and U+2029, and its `\s` is Unicode whitespace. Those three tokens are written out
 * as the classes RE2 means. Read with RE2's grammar, where a `]` first in a class is literal, and
 * only once the source compiles as ECMA-262, which rules out a range ending at a class escape.
 *
 * A class this writes for `\S` names ASCII characters only, so RE2 and ECMA-262 with or without
 * the `u` flag read it alike: no escape both dialects accept reaches U+10FFFF, and without `u` a
 * literal character beyond U+FFFF is two code units.
 */
const RE2_SPACES = [
  ['\t', '\\t'],
  ['\n', '\\n'],
  ['\f', '\\f'],
  ['\r', '\\r'],
  [' ', ' '],
] as const
const RE2_SPACE = RE2_SPACES.map(([, written]) => written).join('')
/** RE2 reads these as an octal character; with enough groups ECMA-262 reads `\1`–`\7` as a backreference. */
const RE2_OCTAL = /^(?:0[0-7]{0,2}|[1-7][0-7]{1,2})/
/** Syntax outside a class in either dialect. The only octal escape a class can hold is `\0`, as `u` refuses the rest. */
const SYNTAX = /^[$()*+.?[\\\]^{|}]$/

/**
 * A class holding `\S` holds every character but the RE2 whitespace the rest of it leaves out,
 * so it is written as that whitespace's complement, or its complement's when it is negated. The
 * rest is `body` without the `\S`, whose leading `^`, if any, is a literal one.
 */
function notSpaceClass(body: string, negated: boolean): string {
  const rest = new RegExp(`[${body.startsWith('^') ? '\\' : ''}${body}]`, 'u')
  const left = RE2_SPACES.filter(([char]) => !rest.test(char))
    .map(([, written]) => written)
    .join('')
  if (left === '') return negated ? '[^\\s\\S]' : '[\\s\\S]'
  return negated ? `[${left}]` : `[^${left}]`
}

function asEcma(pattern: string): string {
  let out = ''
  let body: string | undefined
  let negated = false
  let notSpace = false
  for (let i = 0; i < pattern.length; i++) {
    const char = pattern.charAt(i)
    let token: string
    if (char === '\\') {
      const next = pattern[i + 1] ?? ''
      const octal = RE2_OCTAL.exec(pattern.slice(i + 1))?.[0]
      if (octal) {
        const named = String.fromCharCode(parseInt(octal, 8))
        token = SYNTAX.test(named) ? '\\' + named : named
        i += octal.length
      } else {
        i++
        if (next === 's') token = body === undefined ? `[${RE2_SPACE}]` : RE2_SPACE
        else if (next !== 'S') token = '\\' + next
        else if (body === undefined) token = `[^${RE2_SPACE}]`
        else {
          notSpace = true
          token = ''
        }
      }
    } else if (body !== undefined) {
      if (char === ']') {
        out += notSpace ? notSpaceClass(body, negated) : `[${negated ? '^' : ''}${body}]`
        body = undefined
        continue
      }
      token = char
    } else if (char === '[') {
      body = ''
      negated = pattern[i + 1] === '^'
      notSpace = false
      if (negated) i++
      if (pattern[i + 1] === ']') {
        body = '\\]'
        i++
      }
      continue
    } else {
      token = char === '.' ? '[^\\n]' : char
    }
    if (body === undefined) out += token
    else body += token
  }
  return out
}

/**
 * The pattern as the JSON Schema export writes it, or undefined when the export cannot carry it:
 * the bounded matcher refuses it, or it uses syntax only RE2 reads.
 */
export function schemaPattern(pattern: string): string | undefined {
  if (patternProblem(pattern) !== undefined) return undefined
  return compilesAsEcma(pattern) ? asEcma(pattern) : undefined
}

function conditionalKeys(root: ComponentNode): Set<string> {
  const keys = new Set<string>()
  for (const { node, parentKey } of flatten(root)) {
    if (node.renderWhen !== undefined || (parentKey !== undefined && keys.has(parentKey)))
      keys.add(node.key)
  }
  return keys
}

/**
 * Every rule `toJsonSchema` drops, overwrites or writes where a validator ignores it,
 * so callers that need to know their export is lossy can ask. `rule` is the rule's
 * key, except for a component whose schema a later one sharing its data key replaces,
 * which is reported as `a schema for <dataKey>`, an unreadable entry, reported as
 * `an unreadable rule`, a data type core does not know, `an unreadable data type`,
 * and a date field's own bounds, `an earliest date` and `a latest date`.
 */
export function unexportableRules(document: FormDocument): { key: string; rule: string }[] {
  return schemaLosses(document).map(({ key, rule }) => ({
    key,
    rule: typeof rule === 'string' ? rule : problemText(rule),
  }))
}

export function schemaLosses(document: FormDocument): SchemaLoss[] {
  const lossy: SchemaLoss[] = []
  const conditional = conditionalKeys(document.root)

  const STRING_RULES = new Set(['pattern', 'email', 'uuid'])

  walk(document.root, (node) => {
    // Asked on the exported type, as `withRule` asks it: `date` and `file` export as
    // `string`.
    const exported = node.schema ? baseType(node.schema.type).type : undefined

    // The form refuses every answer but an empty one, and the export writes `string`.
    if (node.schema && !FIELD_TYPES.has(node.schema.type)) {
      lossy.push({ key: node.key, rule: lost('schemaLoss.type') })
    }
    for (const bound of dateBoundsOf(node)) {
      lossy.push({ key: node.key, rule: DATE_BOUND_LOSSES[bound] })
    }

    for (const rule of rulesOf(node)) {
      if (!isReadableRule(rule)) {
        lossy.push({ key: node.key, rule: lost('schemaLoss.rule') })
        continue
      }
      if (!hasUsableParameter(rule)) {
        lossy.push({ key: node.key, rule: rule.key })
        continue
      }
      if (rule.key === 'pattern' && schemaPattern(rule.value) === undefined) {
        lossy.push({ key: node.key, rule: rule.key })
        continue
      }
      // `url`: the form's check is `URL.canParse` and a scheme allowlist, which no `format` or
      // pattern matches; `format: uri` refuses answers it accepts, such as `https://例え.jp`.
      if (
        rule.key === 'custom' ||
        rule.key === 'matches' ||
        rule.key === 'after' ||
        rule.key === 'url'
      ) {
        lossy.push({ key: node.key, rule: rule.key })
        continue
      }

      if (rule.when || conditional.has(node.key)) {
        lossy.push({ key: node.key, rule: rule.key })
        continue
      }

      const lengthy = exported === 'string' || exported === 'array'
      const numeric = exported === 'number'

      if ((rule.key === 'minLength' || rule.key === 'maxLength') && !lengthy) {
        lossy.push({ key: node.key, rule: rule.key })
        continue
      }
      if ((rule.key === 'minItems' || rule.key === 'maxItems') && exported !== 'array') {
        lossy.push({ key: node.key, rule: rule.key })
        continue
      }
      if ((rule.key === 'min' || rule.key === 'max') && !numeric) {
        lossy.push({ key: node.key, rule: rule.key })
        continue
      }
      if (STRING_RULES.has(rule.key) && exported !== 'string') {
        lossy.push({ key: node.key, rule: rule.key })
      }
    }
  })

  if (isRowScope(document.root)) {
    for (const rule of readableRulesOf(document.root)) {
      if (!lossy.some((l) => l.key === document.root.key && l.rule === rule.key)) {
        lossy.push({ key: document.root.key, rule: rule.key })
      }
    }
  }

  sharedDataKeys(document.root, lossy)
  return lossy
}

/**
 * Sharing a `dataKey` is legal (opposite guards writing one answer), but a JSON
 * Schema property is one property, so in each object the last node `objectFor`
 * visits wins and the earlier ones are lost. A row is an object of its own.
 */
function sharedDataKeys(scope: ComponentNode, lossy: SchemaLoss[], from = 0): void {
  if (!scope || typeof scope !== 'object') return
  const owner = new Map<string, string>()
  const visit = (node: ComponentNode, depth: number): void => {
    if (!node || typeof node !== 'object' || depth > MAX_TREE_DEPTH) return
    if (!node.schema) {
      for (const child of childNodesOf(node)) visit(child, depth + 1)
      return
    }
    const dataKey = dataKeyOf(node)
    const earlier = owner.get(dataKey)
    if (earlier !== undefined)
      lossy.push({ key: earlier, rule: lost('schemaLoss.replaced', { dataKey }) })
    owner.set(dataKey, node.key)
    if (isRowScope(node)) {
      sharedDataKeys(node, lossy, depth)
      return
    }
    for (const child of childNodesOf(node)) visit(child, depth + 1)
  }
  if (scope.schema && !isRowScope(scope)) visit(scope, from)
  else for (const child of childNodesOf(scope)) visit(child, from + 1)
}

function baseType(type: FieldSchema['type']): JsonSchemaProperty {
  switch (type) {
    case 'number':
      return { type: 'number' }
    case 'boolean':
      return { type: 'boolean' }
    case 'date':
      return { type: 'string', format: 'date' }
    case 'array':
      return { type: 'array', items: {} }
    case 'object':
      return { type: 'object' }
    case 'file':
    case 'string':
    default:
      return { type: 'string' }
  }
}

/**
 * ECMA-262's `\s`, the whitespace `trim` removes, written out so a validator whose `\s` differs
 * reads it the same. The characters themselves, not regex escapes: Go's RE2 refuses `\u`, and
 * Java reads `\v` as every vertical space, U+0085 among them.
 */
const SPACE = '\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'

/** The blank text `isEmpty` sees. */
const BLANK_TEXT = `^[${SPACE}]*$`

/**
 * Text holding a character `trim` keeps: what `required` asks of a text answer. Anchored at both
 * ends, like the other patterns here, so a validator that full-matches reads it as one that searches.
 */
const NOT_BLANK_TEXT = `^[${SPACE}]*[^${SPACE}][\\s\\S]*$`

/** The most rows the form checks before it refuses the list, which the schema refuses too. */
function rowsProperty(property: JsonSchemaProperty, items: JsonSchemaProperty): JsonSchemaProperty {
  return { ...property, maxItems: atMost(property.maxItems, MAX_ROWS), items }
}

/** The form's own email check, so the schema accepts exactly the addresses the form does. */
const EMAIL_TEXT = EMAIL.source.replaceAll('\\s', SPACE)

const atLeast = (held: number | undefined, value: number): number =>
  held === undefined ? value : Math.max(held, value)

const atMost = (held: number | undefined, value: number): number =>
  held === undefined ? value : Math.min(held, value)

/**
 * A property has one `pattern`, so each further pattern goes in `allOf`: validation enforces
 * every one.
 */
function withPattern(property: JsonSchemaProperty, pattern: string): JsonSchemaProperty {
  if (property.pattern === undefined) return { ...property, pattern }
  const held = [property.pattern, ...(property.allOf ?? []).map((part) => part.pattern)]
  if (held.includes(pattern)) return property
  return { ...property, allOf: [...(property.allOf ?? []), { pattern }] }
}

/**
 * `lengthOf` in `validation.ts` counts an array's items, and JSON Schema ignores
 * `minLength` on an array, so a length rule on a list becomes `minItems`. Validation enforces
 * every bound a field repeats, so the strictest is the one exported. JSON Schema refuses a count
 * that is negative or not whole, so each is written as the whole count the form enforces.
 */
function withRule(property: JsonSchemaProperty, rule: ValidationRule): JsonSchemaProperty {
  if (!hasUsableParameter(rule)) return property
  const counting = property.type === 'array'

  const measurable = property.type === 'array' || property.type === 'string'

  const comparable = property.type === 'number' || property.type === 'integer'

  switch (rule.key) {
    case 'minLength':
      if (!measurable) return property
      return counting
        ? { ...property, minItems: atLeast(property.minItems, lowestCount(rule.value)) }
        : { ...property, minLength: atLeast(property.minLength, lowestCount(rule.value)) }
    case 'maxLength':
      if (!measurable) return property
      return counting
        ? { ...property, maxItems: atMost(property.maxItems, highestCount(rule.value)) }
        : { ...property, maxLength: atMost(property.maxLength, highestCount(rule.value)) }
    case 'minItems':
      return property.type === 'array'
        ? { ...property, minItems: atLeast(property.minItems, lowestCount(rule.value)) }
        : property
    case 'maxItems':
      return property.type === 'array'
        ? { ...property, maxItems: atMost(property.maxItems, highestCount(rule.value)) }
        : property
    case 'min':
      if (!comparable) return property
      return { ...property, minimum: atLeast(property.minimum, rule.value) }
    case 'max':
      if (!comparable) return property
      return { ...property, maximum: atMost(property.maximum, rule.value) }
    case 'pattern': {
      const pattern = schemaPattern(rule.value)
      if (property.type !== 'string' || pattern === undefined) return property
      const maxLength = atMost(property.maxLength, PATTERN_INPUT_LIMIT)
      return withPattern({ ...property, maxLength }, pattern)
    }
    case 'email':
      return property.type === 'string' ? withPattern(property, EMAIL_TEXT) : property
    case 'uuid':
      return property.type === 'string' ? withPattern(property, UUID.source) : property
    case 'url':
    case 'required':
    case 'matches':
    case 'after':
    case 'custom':
    default:
      return property
  }
}

/**
 * Every answer `isEmpty` counts as empty, one type per branch because Ajv's strict mode refuses a
 * union `type`. A repeater's list is `null` or rows, and anything else fails as `NOT_A_LIST`, so
 * it offers only `null`. Built fresh each time: the export is the caller's to change.
 */
function emptyAnswers(rows: boolean): JsonSchemaProperty[] {
  if (rows) return [{ type: 'null' }]
  return [
    { type: 'null' },
    { type: 'string', pattern: BLANK_TEXT },
    { type: 'array', maxItems: 0 },
    { type: 'object', maxProperties: 0 },
  ]
}

/**
 * JSON Schema's `required` asks only that the key is present, so the empty answers of the
 * property's own type that `isEmpty` sees are refused here: blank text, an empty list and an
 * object with no fields. `null` already fails every type but `null`.
 */
function refusingEmpty(property: JsonSchemaProperty): JsonSchemaProperty {
  switch (property.type) {
    case 'string':
      return withPattern(property, NOT_BLANK_TEXT)
    case 'array':
      return { ...property, minItems: atLeast(property.minItems, 1) }
    case 'object':
      return { ...property, minProperties: 1 }
    default:
      return property
  }
}

/**
 * Validation passes every rule but `required`, and the type check, on an empty answer, and
 * `submittedData` keeps a visible field's `null`, blank text or empty list, so the empty answers
 * are offered beside the typed property.
 */
function acceptingEmpty(property: JsonSchemaProperty, rows: boolean): JsonSchemaProperty {
  const { title, ...typed } = property
  const accepting: JsonSchemaProperty = { anyOf: [...emptyAnswers(rows), typed] }
  return title === undefined ? accepting : { title, ...accepting }
}

function titleOf(node: ComponentNode): string | undefined {
  const label = labelOf(node)
  if (label?.kind === 'static' && typeof label.value === 'string' && label.value) return label.value
  return undefined
}

/**
 * The JSON Schema of a form's submitted data. `unexportableRules` names what it cannot carry.
 *
 * Run its patterns with a linear-time engine such as RE2, which Ajv takes as `code.regExp`. An
 * author's pattern needs time proportional to the answer in the form's own matcher, and can need
 * exponential time in JavaScript's `RegExp`, which a JSON Schema validator uses by default.
 */
export function toJsonSchema(document: FormDocument): JsonSchema {
  if (!document.root || typeof document.root !== 'object') {
    return { $schema: DRAFT, type: 'object', properties: {} }
  }

  if (isRowScope(document.root)) {
    const row = objectFor(document.root)
    const items: JsonSchemaProperty = { type: 'object', properties: row.properties }
    if (row.required.length > 0) items.required = row.required

    // The root's own rules are reported, never exported, so it is never required here.
    const rows = acceptingEmpty(rowsProperty({ type: 'array' }, items), true)
    const dataKey = dataKeyOf(document.root)
    const schema: JsonSchema = {
      $schema: DRAFT,
      type: 'object',
      properties: { ...{ [dataKey]: rows } },
    }
    if (document.name) schema.title = document.name
    return schema
  }

  const shape = objectFor(document.root)

  const schema: JsonSchema = { $schema: DRAFT, type: 'object', properties: shape.properties }
  if (document.name) schema.title = document.name
  if (shape.required.length > 0) schema.required = shape.required
  return schema
}

function objectFor(
  root: ComponentNode,

  from = 0,
  conditional = conditionalKeys(root),
): {
  properties: Record<string, JsonSchemaProperty>
  required: string[]
} {
  const properties: Record<string, JsonSchemaProperty> = Object.create(null) as Record<
    string,
    JsonSchemaProperty
  >
  const required: string[] = []
  /** The data keys whose property, as last written, is a repeater's list of rows. */
  const lists = new Set<string>()

  const visit = (node: ComponentNode, depth: number): void => {
    // The document may be ungated, so the walk is bounded like `validateDocument`.
    if (!node || typeof node !== 'object' || depth > MAX_TREE_DEPTH) return

    const field = node.schema
    if (!field) {
      for (const child of childNodesOf(node)) visit(child, depth + 1)
      return
    }

    let property = baseType(field.type)
    const title = titleOf(node)
    if (title) property = { ...property, title }

    const dataKey = dataKeyOf(node)

    for (const rule of readableRulesOf(node)) {
      if (rule.when || conditional.has(node.key)) continue
      property = withRule(property, rule)
      if (rule.key === 'required') {
        if (!required.includes(dataKey)) required.push(dataKey)
        if (property.type === 'boolean' && !offersOptions(node)) {
          property = { ...property, const: true }
        }
      }
    }

    if (isRowScope(node)) {
      const row = objectFor(node, depth, conditional)
      const items: JsonSchemaProperty = { type: 'object', properties: row.properties }
      if (row.required.length > 0) items.required = row.required
      properties[dataKey] = rowsProperty(property, items)
      lists.add(dataKey)
      return
    }

    properties[dataKey] = property
    lists.delete(dataKey)
    for (const child of childNodesOf(node)) visit(child, depth + 1)
  }

  // The document's root can itself be a field. `from` is `root`'s own depth, counted as
  // `walk` counts it, so this reaches the nodes `unexportableRules` checks and no others.
  if (root.schema && !isRowScope(root)) visit(root, from)
  else for (const child of childNodesOf(root)) visit(child, from + 1)

  // Per data key, not per component: components sharing one write one answer, and the form
  // refuses it empty if any of them requires it.
  for (const [dataKey, property] of Object.entries(properties)) {
    properties[dataKey] = required.includes(dataKey)
      ? refusingEmpty(property)
      : acceptingEmpty(property, lists.has(dataKey))
  }

  // Spread on the way out, so a caller gets an ordinary object that still
  // holds a key named after something on `Object.prototype`.
  return { properties: { ...properties }, required }
}
