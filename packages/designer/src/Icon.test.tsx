/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Icon, ICON_NAMES } from './Icon.js'

describe('Icon', () => {
  it('declares a vocabulary worth having', () => {
    expect(ICON_NAMES.length).toBeGreaterThan(15)
  })

  it.each(ICON_NAMES)('%s draws something', (name) => {
    const { container } = render(<Icon name={name} />)
    const svg = container.querySelector('svg')

    expect(svg, name + ' rendered no svg').not.toBeNull()
    expect(svg?.children.length, name + ' is an empty square').toBeGreaterThan(0)
  })

  it.each(ICON_NAMES)('%s is hidden from assistive technology', (name) => {
    const { container } = render(<Icon name={name} />)
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('takes its colour from the text around it', () => {
    const { container } = render(<Icon name="text" />)
    expect(container.querySelector('svg')?.getAttribute('stroke')).toBe('currentColor')
  })

  it('defaults to the palette size', () => {
    const { container } = render(<Icon name="text" />)
    const svg = container.querySelector('svg')

    expect(svg?.getAttribute('width')).toBe('16')
    expect(svg?.getAttribute('height')).toBe('16')
  })

  it('honours a requested size', () => {
    const { container } = render(<Icon name="text" size={24} />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('width')).toBe('24')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24')
  })
})

describe('an icon the vocabulary does not have', () => {
  it('draws nothing rather than an empty square', () => {
    /* The type rules this out, but kits are third-party code. */
    const { container } = render(<Icon name={'nonsense' as never} />)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('is square, and both sides follow the size', () => {
    const { container } = render(<Icon name="text" size={24} />)
    const svg = container.querySelector('svg')

    expect(svg?.getAttribute('width')).toBe('24')
    expect(svg?.getAttribute('height')).toBe('24')
  })
})
