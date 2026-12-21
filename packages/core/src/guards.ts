// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function isRecord(value: unknown): value is Record<string, unknown> {
  // eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * False for a `Map`, `Date` or class instance. True for a plain object of any realm: a sandbox in a
 * frame or a `vm` context returns objects whose prototype is its own `Object.prototype`, not this one.
 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false
  const prototype: unknown = Object.getPrototypeOf(value)
  return prototype === null || Object.getPrototypeOf(prototype) === null
}
