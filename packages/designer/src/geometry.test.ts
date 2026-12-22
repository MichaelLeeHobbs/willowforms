/**
 * @vitest-environment jsdom
 */

import { afterEach, describe, expect, it } from 'vitest'
import type { ComponentNode } from '@willowforms/core'

import {
  keyFromEventTarget,
  measureTree,
  nodeElement,
  rowFromEventTarget,
  toLocal,
  visiblePart,
} from './geometry.js'

function surfaceWithRows(): HTMLElement {
  const surface = document.createElement('div')
  surface.innerHTML = [
    '<div data-fs-key="root" data-fs-type="Screen">',
    '  <div data-fs-key="addressList" data-fs-type="Repeater">',
    '    <div data-fs-key="street" data-fs-type="Field" data-fs-row="addresses[0]"></div>',
    '    <div data-fs-key="street" data-fs-type="Field" data-fs-row="addresses[1]"></div>',
    '  </div>',
    '</div>',
  ].join('')
  return surface
}

describe('finding a node in a canvas that repeats one', () => {
  it('finds the element in the row that was asked for', () => {
    const surface = surfaceWithRows()

    expect(nodeElement(surface, 'street', 'addresses[1]')?.dataset['fsRow']).toBe('addresses[1]')
    expect(nodeElement(surface, 'street', 'addresses[0]')?.dataset['fsRow']).toBe('addresses[0]')
  })

  it('still finds a node that is in no row', () => {
    const surface = surfaceWithRows()
    expect(nodeElement(surface, 'addressList')).toBeTruthy()
  })

  it('falls back to the first when the row it was given is gone', () => {
    // A row can be removed while it is selected. Drawing the frame around
    // another row is wrong; drawing it around nothing is worse.
    const surface = surfaceWithRows()
    expect(nodeElement(surface, 'street', 'addresses[9]')?.dataset['fsRow']).toBe('addresses[0]')
  })
})

describe('the part of a drop zone that shows', () => {
  // In the page, because an element outside it has no computed style.
  afterEach(() => document.body.replaceChildren())

  const box = (
    tag: string,
    [left, top, right, bottom]: [number, number, number, number],
    overflow = 'visible',
  ): HTMLElement => {
    const element = document.createElement(tag)
    element.style.overflowX = element.style.overflowY = overflow
    element.style.position = 'static'
    element.getBoundingClientRect = () => new DOMRect(left, top, right - left, bottom - top)
    return element
  }

  it('ends where an element round it scrolls or clips', () => {
    const pane = box('div', [0, 0, 100, 60], 'hidden')
    const scroller = box('div', [0, 20, 100, 100], 'auto')
    const plain = box('div', [40, 40, 50, 50])
    const zone = box('ul', [0, -200, 100, 400])
    document.body.append(pane)
    pane.append(scroller)
    scroller.append(plain)
    plain.append(zone)

    const shows = visiblePart(zone)

    expect(shows(10, 20)).toBe(true)
    expect(shows(99, 59)).toBe(true)
    expect(shows(10, 19), 'scrolled out above').toBe(false)
    expect(shows(10, 60), 'clipped below').toBe(false)
    expect(shows(100, 30), 'past the far edge').toBe(false)
    expect(shows(-1, 30), 'before the near edge').toBe(false)
  })

  it('is not cut by a static element round an absolutely positioned one', () => {
    const frame = box('div', [0, 0, 90, 100], 'hidden')
    const outer = box('div', [0, 0, 100, 100], 'hidden')
    const empty = box('div', [0, 0, 100, 0], 'hidden')
    const page = box('div', [0, 0, 200, 200], 'hidden')
    const zone = box('div', [0, 0, 200, 200])
    outer.style.position = 'relative'
    page.style.position = 'absolute'
    document.body.append(frame)
    frame.append(outer)
    outer.append(empty)
    empty.append(page)
    page.append(zone)

    expect(visiblePart(zone)(50, 50)).toBe(true)
    expect(visiblePart(zone)(150, 50), 'past the element it is positioned in').toBe(false)
    expect(visiblePart(zone)(95, 50), 'past what clips that element').toBe(false)
  })

  it('is not under the move buttons that stay in reach over a long tree', () => {
    const shell = box('div', [0, 0, 300, 300])
    shell.className = 'fs-shell'
    const tree = box('ul', [0, 0, 100, 900])
    const moves = box('div', [0, 250, 100, 300])
    moves.className = 'fs-tree__moves'
    document.body.append(shell)
    shell.append(tree, moves)

    expect(visiblePart(tree)(50, 249)).toBe(true)
    expect(visiblePart(tree)(50, 250)).toBe(false)
  })

  it('is not under an open drawer, and a drawer is clipped by nothing outside it', () => {
    const shell = box('div', [0, 0, 300, 300])
    shell.className = 'fs-shell'
    const body = box('div', [200, 0, 300, 300], 'hidden')
    const canvas = box('div', [0, 0, 300, 300], 'auto')
    const drawer = box('dialog', [0, 0, 100, 300], 'auto')
    // As the browser draws an open modal dialog, which jsdom does not.
    drawer.style.position = 'fixed'
    const tree = box('ul', [0, 0, 100, 900])
    document.body.append(shell)
    shell.append(canvas, body)
    body.append(drawer)
    drawer.append(tree)

    expect(visiblePart(canvas)(50, 50), 'the drawer is closed').toBe(true)
    drawer.setAttribute('open', '')

    expect(visiblePart(canvas)(50, 50)).toBe(false)
    expect(visiblePart(canvas)(150, 50)).toBe(true)
    expect(visiblePart(tree)(50, 50)).toBe(true)
    expect(visiblePart(tree)(50, 350)).toBe(false)
  })
})

