import { describe, expect, it } from 'vitest'
// Through the public entry: both kits and any third-party kit read `level` with it.
import { headingLevel } from './index.js'

describe('headingLevel', () => {
  it.each(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])('keeps the level %s the author chose', (level) => {
    expect(headingLevel(level)).toBe(level)
  })

  it.each([
    ['no level', undefined],
    ['an empty level', ''],
    ['a script tag', 'script'],
    ['an iframe tag', 'iframe'],
    ['a level one past the last', 'h7'],
    ['a number', 1],
  ])('draws %s at level two', (_, level) => {
    expect(headingLevel(level)).toBe('h2')
  })
})
