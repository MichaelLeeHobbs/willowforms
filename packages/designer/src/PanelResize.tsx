import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { isRecord } from '@willowforms/core'

import { Say, useWording } from './words/Say.js'
import { word } from './words/words.js'
import type { Message, Word } from './words/words.js'

type Side = 'left' | 'right'
type Widths = Partial<Record<Side, number>>
const STORAGE_KEY = 'willowforms.designer.panel-widths.v1'
const MIN_WIDTH = 240
const MAX_WIDTH = 560
const CANVAS_MIN = 320
const STEP = 10
const BIG_STEP = 40
const clamp = (width: number, max = MAX_WIDTH): number =>
  Math.round(Math.max(MIN_WIDTH, Math.min(max, width)))

function readWidths(): Widths {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (!isRecord(raw)) return {}
    return Object.fromEntries(
      Object.entries(raw).filter(
        ([side, width]) =>
          (side === 'left' || side === 'right') &&
          typeof width === 'number' &&
          Number.isFinite(width) &&
          width >= MIN_WIDTH &&
          width <= MAX_WIDTH,
      ),
    )
  } catch {
    return {}
  }
}

export function usePanelWidths(): {
  widths: Widths
  resize: (side: Side, width: number | undefined, save: boolean) => void
} {
  const [widths, setWidths] = useState(readWidths)
  const resize = useCallback(
    (side: Side, width: number | undefined, save: boolean) => {
      const next = { ...widths }
      if (width === undefined) delete next[side]
      else next[side] = clamp(width)
      setWidths(next)
      if (save) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
          // Resizing still works when browser storage is unavailable.
        }
      }
    },
    [widths],
  )
  return { widths, resize }
}

interface Size {
  width: number
  max: number
}

interface ResizeParts {
  panel: Element
  canvas: Element
}

function resizeParts(within: HTMLElement | null, controls: string): ResizeParts | undefined {
  const panel = within?.ownerDocument.getElementById(controls)
  const canvas = within?.closest('.fs-body')?.querySelector('.fs-canvas')
  return panel && canvas ? { panel, canvas } : undefined
}

function measure({ panel, canvas }: ResizeParts): Size | undefined {
  const width = panel.getBoundingClientRect().width
  if (width <= 0) return undefined
  return {
    width: Math.round(width),
    max: clamp(width + canvas.getBoundingClientRect().width - CANVAS_MIN),
  }
}

/** 1 where moving the divider right widens its pane. A right-to-left host draws the panes mirrored. */
function rightward(side: Side, handle: HTMLElement): 1 | -1 {
  const mirrored = getComputedStyle(handle).direction === 'rtl'
  return (side === 'left') === mirrored ? -1 : 1
}

export const paneName = (side: Side): Word =>
  word(side === 'left' ? 'pane.structure' : 'pane.properties')

