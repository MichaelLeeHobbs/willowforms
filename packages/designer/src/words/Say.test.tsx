/**
 * @vitest-environment jsdom
 */

import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { useAnnouncement } from '../announce.js'
import { Say, WordOption, WordingProvider, useWording } from './Say.js'
import { word } from './words.js'
import type { DesignerWording } from './words.js'

const draw = (children: ReactNode, wording?: DesignerWording): string =>
  render(<WordingProvider wording={wording}>{children}</WordingProvider>).container.innerHTML

const german = (words: DesignerWording['words']): DesignerWording => ({ language: 'de', words })

describe('Say', () => {
  it('draws English as one plain text when no wording is given', () => {
    const { container } = render(<Say word={word('component.removed', { component: 'email' })} />)
    expect(container.childNodes).toHaveLength(1)
    expect(container.innerHTML).toBe('email removed.')
  })

  it('marks a sentence the host has no words for as English', () => {
    expect(draw(<Say word={word('toolbar.undo')} />, german({}))).toBe(
      '<span lang="en" dir="ltr">Undo</span>',
    )
  })

  it('marks only the part that is in another language', () => {
    const close = <Say word={word('pane.close', { pane: word('pane.structure') })} />
    expect(draw(close, german({ 'pane.close': '{pane} schließen' }))).toBe(
      '<span lang="en" dir="ltr">Components and structure</span> schließen',
    )
    expect(draw(close, german({ 'pane.structure': 'Bausteine' }))).toBe(
      '<span lang="en" dir="ltr">Close <span lang="de" dir="ltr">Bausteine</span></span>',
    )
  })

  it('draws an element around the value it is told to, wherever the translation puts it', () => {
    const removed = (
      <Say
        word={word('component.removed', { component: 'email' })}
        wrap={{ component: 'strong' }}
      />
    )
    expect(draw(removed, german({ 'component.removed': 'Entfernt: {component}' }))).toBe(
      'Entfernt: <strong>email</strong>',
    )
  })

  it('marks an option on itself, because an option holds no element', () => {
    const { container } = render(
      <WordingProvider wording={german({ 'theme.dark': 'Dunkel' })}>
        <select>
          <WordOption value="light" word={word('theme.light')} />
          <WordOption value="dark" word={word('theme.dark')} />
        </select>
      </WordingProvider>,
    )
    expect(
      [...container.querySelectorAll('option')].map((each) => [each.lang, each.textContent]),
    ).toEqual([
      ['en', 'Light'],
      ['', 'Dunkel'],
    ])
  })

  it('says all of an option in English when part of it has no words', () => {
    const { container } = render(
      <WordingProvider wording={german({ 'ruleName.matches': 'Stimmt überein' })}>
        <select>
          <WordOption
            value="matches"
            word={word('rules.needsField', { rule: word('ruleName.matches') })}
          />
        </select>
      </WordingProvider>,
    )
    const option = container.querySelector('option')
    expect(option?.lang).toBe('en')
    expect(option?.textContent).toBe('Matches field (needs another field)')
  })
})

describe('a wording that changes', () => {
  /** A live region with a wording the host writes inline, as a new object on every render. */
  function region(forgetOnNewWording: boolean): {
    text: () => string
    announce: () => void
    /** The host's German for `component.removed`, or no wording at all. */
    host: (removed: string | undefined) => void
  } {
    let given: DesignerWording | undefined = german({
      'component.removed': '{component} entfernt.',
    })
    const { result, rerender } = renderHook(
      () => ({ region: useAnnouncement({ forgetOnNewWording }), wording: useWording() }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <WordingProvider wording={given && { ...given, words: { ...given.words } }}>
            {children}
          </WordingProvider>
        ),
      },
    )
    return {
      text: () => result.current.region[0] as string,
      announce: () =>
        act(() => result.current.region[1](word('component.removed', { component: 'email' }))),
      host: (removed) => {
        given = removed === undefined ? undefined : german({ 'component.removed': removed })
        rerender()
      },
    }
  }

  it.each([true, false])(
    'keeps the message when only the object is new (forgets: %s)',
    (forgets) => {
      const { text, announce, host } = region(forgets)
      announce()
      host('{component} entfernt.')
      expect(text()).toBe('email entfernt.')
    },
  )

  it('rewords a message that is still true', () => {
    const { text, announce, host } = region(false)
    announce()
    host('{component} ist weg.')
    expect(text()).toBe('email ist weg.')
  })

  it('empties a region of past events, which would otherwise be read out again', () => {
    const { text, announce, host } = region(true)
    announce()
    host('{component} ist weg.')
    expect(text()).toBe('')
    announce()
    expect(text()).toBe('email ist weg.')
  })

  it('does not bring a past event back when the host returns to the wording it was sent in', () => {
    const { text, announce, host } = region(true)
    host(undefined)
    announce()
    expect(text()).toBe('email removed.')
    host('{component} ist weg.')
    host(undefined)
    expect(text()).toBe('')
  })
})
