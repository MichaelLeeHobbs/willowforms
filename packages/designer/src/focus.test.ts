/**
 * @vitest-environment jsdom
 */

import { expect, it } from 'vitest'

import { focusAfter } from './focus.js'

it('stops at the first control that takes focus inside a shadow root', () => {
  const host = document.body.appendChild(document.createElement('div'))
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = '<div><button disabled>a</button><button>b</button><button>c</button></div>'

  focusAfter(
    () => undefined,
    () => [null, shadow.querySelector('div')],
  )

  expect(shadow.activeElement?.textContent).toBe('b')
})
