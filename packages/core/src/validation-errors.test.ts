import { describe, expect, it } from 'vitest'

import { unexportableRules } from './schema.js'
import { createDocument } from './factory.js'
import { NO_ROWS, rowContext } from './rows.js'
import type { ComponentNode, FormError, JsonValue, PropValue, ValidationRule } from './types.js'
import {
  MAX_ROWS,
  UNREADABLE_RULE,
  applyRule,
  patternProblem,
  validateField,
  validateForm,
} from './validation.js'
import type { EvalOptions } from './validation.js'
import { MAX_TREE_DEPTH } from './nodes.js'

describe('what a failed answer reports beside its message', () => {
  it.each<[ValidationRule, JsonValue, FormError]>([
    [{ key: 'required' }, '', { code: 'required', message: 'This field is required.' }],
    [
      { key: 'minLength', value: 7 },
      '555',
      { code: 'minLength', message: 'Too short. The minimum length is 7.', limit: 7 },
    ],
    [
      { key: 'maxLength', value: 2 },
      '555',
      { code: 'maxLength', message: 'Too long. The maximum length is 2.', limit: 2 },
    ],
    [
      { key: 'minItems', value: 2 },
      ['a'],
      { code: 'minItems', message: 'Add more items. The minimum is 2.', limit: 2 },
    ],
    [
      { key: 'maxItems', value: 1 },
      ['a', 'b'],
      { code: 'maxItems', message: 'Remove some items. The maximum is 1.', limit: 1 },
    ],
    [{ key: 'min', value: 0.5 }, 0, { code: 'min', message: 'Enter 0.5 or more.', limit: 0.5 }],
    [{ key: 'max', value: 40 }, 41, { code: 'max', message: 'Enter 40 or less.', limit: 40 }],
    [{ key: 'pattern', value: '^a' }, 'b', { code: 'pattern', message: 'Invalid format.' }],
  ])('names the rule, and its limit when it has one: %j', (rule, answer, error) => {
    expect(applyRule(rule, answer, {})).toStrictEqual(error)
  })

  it('names the whole count a fractional length bound asks for', () => {
    expect(applyRule({ key: 'minLength', value: 2.5 }, 'ab', {})?.limit).toBe(3)
    expect(applyRule({ key: 'maxLength', value: 2.5 }, 'abc', {})?.limit).toBe(2)
  })

  it.each<ValidationRule['key']>(['minLength', 'maxLength', 'minItems', 'maxItems', 'min', 'max'])(
    'names no limit for a %s rule whose bound is not a number, since no answer satisfies it',
    (key) => {
      const rule = { key, value: 'three' } as unknown as ValidationRule

      expect(applyRule(rule, ['a'], {})).toStrictEqual({ code: key, message: UNREADABLE_RULE })
    },
  )

  it('names the structural failures, which come from no rule', () => {
    const list: ComponentNode = {
      key: 'lineList',
      dataKey: 'lines',
      type: 'Repeater',
      props: {},
      schema: { type: 'array' },
      children: [],
    }
    const text = (validations: unknown[]): ComponentNode =>
      ({ key: 'a', type: 'TextField', props: {}, schema: { type: 'string', validations } }) as never
    const codeOf = (root: ComponentNode, data: Record<string, JsonValue>): string[] =>
      Object.values(validateForm(root, data)).map((error) => error.code)

    expect(codeOf(text([]), { a: 5 })).toEqual(['invalidType'])
    expect(codeOf(text([{ key: 'future' }]), { a: 'x' })).toEqual(['unreadableRule'])
    expect(codeOf(list, { lines: 'nope' })).toEqual(['notAList'])
    let deep = text([])
    for (let depth = 0; depth <= MAX_TREE_DEPTH; depth += 1) {
      deep = { key: 'box' + String(depth), type: 'Box', props: {}, children: [deep] }
    }
    expect(codeOf(deep, {})).toEqual(['tooDeep'])
    expect(codeOf(list, { lines: Array.from({ length: MAX_ROWS + 1 }, () => ({})) })).toEqual([
      'tooManyRows',
    ])
  })
})

