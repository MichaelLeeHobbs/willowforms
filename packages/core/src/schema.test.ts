import { Ajv2020 } from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { RE2JS } from 're2js'
import { describe, expect, it } from 'vitest'

import { createDocument } from './factory.js'
import { isRecord } from './guards.js'
import { schemaPattern, toJsonSchema, unexportableRules } from './schema.js'
import type { JsonSchemaProperty } from './schema.js'
import { MAX_TREE_DEPTH } from './nodes.js'
import type { ComponentNode, FormDocument, JsonValue, ValidationRule } from './types.js'
import { MAX_ROWS, UNREADABLE_RULE, patternProblem } from './validation.js'
import { validateForm } from '../../../test/validation-text.js'

function field(
  key: string,
  type: 'string' | 'number' | 'boolean' | 'date' | 'array' | 'object' | 'file',
  validations: ValidationRule[] = [],
  label?: string,
): ComponentNode {
  return {
    key,
    type: 'TextField',
    props: label ? { label: { kind: 'static', value: label } } : {},
    schema: { type, validations },
  }
}

function documentWith(children: ComponentNode[], name = 'Contact request'): FormDocument {
  return {
    version: '1',
    id: 'doc',
    name,
    root: { key: 'root', type: 'Screen', props: {}, children },
    actions: {},
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
}

/** The branches before an optional question's typed property that accept an empty answer (DOC-SCH-15). */
const EMPTY_ANSWERS = (
  toJsonSchema(documentWith([field('a', 'number')])).properties['a']?.anyOf ?? []
).slice(0, -1)

/** The blank text the export accepts on an optional question (DOC-SCH-15). */
const BLANK = EMPTY_ANSWERS.find((branch) => branch.type === 'string')?.pattern ?? ''

/** The form's email check, written out by hand with the blank text's class for `\s`. */
const SPACE = BLANK.slice(2, -3)
const EMAIL_PATTERN = `^[^${SPACE}@]+@[^${SPACE}@][^${SPACE}@.]*\\.[^${SPACE}@]+$`

/** The form's UUID check, written out by hand. */
const HEX = '[0-9a-fA-F]'
const UUID_PATTERN = `^${HEX}{8}-${HEX}{4}-${HEX}{4}-${HEX}{4}-${HEX}{12}$`

/** The text a required text question must hold: a character the blank text's class does not (DOC-SCH-17). */
const NOT_BLANK = `^[${SPACE}]*[^${SPACE}][\\s\\S]*$`

/** A repeater's list is `null` or rows; anything else is `NOT_A_LIST`, empty or not. */
const NO_ROWS = [{ type: 'null' }]

/** An optional question's typed property is last in `anyOf`, after the empty answers (DOC-SCH-15); this reads it in place, in rows too. */
function typedOf(property: JsonSchemaProperty): JsonSchemaProperty {
  let typed = property
  if (property.anyOf) {
    const { anyOf, ...rest } = property
    const last = anyOf.at(-1) ?? {}
    expect(anyOf.slice(0, -1)).toEqual(last.items?.type === 'object' ? NO_ROWS : EMPTY_ANSWERS)
    typed = { ...rest, ...last }
  }
  const row = typed.items?.properties
  if (!row) return typed
  return { ...typed, items: { ...typed.items, properties: typedProperties(row) } }
}

function typedProperties(
  properties: Record<string, JsonSchemaProperty>,
): Record<string, JsonSchemaProperty> {
  return Object.fromEntries(
    Object.entries(properties).map(([name, property]) => [name, typedOf(property)]),
  )
}

/** The export with every optional question read as its typed property; the oracle tests read it raw. */
function exportOf(document: FormDocument): ReturnType<typeof toJsonSchema> {
  const schema = toJsonSchema(document)
  return { ...schema, properties: typedProperties(schema.properties) }
}

const validator = new Ajv2020({ allErrors: true, strict: true })
addFormats(validator)

/** Whether a strict validator with the standard formats accepts `data` under the raw export. */
const schemaAccepts = (document: FormDocument, data: Record<string, JsonValue>): boolean =>
  validator.validate(toJsonSchema(document), data)

const formAccepts = (document: FormDocument, data: Record<string, JsonValue>): boolean =>
  Object.keys(validateForm(document.root, data)).length === 0

/** Each answer to field `a` that the form or the schema accepts, labelled with which. */
function acceptedByEither(document: FormDocument, answers: JsonValue[]): string[] {
  return answers.flatMap((answer) => [
    ...(formAccepts(document, { a: answer }) ? [`form: ${JSON.stringify(answer)}`] : []),
    ...(schemaAccepts(document, { a: answer }) ? [`schema: ${JSON.stringify(answer)}`] : []),
  ])
}

/** Field `a` loses no rule but `required`, and the schema judges each answer to it as the form does. */
function expectJudgedAsForm(document: FormDocument, answers: JsonValue[]): void {
  expect(unexportableRules(document).filter((loss) => loss.rule !== 'required')).toEqual([])
  for (const answer of answers) {
    expect(schemaAccepts(document, { a: answer }), JSON.stringify(answer)).toBe(
      formAccepts(document, { a: answer }),
    )
  }
}

describe('toJsonSchema', () => {
  it('produces a draft 2020-12 object schema titled after the form', () => {
    const schema = exportOf(documentWith([]))
    expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema')
    expect(schema.type).toBe('object')
    expect(schema.title).toBe('Contact request')
    expect(schema.properties).toEqual({})
  })

  it('includes only data-bound components', () => {
    const schema = exportOf(
      documentWith([
        { key: 'heading', type: 'Heading', props: {} },
        field('email', 'string'),
        { key: 'row', type: 'Stack', props: {}, children: [field('nested', 'number')] },
      ]),
    )
    expect(Object.keys(schema.properties)).toEqual(['email', 'nested'])
  })

  it('flattens nesting, because form data is flat', () => {
    const schema = exportOf(
      documentWith([
        {
          key: 'outer',
          type: 'Stack',
          props: {},
          children: [
            { key: 'inner', type: 'Stack', props: {}, children: [field('deep', 'string')] },
          ],
        },
      ]),
    )
    expect(schema.properties['deep']).toEqual({ type: 'string' })
  })

  it('maps each data type', () => {
    const schema = exportOf(
      documentWith([
        field('s', 'string'),
        field('n', 'number'),
        field('b', 'boolean'),
        field('d', 'date'),
        field('a', 'array'),
        field('o', 'object'),
        field('f', 'file'),
      ]),
    )
    expect(schema.properties['s']).toEqual({ type: 'string' })
    expect(schema.properties['n']).toEqual({ type: 'number' })
    expect(schema.properties['b']).toEqual({ type: 'boolean' })
    expect(schema.properties['d']).toEqual({
      type: 'string',
      format: 'date',
    })
    expect(schema.properties['a']).toEqual({ type: 'array', items: {} })
    expect(schema.properties['o']).toEqual({ type: 'object' })
    expect(schema.properties['f']).toEqual({ type: 'string' })
  })

  it('turns length and range rules into keywords', () => {
    const schema = exportOf(
      documentWith([
        field('name', 'string', [
          { key: 'minLength', value: 2 },
          { key: 'maxLength', value: 40 },
        ]),
        field('age', 'number', [
          { key: 'min', value: 0 },
          { key: 'max', value: 130 },
        ]),
      ]),
    )
    expect(schema.properties['name']).toMatchObject({ minLength: 2, maxLength: 40 })
    expect(schema.properties['age']).toMatchObject({ minimum: 0, maximum: 130 })
  })

  it('turns the string rules into patterns', () => {
    const schema = exportOf(
      documentWith([
        field('email', 'string', [{ key: 'email' }]),
        field('site', 'string', [{ key: 'url' }]),
        field('id', 'string', [{ key: 'uuid' }]),
        field('code', 'string', [{ key: 'pattern', value: '^[A-Z]{3}$' }]),
      ]),
    )
    expect(schema.properties['email']?.pattern).toBe(EMAIL_PATTERN)
    expect(schema.properties['email']).not.toHaveProperty('format')
    expect(schema.properties['site']).toEqual({ type: 'string' })
    expect(schema.properties['id']).toEqual({ type: 'string', pattern: UUID_PATTERN })
    expect(schema.properties['code']?.pattern).toBe('^[A-Z]{3}$')
  })

  it('lifts required onto the object rather than the property', () => {
    const schema = exportOf(
      documentWith([field('email', 'string', [{ key: 'required' }]), field('note', 'string')]),
    )
    expect(schema.required).toEqual(['email'])
    expect(schema.properties['email']).not.toHaveProperty('required')
  })

  it('leaves a guarded required off the object', () => {
    const guarded = field('vat', 'string', [
      { key: 'required', when: { kind: 'static', value: true } },
    ])
    const schema = exportOf(
      documentWith([guarded, field('email', 'string', [{ key: 'required' }])]),
    )

    expect(schema.required).toEqual(['email'])
  })

  it('reports that guarded rule as lost rather than exporting it as absolute', () => {
    const guarded = field('vat', 'string', [
      { key: 'required', when: { kind: 'static', value: true } },
    ])
    expect(unexportableRules(documentWith([guarded]))).toEqual([{ key: 'vat', rule: 'required' }])
  })

  it('omits required entirely when no field demands it', () => {
    const schema = exportOf(documentWith([field('note', 'string')]))
    expect(schema.required).toBeUndefined()
  })

  it('does not make guarded constraints unconditional in the exported schema', () => {
    const node = field('code', 'string', [
      { key: 'minLength', value: 8, when: { kind: 'static', value: false } },
    ])
    expect(exportOf(documentWith([node])).properties['code']).toEqual({ type: 'string' })
    expect(unexportableRules(documentWith([node]))).toEqual([{ key: 'code', rule: 'minLength' }])
  })

  it('does not require fields hidden by a conditional ancestor and reports the loss', () => {
    const document = documentWith([
      {
        key: 'optionalSection',
        type: 'Box',
        props: {},
        renderWhen: { kind: 'static', value: false },
        children: [field('code', 'string', [{ key: 'required' }, { key: 'minLength', value: 8 }])],
      },
    ])
    expect(exportOf(document).required).toBeUndefined()
    expect(exportOf(document).properties['code']).toEqual({ type: 'string' })
    expect(unexportableRules(document)).toEqual([
      { key: 'code', rule: 'required' },
      { key: 'code', rule: 'minLength' },
    ])
  })

  it('requires an unconditional consent checkbox to be true, not merely present', () => {
    const document = documentWith([
      field('consent', 'boolean', [{ key: 'required' }]),
      field('optional', 'boolean'),
    ])
    const exported = exportOf(document)
    expect(exported.properties['consent']).toEqual({ type: 'boolean', const: true })
    expect(exported.properties['optional']).toEqual({ type: 'boolean' })
    expect(exported.required).toEqual(['consent'])
  })

  it.each(['Checkbox', 'Switch'])('DOC-SCH-10: requires a required %s to be true', (type) => {
    const box: ComponentNode = {
      key: 'consent',
      type,
      props: { label: { kind: 'static', value: 'I agree' } },
      schema: { type: 'boolean', validations: [{ key: 'required' }] },
    }
    const exported = exportOf(documentWith([box]))
    expect(exported.properties['consent']).toEqual({
      type: 'boolean',
      const: true,
      title: 'I agree',
    })
    expect(exported.required).toEqual(['consent'])
  })

  describe('DOC-SCH-11: lets a required yes/no choice be answered No, where only the box must be true', () => {
    const yesNo = [
      { label: 'Yes', value: true },
      { label: 'No', value: false },
    ]
    const schema = { type: 'boolean', validations: [{ key: 'required' }] } as const
    it.each<[string, ComponentNode]>([
      [
        'options',
        {
          key: 'agree',
          type: 'RadioGroup',
          props: { options: { kind: 'static', value: yesNo } },
          schema: { ...schema, validations: [...schema.validations] },
        },
      ],
      [
        'Radio items',
        {
          key: 'agree',
          type: 'RadioGroup',
          props: {},
          schema: { ...schema, validations: [...schema.validations] },
          children: yesNo.map((option, index) => ({
            key: 'item' + String(index),
            type: 'RadioItem',
            props: { value: { kind: 'static', value: option.value } },
          })),
        },
      ],
    ])('through its %s', (_, option) => {
      const exported = exportOf(documentWith([option]))
      expect(exported.properties['agree']).toEqual({ type: 'boolean' })
      expect(exported.required).toEqual(['agree'])
    })
  })

  it('titles a property from its static label', () => {
    const schema = exportOf(documentWith([field('email', 'string', [], 'Email address')]))
    expect(schema.properties['email']?.title).toBe('Email address')
  })

  it('titles a button from its text, since that is the label it has', () => {
    const node = field('agree', 'boolean')
    node.props['text'] = { kind: 'static', value: 'I agree' }
    const schema = exportOf(documentWith([node]))

    expect(schema.properties['agree']?.title).toBe('I agree')
  })

  it('prefers the label when a component has both', () => {
    const node = field('agree', 'boolean', [], 'Terms')
    node.props['text'] = { kind: 'static', value: 'I agree' }
    expect(exportOf(documentWith([node])).properties['agree']?.title).toBe('Terms')
  })

  it('exports a document whose props are not an object at all', () => {
    // `props` is required by the type, so only an unvalidated document reaches this.
    // `Object.hasOwn(null, …)` throws, so `null` needs the guard in `titleOf`; the
    // other shapes check that no title comes out.
    for (const props of [null, 'nope', 42, ['label']]) {
      const node = { ...field('email', 'string'), props } as unknown as ComponentNode
      const schema = exportOf(documentWith([node]))

      expect(schema.properties['email'], JSON.stringify(props)).toEqual({ type: 'string' })
    }
  })

  it('takes no title from a label it merely inherits', () => {
    const inherited = Object.create({
      label: { kind: 'static', value: 'Inherited' },
    }) as ComponentNode['props']

    const node = { ...field('email', 'string'), props: inherited }

    expect(exportOf(documentWith([node])).properties['email']).not.toHaveProperty('title')
  })

  it('still takes the title from a label the props really hold', () => {
    const own = Object.create({ label: { kind: 'static', value: 'Inherited' } }) as Record<
      string,
      unknown
    >
    own['label'] = { kind: 'static', value: 'Own' }

    const node = { ...field('email', 'string'), props: own as ComponentNode['props'] }

    expect(exportOf(documentWith([node])).properties['email']?.title).toBe('Own')
  })

  it('leaves the title off when the label is a binding rather than static text', () => {
    const node = field('email', 'string')
    node.props['label'] = { kind: 'i18n', key: 'email_label' }
    const schema = exportOf(documentWith([node]))
    expect(schema.properties['email']).not.toHaveProperty('title')
  })

  it('drops a custom rule, which has no declarative equivalent', () => {
    const schema = exportOf(
      documentWith([field('email', 'string', [{ key: 'custom', expression: 'value !== "x"' }])]),
    )
    expect(schema.properties['email']).toEqual({ type: 'string' })
  })
})

describe('unexportableRules', () => {
  it('reports nothing for a form JSON Schema can express', () => {
    expect(unexportableRules(documentWith([field('email', 'string', [{ key: 'email' }])]))).toEqual(
      [],
    )
  })

  it('exports an email rule beside a uuid rule, each as a pattern', () => {
    const document = documentWith([field('id', 'string', [{ key: 'email' }, { key: 'uuid' }])])

    expect(unexportableRules(document)).toEqual([])
    expect(exportOf(document).properties['id']).toEqual({
      type: 'string',
      pattern: EMAIL_PATTERN,
      allOf: [{ pattern: UUID_PATTERN }],
    })
  })

  it('reports only the url rule when a field carries email, url and uuid', () => {
    const document = documentWith([
      field('id', 'string', [{ key: 'email' }, { key: 'url' }, { key: 'uuid' }]),
    ])

    expect(unexportableRules(document)).toEqual([{ key: 'id', rule: 'url' }])
  })

  it('reports nothing for an email rule beside rules of other kinds', () => {
    expect(
      unexportableRules(
        documentWith([
          field('email', 'string', [{ key: 'email' }, { key: 'minLength', value: 3 }]),
        ]),
      ),
    ).toEqual([])
  })

  it('names the fields whose rules will be lost', () => {
    const document = documentWith([
      field('a', 'string', [{ key: 'custom', expression: 'true' }]),
      field('b', 'string', [{ key: 'required' }]),
    ])
    expect(unexportableRules(document)).toEqual([{ key: 'a', rule: 'custom' }])
  })

  it('reports a guarded url rule once, and still exports the email rule beside it', () => {
    const document = documentWith([
      field('site', 'string', [
        { key: 'email' },
        { key: 'url', when: { kind: 'computed', expression: 'data.web === true' } },
      ]),
    ])

    expect(exportOf(document).properties['site']?.pattern).toBe(EMAIL_PATTERN)
    expect(unexportableRules(document)).toEqual([{ key: 'site', rule: 'url' }])
  })

  it('reports an email rule on a number, which JSON Schema ignores, and does not export it', () => {
    const document = documentWith([field('n', 'number', [{ key: 'email' }])])

    expect(exportOf(document).properties['n']).toEqual({ type: 'number' })
    expect(unexportableRules(document)).toEqual([{ key: 'n', rule: 'email' }])
  })

  it('reports an email and a uuid rule on a hidden field once each, as hidden', () => {
    const hidden = {
      ...field('id', 'string', [{ key: 'email' }, { key: 'uuid' }]),
      renderWhen: { kind: 'static' as const, value: false },
    }

    expect(unexportableRules(documentWith([hidden]))).toEqual([
      { key: 'id', rule: 'email' },
      { key: 'id', rule: 'uuid' },
    ])
  })

  it('reports a pattern on a number, which JSON Schema ignores, and does not export it', () => {
    const document = documentWith([field('age', 'number', [{ key: 'pattern', value: '^[0-9]+$' }])])

    expect(exportOf(document).properties['age']?.pattern).toBeUndefined()
    expect(unexportableRules(document)).toEqual([{ key: 'age', rule: 'pattern' }])
  })

  /** A field under `rules` that fails every answer in the form and is reported as unreadable. */
  function reportedUnreadable(rules: unknown[]): FormDocument {
    const document = documentWith([field('email', 'string', rules as ValidationRule[])])

    expect(validateForm(document.root, { email: 'a@example.com' })).toEqual({
      email: UNREADABLE_RULE,
    })
    expect(unexportableRules(document)).toEqual([{ key: 'email', rule: 'an unreadable rule' }])
    return document
  }

  it('reports an entry that is not an object, which fails every answer the form gets', () => {
    const document = reportedUnreadable([null, { key: 'required' }])

    expect(exportOf(document).required).toEqual(['email'])
  })

  it('reports a rule whose key core does not know, which the export leaves out', () => {
    const document = reportedUnreadable([{ key: 'futureRule' }])

    expect(exportOf(document).properties['email']).toEqual({ type: 'string' })
  })

  it('reports each unreadable entry once, guarded or on a hidden field', () => {
    const hidden = {
      ...field('nick', 'string', [{ key: 'futureRule' }] as unknown as ValidationRule[]),
      renderWhen: { kind: 'static' as const, value: false },
    }
    const guarded = field('email', 'string', [
      { key: 'futureRule', when: { kind: 'static', value: true } },
      7,
    ] as unknown as ValidationRule[])

    expect(unexportableRules(documentWith([hidden, guarded]))).toEqual([
      { key: 'nick', rule: 'an unreadable rule' },
      { key: 'email', rule: 'an unreadable rule' },
      { key: 'email', rule: 'an unreadable rule' },
    ])
  })

  it('reports exactly the entries validation calls unreadable', () => {
    const entries: unknown[] = [['required'], { key: 5 }, { key: 'toString' }, {}, 'required']
    for (const entry of entries) {
      const document = documentWith([field('a', 'string', [entry] as unknown as ValidationRule[])])
      const label = JSON.stringify(entry)

      expect(validateForm(document.root, { a: 'x' }), label).toEqual({ a: UNREADABLE_RULE })
      expect(unexportableRules(document), label).toEqual([{ key: 'a', rule: 'an unreadable rule' }])
    }
  })
})

describe('a known rule whose parameter validation cannot use', () => {
  it.each([
    ['a pattern with no value', 'string', { key: 'pattern' }, 'x'],
    ['a pattern the bounded matcher refuses', 'string', { key: 'pattern', value: '(?=a)a' }, 'a'],
    ['a length given as a string', 'string', { key: 'minLength', value: '3' }, 'abcd'],
    ['a length that is not finite', 'string', { key: 'maxLength', value: Infinity }, 'a'],
    ['a bound that is NaN', 'number', { key: 'min', value: NaN }, 5],
    ['a bound that is null', 'number', { key: 'max', value: null }, 5],
  ] as const)('reports %s and exports no keyword for it', (_, type, rule, answer) => {
    const document = documentWith([field('a', type, [rule] as unknown as ValidationRule[])])

    expect(validateForm(document.root, { a: answer })).toHaveProperty('a')
    expect(exportOf(document).properties['a']).toStrictEqual({ type })
    expect(unexportableRules(document)).toEqual([{ key: 'a', rule: rule.key }])
  })

  it('still exports and does not report the same rules with a usable parameter', () => {
    const rules: ValidationRule[] = [
      { key: 'pattern', value: '^a' },
      { key: 'minLength', value: 1 },
    ]
    const document = documentWith([field('a', 'string', rules)])

    expect(exportOf(document).properties['a']).toEqual({
      type: 'string',
      pattern: '^a',
      minLength: 1,
      maxLength: 4096,
    })
    expect(unexportableRules(document)).toEqual([])
  })

  it('reports one guarded, on a hidden field, or on the wrong type once each', () => {
    const guarded = field('guarded', 'string', [
      { key: 'pattern', when: { kind: 'static', value: true } },
    ] as unknown as ValidationRule[])
    const hidden = {
      ...field('hidden', 'string', [
        { key: 'minLength', value: '3' },
      ] as unknown as ValidationRule[]),
      renderWhen: { kind: 'static' as const, value: false },
    }
    const mistyped = field('mistyped', 'boolean', [
      { key: 'min', value: NaN },
    ] as unknown as ValidationRule[])

    expect(unexportableRules(documentWith([guarded, hidden, mistyped]))).toEqual([
      { key: 'guarded', rule: 'pattern' },
      { key: 'hidden', rule: 'minLength' },
      { key: 'mistyped', rule: 'min' },
    ])
  })
})

describe('a pattern only RE2 can read', () => {
  function expectDroppedAndReported(pattern: string): void {
    expect(patternProblem(pattern)).toBeUndefined()

    const document = documentWith([field('a', 'string', [{ key: 'pattern', value: pattern }])])

    expect(exportOf(document).properties['a']).toStrictEqual({ type: 'string' })
    expect(unexportableRules(document)).toEqual([{ key: 'a', rule: 'pattern' }])
  }

  it.each(['(?i)abc', '(?P<n>a)', '[[:alpha:]]+', 'a\\z', '\\Qa.b\\E', '\\pL'])(
    'reports %s, which an ECMA-262 validator cannot compile, and exports no keyword for it',
    (pattern) => {
      expect(() => new RegExp(pattern, 'u')).toThrow(SyntaxError)
      expectDroppedAndReported(pattern)
    },
  )

  it.each(['(?i:abc)', 'x(?s:a.b)', '(?-m:^a$)'])(
    'reports %s, a scoped modifier engines before ES2025 cannot compile, whatever this one says',
    (pattern) => {
      expect(schemaPattern(pattern)).toBeUndefined()
      expectDroppedAndReported(pattern)
    },
  )

  it.each(['^[\\p{L} ]{1,20}$', '(?:ab)+', '(?<word>\\w+)', '\\(?i:x', '\\\\'])(
    'still exports %s, which both dialects read',
    (pattern) => {
      expect(patternProblem(pattern)).toBeUndefined()

      const document = documentWith([field('a', 'string', [{ key: 'pattern', value: pattern }])])

      expect(exportOf(document).properties['a']?.pattern).toBe(pattern)
      expect(unexportableRules(document)).toEqual([])
    },
  )
})

describe('DOC-SCH-12: a pattern whose tokens mean something else in ECMA-262', () => {
  // Whitespace-only answers count as empty, which no pattern judges, so each has a letter.
  const answers = [
    'a\nb',
    'a\rb',
    'a\u2028b',
    'a\u2029b',
    'a\u00a0b',
    'a\vb',
    'a\ufeffb',
    'a b',
    'a\tb',
    'ab',
    '. .',
    'a.b',
    '\\\r',
    'abcdefghij\x08',
    'abcdefghijj',
    'aaaaaaaaaaaa\n',
    'aaaaaaaaaaaaa',
    'a\x00b',
    'x\u00a0',
    '\rx',
    'a\u{1F600}b',
  ]

  it.each([
    '^.+$',
    '^a.b$',
    '^\\S+$',
    '\\s',
    '^a\\sb$',
    'a[\\s]',
    '^[^\\s]+$',
    '^[\\S]+$',
    '[^\\S]',
    '^[a\\S]+$',
    '^[.\\s]+$',
    '^a\\.b$',
    '^\\\\.$',
    '^a[\\]\\s]',
    '[]a[]',
    '[^]a[]',
    '^(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)\\10$',
    '(a)(a)(a)(a)(a)(a)(a)(a)(a)(a)(a)(a)\\12',
    '(a)\\0b',
  ])('exports %s so the schema judges every answer as the form does', (pattern) => {
    const document = documentWith([field('a', 'string', [{ key: 'pattern', value: pattern }])])
    const exported = exportOf(document).properties['a']?.pattern
    expect(exported).toBeDefined()
    expect(unexportableRules(document)).toEqual([])

    const schema = new RegExp(exported ?? '', 'u')
    for (const answer of answers) {
      const form = validateForm(document.root, { a: answer })['a'] === undefined
      expect(schema.test(answer), JSON.stringify(answer)).toBe(form)
    }
  })

  it('leaves a pattern with none of those tokens as written', () => {
    const document = documentWith([
      field('a', 'string', [{ key: 'pattern', value: '^[A-Z]{3}\\d+$' }]),
    ])
    expect(exportOf(document).properties['a']?.pattern).toBe('^[A-Z]{3}\\d+$')
  })
})

describe('DOC-SCH-18: the patterns the export writes itself, in syntax RE2 reads too', () => {
  const char = (...codes: number[]): string => String.fromCodePoint(...codes)
  const answers = [
    '',
    ' ',
    char(0x0b),
    char(0xa0),
    char(0x2028),
    char(0xfeff),
    char(0x09, 0x0b, 0x0c, 0xa0, 0x2028, 0xfeff),
    'x',
    ' x ',
    'A',
    '$',
    'a$',
    'a.b',
    'a b',
    'a\tb',
    'ab',
    'a\nb',
    `a${char(0)}b`,
    `a${char(0x1f600)}b`,
    'a@example.com',
    'a,b@example.com',
    'a b@example.com',
    `a${char(0xa0)}b@example.com`,
    'a@example',
    '@example.com',
  ]
  const withoutUnicode = new Ajv2020({ allErrors: true, strict: true, unicodeRegExp: false })
  const re2 = Object.assign((pattern: string) => RE2JS.compile(pattern), { code: 'RE2JS.compile' })
  const inRe2 = new Ajv2020({ allErrors: true, strict: true, code: { regExp: re2 } })
  const engines = {
    'with the u flag': validator,
    'without the u flag': withoutUnicode,
    'in RE2': inRe2,
  }
  const HEX_ESCAPE = /(?<!\\)(?:\\\\)*\\[ux]/

  function patternsIn(value: unknown): string[] {
    if (Array.isArray(value)) return value.flatMap(patternsIn)
    if (!isRecord(value)) return []
    return Object.entries(value).flatMap(([key, inner]) =>
      key === 'pattern' && typeof inner === 'string' ? [inner] : patternsIn(inner),
    )
  }

  it.each<[string, ValidationRule[]]>([
    ['an optional question', []],
    ['a required question', [{ key: 'required' }]],
    ['an email rule', [{ key: 'email' }]],
    ['a required email question', [{ key: 'required' }, { key: 'email' }]],
    ...[
      '^.+$',
      '^\\S+$',
      '^a\\sb$',
      '^[\\S]+$',
      '[^\\S]',
      '^[a\\S]+$',
      '[^ \\S]',
      '[^^ \\S]',
      '^[\\s\\S]+$',
      '[^\\s\\S]',
      '^[\\S][.]',
      '(a)\\0b',
      `^${'(a)?'.repeat(44)}a\\44$`,
    ].map((pattern): [string, ValidationRule[]] => [
      `the pattern ${pattern}`,
      [{ key: 'pattern', value: pattern }],
    ]),
  ])(
    'writes %s with no \\u or \\x escape, judging each answer as the form does in RE2 and in ECMA-262 with or without the u flag',
    (_, rules) => {
      const document = documentWith([field('a', 'string', rules)])
      const patterns = patternsIn(toJsonSchema(document))

      expect(patterns.length).toBeGreaterThan(0)
      expect(patterns.filter((pattern) => HEX_ESCAPE.test(pattern))).toEqual([])
      expect(unexportableRules(document)).toEqual([])
      for (const [flag, engine] of Object.entries(engines)) {
        for (const answer of answers) {
          expect(
            engine.validate(toJsonSchema(document), { a: answer }),
            `${flag}: ${JSON.stringify(answer)}`,
          ).toBe(formAccepts(document, { a: answer }))
        }
      }
    },
  )
})

describe('DOC-SCH-13: a rule a field repeats', () => {
  it.each([
    ['minLength', 'string', [5, 3], 'minLength', 5, 'abcd'],
    ['maxLength', 'string', [3, 5], 'maxLength', 3, 'abcd'],
    ['min', 'number', [10, 0], 'minimum', 10, 5],
    ['max', 'number', [5, 50], 'maximum', 5, 10],
    ['minItems', 'array', [3, 1], 'minItems', 3, ['x', 'y'] as JsonValue],
    ['maxItems', 'array', [1, 3], 'maxItems', 1, ['x', 'y'] as JsonValue],
    ['minLength', 'array', [3, 1], 'minItems', 3, ['x', 'y'] as JsonValue],
    ['maxLength', 'array', [1, 3], 'maxItems', 1, ['x', 'y'] as JsonValue],
  ] as const)(
    'exports the stricter of two %s rules on a field of type %s, in either order, as the form enforces both',
    (rule, type, [first, second], keyword, strictest, between) => {
      for (const values of [
        [first, second],
        [second, first],
      ]) {
        const document = documentWith([
          field(
            'a',
            type,
            values.map((value) => ({ key: rule, value })),
          ),
        ])

        expect(validateForm(document.root, { a: between })['a']).toBeDefined()
        expect(exportOf(document).properties['a']?.[keyword]).toBe(strictest)
        expect(unexportableRules(document)).toEqual([])
      }
    },
  )

  it('exports the stricter of a length rule and an item rule on a list, which both count items', () => {
    const document = documentWith([
      field('a', 'array', [
        { key: 'minItems', value: 3 },
        { key: 'minLength', value: 1 },
        { key: 'maxLength', value: 4 },
        { key: 'maxItems', value: 6 },
      ]),
    ])

    expect(exportOf(document).properties['a']).toMatchObject({
      minItems: 3,
      maxItems: 4,
    })
    expect(unexportableRules(document)).toEqual([])
  })

  it('exports every pattern on a field, as the form enforces every one', () => {
    const document = documentWith([
      field('a', 'string', [
        { key: 'pattern', value: '^a' },
        { key: 'pattern', value: 'b$' },
        { key: 'pattern', value: '^[a-z]+$' },
      ]),
    ])
    const property = exportOf(document).properties['a']
    const patterns = [property?.pattern, ...(property?.allOf ?? []).map((part) => part.pattern)]

    expect(patterns).toEqual(['^a', 'b$', '^[a-z]+$'])
    expect(unexportableRules(document)).toEqual([])
    for (const answer of ['ab', 'axb', 'xb', 'ax', 'aB']) {
      const form = validateForm(document.root, { a: answer })['a'] === undefined
      const schema = patterns.every((pattern) => new RegExp(pattern ?? '', 'u').test(answer))
      expect(schema, answer).toBe(form)
    }
  })

  it('exports a pattern a field repeats once', () => {
    const document = documentWith([
      field('a', 'string', [
        { key: 'pattern', value: '^a' },
        { key: 'pattern', value: '^a' },
      ]),
    ])

    expect(exportOf(document).properties['a']).toStrictEqual({
      type: 'string',
      pattern: '^a',
      maxLength: 4096,
    })
  })
})

describe('DOC-SCH-19: an answer too long for a pattern', () => {
  it.each<[string, ValidationRule[], number | undefined]>([
    ['a pattern', [{ key: 'pattern', value: 'a' }], 4096],
    [
      'a pattern after a lower limit of its own',
      [
        { key: 'maxLength', value: 9 },
        { key: 'pattern', value: 'a' },
      ],
      9,
    ],
    [
      'a pattern before a higher limit of its own',
      [
        { key: 'pattern', value: 'a' },
        { key: 'maxLength', value: 5000 },
      ],
      4096,
    ],
    ['an email, which the form checks at any length', [{ key: 'email' }], undefined],
    ['no pattern', [{ key: 'required' }], undefined],
  ])('refuses the answers too long for the form under %s', (_what, rules, limit) => {
    const document = documentWith([field('a', 'string', rules)])
    const property = exportOf(document).properties['a']
    expect(property?.maxLength).toBe(limit)

    const accepts = validator.compile(toJsonSchema(document))
    for (const length of [9, 10, 4096, 4097]) {
      const answers = { a: 'a'.repeat(length) }
      if (rules.some((rule) => rule.key === 'email')) answers.a += '@b.c'
      const form = Object.keys(validateForm(document.root, answers)).length === 0
      expect(accepts(answers), String(length)).toBe(form)
    }
  })
})

describe('DOC-SCH-15: an empty answer to a question that may be left empty', () => {
  it.each([
    ['pattern', 'string', [{ key: 'pattern', value: '^a' }], ['', '   ', ' \n\t', 'abc', 'xbc']],
    ['minLength', 'string', [{ key: 'minLength', value: 5 }], ['', '   ', 'abc', 'abcdef']],
    ['maxLength', 'string', [{ key: 'maxLength', value: 2 }], ['', '     ', 'ab', 'abc']],
    [
      'two patterns',
      'string',
      [
        { key: 'pattern', value: '^a' },
        { key: 'pattern', value: 'b$' },
      ],
      ['', '  ', 'ab', 'ax'],
    ],
    ['email', 'string', [{ key: 'email' }], ['', ' ', 'a@example.com', 'nope']],
    [
      'uuid',
      'string',
      [{ key: 'uuid' }],
      ['', ' ', '3f2504e0-4f89-11d3-9a0c-0305e82c3301', 'nope'],
    ],
    ['no rule', 'date', [], ['', ' ', '2026-01-02']],
    ['minItems', 'array', [{ key: 'minItems', value: 1 }], [[], ['x']]],
    ['minLength', 'array', [{ key: 'minLength', value: 2 }], [[], ['x'], ['x', 'y']]],
    [
      'a guarded required and minLength',
      'string',
      [
        { key: 'required', when: { kind: 'static', value: false } },
        { key: 'minLength', value: 5 },
      ],
      ['', '   ', 'abc', 'abcdef'],
    ],
  ] as [string, 'string' | 'date' | 'array', ValidationRule[], JsonValue[]][])(
    'judges each answer under %s on an optional %s field as the form does',
    (_, type, rules, answers) => {
      const document = documentWith([field('a', type, rules)])

      expectJudgedAsForm(document, answers)
      expect(schemaAccepts(document, { a: answers[0] ?? null })).toBe(true)
    },
  )

  it('accepts in the schema every blank text the form counts as empty', () => {
    const document = documentWith([field('a', 'string', [{ key: 'minLength', value: 5 }])])
    const blank = [
      ' ',
      '\t\n\v\f\r',
      String.fromCharCode(0xa0),
      String.fromCharCode(0x2028, 0x2029),
      String.fromCharCode(0x3000),
      String.fromCharCode(0xfeff),
    ]

    for (const answer of blank) {
      expect(formAccepts(document, { a: answer }), JSON.stringify(answer)).toBe(true)
      expect(schemaAccepts(document, { a: answer }), JSON.stringify(answer)).toBe(true)
    }
    expect(schemaAccepts(document, { a: ' x ' })).toBe(false)
  })

  it('judges an empty answer in a row as the form does', () => {
    const document = documentWith([
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [
          { ...field('street', 'string', [{ key: 'minLength', value: 3 }]), dataKey: 'line1' },
        ],
      },
    ])

    for (const line1 of ['', '  ', 'ab', 'abc']) {
      const data = { addresses: [{ line1 }] }
      expect(schemaAccepts(document, data), line1).toBe(formAccepts(document, data))
    }
  })

  it('still refuses in the schema a blank answer to a required question', () => {
    const document = documentWith([
      field('a', 'string', [{ key: 'required' }, { key: 'minLength', value: 5 }]),
      field('b', 'array', [{ key: 'required' }, { key: 'minItems', value: 1 }]),
      field('c', 'string', [{ key: 'required' }, { key: 'pattern', value: '^a' }]),
      field('d', 'string', [{ key: 'required' }, { key: 'email' }]),
    ])
    const filled = { a: 'abcdef', b: ['x'], c: 'abc', d: 'a@example.com' }

    expect(formAccepts(document, filled)).toBe(true)
    expect(schemaAccepts(document, filled)).toBe(true)
    for (const [name, blank] of [
      ['a', '   '],
      ['b', []],
      ['c', '   '],
      ['d', '   '],
    ] as [string, JsonValue][]) {
      const data = { ...filled, [name]: blank }
      expect(formAccepts(document, data), name).toBe(false)
      expect(schemaAccepts(document, data), name).toBe(false)
    }
  })

  it('refuses in the schema a blank answer a required component writes, whichever component shares its data key', () => {
    const document = documentWith([
      {
        ...field('work', 'string', [{ key: 'required' }, { key: 'minLength', value: 5 }]),
        dataKey: 'a',
      },
      { ...field('home', 'string', [{ key: 'pattern', value: '^z' }]), dataKey: 'a' },
    ])

    expect(formAccepts(document, { a: '   ' })).toBe(false)
    expect(schemaAccepts(document, { a: '   ' })).toBe(false)
  })

  it('writes out the whitespace trim removes, every code point of it and no other', () => {
    const blank = new RegExp(BLANK, 'u')

    for (let code = 0; code <= 0xffff; code++) {
      const char = String.fromCharCode(code)
      if (blank.test(char) !== (char.trim() === ''))
        throw new Error('disagrees on ' + code.toString(16))
    }
    expect(BLANK).not.toContain('\\s')
  })
})

