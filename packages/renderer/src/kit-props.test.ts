import { describe, expect, it } from 'vitest'
import type { JsonValue } from '@willowforms/core'
// Through the public entry: these are exported for third-party kits.
import {
  bool,
  changed,
  fillText,
  inputType,
  num,
  numberAnswer,
  numberInputValue,
  requiredProps,
  str,
} from './index.js'
import type { NodeEventHandlers } from './index.js'

describe('fillText', () => {
  it('replaces every placeholder it has a value for, wherever it sits', () => {
    expect(fillText('{number}. {label}, encore {label}', { label: 'invité', number: '2' })).toBe(
      '2. invité, encore invité',
    )
  })

  it('leaves a placeholder it has no value for as written', () => {
    expect(fillText('Étape {numero}', { number: '1' })).toBe('Étape {numero}')
  })

  it('inserts a value as written, without expanding what it contains', () => {
    expect(fillText('{label} {number}', { label: '$& {number}', number: '2' })).toBe(
      '$& {number} 2',
    )
  })

  it('does not read a placeholder off the prototype', () => {
    expect(fillText('{toString}', {})).toBe('{toString}')
  })
})

describe('str', () => {
  it('returns a non-empty string as itself', () => {
    expect(str('Email', 'Field')).toBe('Email')
  })

  it('falls back on the empty string', () => {
    expect(str('', 'Field')).toBe('Field')
  })

  it('renders a number as its text, including zero', () => {
    expect(str(2024, 'Field')).toBe('2024')
    expect(str(0, 'Field')).toBe('0')
  })

  it('renders a boolean as its text, as jsonToString does', () => {
    expect(str(false, 'Field')).toBe('false')
  })

  it('falls back on values jsonToString reads as empty', () => {
    expect(str(null, 'Field')).toBe('Field')
    expect(str(undefined, 'Field')).toBe('Field')
    expect(str({ label: 'x' }, 'Field')).toBe('Field')
    expect(str(['x'], 'Field')).toBe('Field')
  })

  it('defaults the fallback to the empty string', () => {
    expect(str(null)).toBe('')
  })
})

describe('num', () => {
  it('returns a finite number as itself, including zero and negatives', () => {
    expect(num(42, 7)).toBe(42)
    expect(num(0, 7)).toBe(0)
    expect(num(-3.5, 7)).toBe(-3.5)
  })

  it('falls back on NaN and both infinities', () => {
    expect(num(Number.NaN, 7)).toBe(7)
    expect(num(Number.POSITIVE_INFINITY, 7)).toBe(7)
    expect(num(Number.NEGATIVE_INFINITY, 7)).toBe(7)
  })

  it('falls back on a non-number, even a numeric string', () => {
    expect(num('42', 7)).toBe(7)
    expect(num(null, 7)).toBe(7)
    expect(num(undefined, 7)).toBe(7)
  })
})

describe('bool', () => {
  it('is on only for true', () => {
    expect(bool(true)).toBe(true)
  })

  it('is off for truthy non-booleans and for false', () => {
    expect(bool(false)).toBe(false)
    expect(bool('true')).toBe(false)
    expect(bool(1)).toBe(false)
    expect(bool({})).toBe(false)
    expect(bool(undefined)).toBe(false)
  })
})

describe('numberInputValue', () => {
  it('hands a finite number over as a number and anything else as text', () => {
    expect(numberInputValue(1.5)).toBe(1.5)
    expect(numberInputValue(0)).toBe(0)
    expect(numberInputValue('12')).toBe('12')
    expect(numberInputValue(undefined)).toBe('')
    expect(numberInputValue(null)).toBe('')
    expect(numberInputValue({ a: 1 })).toBe('')
    expect(numberInputValue(Number.NaN)).toBe('NaN')
  })
})

describe('inputType', () => {
  it.each<[JsonValue | undefined]>([
    [undefined],
    [null],
    [''],
    [{ a: 1 }],
    [0],
    [-1.5],
    [1e21],
    ['12'],
    ['.5'],
  ])('keeps the number input for %j, which it can show or which has no text', (held) => {
    expect(inputType('number', held)).toBe('number')
  })

  it.each<[JsonValue]>([[true], ['twelve'], ['5.'], [' 5'], ['0x10'], ['1e999']])(
    'draws a text box for %j, which a number input blanks',
    (held) => {
      expect(inputType('number', held)).toBe('text')
    },
  )

  it.each<[JsonValue | undefined]>([
    [undefined],
    [''],
    ['2026-03-04'],
    ['20261-03-04'],
    ['0001-01-01'],
    ['275760-09-13'],
  ])('keeps the date input for %j', (held) => {
    expect(inputType('date', held)).toBe('date')
  })

  it.each<[JsonValue]>([
    [20260304],
    [false],
    ['4 March 2026'],
    ['2026-02-30'],
    ['20261-02-30'],
    ['0000-01-01'],
    ['275760-09-14'],
  ])('draws a text box for %j, which a date input blanks', (held) => {
    expect(inputType('date', held)).toBe('text')
  })
})

describe('numberAnswer', () => {
  it('is the number typed, nothing for an empty box, and the text while it is neither', () => {
    expect(numberAnswer('12.5')).toBe(12.5)
    expect(numberAnswer('')).toBeNull()
    expect(numberAnswer('tru')).toBe('tru')
    expect(numberAnswer(' ')).toBe(' ')
    expect(numberAnswer('1e999')).toBe('1e999')
  })
})

describe('requiredProps', () => {
  it('sets aria-required for a required field', () => {
    expect(requiredProps(true)).toEqual({ 'aria-required': true })
  })

  it('sets no attribute at all for an optional field', () => {
    expect(Object.keys(requiredProps(false))).toEqual([])
  })
})

describe('changed', () => {
  it('reports the value to onChange, then to the onChange event', () => {
    const calls: Array<[string, JsonValue | undefined]> = []
    const events: NodeEventHandlers = {
      onChange: (value) => calls.push(['event', value]),
    }

    changed((value) => calls.push(['form', value]), events, 'picked')

    expect(calls).toEqual([
      ['form', 'picked'],
      ['event', 'picked'],
    ])
  })

  it('reports to onChange when the node has no events', () => {
    const calls: JsonValue[] = []

    changed((value) => calls.push(value), undefined, 3)

    expect(calls).toEqual([3])
  })

  it('reports to onChange when the node has events but no onChange handler', () => {
    const calls: JsonValue[] = []
    const events: NodeEventHandlers = {}

    changed((value) => calls.push(value), events, 'x')

    expect(calls).toEqual(['x'])
  })
})