describe("the limit in an author's own message", () => {
  const max = (message: string | PropValue): ValidationRule => ({ key: 'max', value: 40, message })

  it.each<[string, string | PropValue]>([
    ['plain text', 'At most {limit} hours'],
    ['a static value', { kind: 'static', value: 'At most {limit} hours' }],
    ['a translation', { kind: 'i18n', key: 'hours' }],
    ['a computed message', { kind: 'computed', expression: 'x' }],
  ])('is written in place of {limit} in %s', (_, message) => {
    const error = applyRule(
      max(message),
      41,
      {},
      {
        messages: { hours: 'At most {limit} hours' },
        evaluate: () => 'At most {limit} hours',
      },
    )

    expect(error?.message).toBe('At most 40 hours')
  })

  it('leaves braces that name nothing as the author wrote them', () => {
    expect(applyRule(max('{max} of {limit}'), 41, {})?.message).toBe('{max} of 40')
    const required: ValidationRule = { key: 'required', message: 'Give {limit}' }
    expect(applyRule(required, '', {})?.message).toBe('Give {limit}')
  })
})

describe('VAL-MSG-08: a rule that compares two answers names the other question', () => {
  type Compare = Extract<ValidationRule, { field: string }>
  const text = (value: string): PropValue => ({ kind: 'static', value })
  const ask = (key: string, props: ComponentNode['props'], rule?: Compare): ComponentNode => ({
    key,
    type: 'TextField',
    props,
    schema: { type: 'string', validations: rule ? [rule] : [] },
  })
  const formOf = (...children: ComponentNode[]): ComponentNode => ({
    key: 'root',
    type: 'Screen',
    props: {},
    children,
  })
  const same: Compare = { key: 'matches', field: 'first' }
  const data = { first: 'b', second: 'a' }
  const failed = (rule: Compare, ...others: ComponentNode[]): FormError | undefined =>
    validateForm(formOf(...others, ask('second', {}, rule)), data, {
      messages: { 'first.label': 'Mot de passe' },
    })['second']
  const said = (rule: Compare, ...others: ComponentNode[]): string | undefined =>
    failed(rule, ...others)?.message

  it.each<[Compare['key'], string]>([
    ['matches', 'Must match "Password".'],
    ['after', 'Must be later than "Password".'],
  ])('in the default message of %s', (key, message) => {
    expect(said({ key, field: 'first' }, ask('first', { label: text('Password') }))).toBe(message)
  })

  it('by its translated label, and by its text where it has no label', () => {
    const translated = ask('first', { label: { kind: 'i18n', key: 'first.label' } })
    expect(said(same, translated)).toBe('Must match "Mot de passe".')
    expect(said(same, ask('first', { text: text('Accept') }))).toBe('Must match "Accept".')
  })

  it.each<Compare['key']>(['matches', 'after'])(
    'on the error of %s as `field`, so a host can word it, whoever wrote the message',
    (key) => {
      const rule: Compare = { key, field: 'first' }
      const translated = ask('first', { label: { kind: 'i18n', key: 'first.label' } })
      expect(failed(rule, translated)).toMatchObject({ code: key, field: 'Mot de passe' })
      expect(failed({ ...rule, message: 'Try again' }, translated)).toEqual({
        code: key,
        message: 'Try again',
        field: 'Mot de passe',
      })
    },
  )

  it('never by a translation key, when the caller passes no translations', () => {
    const first = ask('first', { label: { kind: 'i18n', key: 'first.label' } })
    expect(validateForm(formOf(first, ask('second', {}, same)), data)['second']?.message).toBe(
      'Values do not match.',
    )
  })

  it("in place of {field} in an author's message", () => {
    const rule: Compare = { ...same, message: 'Type {field} again' }
    expect(said(rule, ask('first', { label: text('Password') }))).toBe('Type Password again')
    expect(said(rule, ask('first', {}))).toBe('Type {field} again')
  })

  it.each<[string, ComponentNode[]]>([
    ['has no label', [ask('first', {})]],
    ['has a blank label', [ask('first', { label: text(' ') })]],
    [
      'has a translated label with no text in this language',
      [ask('first', { label: { kind: 'i18n', key: 'other.label' } })],
    ],
    ['has a computed label', [ask('first', { label: { kind: 'computed', expression: 'x' } })]],
    ['is not in the form', []],
    [
      'is two fields labelled differently',
      [
        ask('first', { label: text('Password') }),
        { ...ask('other', { label: text('Code') }), dataKey: 'first' },
      ],
    ],
  ])('and says only what is wrong when the other question %s', (_, others) => {
    expect(failed(same, ...others)).toStrictEqual({
      code: 'matches',
      message: 'Values do not match.',
    })
    expect(failed({ ...same, key: 'after' }, ...others)).toStrictEqual({
      code: 'after',
      message: 'Must be later.',
    })
  })

  it('from its own row or from the form, as the rule reads it', () => {
    const inRow: ComponentNode = {
      key: 'people',
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [
        ask('first', { label: text('In the row') }),
        { ...formOf(ask('byRow', {}, { ...same, scope: 'row' })), key: 'group' },
        ask('byForm', {}, same),
      ],
    }
    const errors = validateForm(formOf(ask('first', { label: text('In the form') }), inRow), {
      first: 'b',
      people: [{ first: 'c', byRow: 'a', byForm: 'a' }],
    })
    expect(errors['people[0].byRow']).toMatchObject({
      message: 'Must match "In the row".',
      field: 'In the row',
    })
    expect(errors['people[0].byForm']).toMatchObject({
      message: 'Must match "In the form".',
      field: 'In the form',
    })
  })
})

