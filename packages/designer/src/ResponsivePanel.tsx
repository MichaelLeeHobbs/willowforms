import { useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'

import { paneName } from './PanelResize.js'
import { Say, useWording } from './words/Say.js'
import { word } from './words/words.js'

export function useNarrowShell(ref: RefObject<HTMLElement | null>): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const shell = ref.current
    if (!shell || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setNarrow(entry.contentRect.width < 960)
    })
    observer.observe(shell)
    return () => observer.disconnect()
  }, [ref])
  return narrow
}

export function ResponsivePanel({
  id,
  side,
  narrow,
  hidden,
  onClose,
  children,
  width,
}: {
  id: string
  side: 'left' | 'right'
  narrow: boolean
  hidden: boolean
  onClose: () => void
  children: ReactNode
  width?: number | undefined
}): ReactNode {
  const { say } = useWording()
  const ref = useRef<HTMLDialogElement>(null)
  const pane = useRef<HTMLElement>(null)
  const wasOpen = useRef(false)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])
  const name = paneName(side)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) {
      // The shell grew past the breakpoint, which removed an open drawer, and its opener, without a
      // close event.
      if (!wasOpen.current) return
      wasOpen.current = false
      close.current()
      pane.current?.closest<HTMLElement>('.fs-shell')?.focus({ preventScroll: true })
      return
    }
    if (!hidden && !dialog.open) dialog.showModal()
    if (hidden && dialog.open) dialog.close()
    wasOpen.current = dialog.open
  }, [hidden, narrow])

  const className = 'fs-panel fs-panel--' + side
  return narrow ? (
    <dialog
      ref={ref}
      id={id}
      className={className + ' fs-drawer'}
      aria-label={say(name)}
      onClose={onClose}
    >
      <button type="button" onClick={onClose}>
        <Say word={word('pane.close', { pane: name })} />
      </button>
      {children}
    </dialog>
  ) : (
    <aside
      ref={pane}
      id={id}
      className={className}
      aria-label={say(name)}
      hidden={hidden}
      style={width === undefined ? undefined : { width, flexBasis: width }}
    >
      {children}
    </aside>
  )
}
