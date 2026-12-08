export type CopyOutcome = 'copied' | 'unavailable' | 'refused'

/** Never throws or rejects; every failure is an outcome for the caller to explain. */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export async function copyText(text: string): Promise<CopyOutcome> {
  // `navigator.clipboard` is typed as always present, but browsers omit it
  // outside secure contexts.
  const clipboard: Clipboard | undefined =
    typeof navigator === 'undefined' ? undefined : navigator.clipboard
  if (typeof clipboard?.writeText !== 'function') return 'unavailable'
  try {
    await clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'refused'
  }
}