describe("VAL-RULE-19: a date answer outside its Date picker's earliest and latest dates", () => {
  const picker = (
    props: Record<string, PropValue>,
    validations: ValidationRule[] = [],
  ): ComponentNode => ({
    key: 'startDate',
    dataKey: 'starts',
    type: 'DatePicker',
    props,
    schema: { type: 'date', validations },
  })
  const fixed = (value: JsonValue): PropValue => ({ kind: 'static', value })
  const year = picker({ min: fixed('2026-01-01'), max: fixed('2026-12-31') })

  it('is refused, naming the bound it is past', () => {
    expect(validateForm(year, { starts: '2025-12-31' })).toEqual({
      startDate: {
        code: 'minDate',
        message: 'Enter a date on or after 2026-01-01.',
        limit: '2026-01-01',
      },
    })
    expect(validateForm(year, { starts: '2027-01-01' })).toEqual({
      startDate: {
        code: 'maxDate',
        message: 'Enter a date on or before 2026-12-31.',
        limit: '2026-12-31',
      },
    })
  })

  it.each(['2026-01-01', '2026-06-15', '2026-12-31', '', null])('accepts %j', (starts) => {
    expect(validateForm(year, { starts })).toEqual({})
  })

  it.each<[string, PropValue]>([
    ['blank, as the kits default it', fixed('')],
    ['text that is no calendar date', fixed('2026-1-1')],
    ['a number', fixed(2026)],
    ['a condition', { kind: 'condition', condition: { op: 'and', of: [] } } as never],
  ])('has no bound to pass when it is %s, which the date input ignores too', (_, min) => {
    expect(validateForm(picker({ min }), { starts: '1999-01-01' })).toEqual({})
    expect(unexportableRules({ ...createDocument('Trip', 'trip'), root: picker({ min }) })).toEqual(
      [],
    )
  })

  it('reads a computed bound through the evaluator, in a row, and has none without one', () => {
    const node = picker({ min: { kind: 'computed', expression: 'data.opens' } })
    const row = rowContext(NO_ROWS, { starts: '2026-03-01', opens: '2026-04-01' })
    const evaluate = (_: string, data: Record<string, JsonValue>): JsonValue =>
      data['opens'] ?? null

    expect(validateField(node, {}, { row, evaluate })?.code).toBe('minDate')
    expect(validateField(node, {}, { row })).toBeUndefined()
    expect(
      validateField(
        node,
        {},
        {
          row,
          evaluate: () => {
            throw new Error('no')
          },
        },
      ),
    ).toBeUndefined()
  })

  it('gives a computed bound the host context, as the kit gives it', () => {
    const node = picker({ max: { kind: 'computed', expression: 'context.closes' } })
    const options: EvalOptions = {
      context: { closes: '2026-06-30' },
      evaluate: (_, __, context) => context?.['closes'] ?? null,
    }

    expect(validateField(node, { starts: '2026-07-01' }, options)?.limit).toBe('2026-06-30')
  })

  it('reads a translated bound as the kit does: the active language, or the key itself', () => {
    const node = picker({ min: { kind: 'i18n', key: 'opens' } })
    const starts = { starts: '2025-12-31' }

    expect(validateField(node, starts, { messages: { opens: '2026-01-01' } })?.code).toBe('minDate')
    expect(validateField(node, starts, { messages: { opens: 'soon' } })).toBeUndefined()
    expect(validateField(node, starts)).toBeUndefined()
    const keyed = picker({ min: { kind: 'i18n', key: '2026-01-01' } })
    expect(validateField(keyed, starts)?.code).toBe('minDate')
    expect(unexportableRules({ ...createDocument('Trip', 'trip'), root: node })).toEqual([
      { key: 'startDate', rule: 'an earliest date' },
    ])
  })

  it("reports the author's rule first, whose message they wrote", () => {
    const node = picker({ min: fixed('2026-01-01') }, [
      { key: 'pattern', value: '^2026', message: 'Only 2026.' },
    ])

    expect(validateForm(node, { starts: '2025-01-01' })['startDate']?.message).toBe('Only 2026.')
  })

  it('reads the properties of a date field alone, and no inherited one', () => {
    const text: ComponentNode = { ...year, schema: { type: 'string' } }
    const inherited = picker(Object.create({ min: fixed('2026-01-01') }) as Record<string, never>)

    expect(validateForm(text, { starts: '1999-01-01' })).toEqual({})
    expect(validateForm(inherited, { starts: '1999-01-01' })).toEqual({})
  })

  it('DOC-SCH-04: is reported by the JSON Schema export, which has no keyword for it', () => {
    const lost = (root: ComponentNode): string[] =>
      unexportableRules({ ...createDocument('Trip', 'trip'), root }).map((loss) => loss.rule)

    expect(lost(year)).toEqual(['an earliest date', 'a latest date'])
    expect(lost(picker({ max: { kind: 'computed', expression: 'x' } }))).toEqual(['a latest date'])
  })
})

