/** @vitest-environment jsdom */

// The parts of the catalogue both standard kits draw alike. What only a browser can measure is in
// e2e/, and what binds any kit is in kit-contract.test.tsx.

import { fireEvent, render, within } from '@testing-library/react'
import { createDocument, prop } from '@willowforms/core'
import type { JsonValue } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import type { RendererKit } from '@willowforms/renderer'
import { htmlRendererKit } from '@willowforms/kit-html'
import { muiRendererKit } from '@willowforms/kit-mui'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

const KITS: [string, RendererKit][] = [
  ['kit-html', htmlRendererKit],
  ['kit-mui', muiRendererKit],
]

describe.each(KITS)('%s', (_name, kit) => {
  function drawn(
    type: string,
    props: Record<string, JsonValue>,
    around = (form: ReactNode): ReactNode => form,
  ): HTMLElement {
    const document = createDocument('Catalogue', 'catalogue')
    document.root.children = [
      {
        key: 'target',
        type,
        props: Object.fromEntries(
          Object.entries(props).map(([name, value]) => [name, prop(value)]),
        ),
      },
    ]
    const { container } = render(
      around(
        <FormRenderer document={document} rendererKit={kit} data={{}} onChange={() => undefined} />,
      ),
    )
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error(type + ' drew nothing')
    // `within` looks only at descendants, and a kit may put the role on the element itself.
    return element.parentElement!
  }

  it.each([1, 2, 3, 4, 5, 6])('CAT-DISP-03: draws a Heading at level %i', (level) => {
    const form = drawn('Heading', { text: 'About you', level: `h${String(level)}` })

    expect(within(form).getByRole('heading', { level }).textContent).toBe('About you')
  })

  it('CAT-DISP-12: draws an Alert of a severity it does not know as information', () => {
    const markup = (severity: JsonValue): string[] => {
      const alert = within(drawn('Alert', { text: 'Bring a passport', severity })).getByRole('note')
      return [alert.className, alert.innerHTML]
    }

    expect(markup('warning')).not.toEqual(markup('info'))
    for (const unknown of ['eror', 'Warning', '', null, 3])
      expect(markup(unknown), JSON.stringify(unknown)).toEqual(markup('info'))
  })

  describe.each(['linear', 'circular'])('a %s Progress', (variant) => {
    const progress = (props: Record<string, JsonValue>): HTMLElement =>
      within(drawn('Progress', { variant, ...props })).getByRole('progressbar')

    it('A11Y-FORM-14: is named by its label, or Progress when it has none', () => {
      const name = (props: Record<string, JsonValue>): string | null =>
        progress(props).getAttribute('aria-label')

      expect(name({ label: 'Application' })).toBe('Application')
      expect(name({ label: '' })).toBe('Progress')
      expect(name({})).toBe('Progress')
    })

    it.each([
      [-20, '0'],
      [0, '0'],
      [40, '40'],
      [100, '100'],
      [250, '100'],
    ])('CAT-DISP-14, A11Y-FORM-15: reports a value of %i as %s percent', (value, percent) => {
      const bar = progress({ value })

      expect(bar.getAttribute('aria-valuenow')).toBe(percent)
      expect(bar.getAttribute('aria-valuemin')).toBe('0')
      expect(bar.getAttribute('aria-valuemax')).toBe('100')
    })

    it.each([[''], [null], ['40'], ['half'], [true]])(
      'CAT-DISP-15, A11Y-FORM-16: reports no percent for a value of %j',
      (value) => {
        expect(progress({ value }).hasAttribute('aria-valuenow')).toBe(false)
      },
    )
  })

  it.each([
    ['self', null],
    ['blank', '_blank'],
  ])(
    'CAT-NAV-02, CAT-NAV-03: draws a Link as its text and address, opening in the tab chosen as %s',
    (target, expected) => {
      const form = drawn('Link', { text: 'Privacy notice', href: '/privacy', target })
      const link = within(form).getByRole('link', { name: 'Privacy notice' })

      expect(link.getAttribute('href')).toBe('/privacy')
      expect(link.getAttribute('target')).toBe(expected)
    },
  )

  it('CAT-NAV-04: gives a page opened in a new tab no handle on the page of the form', () => {
    const form = drawn('Link', { text: 'Privacy notice', href: '/privacy', target: 'blank' })

    expect(within(form).getByRole('link').getAttribute('rel')?.split(' ')).toContain('noopener')
  })

  it('CAT-NAV-05: draws Breadcrumbs in the order authored, each before the current page a link to its own address', () => {
    const form = drawn('Breadcrumbs', {
      items: [
        { label: 'Zoo', href: '/zoo' },
        { label: 'Aviary', href: '/zoo/aviary' },
        { label: 'Macaws', href: '/zoo/aviary/macaws' },
        { label: 'Tickets', href: '/tickets' },
      ],
    })

    expect(
      within(form)
        .getAllByRole('listitem')
        .map((item) => [item.textContent, item.querySelector('a')?.getAttribute('href')]),
    ).toEqual([
      ['Zoo', '/zoo'],
      ['Aviary', '/zoo/aviary'],
      ['Macaws', '/zoo/aviary/macaws'],
      ['Tickets', undefined],
    ])
  })

  it('CAT-INP-14: a Button neither submits nor resets a page form around it', () => {
    const submitted = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault()
    })
    const reset = vi.fn()
    const form = drawn('Button', { text: 'Save draft' }, (inside) => (
      <form onSubmit={submitted} onReset={reset}>
        {inside}
        <button>Send the page</button>
        <button type="reset">Start again</button>
      </form>
    ))

    fireEvent.click(within(form).getByRole('button', { name: 'Save draft' }))
    expect(submitted).not.toHaveBeenCalled()
    expect(reset).not.toHaveBeenCalled()

    fireEvent.click(within(form.closest('form')!).getByRole('button', { name: 'Send the page' }))
    fireEvent.click(within(form.closest('form')!).getByRole('button', { name: 'Start again' }))
    expect(submitted, 'the page form is not wired up').toHaveBeenCalledTimes(1)
    expect(reset, 'the page form is not wired up').toHaveBeenCalledTimes(1)
  })

  it('KIT-OBL-15: names a Button and a Link whose text is empty with a built-in word', () => {
    expect(within(drawn('Button', { text: '' })).getByRole('button').textContent).toBe('Button')
    expect(
      within(drawn('Link', { text: '', href: '/privacy' })).getByRole('link').textContent,
    ).toBe('Link')
    expect(drawn('Link', { text: '', href: '' }).textContent).toBe('Link')
  })
})
