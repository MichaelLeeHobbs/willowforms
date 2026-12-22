import { flatten, isRecord } from '@willowforms/core'
import type { FormDocument } from '@willowforms/core'

export function i18nKey(value: unknown): string | undefined {
  return isRecord(value) && value['kind'] === 'i18n' && typeof value['key'] === 'string'
    ? value['key']
    : undefined
}

function labelKeys(value: unknown): unknown[] {
  if (!isRecord(value) || value['kind'] !== 'static' || !Array.isArray(value['value'])) return []
  return value['value'].map((entry) => (isRecord(entry) ? entry['labelKey'] : undefined))
}

/**
 * Every key the document binds, in a property, a list label or a rule's message, and every key a
 * language holds text for. A seed passes all of them so a new binding never lands on text it did
 * not write (docs/spec/07-bindings.md "Keys").
 */
export function keysInUse(document: Pick<FormDocument, 'root' | 'translations'>): Set<string> {
  const found: unknown[] = []
  for (const { node } of flatten(document.root)) {
    for (const value of Object.values(isRecord(node.props) ? node.props : {})) {
      found.push(i18nKey(value), ...labelKeys(value))
    }
    const rules: unknown = node.schema?.validations
    if (Array.isArray(rules))
      found.push(...rules.map((rule) => isRecord(rule) && i18nKey(rule['message'])))
  }
  const bundles: unknown = document.translations
  for (const bundle of Object.values(isRecord(bundles) ? bundles : {})) {
    if (isRecord(bundle)) found.push(...Object.keys(bundle))
  }
  return new Set(found.filter((key): key is string => typeof key === 'string' && key !== ''))
}

/** `base`, else `base_N` counting from `from`, whichever `taken` does not hold. */
export function freshKey(base: string, taken: ReadonlySet<string>, from = 1): string {
  const at = (n: number): string => (n === 1 ? base : base + '_' + String(n))
  let n = from
  while (taken.has(at(n))) n++
  return at(n)
}

/**
 * Guards the record as well as the bundle: a host's document reaches the panels
 * even when `validateDocument` rejects it (see `store.ts`).
 */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function bundleFor(
  translations: Record<string, Record<string, string>>,
  tag: string,
): Record<string, string> {
  if (!translations || typeof translations !== 'object') return {}
  const bundle = Object.hasOwn(translations, tag) ? translations[tag] : undefined
  return bundle && typeof bundle === 'object' ? bundle : {}
}

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function textFor(bundle: Record<string, string>, key: string): string {
  if (!Object.hasOwn(bundle, key)) return ''
  const held = bundle[key]
  return typeof held === 'string' ? held : ''
}