describe('DOC-SCH-15: an empty answer of any type to a question that may be left empty', () => {
  const empties: JsonValue[] = [null, '', '  ', [], {}]
  const filled: Record<string, JsonValue[]> = {
    string: ['abc', 5, true, ['x'], { a: 1 }],
    number: [0, 7, 'abc', true, ['x'], { a: 1 }],
    boolean: [false, true, 'abc', 0, ['x']],
    date: ['2026-01-02', 5, ['x']],
    array: [['x'], 'abc', 5, { a: 1 }],
    object: [{ a: 1 }, 'abc', 5, ['x']],
  }

  it.each([
    ['string', [{ key: 'minLength', value: 2 }]],
    ['number', [{ key: 'min', value: 1 }]],
    ['number', []],
    ['boolean', []],
    ['date', []],
    ['array', [{ key: 'minItems', value: 1 }]],
    ['object', []],
  ] as ['string' | 'number' | 'boolean' | 'date' | 'array' | 'object', ValidationRule[]][])(
    'judges every answer to an optional %s field as the form does',
    (type, rules) => {
      const document = documentWith([field('a', type, rules)])

      for (const answer of [...empties, ...(filled[type] ?? [])]) {
        expect(schemaAccepts(document, { a: answer }), JSON.stringify(answer)).toBe(
          formAccepts(document, { a: answer }),
        )
      }
      for (const answer of empties) {
        expect(schemaAccepts(document, { a: answer }), JSON.stringify(answer)).toBe(true)
      }
    },
  )

  it.each([
    ['number', field('a', 'number', [{ key: 'required' }])],
    ['box', field('a', 'boolean', [{ key: 'required' }])],
    [
      'choice',
      {
        ...field('a', 'boolean', [{ key: 'required' }]),
        props: { options: { kind: 'static', value: [] } },
      },
    ],
  ] as [string, ComponentNode][])(
    'still refuses in the schema every empty answer to a required %s question',
    (_, node) => {
      const document = documentWith([node])

      expect(acceptedByEither(document, empties)).toEqual([])
    },
  )

  it('keeps the title beside the empty answers and the typed property, with no union type', () => {
    const document = documentWith([field('age', 'number', [{ key: 'min', value: 1 }], 'Age')])

    expect(toJsonSchema(document).properties['age']).toStrictEqual({
      title: 'Age',
      anyOf: [
        { type: 'null' },
        { type: 'string', pattern: BLANK },
        { type: 'array', maxItems: 0 },
        { type: 'object', maxProperties: 0 },
        { type: 'number', minimum: 1 },
      ],
    })
  })

  it('gives each property empty answers of its own, so changing one export changes no other', () => {
    const first = toJsonSchema(documentWith([field('a', 'number'), field('b', 'number')]))
    ;(first.properties['a']?.anyOf?.[0] as Record<string, unknown>)['type'] = 'number'

    expect(first.properties['b']?.anyOf?.[0]).toEqual({ type: 'null' })
    expect(EMPTY_ANSWERS[0]).toEqual({ type: 'null' })
    expect(toJsonSchema(documentWith([field('a', 'number')])).properties['a']?.anyOf?.[0]).toEqual({
      type: 'null',
    })
  })

  const repeater = (rules: ValidationRule[] = []): ComponentNode => ({
    key: 'orderList',
    dataKey: 'orders',
    type: 'Repeater',
    props: {},
    schema: { type: 'array', validations: rules },
    children: [{ ...field('qty', 'number'), dataKey: 'count' }],
  })
  const lists: JsonValue[] = [null, '', '  ', [], {}, 'abc', 5, [{ count: null }], [{ count: 2 }]]

  function expectListsJudgedAsForm(
    document: FormDocument,
    dataOf: (orders: JsonValue) => Record<string, JsonValue>,
  ): void {
    for (const orders of lists) {
      expect(schemaAccepts(document, dataOf(orders)), JSON.stringify(orders)).toBe(
        formAccepts(document, dataOf(orders)),
      )
    }
  }

  it('judges every answer to an optional repeater as the form does', () => {
    const document = documentWith([repeater()])

    expectListsJudgedAsForm(document, (orders) => ({ orders }))
    expect(schemaAccepts(document, { orders: null })).toBe(true)
    expect(schemaAccepts(document, { orders: [{ count: null }] })).toBe(true)
    expect(schemaAccepts(document, { orders: {} })).toBe(false)
  })

  it('judges every answer to a repeater inside a row as the form does', () => {
    const document = documentWith([
      {
        key: 'customerList',
        dataKey: 'customers',
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [repeater()],
      },
    ])

    expectListsJudgedAsForm(document, (orders) => ({ customers: [{ orders }] }))
    expect(schemaAccepts(document, { customers: [{ orders: null }] })).toBe(true)
  })

  it('judges every answer to a repeater at the root as the form does', () => {
    const document = { ...createDocument('Orders', 'orders'), root: repeater() }

    expectListsJudgedAsForm(document, (orders) => ({ orders }))
    expect(schemaAccepts(document, { orders: null })).toBe(true)
  })

  it('still refuses in the schema a missing list for a required repeater', () => {
    const document = documentWith([repeater([{ key: 'required' }])])

    for (const orders of [null, '', {}]) {
      expect(formAccepts(document, { orders }), JSON.stringify(orders)).toBe(false)
      expect(schemaAccepts(document, { orders }), JSON.stringify(orders)).toBe(false)
    }
  })
})

