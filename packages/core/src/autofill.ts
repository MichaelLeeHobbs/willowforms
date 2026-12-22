import type { PropOption } from './kit.js'

/*
 * The purposes WCAG 2.2 lists for success criterion 1.3.5, by their HTML autofill names
 * (https://www.w3.org/TR/WCAG22/#input-purposes). Passwords, payment cards and a payment's amount and
 * currency are left out: no standard component masks what is typed, and a form must not invite a
 * browser to fill them in. So are the two halves of a local phone number.
 */
const ONE_LINE: PropOption[] = [
  { label: 'Full name', value: 'name' },
  { label: 'Title before the name (Dr, Ms)', value: 'honorific-prefix' },
  { label: 'First name', value: 'given-name' },
  { label: 'Middle name', value: 'additional-name' },
  { label: 'Last name', value: 'family-name' },
  { label: 'Suffix after the name (Jr, PhD)', value: 'honorific-suffix' },
  { label: 'Nickname', value: 'nickname' },
  { label: 'Email address', value: 'email' },
  { label: 'Phone number', value: 'tel' },
  { label: 'Phone: country code', value: 'tel-country-code' },
  { label: 'Phone: number without country code', value: 'tel-national' },
  { label: 'Phone: area code', value: 'tel-area-code' },
  { label: 'Phone: number without area code', value: 'tel-local' },
  { label: 'Phone: extension', value: 'tel-extension' },
  { label: 'Address: line 1', value: 'address-line1' },
  { label: 'Address: line 2', value: 'address-line2' },
  { label: 'Address: line 3', value: 'address-line3' },
  { label: 'Address: state, province or region', value: 'address-level1' },
  { label: 'Address: city or town', value: 'address-level2' },
  { label: 'Address: district', value: 'address-level3' },
  { label: 'Address: smaller area', value: 'address-level4' },
  { label: 'Address: postal or ZIP code', value: 'postal-code' },
  { label: 'Country name', value: 'country-name' },
  { label: 'Country code (two letters)', value: 'country' },
  { label: 'Birthday', value: 'bday' },
  { label: 'Birthday: day', value: 'bday-day' },
  { label: 'Birthday: month', value: 'bday-month' },
  { label: 'Birthday: year', value: 'bday-year' },
  { label: 'Gender', value: 'sex' },
  { label: 'Preferred language', value: 'language' },
  { label: 'Company or organization', value: 'organization' },
  { label: 'Job title', value: 'organization-title' },
  { label: 'Username', value: 'username' },
  { label: 'Website', value: 'url' },
  { label: 'Photo address', value: 'photo' },
  { label: 'Instant messaging address', value: 'impp' },
]
const NOT_SET: PropOption = { label: 'Not set', value: '' }
const only = (...values: string[]): PropOption[] =>
  ONE_LINE.filter(({ value }) => typeof value === 'string' && values.includes(value))

/** The purposes to offer for each kind of field, by what HTML lets that control hold. */
export const AUTOFILL_PURPOSES = {
  text: [NOT_SET, ...ONE_LINE],
  lines: [NOT_SET, { label: 'Street address', value: 'street-address' }],
  date: [NOT_SET, ...only('bday')],
} satisfies Record<string, PropOption[]>

const KNOWN = new Set(
  Object.values(AUTOFILL_PURPOSES)
    .flatMap((offered) => offered.map(({ value }) => value))
    .filter((value) => value !== ''),
)

/** The `autocomplete` a control states, or undefined for anything not offered. */
export const autofillPurpose = (value: unknown): string | undefined =>
  typeof value === 'string' && KNOWN.has(value) ? value : undefined
