/**
 * Guards the record as well as the bundle: a host's document reaches the panels
 * even when `validateDocument` rejects it (see `store.ts`).
 */
export function bundleFor(
  translations: Record<string, Record<string, string>>,
  tag: string,
): Record<string, string> {
  if (!translations || typeof translations !== 'object') return {}
  const bundle = Object.hasOwn(translations, tag) ? translations[tag] : undefined
  return bundle && typeof bundle === 'object' ? bundle : {}
}

export function textFor(bundle: Record<string, string>, key: string): string {
  if (!Object.hasOwn(bundle, key)) return ''
  const held = bundle[key]
  return typeof held === 'string' ? held : ''
}
