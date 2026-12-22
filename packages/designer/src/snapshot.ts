import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

/**
 * What `measureNow` read from the DOM for the drag named by `dragId`, read again whenever something
 * scrolls or `zone` changes size, with the pointer still or not. `measureNow` runs only from event
 * handlers, never from render or an effect body.
 */
export function useDragSnapshot<T>(
  zone: RefObject<HTMLElement | null>,
  dragId: number | undefined,
  measureNow: () => T | undefined,
): T | undefined {
  const [taken, setTaken] = useState<{ dragId: number; measured: T } | undefined>(undefined)

  useEffect(() => {
    if (dragId === undefined) return
    const refresh = (): void => {
      const measured = measureNow()
      if (measured) setTaken({ dragId, measured })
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
  }, [dragId, measureNow, zone])

  return taken !== undefined && taken.dragId === dragId ? taken.measured : undefined
}
