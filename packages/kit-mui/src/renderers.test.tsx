/**
 * @vitest-environment jsdom
 */

// MUI's `sx` multiplies a bare number by a theme value (`padding` by `theme.spacing`,
// `borderRadius` by `theme.shape.borderRadius`), so an authored length must reach it as
// pixels.

import createCache from '@emotion/cache'
import type { EmotionCache } from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import { render } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import rtlPlugin from '@mui/stylis-plugin-rtl'
import type { ReactNode } from 'react'
import { prefixer } from 'stylis'
import { describe, expect, it, vi } from 'vitest'
import type { ComponentNode, FormDocument } from '@willowforms/core'
import { prop } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'

import { muiRendererKit } from './renderers.js'

function documentOf(root: ComponentNode): FormDocument {
  return {
    version: '1',
    id: 'scale',
    name: 'Scale',
    root,
    actions: {},
    // `en-US`, as `createDocument` produces: without a dialect, a bundle keyed
    // by tag and one keyed by bare code are the same string.
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
}

const box: ComponentNode = {
  key: 'target',
  type: 'Box',
  props: { padding: prop(8), radius: prop(24), background: prop('') },
  children: [],
}

/**
 * Not `text.includes('.' + name)`: one Emotion class name can prefix another
 * (`.css-1ab`, `.css-1abc`), so the name must end where the selector ends.
 */
function carriesRule(text: string, className: string): boolean {
  const needle = '.' + className
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + 1)) {
    const next = text.charAt(at + needle.length)
    if (next === '' || !/[\w-]/.test(next)) return true
  }
  return false
}

function ruleFor(theme: ReturnType<typeof createTheme> | undefined): string {
  const form = (
    <FormRenderer
      document={documentOf(box)}
      rendererKit={muiRendererKit}
      data={{}}
      revealHidden
      onChange={() => undefined}
    />
  )
  const { container } = render(theme ? <ThemeProvider theme={theme}>{form}</ThemeProvider> : form)

  const el = container.querySelector('[data-fs-key="target"]')
  if (!el) throw new Error('the Box did not render')

  const classes = (el.getAttribute('class') ?? '').split(/\s+/).filter((c) => c.startsWith('css-'))
  expect(classes.length, 'the Box carries no emotion class').toBeGreaterThan(0)

  // Matched by the element's own class, not by clearing style tags first:
  // Emotion will not re-insert a rule it has cached.
  return Array.from(document.querySelectorAll('style'))
    .map((tag) => tag.textContent ?? '')
    .filter((text) => classes.some((c) => carriesRule(text, c)))
    .join('')
    .replace(/\s+/g, '')
}

function rulesFor(container: HTMLElement, key: string): string {
  const el = container.querySelector('[data-fs-key="' + key + '"]')
  if (!el) throw new Error('no element rendered for ' + key)

  const classes = (el.getAttribute('class') ?? '').split(/\s+/).filter((c) => c.startsWith('css-'))
  expect(classes.length, key + ' carries no emotion class').toBeGreaterThan(0)

  return Array.from(document.querySelectorAll('style'))
    .map((tag) => tag.textContent ?? '')
    .filter((text) => classes.some((c) => carriesRule(text, c)))
    .join('')
    .replace(/\s+/g, '')
}

function draw(root: ComponentNode, theme?: ReturnType<typeof createTheme>): HTMLElement {
  const form = (
    <FormRenderer
      document={documentOf(root)}
      rendererKit={muiRendererKit}
      data={{}}
      revealHidden
      onChange={() => undefined}
    />
  )
  return render(theme ? <ThemeProvider theme={theme}>{form}</ThemeProvider> : form).container
}

describe('the screen surface', () => {
  const screenNode: ComponentNode = {
    key: 'screen',
    type: 'Screen',
    props: {},
    children: [],
  }

  it.each([
    ['light', '#fff'],
    ['dark', '#121212'],
  ] as const)('owns its %s theme background', (mode, background) => {
    const container = draw(screenNode, createTheme({ palette: { mode } }))

    expect(rulesFor(container, 'screen')).toContain('background-color:' + background)
  })
})

