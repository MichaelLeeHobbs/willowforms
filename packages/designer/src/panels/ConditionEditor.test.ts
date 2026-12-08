import { describe, expect, it } from 'vitest'
import { applyRule, isVisible } from '@willowforms/core'
import type { ComponentNode, PropValue } from '@willowforms/core'

import { guardMode } from './ConditionEditor.js'

describe('guardMode', () => {
  // Every guard whose effect needs no answers. The unknown kind is one validation
  // refuses, but a host's document reaches the panel unvalidated.
  const fixed: [string, PropValue | undefined][] = [
    ['no guard', undefined],
    ['static false', { kind: 'static', value: false }],
    ['static 0', { kind: 'static', value: 0 }],
    ["static ''", { kind: 'static', value: '' }],
    ['static null', { kind: 'static', value: null }],
    ['static true', { kind: 'static', value: true }],
    ['static 1', { kind: 'static', value: 1 }],
    ["static 'yes'", { kind: 'static', value: 'yes' }],
    ['a translation key', { kind: 'i18n', key: 'x' }],
    ['an unknown kind', { kind: 'bogus' } as unknown as PropValue],
  ]

  it.each(fixed)('reads %s as Never exactly when core never applies it', (_what, when) => {
    const node: ComponentNode = {
      key: 'f',
      type: 'Field',
      props: {},
      ...(when ? { renderWhen: when } : {}),
    }
    const shown = isVisible(node, {})
    const applies = applyRule({ key: 'required', ...(when ? { when } : {}) }, '', {}) !== undefined

    expect(applies, 'core disagrees with itself about this guard').toBe(shown)
    expect(guardMode(when) === 'never').toBe(!applies)
  })

  it('keeps Always for no guard only, so Always can clear any other', () => {
    expect(fixed.filter(([, when]) => guardMode(when) === 'always').map(([what]) => what)).toEqual([
      'no guard',
    ])
  })

  it.each([
    [
      'condition',
      { kind: 'condition', condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'a' } } },
    ],
    ['computed', { kind: 'computed', expression: 'data.a' }],
  ] as const)('reads a %s guard as its own kind', (kind, when) => {
    expect(guardMode(when)).toBe(kind)
  })
})