describe('a rule or limit the schema judged more loosely than the form', () => {
  const uuid = '123e4567-e89b-12d3-a456-426614174000'

  it('judges each answer under a uuid rule as the form does', () => {
    const document = documentWith([field('a', 'string', [{ key: 'uuid' }])])

    expectJudgedAsForm(document, [
      uuid,
      uuid.toUpperCase(),
      'urn:uuid:' + uuid,
      '{' + uuid + '}',
      uuid + '\n',
      uuid.replace('e', 'g'),
      uuid.replaceAll('-', ''),
      '',
    ])
    expect(schemaAccepts(document, { a: uuid })).toBe(true)
  })

  const lines = (rules: ValidationRule[] = []): ComponentNode => ({
    key: 'lineList',
    dataKey: 'lines',
    type: 'Repeater',
    props: {},
    schema: { type: 'array', validations: rules },
    children: [{ ...field('qty', 'number'), dataKey: 'count' }],
  })
  const rows = (length: number): JsonValue => Array.from({ length }, () => ({}))

  it.each<[string, FormDocument, (list: JsonValue) => Record<string, JsonValue>]>([
    ['in the form', documentWith([lines()]), (list) => ({ lines: list })],
    [
      'whose own limit is higher',
      documentWith([lines([{ key: 'maxItems', value: MAX_ROWS + 10 }])]),
      (list) => ({ lines: list }),
    ],
    [
      'inside a row',
      documentWith([{ ...lines(), key: 'outer', dataKey: 'orders', children: [lines()] }]),
      (list) => ({ orders: [{ lines: list }] }),
    ],
    ['at the root', { ...documentWith([]), root: lines() }, (list) => ({ lines: list })],
  ])(
    'refuses in the schema more rows than the form checks, for a repeater %s',
    (_, document, dataOf) => {
      for (const [length, accepted] of [
        [MAX_ROWS, true],
        [MAX_ROWS + 1, false],
      ] as const) {
        const data = dataOf(rows(length))
        expect(formAccepts(document, data), `form: ${String(length)}`).toBe(accepted)
        expect(schemaAccepts(document, data), `schema: ${String(length)}`).toBe(accepted)
      }
    },
  )

  it('keeps a lower row limit the author set', () => {
    const document = documentWith([lines([{ key: 'maxItems', value: 3 }])])

    expect(exportOf(document).properties['lines']?.maxItems).toBe(3)
  })

  it('DOC-SCH-04: reports a data type core does not know, under which the form refuses every non-empty answer', () => {
    for (const type of ['money', undefined, 'toString']) {
      const unknown = {
        ...field('amount', 'string', [{ key: 'maxLength', value: 9 }]),
        schema: { type, validations: [{ key: 'maxLength', value: 9 }] },
      } as unknown as ComponentNode
      const document = documentWith([unknown, field('name', 'string')])

      expect(formAccepts(document, { amount: 'x' }), String(type)).toBe(false)
      expect(unexportableRules(document), String(type)).toEqual([
        { key: 'amount', rule: 'an unreadable data type' },
      ])
    }
  })
})

