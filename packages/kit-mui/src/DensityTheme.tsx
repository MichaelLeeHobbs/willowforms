import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useTheme } from '@mui/material/styles'
import type { CSSObject, Theme } from '@mui/material/styles'
import { isRecord } from '@willowforms/core'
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

/**
 * `body1` is the text both an input and a choice's label start from. A responsive host sizes it again
 * inside media rules.
 */
function bodyText(theme: Theme, scale: number): CSSObject {
  const scaled = (size: unknown): CSSObject => ({
    fontSize: `calc(${typeof size === 'number' ? String(size) + 'px' : String(size)} * ${String(scale)})`,
  })
  const { body1 } = theme.typography
  const text = scaled(body1.fontSize ?? '1rem')
  for (const [rule, styles] of Object.entries(body1)) {
    if (rule.startsWith('@') && isRecord(styles) && styles['fontSize'] !== undefined)
      text[rule] = scaled(styles['fontSize'])
  }
  return text
}

const COMPACT_INPUT = 14 / 16

/**
 * MUI cuts the gap for a label from the input's text size, and draws the label from its own, which
 * compact density leaves at the host's.
 */
const LABEL_GAP: CSSObject = { '& legend': { fontSize: `${String(0.75 / COMPACT_INPUT)}em` } }

/** Each style comes before the host's own override, which wins. */
function compactTheme(host: Theme): Theme {
  const theme = sized(host, 'small')
  const components = theme.components
  const input = components?.MuiInputBase
  const controlLabel = components?.MuiFormControlLabel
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
          root: [bodyText(host, COMPACT_INPUT), LABEL_GAP, input?.styleOverrides?.root],
        },
      },
      MuiFormControlLabel: {
        ...controlLabel,
        styleOverrides: {
          ...controlLabel?.styleOverrides,
          root: [{ marginLeft: -6, marginRight: 0 }, controlLabel?.styleOverrides?.root],
          label: [bodyText(host, 13 / 16), controlLabel?.styleOverrides?.label],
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

/**
 * The component settings the enclosing density put in place, and those it put them over. A boundary
 * inside it swaps the second back only while the first still hold: anything else of the theme, or
 * other settings, came from a provider in between and stays.
 */
const Enclosing = createContext<Record<'applied' | 'replaced', Theme['components']> | undefined>(
  undefined,
)

export function DensityTheme({
  density,
  children,
}: {
  density: FormDensity
  children: ReactNode
}): ReactNode {
  const outer = useTheme()
  const around = useContext(Enclosing)
  const { value, settings } = useMemo(() => {
    const host =
      around && outer.components === around.applied
        ? { ...outer, components: around.replaced ?? {} }
        : outer
    const theme = density === 'compact' ? compactTheme(host) : sized(host, 'medium')
    return { value: theme, settings: { applied: theme.components, replaced: host.components } }
  }, [outer, around, density])
  return (
    <Enclosing.Provider value={settings}>
      <NestedTheme theme={value}>{children}</NestedTheme>
    </Enclosing.Provider>
  )
}