describe('an unanswered radio group', () => {
  const group = (values: string[]): ComponentNode => ({
    key: 'colour',
    type: 'RadioGroup',
    props: { label: prop('Colour') },
    schema: { type: 'string', validations: [] },
    children: values.map((value, index) => ({
      key: 'item' + String(index),
      type: 'RadioItem',
      props: { value: prop(value), label: prop(value || 'unset') },
    })),
  })

  const checkedIn = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('input[type="radio"]')]
      .filter((input) => 'checked' in input && input.checked)
      .map((input) => ('value' in input && typeof input.value === 'string' ? input.value : ''))

  it('has nothing checked when no item carries a value', () => {
    const container = draw(group(['', '']))

    expect(
      container.querySelectorAll('input[type="radio"]').length,
      'the group drew no radios, so this proves nothing',
    ).toBe(2)
    expect(checkedIn(container)).toEqual([])
  })

  it('has nothing checked when the items do carry values', () => {
    const container = draw(group(['red', 'green']))

    expect(checkedIn(container)).toEqual([])
  })

  it('checks the one item whose value the group holds', () => {
    const root = group(['red', 'green'])
    const form = (
      <FormRenderer
        document={documentOf(root)}
        rendererKit={muiRendererKit}
        data={{ colour: 'green' }}
        revealHidden
        onChange={() => undefined}
      />
    )
    const { container } = render(form)

    expect(checkedIn(container)).toEqual(['green'])
  })
})

describe('a length the host theme must not rescale', () => {
  // MUI's sizing transform reads a bare number at or below 1 as a percentage.
  const screen = (maxWidth: number): ComponentNode => ({
    key: 'screen',
    type: 'Screen',
    props: { maxWidth: prop(maxWidth), gap: prop(16) },
    children: [],
  })

  it.each([
    [1, 'max-width:1px'],
    [0.5, 'max-width:0.5px'],
    [640, 'max-width:640px'],
  ])('renders maxWidth %s as pixels', (authored, expected) => {
    expect(rulesFor(draw(screen(authored)), 'screen')).toContain(expected)
  })

  it('does not read a small number as a percentage', () => {
    expect(rulesFor(draw(screen(1)), 'screen')).not.toContain('max-width:100%')
  })

  it('keeps a button group gap out of the theme spacing scale', () => {
    const buttons: ComponentNode = {
      key: 'actions',
      type: 'ButtonGroup',
      props: {},
      children: [{ key: 'ok', type: 'Button', props: { text: prop('OK') } }],
    }

    const plain = rulesFor(draw(buttons), 'actions')
    const themed = rulesFor(draw(buttons, createTheme({ spacing: 3 })), 'actions')

    expect(plain, 'no gap was emitted at all').toContain('gap:8px')
    expect(themed).toContain('gap:8px')
  })
})

describe('a Box under a host theme', () => {
  it('draws the authored radius under the default theme', () => {
    expect(ruleFor(undefined)).toContain('border-radius:24px')
  })

  it.each([
    ['a wider spacing scale', createTheme({ spacing: 3 })],
    ['a rounder shape', createTheme({ shape: { borderRadius: 10 } })],
    ['both at once', createTheme({ spacing: 3, shape: { borderRadius: 10 } })],
  ])('draws the same pixels under %s', (_what, theme) => {
    const rule = ruleFor(theme)

    expect(rule).toContain('border-radius:24px')
    expect(rule).toContain('padding:8px')
  })
})

