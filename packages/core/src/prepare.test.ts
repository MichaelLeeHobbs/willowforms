import { describe, expect, it, vi } from 'vitest'

import { MAX_CONTEXT_VALUES } from './context.js'
import { createDocument } from './factory.js'
import { prepareDocument } from './prepare.js'
import type { PrepareOptions, PreparedDocument, SubmitResult } from './prepare.js'
import type { ComponentNode, Condition, FormDocument, JsonValue, PropValue } from './types.js'
import type { Evaluator } from './validation.js'

const field = (key: string, extra: Partial<ComponentNode> = {}): ComponentNode => ({
  key,
  type: 'TextField',
  props: {},
  schema: { type: 'string', validations: [{ key: 'required' }] },
  ...extra,
})

const whenContext = (path: string, value: JsonValue): PropValue => ({
  kind: 'condition',
  condition: { op: 'eq', left: { kind: 'context', path }, right: { kind: 'literal', value } },
})

const step = (name: JsonValue, index: number, children: ComponentNode[] = []): ComponentNode => ({
  key: 'step' + String(index),
  type: 'Step',
  props: {},
  renderWhen: whenContext('step', name),
  children,
})

const documentWith = (...children: ComponentNode[]): FormDocument => {
  const document = createDocument('Order', 'order')
  return { ...document, root: { ...document.root, children } }
}

type Prepared = Extract<PreparedDocument, { ok: true }>

function preparedFrom(document: FormDocument, options?: PrepareOptions): Prepared {
  const result = prepareDocument(document, options)
  if (!result.ok) throw new Error('refused: ' + JSON.stringify(result.refusal))
  return result
}

const codes = (result: SubmitResult): Record<string, string> =>
  result.ok
    ? {}
    : Object.fromEntries(Object.entries(result.errors).map(([key, { code }]) => [key, code]))

const wizard = documentWith(step('who', 0, [field('name')]), step(2, 1, [field('city')]))

