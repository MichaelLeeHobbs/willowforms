/** @vitest-environment jsdom */

import createCache from '@emotion/cache'
import type { EmotionCache } from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import type { Theme, ThemeOptions } from '@mui/material/styles'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { prop } from '@willowforms/core'
import type { ComponentNode, JsonValue } from '@willowforms/core'
import { muiRendererKit } from './index.js'
import { contrast, flatten, rgbToHex } from '../../../test/contrast.js'
import { FormUnderTest, documentOf, failOnCaughtErrors } from '../../../test/kits.js'

failOnCaughtErrors()

const node = (type: string, props: Record<string, JsonValue> = {}): ComponentNode => ({
  key: type,
  type,
  props: Object.fromEntries(
    Object.entries({ label: type, ...props }).map(([name, value]) => [name, prop(value)]),
  ),
  schema: { type: type === 'Switch' ? 'boolean' : 'string', validations: [] },
})

const OUTLINED = ['TextField', 'TextArea', 'NumberField', 'DatePicker', 'Select']

const SHARED_STYLES = createCache({ key: 'css' })

interface Drawn {
  outline: (type: string) => string
  track: CSSStyleDeclaration
  thumb: CSSStyleDeclaration
}

function draw(
  theme: Theme,
  {
    props = {},
    errors = {},
    on = false,
    cache = SHARED_STYLES,
  }: {
    props?: Record<string, JsonValue>
    errors?: Record<string, string>
    on?: boolean
    cache?: EmotionCache
  } = {},
): Drawn {
  const { container } = render(
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <FormUnderTest
          document={documentOf({
            key: 'root',
            type: 'Screen',
            props: {},
            children: [...OUTLINED, 'Switch'].map((type) => node(type, props)),
          })}
          rendererKit={muiRendererKit}
          data={{ Switch: on }}
          errors={errors}
          onChange={() => undefined}
        />
      </ThemeProvider>
    </CacheProvider>,
  )
  const styleOf = (selector: string): CSSStyleDeclaration => {
    const element = container.querySelector(selector)
    if (!element) throw new Error('Nothing drawn for ' + selector)
    return getComputedStyle(element)
  }
  return {
    outline: (type) =>
      styleOf(`[data-fs-key="${type}"] .MuiOutlinedInput-notchedOutline`).borderTopColor,
    track: styleOf('.MuiSwitch-track'),
    thumb: styleOf('.MuiSwitch-thumb'),
  }
}

const page = (theme: Theme): string => {
  const colour = theme.palette.background.default
  return colour.startsWith('#') ? colour : rgbToHex(colour)
}

const ORANGE = 'rgb(255, 120, 0)'
const RESTING = 'border-color:rgba(0 0 0 / 0.45)'
const PAGES = { light: 'rgb(255, 255, 255)', dark: 'rgb(18, 18, 18)' }

/** The styles one form writes, since jsdom resolves no CSS variable, layer or touch screen. */
const stylesFor = (options: Parameters<typeof createTheme>[0]): string => {
  const container = document.createElement('div')
  draw(createTheme(options), { cache: createCache({ key: 'css', container }) })
  return container.textContent
}
const written = (
  options: Parameters<typeof createTheme>[0],
): { field: boolean; track: boolean } => {
  const css = stylesFor(options)
  return {
    field: css.includes('border-color:rgba(var(--mui-palette-common-onBackgroundChannel) / 0.45)'),
    track: css.includes('opacity:0.45'),
  }
}

describe.each(['light', 'dark'] as const)('A11Y-VIS-13: the %s Material UI theme', (mode) => {
  const theme = createTheme({ palette: { mode } })

  it('draws every resting outline at 3:1 or more, fainter than a hovered one', () => {
    expect(contrast(page(theme), rgbToHex(PAGES[mode]))).toBe(1)
    const { outline } = draw(theme)
    const against = (colour: string): number =>
      contrast(
        colour.startsWith('#') ? colour : flatten(colour, 1, PAGES[mode]),
        rgbToHex(PAGES[mode]),
      )
    for (const type of OUTLINED) {
      expect(against(outline(type)), type).toBeGreaterThanOrEqual(3)
      expect(against(outline(type)), type).toBeLessThan(against(theme.palette.text.primary))
    }
  })

  it('draws an off switch’s track at 3:1 or more against the page and its thumb', () => {
    const { track, thumb } = draw(theme)
    const drawn = flatten(track.backgroundColor, Number(track.opacity), PAGES[mode])
    expect(contrast(drawn, rgbToHex(PAGES[mode]))).toBeGreaterThanOrEqual(3)
    expect(contrast(drawn, rgbToHex(thumb.color))).toBeGreaterThanOrEqual(3)
  })
})

