import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useTheme } from '@mui/material/styles'
import type { Theme } from '@mui/material/styles'
import type { FormDensity } from '@willowforms/renderer'

import { NestedTheme } from './NestedTheme.js'

function defaults<T extends { defaultProps?: object | undefined }>(
  base: T | undefined,
  values: NonNullable<T['defaultProps']>,
): { defaultProps: NonNullable<T['defaultProps']> } {
  return { ...base, defaultProps: { ...base?.defaultProps, ...values } }
}

function sized(theme: Theme, size: 'small' | 'medium'): Theme {
  const components = theme.components
  return {
    ...theme,
    components: {
      ...components,
      MuiTextField: defaults(components?.MuiTextField, { size }),
      MuiFormControl: defaults(components?.MuiFormControl, { size }),
      MuiCheckbox: defaults(components?.MuiCheckbox, { size }),
      MuiRadio: defaults(components?.MuiRadio, { size }),
      MuiSwitch: defaults(components?.MuiSwitch, { size }),
      MuiButton: defaults(components?.MuiButton, { size }),
    },
  }
}

/** `body1` is the text both an input and a choice's label start from. */
function bodyText(theme: Theme, scale: number): { fontSize: string } {
  const base = theme.typography.body1.fontSize ?? '1rem'
  const length = typeof base === 'number' ? String(base) + 'px' : String(base)
  return { fontSize: `calc(${length} * ${String(scale)})` }
}

/** Each style comes before the host's own override, which wins. */
function compactTheme(host: Theme): Theme {
  const theme = sized(host, 'small')
  const components = theme.components
  const input = components?.MuiInputBase
  const choice = components?.MuiFormControlLabel
  const helper = components?.MuiFormHelperText
  return {
    ...theme,
    components: {
      ...components,
      MuiInputLabel: defaults(components?.MuiInputLabel, { shrink: true }),
      MuiOutlinedInput: defaults(components?.MuiOutlinedInput, { notched: true }),
      MuiInputBase: {
        ...input,
        styleOverrides: {
          ...input?.styleOverrides,
          root: [bodyText(host, 14 / 16), input?.styleOverrides?.root],
        },
      },
      MuiFormControlLabel: {
        ...choice,
        styleOverrides: {
          ...choice?.styleOverrides,
          root: [{ marginLeft: -6, marginRight: 0 }, choice?.styleOverrides?.root],
          label: [bodyText(host, 13 / 16), choice?.styleOverrides?.label],
        },
      },
      MuiFormHelperText: {
        ...helper,
        styleOverrides: {
          ...helper?.styleOverrides,
          root: [{ lineHeight: 1.3, marginTop: 2 }, helper?.styleOverrides?.root],
        },
      },
    },
  }
}

/** The theme outside every density boundary, so Comfortable inside Compact starts from the host's. */
const HostTheme = createContext<Theme | undefined>(undefined)

export function DensityTheme({
  density,
  children,
}: {
  density: FormDensity
  children: ReactNode
}): ReactNode {
  const outer = useTheme()
  const host = useContext(HostTheme) ?? outer
  const value = useMemo(
    () => (density === 'compact' ? compactTheme(host) : sized(host, 'medium')),
    [host, density],
  )
  return (
    <HostTheme.Provider value={host}>
      <NestedTheme theme={value}>{children}</NestedTheme>
    </HostTheme.Provider>
  )
}