describe('a length or item bound that is negative or not whole', () => {
  const texts: JsonValue[] = ['', 'a', 'ab', 'abc', 'abcd']
  const lists: JsonValue[] = [[], ['a'], ['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd']]

  it.each([
    ['minLength', 'string', texts],
    ['maxLength', 'string', texts],
    ['minLength', 'array', lists],
    ['maxLength', 'array', lists],
    ['minItems', 'array', lists],
    ['maxItems', 'array', lists],
  ] as const)(
    'exports %s on a %s as the whole count the form enforces, in a schema a strict validator compiles',
    (key, type, answers) => {
      for (const value of [2.5, 0.5, -1, -0.5, 1e21]) {
        const document = documentWith([field('a', type, [{ key, value }])])

        expect(() => validator.compile(toJsonSchema(document)), String(value)).not.toThrow()
        expectJudgedAsForm(document, [...answers])
      }
    },
  )
})

describe('DOC-SCH-16: an answer the form accepts under email or url, or for a date', () => {
  const nbsp = String.fromCharCode(0xa0)
  const bom = String.fromCharCode(0xfeff)
  const nextLine = String.fromCharCode(0x85)

  it.each([[[]], [[{ key: 'required' }]]] as [ValidationRule[]][])(
    'judges each answer under an email rule as the form does, with %j beside it',
    (rules) => {
      const document = documentWith([field('a', 'string', [...rules, { key: 'email' }])])
      const answers = [
        'a@example.com',
        'a,b@example.com',
        'é@example.com',
        'a@例え.jp',
        `a${nextLine}b@example.com`,
        `a${nbsp}b@example.com`,
        `a${bom}b@example.com`,
        'a b@example.com',
        'nope',
        'a@b',
        '@example.com',
        'a@example.',
        'a@@example.com',
      ]

      expectJudgedAsForm(document, answers)
      expect(schemaAccepts(document, { a: 'a,b@example.com' })).toBe(true)
    },
  )

  it('judges an email answer in the schema in time linear in its length', () => {
    const document = documentWith([field('a', 'string', [{ key: 'email' }])])
    const started = performance.now()

    expect(schemaAccepts(document, { a: 'a@' + '.'.repeat(100_000) + '@' })).toBe(false)
    expect(performance.now() - started).toBeLessThan(1000)
  })

  it('accepts in the schema every answer the form accepts under a url rule, and reports the rule', () => {
    const document = documentWith([field('a', 'string', [{ key: 'url' }])])
    const accepted = [
      'https://example.com',
      'https://例え.jp',
      'https://x.example/a b',
      'mailto:a@example.com',
      'tel:+15555550100',
    ]

    for (const answer of accepted) {
      expect(formAccepts(document, { a: answer }), answer).toBe(true)
      expect(schemaAccepts(document, { a: answer }), answer).toBe(true)
    }
    expect(unexportableRules(document)).toEqual([{ key: 'a', rule: 'url' }])
    expect(exportOf(document).properties['a']).toEqual({ type: 'string' })
  })

  it('judges each date answer as the form does', () => {
    const document = documentWith([field('a', 'date', [{ key: 'required' }])])
    const answers = [
      '2026-01-02',
      '2024-02-29',
      '2000-02-29',
      '1900-02-29',
      '2026-02-29',
      '2026-04-31',
      '2026-13-01',
      '2026-00-10',
      '2026-01-00',
      '2026-1-2',
      'tomorrow',
      '2026-01-02T00:00:00Z',
    ]

    for (const answer of answers) {
      expect(schemaAccepts(document, { a: answer }), answer).toBe(
        formAccepts(document, { a: answer }),
      )
    }
    expect(formAccepts(document, { a: 'tomorrow' })).toBe(false)
  })
})

