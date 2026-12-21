import { useMemo } from 'react'
import type { ReactNode } from 'react'
import createCache from '@emotion/cache'
import type { EmotionCache } from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- an unused `@ts-expect-error` is an error on 11.14.
// @ts-ignore -- every supported emotion exports it, and only 11.14 declares it.
import { __unsafe_useEmotionCache as useEmotionCache } from '@emotion/react'
import { useTheme } from '@mui/material/styles'
import rtlPlugin from '@mui/stylis-plugin-rtl'
import { prefixer } from 'stylis'

import { NestedTheme } from './NestedTheme.js'

type Direction = 'ltr' | 'rtl'

/**
 * Takes the host cache's nonce, container and insertion point: a host under a nonce-based style
 * policy, inside a shadow root, or ordering its own CSS after MUI's would otherwise lose the form's
 * styling or its overrides. The host's own stylis plugins cannot be read from a cache, which is
 * also what keeps a right-to-left host's flipping plugin out of a left-to-right form.
 */
function directionCache(direction: Direction, host: EmotionCache | null): EmotionCache {
  const sheet = host?.sheet
  const cache = createCache({
    key: direction === 'rtl' ? 'muirtl' : 'muiltr',
    stylisPlugins: direction === 'rtl' ? [prefixer, rtlPlugin] : [prefixer],
    ...(host?.nonce === undefined ? {} : { nonce: host.nonce }),
    ...(sheet ? { container: sheet.container } : {}),
    ...(sheet?.insertionPoint ? { insertionPoint: sheet.insertionPoint } : {}),
    ...(sheet?.prepend ? { prepend: sheet.prepend } : {}),
  })
  if (host && rewritesStyles(host)) layerLike(cache, host)
  return cache
}

type Insert = EmotionCache['insert']

const discard = { insert: (): void => undefined } as unknown as Parameters<Insert>[2]

/**
 * What the host's `insert` does to a style before writing it. MUI's `StyledEngineProvider
 * enableCssLayer` replaces its cache's `insert` with one that wraps each style in `@layer mui`, and a
 * cache built here would otherwise write unlayered rules that beat every layered host rule.
 *
 * Only the probe's own name reaches the host: on a server, emotion memoizes compiled rules by name
 * for every cache with the same key and plugins, so a real name would hand later pages this cache's
 * selector for the host's own style. With `shouldCache` false, nothing else outside the given sheet
 * changes.
 */
function hostStyles(host: EmotionCache, styles: string): string {
  const probe = { name: 'fs-probe', styles }
  host.insert('', probe, discard, false)
  return probe.styles
}

function rewritesStyles(host: EmotionCache): boolean {
  const styles = 'color:red;'
  return hostStyles(host, styles) !== styles
}

function layerLike(cache: EmotionCache, host: EmotionCache): void {
  const own = cache.insert
  cache.insert = (selector, serialized, target, shouldCache) => {
    const styles = hostStyles(host, serialized.styles)
    return own(
      selector,
      styles === serialized.styles ? serialized : { ...serialized, styles },
      target,
      shouldCache,
    )
  }
}

/**
 * Shared by every form under one host cache, so their styles are written once. Not on a server, where
 * the host may keep its cache across requests: a shared one would mark the styles as written after the
 * first page and leave every later page without them.
 */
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
  const cache = useMemo(
    () =>
      flip
        ? host && typeof document !== 'undefined'
          ? sharedCache(direction, host)
          : directionCache(direction, host)
        : host,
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
      <NestedTheme theme={value}>{children}</NestedTheme>
    </CacheProvider>
  )
}