describe('A11Y-VIS-14: a host that sets its own colours keeps them', () => {
  const outlineRule = { borderColor: ORANGE }
  const nested = { '& .MuiOutlinedInput-notchedOutline': outlineRule }

  it.each<[string, NonNullable<ThemeOptions['components']>]>([
    [
      'the outline’s own override',
      { MuiOutlinedInput: { styleOverrides: { notchedOutline: outlineRule } } },
    ],
    [
      'an override on the input round it',
      { MuiOutlinedInput: { styleOverrides: { root: nested } } },
    ],
    ['an override on the text field', { MuiTextField: { styleOverrides: { root: nested } } }],
    [
      'a variant of the text field',
      { MuiTextField: { variants: [{ props: { variant: 'outlined' }, style: nested }] } },
    ],
  ])('through %s', (_route, components) => {
    const { outline } = draw(createTheme({ components }))
    for (const type of OUTLINED) expect(outline(type), type).toBe(ORANGE)
  })

  it.each<[string, NonNullable<ThemeOptions['components']>]>([
    [
      'the track’s own override',
      { MuiSwitch: { styleOverrides: { track: { backgroundColor: ORANGE } } } },
    ],
    [
      'an override on the switch round it',
      {
        MuiSwitch: {
          styleOverrides: { root: { '& .MuiSwitch-track': { backgroundColor: ORANGE } } },
        },
      },
    ],
  ])('through %s, at the opacity Material UI gives it', (_route, components) => {
    const { track } = draw(createTheme({ components }))
    expect(track.backgroundColor).toBe(ORANGE)
    expect(track.opacity).toBe('0.38')
  })

  it('through CSS variables', () => {
    const scheme = (light: object): object => ({
      cssVariables: true,
      colorSchemes: { light, dark: true },
    })
    expect(written(scheme({}))).toEqual({ field: true, track: true })
    expect(written(scheme({ opacity: { switchTrack: 0.2 } }))).toEqual({
      field: true,
      track: false,
    })
    expect(written(scheme({ palette: { common: { onBackground: '#123456' } } }))).toEqual({
      field: false,
      track: false,
    })
  })
})

describe('A11Y-VIS-14: themes the kit leaves alone', () => {
  it('writes nothing over the states of a theme that puts overrides in a layer of their own', () => {
    // Named first: Material UI 7.0's types do not know the option, and refuse it in a literal.
    const layered = { cssVariables: false, modularCssLayers: true }
    const css = stylesFor(layered)
    expect(css).toContain('border-color:rgba(0, 0, 0, 0.23)')
    expect(css).not.toContain(RESTING)
    expect(css).not.toContain('opacity:0.45')
  })

  it('keeps a host outline on a touch screen after a tap', () => {
    const tapped = `.MuiOutlinedInput-notchedOutline{${RESTING}`
    expect(stylesFor({})).toContain(tapped)
    const notchedOutline = { borderColor: 'rgba(0, 0, 0, 0.23)' }
    expect(
      stylesFor({ components: { MuiOutlinedInput: { styleOverrides: { notchedOutline } } } }),
    ).not.toContain(tapped)
  })

  it.each([
    ['light', { black: '#102030' }],
    ['dark', { white: '#d0e0f0' }],
  ] as const)('keeps the track of a %s theme with its own base colour', (mode, common) => {
    const { track } = draw(createTheme({ palette: { mode, common } }))
    expect(track.opacity).toBe(mode === 'light' ? '0.38' : '0.3')
  })
})

describe('A11Y-VIS-13: a theme that puts the track opacity in its colour', () => {
  it.each([
    ['its own black', {}, '#000'],
    ['its CSS variable', { cssVariables: true }, 'var(--mui-palette-common-onBackground)'],
  ])('fades %s', (_name, options, colour) => {
    const themed = { ...options, focusVisible: true } as ThemeOptions
    expect(stylesFor(themed)).toContain(
      `background-color:color-mix(in srgb, ${colour} 45%, transparent)`,
    )
  })
})

describe('A11Y-VIS-13, A11Y-VIS-14: an Alert’s icon', () => {
  const icon = (theme: Theme, severity: string): { colour: string; ratio: number } => {
    const { container } = render(
      <ThemeProvider theme={theme}>
        <FormUnderTest
          document={documentOf(node('Alert', { severity }))}
          rendererKit={muiRendererKit}
          data={{}}
          onChange={() => undefined}
        />
      </ThemeProvider>,
    )
    const drawn = container.querySelector('.MuiAlert-icon')
    const box = container.querySelector('.MuiAlert-root')
    if (!drawn || !box) throw new Error('No alert drawn')
    const { color, opacity } = getComputedStyle(drawn)
    const behind = getComputedStyle(box).backgroundColor
    return {
      colour: color,
      ratio: contrast(flatten(color, Number(opacity), behind), rgbToHex(behind)),
    }
  }

  it.each(['light', 'dark'] as const)('is 3:1 or more in the %s theme', (mode) => {
    const theme = createTheme({ palette: { mode } })
    for (const severity of ['info', 'success', 'warning', 'error'])
      expect(icon(theme, severity).ratio, severity).toBeGreaterThanOrEqual(3)
  })

  it('keeps a host’s own warning colour, from its palette or an override', () => {
    const palette = createTheme({ palette: { warning: { main: ORANGE } } })
    expect(icon(palette, 'warning').colour).toBe(ORANGE)
    const root = { '& .MuiAlert-icon': { color: ORANGE } }
    const override = createTheme({ components: { MuiAlert: { styleOverrides: { root } } } })
    expect(icon(override, 'warning').colour).toBe(ORANGE)
  })
})

describe('A11Y-VIS-14: the states Material UI draws', () => {
  const theme = createTheme()

  it('keeps an invalid field’s error colour and a disabled field’s faint one', () => {
    const invalid = draw(theme, { errors: { TextField: 'Answer this' } })
    expect(invalid.outline('TextField')).toBe('rgb(211, 47, 47)')
    expect(draw(theme, { props: { disabled: true } }).outline('TextField')).toBe(
      theme.palette.action.disabled,
    )
  })

  it('keeps the track of a switch that is on, and of a disabled one', () => {
    expect(draw(theme, { on: true }).track.opacity).toBe('0.5')
    expect(draw(theme, { props: { disabled: true } }).track.opacity).toBe('0.12')
  })
})
