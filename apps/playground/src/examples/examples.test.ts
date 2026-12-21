import { describe, expect, it } from 'vitest'
import {
  applyChange,
  contextValues,
  DEFAULT_MESSAGES,
  evaluatorKeys,
  flatten,
  languageTag,
  loadDocument,
  validateForm,
} from '@willowforms/core'
import { htmlKit } from '@willowforms/kit-html'
import { muiKit } from '@willowforms/kit-mui'
import { SAMPLE_DOCUMENT } from '../sample.js'
import { EXAMPLES, UNLISTED_EXAMPLES } from './index.js'

describe('playground example documents', () => {
  it.each([...EXAMPLES, ...UNLISTED_EXAMPLES])(
    '$title loads unchanged and uses components in both kits',
    ({ document }) => {
      const loaded = loadDocument(JSON.parse(JSON.stringify(document)))
      expect(loaded).toMatchObject({ ok: true })
      expect(loaded.ok && loaded.document).toEqual(document)
      for (const { node } of flatten(document.root)) {
        expect(htmlKit.components.some((def) => def.type === node.type)).toBe(true)
        expect(muiKit.components.some((def) => def.type === node.type)).toBe(true)
      }
      expect(evaluatorKeys(document.root)).toEqual([])
    },
  )

  it.each([...EXAMPLES, ...UNLISTED_EXAMPLES])(
    '$title has text in every language for what it translates',
    ({ document }) => {
      const keys = flatten(document.root)
        .flatMap(({ node }) => [
          ...Object.values(node.props),
          ...(node.schema?.validations ?? []).map((rule) => rule.message),
        ])
        .flatMap((value) => (typeof value === 'object' && value.kind === 'i18n' ? [value.key] : []))

      for (const language of document.languages) {
        const bundle = document.translations[languageTag(language)] ?? {}
        expect(keys.filter((key) => !bundle[key])).toEqual([])
      }
    },
  )

  it.each([...EXAMPLES, { title: 'The sample', document: SAMPLE_DOCUMENT }])(
    '$title starts its headings at level 1 and skips no level',
    ({ document }) => {
      const levels = flatten(document.root).flatMap(({ node }) => {
        const level = node.props['level']
        return node.type === 'Heading' &&
          level?.kind === 'static' &&
          typeof level.value === 'string'
          ? [Number(level.value.slice(1))]
          : []
      })
      expect(levels[0]).toBe(1)
      const skips = levels.filter((level, at) => at > 0 && level > levels[at - 1]! + 1)
      expect(skips).toEqual([])
    },
  )

  it('translates every field label and rule message in the bilingual workshop', () => {
    const { document } = EXAMPLES.find((example) => example.id === 'workshop-enrollment')!
    expect(document.languages.map(languageTag)).toEqual(['en-US', 'fr-CA'])

    const fields = flatten(document.root).flatMap(({ node }) => (node.schema ? [node] : []))
    expect(fields).toHaveLength(6)
    for (const { key, props, schema } of fields) {
      expect(props['label'], key).toHaveProperty('kind', 'i18n')
      for (const rule of schema?.validations ?? [])
        expect(rule.message, key + ' ' + rule.key).toHaveProperty('kind', 'i18n')
    }
  })

  it('words a missing answer itself only in the example that translates it', () => {
    const errors = (id: string, key: string): string | undefined => {
      const { root, translations, defaultLanguage } = EXAMPLES.find(
        (example) => example.id === id,
      )!.document
      const messages = translations[defaultLanguage] ?? {}
      return validateForm(root, {}, { context: { step: 'About you' }, messages })[key]?.message
    }
    expect(errors('job-application', 'fullName')).toBe(DEFAULT_MESSAGES.required)
    expect(errors('workshop-enrollment', 'participant')).toBe('Please complete this field.')
  })

  it('keeps example identifiers distinct for independent saved designs', () => {
    const ids = [...EXAMPLES, ...UNLISTED_EXAMPLES].map((example) => example.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each([htmlKit, muiKit])(
    'catalogues every $name component but the root and Radio item',
    (kit) => {
      const catalogue = UNLISTED_EXAMPLES.find((example) => example.id === 'catalogue')!.document
      const rendered = new Set(flatten(catalogue.root).map(({ node }) => node.type))
      const missing = kit.components
        .filter((def) => !def.root && def.type !== 'RadioItem')
        .filter((def) => !rendered.has(def.type))
        .map((def) => def.type)
      expect(missing).toEqual([])
    },
  )

  it('applies conditional follow-up requirements only when requested', () => {
    const document = EXAMPLES.find((example) => example.id === 'customer-feedback')!.document
    expect(validateForm(document.root, { rating: 'Good', contactMe: false })).toEqual({})
    expect(validateForm(document.root, { rating: 'Good', contactMe: true })).toHaveProperty(
      'replyEmail',
    )
    expect(
      validateForm(document.root, {
        rating: 'Good',
        contactMe: true,
        replyEmail: 'reader@example.com',
      }),
    ).toEqual({})
  })

  it('addresses expense answers and errors in the correct repeated row', () => {
    const document = EXAMPLES.find((example) => example.id === 'expense-report')!.document
    const data = applyChange({ expenses: [{}] }, 'expenses[0].amount', -5)
    expect(data).toEqual({ expenses: [{ amount: -5 }] })
    expect(validateForm(document.root, data)).toHaveProperty('expenses[0].amount')
  })

  it('asks an expense report for at least one expense', () => {
    const { root } = EXAMPLES.find((example) => example.id === 'expense-report')!.document
    expect(validateForm(root, {})).toHaveProperty(
      ['expensesList', 'message'],
      'Add at least one expense.',
    )
    expect(validateForm(root, { expenses: [{}] })).not.toHaveProperty('expensesList')
  })

  it.each(['exteriorStatus', 'controlsStatus', 'connectionsStatus', 'accessoriesStatus'])(
    'asks for the issues found when %s needs attention',
    (status) => {
      const { root } = EXAMPLES.find((example) => example.id === 'equipment-inspection')!.document
      const answers = {
        exteriorStatus: 'Pass',
        controlsStatus: 'Pass',
        connectionsStatus: 'Not applicable',
        accessoriesStatus: 'Pass',
      }
      expect(validateForm(root, answers)).not.toHaveProperty('findingsList')
      expect(validateForm(root, { ...answers, [status]: 'Needs attention' })).toHaveProperty(
        ['findingsList', 'message'],
        'Record at least one issue.',
      )
    },
  )

  it('declares three distinct pages for the application', () => {
    const document = EXAMPLES.find((example) => example.id === 'job-application')!.document
    expect(contextValues(document.root, 'step')).toEqual([
      'About you',
      'Experience and interests',
      'Practical details',
    ])
    expect(validateForm(document.root, {}, { context: { step: 'About you' } })).toHaveProperty(
      'fullName',
    )
    expect(
      validateForm(document.root, {}, { context: { step: 'Practical details' } }),
    ).not.toHaveProperty('fullName')
  })
})
