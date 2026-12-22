import { jsonToString } from '@willowforms/core'
import { autofillPurpose } from '@willowforms/core/internal'
import type { JsonValue } from '@willowforms/core'
import type { NodeEventHandlers } from './index.js'

export { fillText } from '@willowforms/core'

export const str = (v: unknown, fallback = ''): string => {
  const text = typeof v === 'string' ? v : jsonToString(v as JsonValue | undefined)
  return text === '' ? fallback : text
}

/**
 * React leaves the text of a number input alone while its `value` is an equal number, and rewrites
 * it when `value` is a string: `1.0`, on the way to `1.05`, would become `1`.
 */
export const numberInputValue = (v: JsonValue | undefined): number | string =>
  typeof v === 'number' && Number.isFinite(v) ? v : jsonToString(v)

/** ARIA exposes required state without enabling a second, browser-owned validator. */
export const requiredProps = (required: boolean): { 'aria-required'?: true } =>
  required ? { 'aria-required': true } : {}

/** A field's `autocomplete` property for its control, or nothing for a value no kit offers. */
export const autofillProps = (value: unknown): { autoComplete?: string } => {
  const purpose = autofillPurpose(value)
  return purpose ? { autoComplete: purpose } : {}
}

export const bool = (v: unknown): boolean => v === true

/**
 * `NaN` and `Infinity` reach a prop (`1e999` parses as `Infinity`, an expression can return
 * either), and neither is a usable width or `aria-valuenow`.
 */
export const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback

export const changed = (
  onChange: (value: JsonValue) => void,
  events: NodeEventHandlers | undefined,
  value: JsonValue,
): void => {
  onChange(value)
  events?.onChange?.(value)
}
