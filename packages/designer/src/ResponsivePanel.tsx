import { useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'

import { paneName } from './PanelResize.js'
import { Say, useWording } from './words/Say.js'
import { word } from './words/words.js'
import type { Word } from './words/words.js'

export function useNarrowShell(ref: RefObject<HTMLElement | null>): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const shell = ref.current
    if (!shell || typeof ResizeObserver === 'undefined') return
    // The border box, which the shell's own scrollbar does not change: the two layouts differ in
    // height, so a width that did change could tip them back and forth for ever.
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.borderBoxSize[0]?.inlineSize ?? 0
      if (width > 0) setNarrow(width < 960)
    })
    observer.observe(shell, { box: 'border-box' })
    return () => observer.disconnect()
  }, [ref])
  return narrow
}

/** Taken by a dialog's `ref` under React 18's types too, which refuse `RefObject<T | null>`. */
export interface DialogRef {
  readonly current: HTMLDialogElement | null
}

/** A modal pane of a narrow layout. The browser keeps focus in it and gives it back to its opener. */
export function Drawer({
  dialog,
  id,
  className,
  name,
  onClose,
  children,
}: {
  dialog: DialogRef
  id: string
  className: string
  name: Word
  onClose?: () => void
  children: ReactNode
}): ReactNode {
  const { say } = useWording()
  return (
    <dialog
      ref={dialog}
      id={id}
      className={'fs-panel fs-drawer ' + className}
      aria-label={say(name)}
      onClose={onClose}
    >
      <button type="button" onClick={() => dialog.current?.close()}>
        <Say word={word('pane.close', { pane: name })} />
      </button>
      {children}
    </dialog>
  )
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

  const className = 'fs-panel--' + side
  return narrow ? (
    <Drawer dialog={ref} id={id} className={className} name={name} onClose={onClose}>
      {children}
    </Drawer>
  ) : (
    <aside
      ref={pane}
      id={id}
      className={'fs-panel ' + className}
      aria-label={say(name)}
      hidden={hidden}
      style={width === undefined ? undefined : { width, flexBasis: width }}
    >
      {children}
    </aside>
  )
}