describe('measuring a canvas that repeats a node', () => {
  const tree: ComponentNode = {
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      {
        key: 'addressList',
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [{ key: 'street', type: 'Field', props: {} }],
      },
    ],
  }

  it('produces a candidate for every drawn element, not every authored node', () => {
    const candidates = measureTree(surfaceWithRows(), tree, () => true)

    expect(candidates.filter((candidate) => candidate.key === 'street')).toHaveLength(2)
  })

  it('still produces exactly one for a node drawn once', () => {
    const candidates = measureTree(surfaceWithRows(), tree, () => true)

    expect(candidates.filter((candidate) => candidate.key === 'addressList')).toHaveLength(1)
    expect(candidates.filter((candidate) => candidate.key === 'root')).toHaveLength(1)
  })

  it('skips an authored node the canvas is not drawing', () => {
    const hidden: ComponentNode = {
      ...tree,
      children: [...(tree.children ?? []), { key: 'ghost', type: 'Field', props: {} }],
    }

    expect(measureTree(surfaceWithRows(), hidden, () => true).some((c) => c.key === 'ghost')).toBe(
      false,
    )
  })
})

describe('reading a click', () => {
  const clicked = (html: string, selector: string): Element => {
    const surface = document.createElement('div')
    surface.innerHTML = html
    const target = surface.querySelector(selector)
    if (!target) throw new Error('no ' + selector + ' in the fixture')
    return target
  }

  const ROW = [
    '<div data-fs-key="addressList" data-fs-type="Repeater">',
    '  <div data-fs-key="street" data-fs-row="addresses[1]">',
    '    <label><span class="inner">Street</span><input /></label>',
    '  </div>',
    '</div>',
  ].join('')

  it('reads the key off the nearest keyed ancestor, not the element hit', () => {
    expect(keyFromEventTarget(clicked(ROW, '.inner'))).toBe('street')
    expect(keyFromEventTarget(clicked(ROW, 'input'))).toBe('street')
  })

  it('reads the row off that same ancestor', () => {
    expect(rowFromEventTarget(clicked(ROW, '.inner'))).toBe('addresses[1]')
  })

  it('answers nothing for a click outside every rendered node', () => {
    expect(keyFromEventTarget(clicked('<div class="bare"></div>', '.bare'))).toBeUndefined()
    expect(rowFromEventTarget(clicked('<div class="bare"></div>', '.bare'))).toBeUndefined()
  })

  it('answers nothing for a target that is not an element at all', () => {
    for (const target of [null, document, window]) {
      expect(keyFromEventTarget(target)).toBeUndefined()
      expect(rowFromEventTarget(target)).toBeUndefined()
    }
  })

  it('answers no row when the row attribute is on a wrapper that is not the node', () => {
    /*
     * Not widened on purpose: the renderer puts `data-fs-row` on the same element as `data-fs-key`,
     * and accepting either placement would hide a break in that contract.
     */
    const stray = [
      '<div data-fs-row="addresses[1]">',
      '  <div data-fs-key="street"><input /></div>',
      '</div>',
    ].join('')

    expect(keyFromEventTarget(clicked(stray, 'input'))).toBe('street')
    expect(rowFromEventTarget(clicked(stray, 'input'))).toBeUndefined()
  })
})

describe('toLocal', () => {
  it('subtracts the origin from the pointer', () => {
    expect(toLocal({ x: 10, y: 20 }, 40, 50)).toEqual([30, 30])
  })

  it('answers zero at the origin, and negatives above and left of it', () => {
    // Callers treat a release above or left of the surface as outside it by the sign, so this must
    // not clamp.
    expect(toLocal({ x: 10, y: 20 }, 10, 20)).toEqual([0, 0])
    expect(toLocal({ x: 10, y: 20 }, 4, 8)).toEqual([-6, -12])
  })

  it('carries a scrolled origin through unchanged', () => {
    expect(toLocal({ x: -120, y: -45 }, 0, 0)).toEqual([120, 45])
  })
})