describe('DOC-SCH-17: an empty answer to a required question', () => {
  const blanks: JsonValue[] = [
    '',
    '   ',
    '\t\n\r',
    String.fromCharCode(0xa0, 0x2028, 0x3000, 0xfeff),
  ]
  const empties: JsonValue[] = [null, ...blanks, [], {}]
  const required: ValidationRule[] = [{ key: 'required' }]

  it.each([
    ['string', ['abc', ' a ', String.fromCharCode(0x85), 5, ['x'], { a: 1 }]],
    ['file', ['data:,x', 5]],
    ['date', ['2026-01-02', 'abc', 5]],
    ['array', [['x'], [null], 'abc', { a: 1 }]],
    ['object', [{ a: 1 }, { a: null }, 'abc', ['x']]],
  ] as ['string' | 'file' | 'date' | 'array' | 'object', JsonValue[]][])(
    'refuses in the schema every empty answer the form refuses to a required %s question, and judges the rest as the form does',
    (type, filled) => {
      const document = documentWith([field('a', type, required)])

      expect(acceptedByEither(document, empties)).toEqual([])
      expectJudgedAsForm(document, filled)
    },
  )

  it.each(['string', 'array', 'object'] as const)(
    'still accepts in the schema every empty answer to the same %s question when it is optional',
    (type) => {
      const document = documentWith([field('a', type)])

      for (const answer of empties) {
        expect(schemaAccepts(document, { a: answer }), JSON.stringify(answer)).toBe(true)
      }
    },
  )

  it('refuses blank text for a required date where the validator treats format as a note', () => {
    const noFormats = new Ajv2020({ allErrors: true, strict: true, validateFormats: false })
    const schema = toJsonSchema(documentWith([field('a', 'date', required)]))

    for (const answer of blanks) {
      expect(noFormats.validate(schema, { a: answer }), JSON.stringify(answer)).toBe(false)
    }
    expect(noFormats.validate(schema, { a: '2026-01-02' })).toBe(true)
  })

  it('reads the pattern the same where a validator matches the whole text instead of searching', () => {
    const pattern = toJsonSchema(documentWith([field('a', 'string', required)])).properties['a']
      ?.pattern
    const whole = new RegExp(`^(?:${pattern ?? ''})$`, 'u')

    expect(whole.test(' a b ')).toBe(true)
    expect(whole.test('   ')).toBe(false)
  })

  it('keeps a required text question pattern beside the one that refuses blank text', () => {
    const document = documentWith([
      field('a', 'string', [{ key: 'required' }, { key: 'pattern', value: '^[a-z ]*$' }]),
    ])

    expect(toJsonSchema(document).properties['a']).toStrictEqual({
      type: 'string',
      pattern: '^[a-z ]*$',
      maxLength: 4096,
      allOf: [{ pattern: NOT_BLANK }],
    })
    expectJudgedAsForm(document, ['', '   ', ' ab ', 'abc', 'ABC'])
  })

  it('asks a required list for one item, or the stricter bound a rule sets', () => {
    const atLeastNone = documentWith([
      field('a', 'array', [...required, { key: 'minItems', value: 0 }]),
    ])
    const atLeastThree = documentWith([
      field('a', 'array', [...required, { key: 'minItems', value: 3 }]),
    ])

    expect(toJsonSchema(atLeastNone).properties['a']?.minItems).toBe(1)
    expect(toJsonSchema(atLeastThree).properties['a']?.minItems).toBe(3)
    expectJudgedAsForm(atLeastNone, [[], ['x']])
    expectJudgedAsForm(atLeastThree, [[], ['x', 'y'], ['x', 'y', 'z']])
  })

  const repeater = (rules: ValidationRule[], rowRules: ValidationRule[] = []): ComponentNode => ({
    key: 'orderList',
    dataKey: 'orders',
    type: 'Repeater',
    props: {},
    schema: { type: 'array', validations: rules },
    children: [{ ...field('item', 'string', rowRules), dataKey: 'sku' }],
  })

  it('refuses in the schema no rows for a required repeater, as the form does', () => {
    const document = documentWith([repeater(required)])

    for (const orders of [null, [], {}, '  ']) {
      expect(formAccepts(document, { orders }), JSON.stringify(orders)).toBe(false)
      expect(schemaAccepts(document, { orders }), JSON.stringify(orders)).toBe(false)
    }
    expect(formAccepts(document, { orders: [{ sku: 'x' }] })).toBe(true)
    expect(schemaAccepts(document, { orders: [{ sku: 'x' }] })).toBe(true)
  })

  it('refuses in the schema blank text for a required question in a row, as the form does', () => {
    const document = documentWith([repeater([], required)])

    for (const sku of ['', '   ', 'x']) {
      const data = { orders: [{ sku }] }
      expect(schemaAccepts(document, data), JSON.stringify(sku)).toBe(formAccepts(document, data))
    }
    expect(schemaAccepts(document, { orders: [{ sku: '   ' }] })).toBe(false)
  })

  it('refuses blank text for an answer any component sharing its data key requires', () => {
    const document = documentWith([
      { ...field('first', 'string', required), dataKey: 'a' },
      { ...field('second', 'string'), dataKey: 'a' },
    ])

    expect(acceptedByEither(document, ['', '   '])).toEqual([])
    expect(schemaAccepts(document, { a: 'x' })).toBe(true)
  })
})

