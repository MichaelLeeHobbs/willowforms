import type { Theme } from '@mui/material/styles'

/**
 * The palette to style with: CSS variables where the host's theme has them.
 * MUI 7.0's `Theme` does not declare the `vars` that `cssVariables` adds.
 */
export const paletteOf = (theme: Theme): Theme['palette'] =>
  (theme as Theme & { vars?: Pick<Theme, 'palette'> }).vars?.palette ?? theme.palette

/** The option arrived in MUI 9; the oldest supported peer's Theme has no such member. */
export const hostRings = (theme: Theme): boolean =>
  'focusVisible' in theme && Boolean(theme.focusVisible)
