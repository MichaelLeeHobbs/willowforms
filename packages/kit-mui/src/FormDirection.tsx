import { useMemo } from 'react'
import type { ReactNode } from 'react'
import createCache from '@emotion/cache'
import type { EmotionCache } from '@emotion/cache'
import { CacheProvider, __unsafe_useEmotionCache as useEmotionCache } from '@emotion/react'
import { ThemeProvider, useTheme } from '@mui/material/styles'
import rtlPlugin from '@mui/stylis-plugin-rtl'
import { prefixer } from 'stylis'

type Direction = 'ltr' | 'rtl'

/**
 * Takes the host cache's nonce, container and insertion point: a host under a nonce-based style
 * policy, inside a shadow root, or ordering its own CSS after MUI's would otherwise lose the form's
 * styling or its overrides. The host's own stylis plugins cannot be read from a cache, which is
 * also what keeps a right-to-left host's flipping plugin out of a left-to-right form.
 */
function directionCache(direction: Direction, host: EmotionCache | null): EmotionCache {
  const sheet = host?.sheet
  return createCache({
    key: direction === 'rtl' ? 'muirtl' : 'muiltr',
    stylisPlugins: direction === 'rtl' ? [prefixer, rtlPlugin] : [prefixer],
    ...(host?.nonce === undefined ? {} : { nonce: host.nonce }),
    ...(sheet ? { container: sheet.container } : {}),
    ...(sheet?.insertionPoint ? { insertionPoint: sheet.insertionPoint } : {}),
    ...(sheet?.prepend ? { prepend: sheet.prepend } : {}),
  })
}

/** Shared by every form under one host cache, so their styles are written once. */
const shared: Record<Direction, WeakMap<EmotionCache, EmotionCache>> = {
  ltr: new WeakMap(),
  rtl: new WeakMap(),
}

function sharedCache(direction: Direction, host: EmotionCache): EmotionCache {
  const known = shared[direction].get(host)
  if (known) return known
  const cache = directionCache(direction, host)
  shared[direction].set(host, cache)
  return cache
}

/**
 * MUI writes physical sides (a label's `left`, the outline's notch), so the theme's direction and
 * the stylesheet's flipping must match the form's, as
 * https://mui.com/material-ui/customization/right-to-left/ sets up. A host theme already in the
 * form's direction is taken as set up; otherwise the form gets its own theme direction and a cache
 * that flips for a right-to-left form and does not for a left-to-right one. Menus portal outside
 * the form's `dir`, so they carry their own.
 *
 * The providers stay in the tree when the directions agree: changing the element type here would
 * remount the whole form whenever its language changes direction.
 */
export function FormDirection({ rtl, children }: { rtl: boolean; children: ReactNode }): ReactNode {
  const theme = useTheme()
  const host = useEmotionCache()
  const direction: Direction = rtl ? 'rtl' : 'ltr'
  const flip = (theme.direction === 'rtl') !== rtl
  // On the server a null host means a cache per render: a shared one would mark styles as
  // written after the first request and leave every later page without them.
  const cache = useMemo(
    () => (flip ? (host ? sharedCache(direction, host) : directionCache(direction, null)) : host),
    [flip, direction, host],
  )
  const value = useMemo(
    () =>
      flip
        ? {
            ...theme,
            direction,
            components: {
              ...theme.components,
              MuiPopover: {
                ...theme.components?.MuiPopover,
                defaultProps: { ...theme.components?.MuiPopover?.defaultProps, dir: direction },
              },
            },
          }
        : theme,
    [flip, direction, theme],
  )
  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={value}>{children}</ThemeProvider>
    </CacheProvider>
  )
}