describe('schemaPattern', () => {
  it.each([
    ['^a.b$', '^a[^\\n]b$'],
    ['^\\S+$', '^[^\\t\\n\\f\\r ]+$'],
    ['^[a\\S]+$', '^[^\\t\\n\\f\\r ]+$'],
    ['[^ \\S]', '[\\t\\n\\f\\r]'],
    ['^[A-Z]{3}$', '^[A-Z]{3}$'],
  ])('gives %s as the export writes it', (pattern, exported) => {
    expect(schemaPattern(pattern)).toBe(exported)
  })

  it.each(['\\pL', '(?i)a', '(?i:a)', '(?=a)a', '('])(
    'gives nothing for %s, which the export leaves out',
    (pattern) => {
      expect(schemaPattern(pattern)).toBeUndefined()
    },
  )
})

describe('unexportableRules and a shared data key', () => {
  it('reports the earlier component, whose schema the later one replaces', () => {
    const a = { ...field('personalEmail', 'string', [{ key: 'email' }]), dataKey: 'email' }
    const b = { ...field('workEmail', 'string', [{ key: 'uuid' }]), dataKey: 'email' }
    const document = documentWith([a, b])

    expect(exportOf(document).properties['email']).toEqual({
      type: 'string',
      pattern: UUID_PATTERN,
    })
    expect(unexportableRules(document)).toEqual([
      { key: 'personalEmail', rule: 'a schema for email' },
    ])
  })

  it('reports nothing when a row field and a form field share a name, since a row is its own object', () => {
    const document = documentWith([
      field('street', 'string'),
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [{ ...field('lineOne', 'string'), dataKey: 'street' }],
      },
    ])

    expect(Object.keys(exportOf(document).properties)).toEqual(['street', 'addresses'])
    expect(unexportableRules(document)).toEqual([])
  })

  it('reports two fields in one row sharing a name, since they share the row object', () => {
    const document = documentWith([
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [
          { ...field('lineOne', 'string'), dataKey: 'street' },
          { ...field('lineTwo', 'string'), dataKey: 'street' },
        ],
      },
    ])

    expect(unexportableRules(document)).toEqual([{ key: 'lineOne', rule: 'a schema for street' }])
  })
})

