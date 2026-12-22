import { describe, expect, it } from 'vitest'

import { readDocument } from './document.js'
import { createDocument } from './factory.js'
import { problemText } from './problems.js'

/** Each problem with a component, in English, and the path to it where it has one. */
function problemsWith(rest: Record<string, unknown>): [string, string | undefined][] {
  const document = createDocument('Form', 'form')
  document.root.children = [{ key: 'email', type: 'TextField', props: {}, ...rest }]
  const read = readDocument(document)
  if (read.ok) return []
  return read.problems.map(({ problem }) => {
    const { place } = problem.values
    return [
      problemText(problem),
      typeof place === 'object' && 'path' in place ? place.path : undefined,
    ]
  })
}

describe('a problem with a document says where it is, in English and as a path', () => {
  it('in a property', () => {
    const props = { label: { kind: 'guess' }, hint: { kind: 'computed', expression: 1 } }
    expect(problemsWith({ props })).toEqual([
      [
        'property label\'s kind on email is "guess", which is not one of static, computed, i18n, condition.',
        'email.props.label.kind',
      ],
      ["property hint's expression on email must be text.", 'email.props.hint.expression'],
    ])
  })

  it('in a condition inside another', () => {
    const inner = { op: 'eq', left: { kind: 'ref', dataKey: 1 }, right: 'x' }
    const conditions = [
      { op: 'truthy', value: { kind: 'context', path: 'step' } },
      { op: 'not', condition: inner },
    ]
    expect(
      problemsWith({ renderWhen: { kind: 'condition', condition: { op: 'and', conditions } } }),
    ).toEqual([
      [
        "renderWhen's condition[1]'s inner condition's left side's data key on email must be text.",
        'email.renderWhen.condition.conditions[1].condition.left.dataKey',
      ],
      [
        "renderWhen's condition[1]'s inner condition's right side on email must be an object.",
        'email.renderWhen.condition.conditions[1].condition.right',
      ],
    ])
  })

  it('in the second and third rule', () => {
    const validations = [
      { key: 'required' },
      { key: 'min', value: 'x' },
      { key: 'matches', field: 1 },
    ]
    expect(problemsWith({ schema: { type: 'string', validations } })).toEqual([
      ['rule "min" on email needs a number.', 'email.schema.validations[1]'],
      ['rule "matches"\'s field on email must be text.', 'email.schema.validations[2].field'],
    ])
  })

  it('in the styling', () => {
    expect(problemsWith({ css: { mobile: 1 } })).toEqual([
      ['the css for mobile on email must be text.', 'email.css.mobile'],
    ])
  })
})

it('names the component, then the action, in a reference it cannot read', () => {
  expect(problemsWith({ events: { onClick: [{ type: 'magic', name: 'send' }] } })).toEqual([
    ['Component email references send as "magic", which is neither code nor builtin.', undefined],
  ])
})
