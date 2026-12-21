import { describe, expect, it } from 'vitest'
import { prop } from '@willowforms/core'
import type { ComponentNode } from '@willowforms/core'

import { ownText, withText } from './names.js'

const form = {
  defaultLanguage: 'en',
  translations: { en: { greeting: 'Hello', blank: ' ' }, fr: { greeting: 'Bonjour' } },
}
const textOf = (props: unknown): string =>
  ownText({ key: 'a', type: 'TextField', props } as ComponentNode, form)

describe('ownText', () => {
  it('reads the label, then the text, then the title', () => {
    expect(textOf({ title: prop('C'), text: prop('B'), label: prop('A') })).toBe('A')
    expect(textOf({ title: prop('C'), text: prop('B') })).toBe('B')
    expect(textOf({ title: prop('C') })).toBe('C')
  })

  it('passes over a blank one', () => {
    expect(
      textOf({ label: prop('  '), text: { kind: 'i18n', key: 'blank' }, title: prop('C') }),
    ).toBe('C')
  })

  it('reads a translated label in the default language', () => {
    expect(textOf({ label: { kind: 'i18n', key: 'greeting' } })).toBe('Hello')
  })

  it('has nothing to show for a missing translation, an expression or props that are not an object', () => {
    expect(textOf({ label: { kind: 'i18n', key: 'gone' } })).toBe('')
    expect(textOf({ label: { kind: 'computed', expression: 'a' } })).toBe('')
    expect(textOf({ label: prop(12) })).toBe('')
    expect(textOf(null)).toBe('')
  })

  it('puts a long text on one line and cuts it to 60 characters', () => {
    expect(textOf({ label: prop('one\n two') })).toBe('one two')
    expect(textOf({ label: prop('x'.repeat(60)) })).toBe('x'.repeat(60))
    expect(textOf({ label: prop('😀'.repeat(60)) })).toBe('😀'.repeat(60))
    expect(textOf({ label: prop('x'.repeat(61)) })).toBe('x'.repeat(59) + '…')
    expect(textOf({ label: prop('😀'.repeat(61)) })).toBe('😀'.repeat(59) + '…')
  })
})

describe('withText', () => {
  it('puts the words before the key, and leaves out words that only repeat it', () => {
    expect(withText('textField', 'Full name')).toBe('Full name — textField')
    expect(withText('email', 'email')).toBe('email')
    expect(withText('email', undefined)).toBe('email')
  })
})
