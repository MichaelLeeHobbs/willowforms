// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function isRecord(value: unknown): value is Record<string, unknown> {
  // eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
