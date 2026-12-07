/** A nameless language is supported, not broken; callers fall back to its tag. */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function nameOf(language: { name?: unknown }): string {
  return typeof language.name === 'string' ? language.name.trim() : ''
}