describe('SEC-LIM-10: an answer longer than 4096 code points under a pattern rule', () => {
  const grin = String.fromCodePoint(0x1f600)

  it.each([
    ['one code unit', 'a'],
    ['two code units, such as an emoji', grin],
  ])('is refused, counting characters of %s', (_, character) => {
    const rule: ValidationRule = { key: 'pattern', value: '^.*$' }

    expect(applyRule(rule, character.repeat(4096), {})).toBeUndefined()
    expect(applyRule(rule, character.repeat(4097), {})?.code).toBe('pattern')
  })

  it('SEC-LIM-05: counts a pattern the same way, up to 1024 characters', () => {
    const oneOf = (count: number): string => '[' + grin.repeat(count - 2) + ']'

    expect(patternProblem(oneOf(1024))).toBeUndefined()
    expect(patternProblem(oneOf(1025))).toBe('A pattern cannot be longer than 1024 characters.')
  })

  it('counts a mix of both, on either side of the limit', () => {
    const rule: ValidationRule = { key: 'pattern', value: '^.*$' }

    expect(applyRule(rule, grin.repeat(96) + 'a'.repeat(4000), {})).toBeUndefined()
    expect(applyRule(rule, grin.repeat(97) + 'a'.repeat(4000), {})?.code).toBe('pattern')
  })
})
