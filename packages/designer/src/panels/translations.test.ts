import { describe, expect, it } from 'vitest'
import type { FormDocument } from '@willowforms/core'

import { freshKey, keysInUse } from './translations.js'

type Keyed = Pick<FormDocument, 'root' | 'translations'>

describe('keysInUse', () => {
  it('collects a property binding, a list label, a rule message and a bundle key, each from its own place', () => {
    const document: Keyed = {
      root: {
        key: 'root',
        type: 'Screen',
        props: {},
        children: [
          {
            key: 'colour',
            type: 'Select',
            props: {
              label: { kind: 'i18n', key: 'bound' },
              options: {
                kind: 'static',
                value: [{ label: 'Red', value: 'r', labelKey: 'listed' }],
              },
            },
            schema: {
              type: 'string',
              validations: [{ key: 'required', message: { kind: 'i18n', key: 'ruled' } }],
            },
          },
        ],
      },
      translations: { fr: { held: 'Texte' } },
    }

    expect([...keysInUse(document)].sort()).toEqual(['bound', 'held', 'listed', 'ruled'])
  })

  it('reads a malformed host document without throwing', () => {
    const document = {
      root: { key: 'root', type: 'Screen', props: null, schema: { validations: 'no' } },
      translations: { fr: null },
    } as unknown as Keyed

    expect(keysInUse(document).size).toBe(0)
  })
})

describe('freshKey', () => {
  it('keeps the base while it is free and numbers past what is taken', () => {
    expect(freshKey('email_label', new Set())).toBe('email_label')
    expect(freshKey('email_label', new Set(['email_label', 'email_label_2']))).toBe('email_label_3')
    expect(freshKey('email_custom_message', new Set(), 2)).toBe('email_custom_message_2')
  })
})
