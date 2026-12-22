import { useEffect, useMemo, useState } from 'react'
import type { RefObject } from 'react'

import type { DragController, DropCommit } from './drag.js'

/** Where a drop at a client point lands. Undefined where this zone takes none. */
export type Locate<T> = (
  clientX: number,
  clientY: number,
  draggedKey: string | undefined,
) => T | undefined

/**
 * Registers `zone` as somewhere a drag can land, and returns where the drag in progress would land
 * now, for its indicator. The release asks the same question, so a drop lands where the indicator
 * showed.
 *
 * `measure` reads the DOM, and runs only from event handlers, never from render or an effect body.
 */
export function useDropZone<T extends DropCommit>(
  name: string,
  zone: RefObject<HTMLElement | null>,
  { state, registerZone }: DragController,
  measure: () => Locate<T> | undefined,
): T | undefined {
  const dragId = state?.id
  const [taken, setTaken] = useState<{ dragId: number; locate: Locate<T> } | undefined>(undefined)

  // Measured again whenever something scrolls or the zone changes size, the pointer still or not.
  useEffect(() => {
    if (dragId === undefined) return
    const refresh = (): void => {
      const locate = measure()
      setTaken(locate && { dragId, locate })
    }
    // The content too: it can grow inside a zone that scrolls and so keeps its own size.
    const observer = new ResizeObserver(refresh)
    for (const each of [zone.current, zone.current?.firstElementChild])
      if (each) observer.observe(each)
    window.addEventListener('pointermove', refresh, { once: true })
    window.addEventListener('scroll', refresh, true)
    window.addEventListener('resize', refresh)
    return () => {
      observer.disconnect()
      window.removeEventListener('pointermove', refresh)
      window.removeEventListener('scroll', refresh, true)
      window.removeEventListener('resize', refresh)
    }
  }, [dragId, measure, zone])

  // Measured afresh, because a quick flick is released before the indicator has measured anything.
  useEffect(
    () => registerZone(name, (x, y, draggedKey) => measure()?.(x, y, draggedKey)),
    [measure, name, registerZone],
  )

  return useMemo(() => {
    if (!state || taken?.dragId !== state.id) return undefined
    const dragged = state.source.kind === 'move' ? state.source.key : undefined
    return taken.locate(state.x, state.y, dragged)
  }, [state, taken])
}
