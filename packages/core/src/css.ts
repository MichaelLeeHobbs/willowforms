/**
 * `ComponentNode.css` comes from a document, which is data, so it must be
 * declarations only: anything that could leave its block is refused, not
 * escaped. Keys are escaped rather than refused, because refusing one would
 * break a document that already renders.
 */

import type { ComponentNode, Device } from './types.js'
import { walk } from './tree.js'

export interface StyleSheetOptions {
  /**
   * For a canvas that simulates a width: emits `any` and this device's rules, with no media
   * query.
   */
  device?: Device | undefined
  /**
   * Keys are unique within a document, not a page: without this, one form's rules style
   * another's nodes. The caller puts it on every node as `data-fs-scope`.
   */
  scope?: string | undefined
}

export const DEVICE_QUERY: Record<Exclude<Device, 'any'>, string> = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
}

/** Tokens that can escape, obscure, or extend the generated declaration block. */
const FORBIDDEN = /[{}<@\\]|\/\*|\*\//

/**
 * Whether the block closes every string and bracket it opens. A CSS parser ends a string at a line
 * break and reads on to the matching bracket past any `}`, so either one left open takes in the
 * rules after it. Callers refuse a backslash first, so no quote here is escaped.
 */
function closesWhatItOpens(text: string): boolean {
  let quote: string | undefined
  const closers: string[] = []
  for (const ch of text) {
    if (quote !== undefined) {
      if (ch === '\n' || ch === '\r' || ch === '\f') return false
      if (ch === quote) quote = undefined
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(') closers.push(')')
    else if (ch === '[') closers.push(']')
    else if ((ch === ')' || ch === ']') && closers.pop() !== ch) return false
  }
  return quote === undefined && closers.length === 0
}

/** A named element is drawn above the page while the host runs a view transition, outside the form. */
const LIFTED = /(?<![\w-])view-transition-name\s*:/i

/** Refuses rather than cleans up: a partly kept rule means something its author did not write. */
export function safeDeclarations(text: string | undefined): string | undefined {
  // Documents are external data; a non-string style is simply unusable.
  if (typeof text !== 'string') return undefined
  const trimmed = text.trim()
  if (!trimmed) return undefined
  if (FORBIDDEN.test(trimmed)) return undefined
  if (!closesWhatItOpens(trimmed)) return undefined
  if (FETCHING.test(trimmed)) return undefined
  if (LIFTED.test(trimmed)) return undefined
  return trimmed
}

/**
 * Added to everything `safeDeclarations` refuses, because this judges one value, not a
 * list: `;` would start a second declaration, `!` an unasked `!important`, and no value here
 * needs a control character.
 */
// eslint-disable-next-line no-control-regex
const FORBIDDEN_IN_VALUE = /[;!]|[\u0000-\u001f\u007f]/

/** Resource-producing CSS functions, matched inside vendor-prefixed spellings too. */
const FETCHING = /(url|src|image|image-set|element|cross-fade|filter)\s*\(/i

/**
 * Call at the sink, not at document load: a `computed` binding's value need not appear in
 * the document at all. A host evaluator can hand back any type, and a non-string is refused.
 */
export function safeStyleValue(value: string | undefined): string | undefined {
  const declared = safeDeclarations(value)
  return FORBIDDEN_IN_VALUE.test(declared ?? '') ? undefined : declared
}

/** Escapes what could end the quoted key, close its attribute selector, or open a block or at-rule. */
function escapeKey(key: string): string {
  return key.replace(
    // Control characters on purpose: a raw newline inside a CSS string ends it.
    // eslint-disable-next-line no-control-regex
    /["'\\<{}()[\]@;/]|[\u0000-\u001f\u007f]/g,
    (ch) => '\\' + (ch.codePointAt(0) ?? 0).toString(16).padStart(6, '0') + ' ',
  )
}

/**
 * The scope is a compound, not a descendant, selector so it also matches the
 * root node, which carries both attributes.
 */
function selectorFor(key: string, scope: string | undefined): string {
  const within = scope === undefined ? '' : '[data-fs-scope="' + escapeKey(scope) + '"]'
  return within + '[data-fs-key="' + escapeKey(key) + '"]'
}

export function styleSheetFor(root: ComponentNode, options: StyleSheetOptions = {}): string {
  const { device, scope } = options
  const base: string[] = []
  const queried: Partial<Record<Exclude<Device, 'any'>, string[]>> = {}

  walk(root, (node) => {
    const css = node.css
    if (!css) return

    // An unvalidated document can hold any key, and `escapeKey` throws on a non-string.
    if (typeof node.key !== 'string') return

    const selector = selectorFor(node.key, scope)
    const always = safeDeclarations(css.any)
    if (always) base.push(selector + '{' + always + '}')

    for (const name of ['mobile', 'tablet', 'desktop'] as const) {
      const declarations = safeDeclarations(css[name])
      if (!declarations) continue

      if (device) {
        if (name === device) base.push(selector + '{' + declarations + '}')
        continue
      }
      ;(queried[name] ??= []).push(selector + '{' + declarations + '}')
    }
  })

  const media = (Object.keys(queried) as Exclude<Device, 'any'>[]).map(
    // Stryker disable next-line ArrayDeclaration: every key listed holds a list.
    (name) => '@media ' + DEVICE_QUERY[name] + '{' + (queried[name] ?? []).join('') + '}',
  )

  return [...base, ...media].join('')
}

export function parseDeclarations(text: string | undefined): [string, string][] {
  if (!text) return []

  const out: [string, string][] = []
  for (const part of splitTop(text, ';')) {
    const [name, value] = splitTop(part, ':', 1)
    const trimmed = normaliseName(name)
    if (trimmed && value?.trim()) out.push([trimmed, value.trim()])
  }
  return out
}

/**
 * CSS property names are case-insensitive, but custom property names are not:
 * `--brandColor` and `--brandcolor` are different properties.
 */
function normaliseName(name: string): string {
  const trimmed = name.trim()
  return trimmed.startsWith('--') ? trimmed : trimmed.toLowerCase()
}

const CLOSER: Partial<Record<string, string>> = { '(': ')', '[': ']', '{': '}' }

/** `limit` caps the number of splits, not pieces, so a value keeps its own `:`. */
function splitTop(text: string, separator: string, limit = Infinity): [...string[], string] {
  const parts: string[] = []
  let start = 0
  const closers: string[] = []
  let quote: string | undefined
  let splits = 0

  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i)
    const closer = CLOSER[ch]
    if (quote !== undefined) {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = undefined
      continue
    }
    // A backslash escapes the next character anywhere in CSS, not only in strings.
    if (ch === '\\') i += 1
    else if (ch === '"' || ch === "'") quote = ch
    else if (closer) closers.push(closer)
    else if (ch === closers.at(-1)) closers.pop()
    else if (ch === separator && closers.length === 0 && splits < limit) {
      parts.push(text.slice(start, i))
      start = i + 1
      splits += 1
    }
  }

  return [...parts, text.slice(start)]
}

export function printDeclarations(declarations: [string, string][]): string {
  return declarations.map(([name, value]) => name + ': ' + value).join(';\n')
}

export function setDeclaration(
  text: string | undefined,
  name: string,
  value: string | undefined,
): string {
  const wanted = normaliseName(name)
  const declarations = parseDeclarations(text)
  const trimmed = value?.trim()
  const at = declarations.findIndex(([key]) => key === wanted)

  // In place. Appending instead would reorder the raw text under the author's cursor,
  // and the cascade with it where two properties overlap.
  if (at === -1) {
    if (trimmed) declarations.push([wanted, trimmed])
  } else if (trimmed) {
    declarations[at] = [wanted, trimmed]
  } else {
    declarations.splice(at, 1)
  }

  return printDeclarations(declarations)
}

export function readDeclaration(text: string | undefined, name: string): string {
  const wanted = normaliseName(name)
  return parseDeclarations(text).find(([key]) => key === wanted)?.[1] ?? ''
}