/** A pane's width and the widest it can be: as last observed, and measured now. */
function usePaneSize(ref: RefObject<HTMLElement | null>, controls: string): [Size, () => Size] {
  const [size, setSize] = useState<Size>({ width: 288, max: MAX_WIDTH })
  useEffect(() => {
    const parts = resizeParts(ref.current, controls)
    if (!parts) return
    const update = (): void => {
      const next = measure(parts)
      if (next) setSize(next)
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(parts.panel)
    observer.observe(parts.canvas)
    return () => observer.disconnect()
  }, [ref, controls])
  const currentSize = (): Size => {
    const parts = resizeParts(ref.current, controls)
    return (parts && measure(parts)) ?? size
  }
  return [size, currentSize]
}

/** Steps a pane's width with a click, for whoever cannot drag its divider. */
export function PaneWidth({
  side,
  controls,
  onResize,
  announce,
}: {
  side: Side
  controls: string
  onResize: (width: number, save: boolean) => void
  announce: (message: Message) => void
}): ReactNode {
  const { say } = useWording()
  const pane = paneName(side)
  const ref = useRef<HTMLDivElement>(null)
  const [size, currentSize] = usePaneSize(ref, controls)
  const step = (by: number): void => {
    const { width, max } = currentSize()
    const next = clamp(width + by, max)
    if (next !== width) onResize(next, true)
    announce(word('pane.resized', { pane, count: next }))
  }
  return (
    <div
      ref={ref}
      className="fs-pane-width"
      role="group"
      aria-label={say(word('pane.width', { pane }))}
    >
      <button
        type="button"
        // Not `disabled`, which would drop focus, and the shortcuts, at the last step.
        aria-label={say(word('pane.makeNarrower', { pane }))}
        aria-disabled={size.width <= MIN_WIDTH}
        onClick={() => step(-BIG_STEP)}
      >
        <Say word={word('pane.narrower')} />
      </button>
      <button
        type="button"
        aria-label={say(word('pane.makeWider', { pane }))}
        aria-disabled={size.width >= size.max}
        onClick={() => step(BIG_STEP)}
      >
        <Say word={word('pane.wider')} />
      </button>
    </div>
  )
}

export function PanelResize({
  side,
  controls,
  preferred,
  onResize,
}: {
  side: Side
  controls: string
  preferred: number | undefined
  onResize: (width: number | undefined, save: boolean) => void
}): ReactNode {
  const { attrs } = useWording()
  const ref = useRef<HTMLDivElement>(null)
  const [size, currentSize] = usePaneSize(ref, controls)
  const drag = useRef<
    | {
        id: number
        x: number
        sign: 1 | -1
        width: number
        original: number | undefined
        latest: number
      }
    | undefined
  >(undefined)
  const resize = useRef(onResize)
  useEffect(() => {
    resize.current = onResize
  }, [onResize])
  useEffect(
    () => () => {
      if (drag.current) resize.current(drag.current.original, false)
    },
    [],
  )
  const cancel = (): void => {
    const current = drag.current
    if (!current) return
    drag.current = undefined
    onResize(current.original, false)
    if (ref.current?.hasPointerCapture(current.id)) ref.current.releasePointerCapture(current.id)
  }
  return (
    <div
      ref={ref}
      className="fs-panel-resize"
      role="separator"
      tabIndex={0}
      {...attrs({
        'aria-label': word('pane.resize', { pane: paneName(side) }),
        'aria-valuetext': word('pane.pixels', { count: size.width }),
        title: word('pane.resizeHint'),
      })}
      aria-orientation="vertical"
      aria-controls={controls}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={size.max}
      aria-valuenow={size.width}
      onDoubleClick={() => onResize(undefined, true)}
      onPointerDown={(event) => {
        if (event.button !== 0 || drag.current) return
        event.preventDefault()
        event.currentTarget.focus()
        event.currentTarget.setPointerCapture(event.pointerId)
        const { width } = currentSize()
        drag.current = {
          id: event.pointerId,
          x: event.clientX,
          sign: rightward(side, event.currentTarget),
          width,
          original: preferred,
          latest: width,
        }
      }}
      onPointerMove={(event) => {
        const current = drag.current
        if (!current || current.id !== event.pointerId) return
        const next = clamp(current.width + (event.clientX - current.x) * current.sign, size.max)
        if (next === current.latest) return
        current.latest = next
        onResize(current.latest, false)
      }}
      onPointerUp={(event) => {
        const current = drag.current
        if (!current || current.id !== event.pointerId) return
        drag.current = undefined
        onResize(
          current.latest === current.width ? current.original : current.latest,
          current.latest !== current.width,
        )
        event.currentTarget.releasePointerCapture(event.pointerId)
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onKeyDownCapture={(event) => {
        if (drag.current) {
          event.stopPropagation()
          if (event.key === 'Escape') {
            event.preventDefault()
            cancel()
          }
          return
        }
        const delta = (event.shiftKey ? BIG_STEP : STEP) * rightward(side, event.currentTarget)
        const { width, max } = currentSize()
        const next =
          event.key === 'ArrowLeft'
            ? width - delta
            : event.key === 'ArrowRight'
              ? width + delta
              : event.key === 'Home'
                ? MIN_WIDTH
                : event.key === 'End'
                  ? max
                  : undefined
        if (next !== undefined) {
          event.preventDefault()
          event.stopPropagation()
          onResize(clamp(next, max), true)
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          onResize(undefined, true)
        }
      }}
    />
  )
}
