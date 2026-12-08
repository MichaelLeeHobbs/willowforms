import { useMemo } from 'react'
import type { ReactNode } from 'react'
import createCache from '@emotion/cache'
import type { EmotionCache } from '@emotion/cache'
import { CacheProvider, __unsafe_useEmotionCache as useEmotionCache } from '@emotion/react'
import { ThemeProvider, useTheme } from '@mui/material/styles'
import rtlPlugin from '@mui/stylis-plugin-rtl'
import { prefixer } from 'stylis'

/**
 * Takes the host cache's nonce, container and insertion point: a host under a nonce-based style
 * policy, inside a shadow root, or ordering its own CSS after MUI's would otherwise lose the form's
 * styling or its overrides. The host's own stylis plugins cannot be read from a cache.
 */
function rtlCache(host: EmotionCache | null): EmotionCache {
  const sheet = host?.sheet
  return createCache({
    key: 'muirtl',
    stylisPlugins: [prefixer, rtlPlugin],
    ...(host?.nonce === undefined ? {} : { nonce: host.nonce }),
    ...(sheet ? { container: sheet.container } : {}),
    ...(sheet?.insertionPoint ? { insertionPoint: sheet.insertionPoint } : {}),
    ...(sheet?.prepend ? { prepend: sheet.prepend } : {}),
  })
}

/** Shared by every form under one host cache, so their styles are written once. */
const shared = new WeakMap<EmotionCache, EmotionCache>()

function sharedRtlCache(host: EmotionCache): EmotionCache {
  const known = shared.get(host)
  if (known) return known
  const cache = rtlCache(host)
  shared.set(host, cache)
  return cache
}

/**
 * MUI writes physical sides (a label's `left`, the outline's notch), so a right-to-left form needs
 * the theme's direction and a stylesheet that flips them, as
 * https://mui.com/material-ui/customization/right-to-left/ sets up. A host theme that is already
 * right to left is taken as set up. Menus portal outside the form's `dir`, so they carry their own.
 *
 * The providers stay in the tree when the form is left to right: changing the element type here
 * would remount the whole form whenever its language changes direction.
 */
export function FormDirection({ rtl, children }: { rtl: boolean; children: ReactNode }): ReactNode {
  const theme = useTheme()
  const host = useEmotionCache()
  const flip = rtl && theme.direction !== 'rtl'
  // On the server a null host means a cache per render: a shared one would mark styles as
  // written after the first request and leave every later page without them.
  const cache = useMemo(
    () => (flip ? (host ? sharedRtlCache(host) : rtlCache(null)) : host),
    [flip, host],
  )
  const value = useMemo(
    () =>
      flip
        ? {
            ...theme,
            direction: 'rtl' as const,
            components: {
              ...theme.components,
              MuiPopover: {
                ...theme.components?.MuiPopover,
                defaultProps: { ...theme.components?.MuiPopover?.defaultProps, dir: 'rtl' },
              },
            },
          }
        : theme,
    [flip, theme],
  )
  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={value}>{children}</ThemeProvider>
    </CacheProvider>
  )
}