const bilingual: FormDocument = {
  ...documentOf({
    key: 'root',
    type: 'Stack',
    props: {},
    children: [{ key: 'name', type: 'TextField', props: { label: prop('name') } }],
  }),
  languages: [
    { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
    { code: 'ar', dialect: 'EG', name: 'Arabic', bidi: 'rtl' },
  ],
  defaultLanguage: 'ar-EG',
}

const form = (host: EmotionCache, language: string): ReactNode => (
  <CacheProvider value={host}>
    <FormRenderer
      document={bilingual}
      rendererKit={muiRendererKit}
      data={{}}
      language={language}
      onChange={() => undefined}
    />
  </CacheProvider>
)

describe('a right-to-left form under a host Emotion cache', () => {
  const flippedTags = (): Element[] =>
    Array.from(document.querySelectorAll('style[data-emotion="muirtl"]'))

  /** Only the tags this render wrote: an earlier test's may still be in the document. */
  function flippedUnder(host: EmotionCache, language = 'ar-EG'): Element[] {
    const before = new Set(flippedTags())
    render(form(host, language))
    return flippedTags().filter((tag) => !before.has(tag))
  }

  const precedes = (a: Node, b: Node): boolean =>
    (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

  it('writes them into its container, ahead of the host CSS, under its nonce', () => {
    const container = document.createElement('div')
    const own = document.createElement('style')
    container.append(own)
    document.body.append(container)

    const flipped = flippedUnder(
      createCache({ key: 'host', nonce: 'host-nonce', container, prepend: true }),
    )

    expect(flipped.length, 'no right-to-left styles were written').toBeGreaterThan(0)
    for (const tag of flipped) {
      expect(tag.parentNode).toBe(container)
      expect(tag.getAttribute('nonce')).toBe('host-nonce')
      expect(precedes(tag, own), 'written after the host CSS').toBe(true)
    }
    container.remove()
  })

  it('writes them at its insertion point', () => {
    const point = document.createElement('meta')
    const own = document.createElement('style')
    document.head.append(point, own)

    const flipped = flippedUnder(createCache({ key: 'host', insertionPoint: point }))

    expect(flipped.length, 'no right-to-left styles were written').toBeGreaterThan(0)
    for (const tag of flipped) {
      expect(precedes(point, tag), 'written before the insertion point').toBe(true)
      expect(precedes(tag, own), 'written after the host CSS').toBe(true)
    }
    point.remove()
    own.remove()
  })

  it('writes no flipped styles for the same form shown left to right', () => {
    expect(flippedUnder(createCache({ key: 'host' }), 'en-US')).toEqual([])
  })

  it('keeps the form mounted when its language changes direction', () => {
    const host = createCache({ key: 'host' })
    const { container, rerender } = render(form(host, 'ar-EG'))
    const input = container.querySelector('[data-fs-key="name"] input')
    expect(input, 'the field was never drawn').not.toBeNull()

    rerender(form(host, 'en-US'))

    expect(container.querySelector('[data-fs-key="root"]')?.getAttribute('dir')).toBe('ltr')
    expect(container.querySelector('[data-fs-key="name"] input')).toBe(input)
  })
})

describe('a form under a right-to-left host set up as MUI documents', () => {
  /** The style tags this render wrote, by cache key: an earlier test's may still be here. */
  function drawnUnder(key: string, language: string): Map<string, Element[]> {
    const all = (): Element[] => Array.from(document.querySelectorAll('style[data-emotion]'))
    const before = new Set(all())
    const host = createCache({ key, nonce: key + '-nonce', stylisPlugins: [prefixer, rtlPlugin] })
    render(
      <ThemeProvider theme={createTheme({ direction: 'rtl' })}>
        {form(host, language)}
      </ThemeProvider>,
    )
    const written = new Map<string, Element[]>()
    for (const tag of all().filter((each) => !before.has(each))) {
      const owner = tag.getAttribute('data-emotion') ?? ''
      written.set(owner, [...(written.get(owner) ?? []), tag])
    }
    return written
  }

  it('draws a left-to-right form through its own unflipped styles, under the host nonce', () => {
    const tags = drawnUnder('hostltrform', 'en-US').get('muiltr') ?? []

    expect(tags.length, 'no left-to-right styles were written').toBeGreaterThan(0)
    for (const tag of tags) expect(tag.getAttribute('nonce')).toBe('hostltrform-nonce')
    const text = tags.map((tag) => tag.textContent ?? '').join('')
    expect(text, 'a label was not drawn from the left').toMatch(/transform-origin:\s*top left/)
    expect(text).not.toMatch(/transform-origin:\s*top right/)
  })

  it('adds nothing for a right-to-left form, which the host already flips', () => {
    const written = drawnUnder('hostrtlform', 'ar-EG')

    expect(written.get('hostrtlform')?.length, 'the host drew nothing').toBeGreaterThan(0)
    // Older MUI also writes the host's global styles under `<key>-global`.
    const others = [...written.keys()].filter((owner) => !/^hostrtlform(-global)?$/.test(owner))
    expect(others, 'styles came from a cache other than the host').toEqual([])
  })

  it('keeps the form mounted when its language changes direction', () => {
    const host = createCache({ key: 'hostswitch', stylisPlugins: [prefixer, rtlPlugin] })
    const underHost = (language: string): ReactNode => (
      <ThemeProvider theme={createTheme({ direction: 'rtl' })}>
        {form(host, language)}
      </ThemeProvider>
    )
    const { container, rerender } = render(underHost('en-US'))
    const input = container.querySelector('[data-fs-key="name"] input')
    expect(input, 'the field was never drawn').not.toBeNull()

    rerender(underHost('ar-EG'))

    expect(container.querySelector('[data-fs-key="root"]')?.getAttribute('dir')).toBe('rtl')
    expect(container.querySelector('[data-fs-key="name"] input')).toBe(input)
  })
})

describe('a form whose density names neither compact nor comfortable', () => {
  const sizeUnderSmallHost = (density: string | undefined): string => {
    const field: ComponentNode = {
      key: 'name',
      type: 'TextField',
      props: { label: prop('Name') },
      schema: { type: 'string', validations: [] },
    }
    const root: ComponentNode = {
      key: 'root',
      type: 'Screen',
      props: density === undefined ? {} : { density: prop(density) },
      children: [field],
    }
    const host = createTheme({ components: { MuiTextField: { defaultProps: { size: 'small' } } } })
    const { container } = render(
      <ThemeProvider theme={host}>
        <FormRenderer
          document={documentOf(root)}
          rendererKit={muiRendererKit}
          data={{}}
          onChange={() => undefined}
        />
      </ThemeProvider>,
    )
    return container.querySelector('.MuiInputBase-sizeSmall') ? 'small' : 'medium'
  }

  it.each([[undefined], ['inherit'], ['cosy']])(
    'CAT-LAY-16: keeps the size the host theme gives a field when it is %j',
    (density) => {
      expect(sizeUnderSmallHost(density)).toBe('small')
      expect(sizeUnderSmallHost('comfortable')).toBe('medium')
    },
  )
})

describe('a Card', () => {
  it.each([
    ['comfortable', '16px'],
    ['compact', '12px'],
  ])('separates its children in a %s form by %s', (density, gap) => {
    const card: ComponentNode = {
      key: 'card',
      type: 'Card',
      props: { density: prop(density) },
      children: [{ key: 'inside', type: 'Text', props: { text: prop('Inside') } }],
    }
    const { container } = render(
      <FormRenderer
        document={documentOf({ key: 'root', type: 'Stack', props: {}, children: [card] })}
        rendererKit={muiRendererKit}
        data={{}}
        onChange={() => undefined}
      />,
    )
    const inside = container.querySelector('[data-fs-key="inside"]')!
    expect(getComputedStyle(inside.parentElement!).gap).toBe(gap)
  })
})

it('draws a labelled field where there is no ResizeObserver, as in jsdom', () => {
  vi.stubGlobal('ResizeObserver', undefined)
  try {
    const field: ComponentNode = { key: 'name', type: 'TextField', props: { label: prop('Name') } }
    const view = render(
      <FormRenderer
        document={documentOf({ key: 'root', type: 'Stack', props: {}, children: [field] })}
        rendererKit={muiRendererKit}
        data={{}}
        onChange={() => undefined}
      />,
    )
    expect(view.getByRole('textbox', { name: 'Name' })).toBeTruthy()
  } finally {
    vi.unstubAllGlobals()
  }
})

it.each(['NumberField', 'Select'])(
  'keeps the same %s control when its label moves in line, so typing is not interrupted',
  (type) => {
    const form = (inlineLabel: boolean): ReactNode => {
      const field: ComponentNode = {
        key: 'field',
        type,
        props: { label: prop('Age'), inlineLabel: prop(inlineLabel) },
      }
      return (
        <FormRenderer
          document={documentOf({ key: 'root', type: 'Stack', props: {}, children: [field] })}
          rendererKit={muiRendererKit}
          data={{}}
          onChange={() => undefined}
        />
      )
    }
    const { container, rerender } = render(form(false))
    const control = (): Element => container.querySelector('[data-fs-key="field"] input')!
    const before = control()
    expect(before.isConnected).toBe(true)

    rerender(form(true))

    expect(control()).toBe(before)
  },
)