describe('a repeater inside a repeater, and a root that is a field', () => {
  const nested = (): FormDocument => {
    const root: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'orderList',
          dataKey: 'orders',
          type: 'Repeater',
          props: {},
          schema: { type: 'array', validations: [] },
          children: [
            field('reference', 'string', [{ key: 'required' }]),
            {
              key: 'lineList',
              dataKey: 'lines',
              type: 'Repeater',
              props: {},
              schema: { type: 'array', validations: [] },
              children: [field('sku', 'string', [{ key: 'required' }])],
            },
          ],
        },
      ],
    }
    return { ...createDocument('Nested', 'nested'), root }
  }

  it('nests items inside items, all the way down', () => {
    const schema = exportOf(nested())
    const orders = schema.properties['orders']

    expect(orders?.type).toBe('array')
    expect(orders?.items?.required).toEqual(['reference'])

    const lines = orders?.items?.properties?.['lines']
    expect(lines?.type).toBe('array')
    expect(lines?.items?.required).toEqual(['sku'])
  })

  it('names the inner list by its data key, not its component key', () => {
    const schema = exportOf(nested())
    const orders = schema.properties['orders']
    expect(Object.keys(orders?.items?.properties ?? {})).toEqual(['reference', 'lines'])
  })

  it('exports a root that carries its own schema as a property of itself', () => {
    const root: ComponentNode = {
      ...field('note', 'string', [{ key: 'required' }]),
      children: [field('ignored', 'string')],
    }
    const schema = exportOf({ ...createDocument('One', 'one'), root })

    expect(Object.keys(schema.properties)).toEqual(['note', 'ignored'])
    expect(schema.required).toEqual(['note'])
  })
})

describe('dataKey in the export', () => {
  it('names the property after the data key, not the component key', () => {
    const node = { ...field('emailField', 'string'), dataKey: 'email' }
    const schema = exportOf(documentWith([node]))

    expect(Object.keys(schema.properties)).toEqual(['email'])
    expect(Object.keys(schema.properties)).not.toContain('emailField')
  })

  it('names a required entry after the data key too', () => {
    const node = { ...field('emailField', 'string', [{ key: 'required' }]), dataKey: 'email' }
    const schema = exportOf(documentWith([node]))

    expect(schema.required).toEqual(['email'])
  })

  it('falls back to the component key when no data key is set', () => {
    const schema = exportOf(documentWith([field('email', 'string')]))
    expect(Object.keys(schema.properties)).toEqual(['email'])
  })

  it('collapses two components sharing a data key into one property', () => {
    const a = { ...field('personalEmail', 'string'), dataKey: 'email' }
    const b = { ...field('workEmail', 'string'), dataKey: 'email' }
    const schema = exportOf(documentWith([a, b]))

    expect(Object.keys(schema.properties)).toEqual(['email'])
  })

  it('names the shared key once in required, not twice', () => {
    const a = { ...field('personalEmail', 'string', [{ key: 'required' }]), dataKey: 'email' }
    const b = { ...field('workEmail', 'string', [{ key: 'required' }]), dataKey: 'email' }

    expect(exportOf(documentWith([a, b])).required).toEqual(['email'])
  })
})

describe('a repeater in the exported schema', () => {
  const documentWith = (): FormDocument => ({
    ...createDocument('Order', 'order'),
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'email',
          type: 'TextField',
          props: {},
          schema: { type: 'string', validations: [{ key: 'required' }] },
        },
        {
          key: 'lines',
          type: 'Repeater',
          props: {},
          schema: { type: 'array', validations: [{ key: 'minLength', value: 1 }] },
          children: [
            {
              key: 'sku',
              type: 'TextField',
              props: {},
              schema: { type: 'string', validations: [{ key: 'required' }] },
            },
            {
              key: 'qty',
              type: 'NumberField',
              props: {},
              schema: { type: 'number', validations: [] },
            },
          ],
        },
      ],
    },
  })

  it('nests the row shape under items', () => {
    const schema = exportOf(documentWith())
    expect(schema.properties['lines']).toEqual({
      type: 'array',
      minItems: 1,
      maxItems: MAX_ROWS,
      items: {
        type: 'object',
        properties: { sku: { type: 'string', pattern: NOT_BLANK }, qty: { type: 'number' } },
        required: ['sku'],
      },
    })
  })

  it('keeps a row field out of the document properties', () => {
    const schema = exportOf(documentWith())
    expect(Object.keys(schema.properties)).toEqual(['email', 'lines'])
  })

  it('requires a row field of each row, not of the payload', () => {
    const schema = exportOf(documentWith())
    expect(schema.required).toEqual(['email'])
    expect(schema.properties['lines']?.items?.required).toEqual(['sku'])
  })

  it('leaves a form with no repeater exactly as it was', () => {
    const plain = documentWith()
    plain.root.children = [plain.root.children?.[0] as never]
    const schema = exportOf(plain)
    expect(schema.properties).toEqual({ email: { type: 'string', pattern: NOT_BLANK } })
    expect(schema.required).toEqual(['email'])
  })
})

describe('what the export cannot carry', () => {
  const documentWith = (root: ComponentNode): FormDocument => ({
    ...createDocument('Export', 'export'),
    root,
  })

  describe('a field made conditional by renderWhen', () => {
    const conditional = (): ComponentNode => ({
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'married',
          type: 'Checkbox',
          props: {},
          schema: { type: 'boolean', validations: [] },
        },
        {
          key: 'spouse',
          type: 'TextField',
          props: {},
          schema: { type: 'string', validations: [{ key: 'required' }] },
          renderWhen: {
            kind: 'condition',
            condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'married' } },
          },
        },
      ],
    })

    it('is not exported as unconditionally required', () => {
      expect(exportOf(documentWith(conditional())).required ?? []).toEqual([])
    })

    it('is reported as lossy, so the dialog stops calling the export complete', () => {
      expect(unexportableRules(documentWith(conditional()))).toEqual([
        { key: 'spouse', rule: 'required' },
      ])
    })

    it('still exports a field nothing hides', () => {
      const plain = conditional()
      delete plain.children?.[1]?.renderWhen

      expect(exportOf(documentWith(plain)).required).toEqual(['spouse'])
      expect(unexportableRules(documentWith(plain))).toEqual([])
    })
  })

  describe('a length rule on a field that holds a list', () => {
    const multi = (rules: ComponentNode['schema']): ComponentNode => ({
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        { key: 'colours', type: 'MultiSelect', props: {}, ...(rules ? { schema: rules } : {}) },
      ],
    })

    it('exports as a count of items rather than a length of text', () => {
      const schema = exportOf(
        documentWith(
          multi({
            type: 'array',
            validations: [
              { key: 'minLength', value: 2 },
              { key: 'maxLength', value: 4 },
            ],
          }),
        ),
      )

      expect(schema.properties['colours']).toMatchObject({
        type: 'array',
        minItems: 2,
        maxItems: 4,
      })
      expect(schema.properties['colours']).not.toHaveProperty('minLength')
    })

    it('still exports a length as a length on text', () => {
      const schema = exportOf(
        documentWith(multi({ type: 'string', validations: [{ key: 'minLength', value: 2 }] })),
      )

      expect(schema.properties['colours']).toMatchObject({
        type: 'string',
        minLength: 2,
      })
      expect(schema.properties['colours']).not.toHaveProperty('minItems')
    })
  })
})

describe('a rule that applies only sometimes', () => {
  const guarded = (): FormDocument => ({
    ...createDocument('Export', 'export'),
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'business',
          type: 'Checkbox',
          props: {},
          schema: { type: 'boolean', validations: [] },
        },
        {
          key: 'vat',
          type: 'TextField',
          props: {},
          schema: {
            type: 'string',
            validations: [
              {
                key: 'required',
                when: {
                  kind: 'condition',
                  condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'business' } },
                },
              },
            ],
          },
        },
      ],
    },
  })

  it('is reported as lossy', () => {
    expect(unexportableRules(guarded())).toEqual([{ key: 'vat', rule: 'required' }])
  })

  it('is not exported as unconditionally required', () => {
    expect(exportOf(guarded()).required ?? []).toEqual([])
  })

  it('says nothing about the same rule unguarded', () => {
    const plain = guarded()
    const vat = plain.root.children?.[1]
    if (vat?.schema) vat.schema.validations = [{ key: 'required' }]

    expect(unexportableRules(plain)).toEqual([])
    expect(exportOf(plain).required).toEqual(['vat'])
  })
})

describe('the exported schema and a document that is data', () => {
  const withField = (node: ComponentNode): FormDocument => ({
    ...createDocument('Export', 'export'),
    root: { key: 'root', type: 'Screen', props: {}, children: [node] },
  })

  it('keeps a property whose data key is a name on Object.prototype', () => {
    const schema = exportOf(
      withField({
        key: 'sneaky',
        dataKey: '__proto__',
        type: 'TextField',
        props: {},
        schema: { type: 'string', validations: [{ key: 'required' }] },
      }),
    )

    expect(Object.hasOwn(schema.properties, '__proto__')).toBe(true)
    expect(schema.required).toContain('__proto__')
  })

  it('does not put a length keyword on a type that has no length', () => {
    const schema = exportOf(
      withField({
        key: 'age',
        type: 'NumberField',
        props: {},
        schema: { type: 'number', validations: [{ key: 'minLength', value: 3 }] },
      }),
    )

    expect(schema.properties['age']).not.toHaveProperty('minLength')
    expect(schema.properties['age']).not.toHaveProperty('minItems')
  })

  it('still puts one on a string and on a list', () => {
    const text = exportOf(
      withField({
        key: 'name',
        type: 'TextField',
        props: {},
        schema: { type: 'string', validations: [{ key: 'minLength', value: 3 }] },
      }),
    )
    expect(text.properties['name']).toHaveProperty('minLength', 3)

    const list = exportOf(
      withField({
        key: 'tags',
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [{ key: 'minLength', value: 3 }] },
        children: [],
      }),
    )
    expect(list.properties['tags']).toHaveProperty('minItems', 3)
  })

  it('exports and reports the rules beside an entry that is not an object', () => {
    const document = withField({
      key: 'email',
      type: 'TextField',
      props: {},
      schema: {
        type: 'string',
        validations: [
          null,
          7,
          { key: 'required' },
          { key: 'email' },
          { key: 'url', when: { kind: 'static', value: true } },
        ] as unknown as ValidationRule[],
      },
    })

    const schema = exportOf(document)
    expect(schema.required).toEqual(['email'])
    expect(schema.properties['email']).toHaveProperty('pattern', EMAIL_PATTERN)
    expect(unexportableRules(document)).toContainEqual({ key: 'email', rule: 'url' })
  })

  it('does not overflow on a document nested deeper than the gate walks', () => {
    let node: ComponentNode = { key: 'leaf', type: 'Box', props: {} }
    for (let i = 0; i < 50_000; i += 1) {
      node = { key: 'box' + String(i), type: 'Box', props: {}, children: [node] }
    }

    expect(() => toJsonSchema(withField(node))).not.toThrow()
  })
})

