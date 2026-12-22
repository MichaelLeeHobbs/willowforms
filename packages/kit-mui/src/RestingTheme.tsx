import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useTheme } from '@mui/material/styles'
import type { CSSObject, Theme } from '@mui/material/styles'

import { NestedTheme } from './NestedTheme.js'
import { hostRings, paletteOf } from './theme-parts.js'

/*
 * What MUI draws with when a host says nothing. The kit's rules would hide or change a host's own
 * colour, so each applies only over these.
 */
const MUI_DEFAULTS = {
  light: { line: '#000', trackOpacity: 0.38 },
  dark: { line: '#fff', trackOpacity: 0.3 },
}
const MUI_WARNING = '#ed6c02'

type Mode = keyof typeof MUI_DEFAULTS

/** One colour scheme of a theme with CSS variables, or the only one of a theme without. */
interface Scheme {
  palette?: {
    common?: { onBackground?: string; black?: string; white?: string }
    warning?: { main?: string }
    Alert?: { warningIconColor?: string }
  }
  opacity?: { switchTrack?: number | string }
}

function schemesOf(theme: Theme): [Mode, Scheme][] {
  if (!('colorSchemes' in theme)) return [[theme.palette.mode, theme]]
  const { light, dark } = theme.colorSchemes as Partial<Record<Mode, Scheme>>
  const schemes: [Mode, Scheme][] = []
  if (light) schemes.push(['light', light])
  if (dark) schemes.push(['dark', dark])
  return schemes
}

const unset = (value: unknown, muiValue: unknown): boolean =>
  value === undefined || value === muiValue

/** Whether the outline is MUI's: only a theme with CSS variables can colour it from its palette. */
const muiOutline = (theme: Theme): boolean =>
  schemesOf(theme).every(([mode, { palette }]) =>
    unset(palette?.common?.onBackground, MUI_DEFAULTS[mode].line),
  )

/** Any style of the host's own for a Switch counts: its track is drawn at the opacity set here. */
function muiTrack(theme: Theme): boolean {
  const own = theme.components?.MuiSwitch
  if (own?.styleOverrides ?? own?.variants) return false
  return schemesOf(theme).every(([mode, { palette, opacity }]) => {
    const { line, trackOpacity } = MUI_DEFAULTS[mode]
    const { onBackground, black, white } = palette?.common ?? {}
    return (
      unset(onBackground ?? (mode === 'light' ? black : white), line) &&
      unset(opacity?.switchTrack, trackOpacity)
    )
  })
}

const muiWarningIcon = (theme: Theme): boolean =>
  schemesOf(theme).every(
    ([mode, { palette }]) =>
      mode === 'dark' ||
      (unset(palette?.warning?.main, MUI_WARNING) &&
        (palette?.Alert?.warningIconColor?.includes('palette-warning-main') ?? true)),
  )

/** A tap leaves a field hovered, and MUI then draws its faint border with a rule of this weight. */
const TAPPED_FIELD =
  '&:hover:where(:not(.Mui-focused, .Mui-error, .Mui-disabled)) .MuiOutlinedInput-notchedOutline'

const WARNING_ICON = '&:where(.MuiAlert-colorWarning:not(.MuiAlert-filled)) .MuiAlert-icon'

/**
 * In place of MUI's 0.23 for an outline and 0.38 or 0.3 for a track: 3:1 or more on MUI's own pages
 * and against a switch's thumb. A darker outline would leave a focused one too little to change.
 */
const LINE_OPACITY = 0.45

type LinePalette = Theme['palette'] & {
  common: { onBackground?: string; onBackgroundChannel?: string }
}

function restingOutline(theme: Theme): CSSObject {
  const { mode, common } = paletteOf(theme) as LinePalette
  const channel = common.onBackgroundChannel ?? (mode === 'light' ? '0 0 0' : '255 255 255')
  return { borderColor: `rgba(${channel} / ${String(LINE_OPACITY)})` }
}

function restingTrack(theme: Theme): CSSObject {
  if (!hostRings(theme)) return { opacity: LINE_OPACITY }
  // With that option MUI puts the opacity in the colour, so that a focus ring is not faded too.
  const { mode, common } = paletteOf(theme) as LinePalette
  const colour = common.onBackground ?? (mode === 'light' ? common.black : common.white)
  return {
    backgroundColor: `color-mix(in srgb, ${colour} ${String(LINE_OPACITY * 100)}%, transparent)`,
  }
}

/**
 * The kit's resting colours, each before the host's own override, which wins. Those of a field and a
 * switch are plain declarations, never nested rules: Emotion writes a nested rule after the host's
 * plain one, and the states MUI draws outweigh a plain one already.
 */
function restingTheme(host: Theme): Theme {
  // With this option every override sits in a layer above MUI's states, whatever a rule weighs.
  if ('modularCssLayers' in host && host.modularCssLayers) return host
  const components = host.components
  const field = components?.MuiOutlinedInput
  const alert = components?.MuiAlert
  const palette = paletteOf(host)
  const border = restingOutline(host)
  const ownOutline = field?.styleOverrides?.notchedOutline
  return {
    ...host,
    components: {
      ...components,
      ...(muiOutline(host) && {
        MuiOutlinedInput: {
          ...field,
          styleOverrides: {
            ...field?.styleOverrides,
            root: [
              ownOutline ? {} : { '@media (hover: none)': { [TAPPED_FIELD]: border } },
              field?.styleOverrides?.root,
            ],
            notchedOutline: [border, ownOutline],
          },
        },
      }),
      ...(muiTrack(host) && {
        MuiSwitch: { ...components?.MuiSwitch, styleOverrides: { track: restingTrack(host) } },
      }),
      ...(muiWarningIcon(host) && {
        MuiAlert: {
          ...alert,
          styleOverrides: {
            ...alert?.styleOverrides,
            root: [
              host.applyStyles('light', { [WARNING_ICON]: { color: palette.warning.dark } }),
              alert?.styleOverrides?.root,
            ],
          },
        },
      }),
    },
  }
}

const Applied = createContext(false)

/**
 * Material UI draws a field's outline, an off switch's track and a warning's icon under 3:1 against
 * its own light or dark page (https://github.com/mui/material-ui/issues/49252). This raises them for
 * one form, once, at its outermost component, so a theme a host puts further in is left as the host
 * wrote it.
 */
export function RestingTheme({ children }: { children: ReactNode }): ReactNode {
  const outer = useTheme()
  const applied = useContext(Applied)
  const theme = useMemo(() => (applied ? outer : restingTheme(outer)), [applied, outer])
  if (applied) return children
  return (
    <Applied.Provider value>
      <NestedTheme theme={theme}>{children}</NestedTheme>
    </Applied.Provider>
  )
}
