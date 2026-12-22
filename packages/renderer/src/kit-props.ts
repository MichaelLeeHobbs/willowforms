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

// What a browser accepts as an input's value. A date runs from year 1 to the last day a `Date` can
// hold: the form's own date check stops at year 9999, which a person can type past.
const NUMBER_TEXT = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i
const DATE_TEXT = /^(\d{4,6})-(\d{2})-(\d{2})$/

function browserShowsDate(text: string): boolean {
  const [year = 0, month = 0, day = 0] = DATE_TEXT.exec(text)?.slice(1).map(Number) ?? []
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return year > 0 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

const browserShows = (native: 'number' | 'date', text: string): boolean =>
  native === 'number'
    ? NUMBER_TEXT.test(text) && Number.isFinite(Number(text))
    : browserShowsDate(text)

/**
 * The `type` for a number or date input. A browser blanks one whose value it cannot read, so an
 * answer of another kind, such as one from before a question changed type, gets a text box: the
 * respondent can see what the form holds and correct it.
 */
export const inputType = <T extends 'number' | 'date'>(
  native: T,
  held: JsonValue | undefined,
): T | 'text' => {
  const text = jsonToString(held)
  return text === '' || browserShows(native, text) ? native : 'text'
}

/** The answer in a number field's text: a number, `null` for none, or the text while it is neither. */
export const numberAnswer = (text: string): JsonValue => {
  if (text === '') return null
  const number = Number(text)
  return text.trim() !== '' && Number.isFinite(number) ? number : text
}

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