describe('a repeater at the root', () => {
  const rooted = (): FormDocument => {
    const root: ComponentNode = {
      key: 'orderList',
      dataKey: 'orders',
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [
        field('sku', 'string', [{ key: 'required' }]),
        field('quantity', 'number', [{ key: 'min', value: 1 }]),
      ],
    }
    return { ...createDocument('Orders', 'orders'), root }
  }

  it('exports an array of rows, not the row', () => {
    const schema = exportOf(rooted())
    const orders = schema.properties['orders']

    expect(Object.keys(schema.properties)).toEqual(['orders'])
    expect(orders?.type).toBe('array')
    expect(Object.keys(orders?.items?.properties ?? {})).toEqual(['sku', 'quantity'])
  })

  it("keeps the rows' required inside items, never on the document", () => {
    const schema = exportOf(rooted())

    expect(schema.properties['orders']?.items?.required).toEqual(['sku'])
    expect(schema.required).toBeUndefined()
  })

  it("reports the root repeater's own rules, which the export leaves out", () => {
    const document = rooted()
    const root: ComponentNode = {
      ...document.root,
      schema: { type: 'array', validations: [{ key: 'required' }, { key: 'minItems', value: 1 }] },
    }
    const ruled = { ...document, root }

    expect(exportOf(ruled).properties['orders']?.minItems).toBeUndefined()
    expect(exportOf(ruled).required).toBeUndefined()
    expect(unexportableRules(ruled)).toEqual([
      { key: 'orderList', rule: 'required' },
      { key: 'orderList', rule: 'minItems' },
    ])
  })

  it('reports an unreadable rule on the root repeater once, as unreadable', () => {
    const document = rooted()
    const validations = [{ key: 'futureRule' }] as unknown as ValidationRule[]
    const root: ComponentNode = { ...document.root, schema: { type: 'array', validations } }

    expect(unexportableRules({ ...document, root })).toEqual([
      { key: 'orderList', rule: 'an unreadable rule' },
    ])
  })

  it('reports a rule with an unusable parameter on the root repeater once', () => {
    const document = rooted()
    const validations = [{ key: 'minItems', value: NaN }] as unknown as ValidationRule[]
    const root: ComponentNode = { ...document.root, schema: { type: 'array', validations } }

    expect(unexportableRules({ ...document, root })).toEqual([
      { key: 'orderList', rule: 'minItems' },
    ])
  })
})

const documentOf = (root: ComponentNode): FormDocument => ({ ...documentWith([]), root })

describe('the two branches the deep test never took', () => {
  const DEEP = 50_000

  const schemaChain = (n: number): ComponentNode => {
    let node: ComponentNode = {
      key: 'leaf',
      type: 'Field',
      props: {},
      schema: { type: 'string', validations: [] },
    }
    for (let i = 0; i < n; i += 1) {
      node = {
        key: 'field' + String(i),
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [] },
        children: [node],
      }
    }
    return { key: 'root', type: 'Screen', props: {}, children: [node] }
  }

  const repeaterChain = (n: number): ComponentNode => {
    let node: ComponentNode = {
      key: 'leaf',
      type: 'Field',
      props: {},
      schema: { type: 'string', validations: [] },
    }
    for (let i = 0; i < n; i += 1) {
      node = {
        key: 'list' + String(i),
        dataKey: 'rows' + String(i),
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [node],
      }
    }
    return { key: 'root', type: 'Screen', props: {}, children: [node] }
  }

  it('does not overflow on a chain of schema-carrying nodes', () => {
    expect(() => toJsonSchema(documentOf(schemaChain(DEEP)))).not.toThrow()
    expect(() => unexportableRules(documentOf(schemaChain(DEEP)))).not.toThrow()
  })

  it('does not overflow on nested repeaters', () => {
    expect(() => toJsonSchema(documentOf(repeaterChain(DEEP)))).not.toThrow()
    expect(() => unexportableRules(documentOf(repeaterChain(DEEP)))).not.toThrow()
  })

  it('still exports a document nobody would call deep', () => {
    const schema = exportOf(documentOf(schemaChain(2)))

    expect(Object.keys(schema.properties).length).toBeGreaterThan(0)
  })

  it('survives children that are not an array, like unexportableRules does', () => {
    for (const children of [7, {}, 'ab', [null]]) {
      const root = {
        key: 'root',
        type: 'Screen',
        props: {},
        children,
      } as unknown as ComponentNode

      expect(() => toJsonSchema(documentOf(root)), JSON.stringify(children)).not.toThrow()
      expect(() => unexportableRules(documentOf(root)), JSON.stringify(children)).not.toThrow()
    }
  })

  it('does not throw on a document with no root', () => {
    const rootless = { ...documentOf({ key: 'x', type: 'Screen', props: {} }), root: undefined }

    expect(() => toJsonSchema(rootless as unknown as FormDocument)).not.toThrow()
    expect(() => unexportableRules(rootless as unknown as FormDocument)).not.toThrow()
  })
})

describe('keywords a validator would ignore', () => {
  const field = (type: string, rule: unknown): ComponentNode => ({
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      {
        key: 'x',
        type: 'Field',
        props: {},
        schema: { type, validations: [rule] },
      } as unknown as ComponentNode,
    ],
  })

  it('does not put minimum on a string', () => {
    const schema = exportOf(documentOf(field('string', { key: 'min', value: 3 })))
    const property = schema.properties['x'] as Record<string, unknown>

    expect(property['minimum'], 'minimum was exported onto a string').toBeUndefined()
  })

  it('reports it as a loss rather than exporting it silently', () => {
    expect(
      unexportableRules(documentOf(field('string', { key: 'min', value: 3 }))).length,
    ).toBeGreaterThan(0)
  })

  it('still puts minimum on a number', () => {
    const schema = exportOf(documentOf(field('number', { key: 'min', value: 3 })))
    const property = schema.properties['x'] as Record<string, unknown>

    expect(property['minimum']).toBe(3)
  })
})

/** `walk` and `flatten`, which the loss report reads, count the root as depth 0. */
describe('how deep the export reaches, against the loss report', () => {
  const at = (depth: number, ...leaves: ComponentNode[]): FormDocument => {
    let children = leaves
    for (let i = depth - 1; i >= 1; i -= 1) {
      children = [{ key: 'box' + String(i), type: 'Box', props: {}, children }]
    }
    return documentOf({ key: 'root', type: 'Screen', props: {}, children })
  }
  const custom = (): ComponentNode => field('deep', 'string', [{ key: 'custom', expression: 'x' }])

  it('exports and reports a field at the deepest level the report walks', () => {
    const document = at(MAX_TREE_DEPTH, custom())

    expect(Object.keys(exportOf(document).properties)).toEqual(['deep'])
    expect(unexportableRules(document)).toEqual([{ key: 'deep', rule: 'custom' }])
  })

  it('exports nothing one level past it, where the report sees nothing', () => {
    const document = at(MAX_TREE_DEPTH + 1, custom())

    expect(exportOf(document).properties).toEqual({})
    expect(unexportableRules(document)).toEqual([])
  })

  it('does not export a hidden required field past it as unconditionally required', () => {
    const hidden = {
      ...field('deep', 'string', [{ key: 'required' }]),
      renderWhen: { kind: 'static' as const, value: false },
    }

    expect(exportOf(at(MAX_TREE_DEPTH + 1, hidden)).required).toBeUndefined()
    expect(Object.keys(exportOf(at(MAX_TREE_DEPTH, hidden)).properties)).toEqual(['deep'])
    expect(exportOf(at(MAX_TREE_DEPTH, hidden)).required).toBeUndefined()
    expect(unexportableRules(at(MAX_TREE_DEPTH, hidden))).toEqual([
      { key: 'deep', rule: 'required' },
    ])
  })

  it('reports a shared data key only where the export writes the property', () => {
    const pair = (): ComponentNode[] => [
      { ...field('personal', 'string'), dataKey: 'email' },
      { ...field('work', 'string'), dataKey: 'email' },
    ]

    expect(unexportableRules(at(MAX_TREE_DEPTH, ...pair()))).toEqual([
      { key: 'personal', rule: 'a schema for email' },
    ])
    expect(unexportableRules(at(MAX_TREE_DEPTH + 1, ...pair()))).toEqual([])
  })

  it("reports a shared data key in a repeater's row only where the export writes the row", () => {
    const list = (): ComponentNode => ({
      key: 'contactList',
      dataKey: 'contacts',
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [
        { ...field('personal', 'string'), dataKey: 'email' },
        { ...field('work', 'string'), dataKey: 'email' },
      ],
    })

    expect(unexportableRules(at(MAX_TREE_DEPTH - 1, list()))).toEqual([
      { key: 'personal', rule: 'a schema for email' },
    ])
    expect(unexportableRules(at(MAX_TREE_DEPTH, list()))).toEqual([])
  })

  it("exports and reports a repeater's row at the deepest level, and not one past it", () => {
    const list = (): ComponentNode => ({
      key: 'addressList',
      dataKey: 'addresses',
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [custom()],
    })
    const rows = (document: FormDocument): string[] =>
      Object.keys(exportOf(document).properties['addresses']?.items?.properties ?? {})

    expect(rows(at(MAX_TREE_DEPTH - 1, list()))).toEqual(['deep'])
    expect(unexportableRules(at(MAX_TREE_DEPTH - 1, list()))).toEqual([
      { key: 'deep', rule: 'custom' },
    ])
    expect(rows(at(MAX_TREE_DEPTH, list()))).toEqual([])
    expect(unexportableRules(at(MAX_TREE_DEPTH, list()))).toEqual([])
  })
})
