/** @vitest-environment jsdom */

import { afterEach, describe, expect, it } from 'vitest'
import { focusIsLost } from './focus-lost.js'

afterEach(() => {
  document.body.replaceChildren()
})

function control(parent: Node): HTMLButtonElement {
  return parent.appendChild(document.createElement('button'))
}

/** A closed root inside a closed root, which nothing outside can look into. */
function nested(): { outer: ShadowRoot; inner: ShadowRoot } {
  const shadow = (parent: Node): ShadowRoot =>
    parent.appendChild(document.createElement('div')).attachShadow({ mode: 'closed' })
  const outer = shadow(document.body)
  return { outer, inner: shadow(outer) }
}

describe('focusIsLost', () => {
  it('is true once the focused control has left, at any depth', () => {
    const { inner } = nested()
    for (const root of [document, inner]) {
      const pressed = control(root === document ? document.body : root)
      pressed.focus()
      expect(focusIsLost(root)).toBe(false)
      pressed.remove()
      expect(focusIsLost(root, pressed)).toBe(true)
    }
  })

  it('is true while focus is still on the control that was left', () => {
    const { inner } = nested()
    const pressed = control(inner)
    pressed.focus()
    expect(focusIsLost(inner, pressed)).toBe(true)
  })

  it('is false wherever focus has gone: beside the form, or outside each root round it', () => {
    const { outer, inner } = nested()
    const left = control(inner)
    for (const place of [inner, outer, document.body]) {
      control(place).focus()
      expect(focusIsLost(inner, left)).toBe(false)
    }
  })

  it('reads the page round a frame, which keeps focus on the frame itself', () => {
    const { inner } = nested()
    const frame = inner.appendChild(document.createElement('iframe'))
    const page = frame.contentDocument!
    expect(focusIsLost(page)).toBe(true)
    frame.focus()
    expect(inner.activeElement).toBe(frame)
    expect(focusIsLost(page)).toBe(true)

    control(document.body).focus()
    expect(page.activeElement).toBe(page.body)
    expect(focusIsLost(page)).toBe(false)
  })
})