describe('prepareDocument, on a document it takes', () => {
  it('VAL-SRV-10: reports a required answer missing on any step', () => {
    expect(codes(preparedFrom(wizard).submit({ name: 'Ada' }))).toEqual({ city: 'required' })
    expect(codes(preparedFrom(wizard).submit({ city: 'Ely' }))).toEqual({ name: 'required' })
  })

  it('VAL-SRV-10: gives the answers of every step, and only those the form asked for', () => {
    expect(preparedFrom(wizard).submit({ name: 'Ada', city: 'Ely', leftover: 'x' })).toEqual({
      ok: true,
      data: { name: 'Ada', city: 'Ely' },
    })
  })

  it('VAL-SRV-10: checks a form without steps once, under the context given', () => {
    const forAdmins = documentWith(
      field('reason', { renderWhen: whenContext('user.role', 'admin') }),
    )

    const submitAs = (role: string): SubmitResult =>
      preparedFrom(forAdmins, { context: { user: { role } } }).submit({})
    expect(codes(submitAs('admin'))).toEqual({ reason: 'required' })
    expect(submitAs('guest')).toEqual({ ok: true, data: {} })
  })

  it('checks every step whatever step the context names', () => {
    const submitted = preparedFrom(wizard, { context: { step: 'who' } }).submit({ name: 'Ada' })

    expect(codes(submitted)).toEqual({ city: 'required' })
  })

  const onStep = (condition: Condition, child: ComponentNode): ComponentNode => ({
    key: 'page',
    type: 'Step',
    props: {},
    renderWhen: { kind: 'condition', condition },
    children: [child],
  })
  const stepIs: Condition = {
    op: 'eq',
    left: { kind: 'context', path: 'step' },
    right: { kind: 'literal', value: 'who' },
  }

  it.each<[string, Condition]>([
    ['is not', { ...stepIs, op: 'ne' }],
    ['not (is)', { op: 'not', condition: stepIs }],
    ['is none of', { op: 'notIn', value: { kind: 'context', path: 'step' }, options: ['who'] }],
  ])('VAL-SRV-10: checks a page shown when the step %s a listed one', (_what, condition) => {
    const { submit } = preparedFrom(
      documentWith(step('who', 0, [field('name')]), onStep(condition, field('city'))),
    )

    expect(codes(submit({ name: 'Ada' }))).toEqual({ city: 'required' })
    expect(submit({ name: 'Ada', city: 'Ely' })).toEqual({
      ok: true,
      data: { name: 'Ada', city: 'Ely' },
    })
  })

  it.each<[string, Condition]>([
    ['order', { ...stepIs, op: 'gt', right: { kind: 'literal', value: 1 } }],
    ['an answer', { ...stepIs, right: { kind: 'ref', dataKey: 'name' } }],
    ['whether there is one', { op: 'truthy', value: { kind: 'context', path: 'step' } }],
    ['a value inside it', { ...stepIs, left: { kind: 'context', path: 'step.id' } }],
    ['order, inside a group', { op: 'and', conditions: [stepIs, { ...stepIs, op: 'lte' }] }],
  ])('VAL-SRV-11: refuses a document that tells steps apart by %s', (_what, condition) => {
    const refusal = { reason: 'unlisted-steps', components: ['page'] }
    const page = onStep(condition, field('city'))
    const guarded = field('page', {
      schema: {
        type: 'string',
        validations: [{ key: 'required', when: { kind: 'condition', condition } }],
      },
    })

    for (const child of [page, guarded]) {
      expect(prepareDocument(documentWith(child), { context: { step: '' } })).toEqual({
        ok: false,
        refusal,
      })
    }
  })

  it.each([
    ['null', null],
    ['a list', [{ name: 'Ada' }]],
    ['text', 'name=Ada'],
  ])('reads %s as no answers', (_what, body) => {
    expect(codes(preparedFrom(documentWith(field('name'))).submit(body))).toEqual({
      name: 'required',
    })
  })

  it('reports messages in the language asked for, or the document’s own when it has no such one', () => {
    const document: FormDocument = {
      ...documentWith(
        field('name', {
          schema: {
            type: 'string',
            validations: [{ key: 'required', message: { kind: 'i18n', key: 'needed' } }],
          },
        }),
      ),
      languages: [
        { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
        { code: 'fr', name: 'Français', bidi: 'ltr' },
      ],
      defaultLanguage: 'en-US',
      translations: { 'en-US': { needed: 'Your name, please.' }, fr: { needed: 'Votre nom.' } },
    }
    const messageIn = (language: string | undefined): string | undefined => {
      const result = preparedFrom(document, { language }).submit({})
      return result.ok ? undefined : result.errors['name']?.message
    }

    expect(messageIn(undefined)).toBe('Your name, please.')
    expect(messageIn('fr')).toBe('Votre nom.')
    expect(messageIn('de')).toBe('Your name, please.')
    expect(messageIn('constructor')).toBe('Your name, please.')
  })

  it('keeps a translated limit when the language asked for is not one of the document’s', () => {
    const document: FormDocument = {
      ...documentWith(
        field('start', {
          type: 'DateField',
          props: { min: { kind: 'i18n', key: 'earliest' } },
          schema: { type: 'date', validations: [] },
        }),
      ),
      translations: { 'en-US': { earliest: '2030-01-01' } },
    }

    const submitted = preparedFrom(document, { language: 'xx' }).submit({ start: '2020-01-01' })

    expect(codes(submitted)).toEqual({ start: 'minDate' })
  })
})

describe('prepareDocument, on a document this server cannot check in full', () => {
  it('VAL-SRV-11: refuses one that loadDocument refuses, with its errors', () => {
    const result = prepareDocument({ ...wizard, root: { ...wizard.root, key: 'not a key' } })

    expect(result).toMatchObject({ ok: false, refusal: { reason: 'invalid' } })
    if (result.ok || result.refusal.reason !== 'invalid') throw new Error('not refused')
    expect(result.refusal.errors.map((error) => error.key)).toContain('not a key')
  })

  it('VAL-SRV-11: refuses one naming as many steps as the list can hold', () => {
    const stepped = (count: number): FormDocument =>
      documentWith(...Array.from({ length: count }, (_, index) => step(index, index)))

    expect(prepareDocument(stepped(MAX_CONTEXT_VALUES))).toEqual({
      ok: false,
      refusal: { reason: 'too-many-steps', limit: MAX_CONTEXT_VALUES },
    })
    expect(prepareDocument(stepped(MAX_CONTEXT_VALUES - 1)).ok).toBe(true)
  })

  it('VAL-SRV-11: refuses one reading context it was not given, naming each path once', () => {
    const gated = field('discount', { renderWhen: whenContext('tenant.plan', 'pro') })
    const document = documentWith(step('who', 0, [gated]), step('where', 1, [field('city')]))

    expect(prepareDocument(document, { context: { user: { role: 'guest' } } })).toEqual({
      ok: false,
      refusal: { reason: 'missing-context', paths: ['tenant.plan'] },
    })
    expect(prepareDocument(document, { context: { tenant: { plan: 'free' } } }).ok).toBe(true)
  })

  it('VAL-SRV-11: refuses one that needs an evaluator, unless given one', () => {
    const document = documentWith(
      field('extra', { renderWhen: { kind: 'computed', expression: 'name === "Ada"' } }),
    )

    expect(prepareDocument(document)).toEqual({
      ok: false,
      refusal: { reason: 'needs-evaluator', components: ['extra'] },
    })
    const evaluate = vi.fn<Evaluator>((_expression, data) => data['name'] === 'Ada')
    const { submit } = preparedFrom(document, { evaluate })
    expect(codes(submit({ name: 'Ada' }))).toEqual({ extra: 'required' })
    expect(submit({ name: 'Bob', extra: 'x' })).toEqual({ ok: true, data: {} })
  })

  it('throws, rather than pass every custom rule, when the evaluator returns a promise', () => {
    const document = documentWith(
      field('code', {
        schema: { type: 'string', validations: [{ key: 'custom', expression: 'check(value)' }] },
      }),
    )
    const later = (async () => await Promise.resolve(false)) as unknown as Evaluator

    expect(() => preparedFrom(document, { evaluate: later }).submit({ code: 'x' })).toThrow(
      'The evaluator returned a promise',
    )
  })
})
