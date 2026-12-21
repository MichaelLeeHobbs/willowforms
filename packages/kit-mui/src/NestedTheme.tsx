import { useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { ThemeContext } from '@emotion/react'
import { THEME_ID, ThemeProvider } from '@mui/material/styles'
import type { Theme } from '@mui/material/styles'

// Only a theme with colour schemes may carry these: MUI warns under React 18 when any other gets them.
const NO_PAGE_EFFECTS = { colorSchemeNode: null, disableStyleSheetGeneration: true }

/**
 * A theme derived from the host's, for part of the page. A host that scopes its theme under `THEME_ID`
 * gets it back scoped, since MUI's styles read it only from there. The host's own provider has already
 * marked its colour scheme and written its variables; a second one would put both on `<html>`.
 */
export function NestedTheme({ theme, children }: { theme: Theme; children: ReactNode }): ReactNode {
  const scoped = THEME_ID in useContext(ThemeContext)
  const value = useMemo(() => (scoped ? { [THEME_ID]: theme } : theme), [scoped, theme])
  return (
    <ThemeProvider<object> theme={value} {...('colorSchemes' in theme ? NO_PAGE_EFFECTS : {})}>
      {children}
    </ThemeProvider>
  )
}
