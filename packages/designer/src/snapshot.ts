import { useCallback, useState } from 'react'

export interface DragSnapshot<T> {
  snapshot: T | undefined
  takeSnapshot: (dragId: number) => void
  clearSnapshot: () => void
}

/**
 * `measureNow` reads the DOM, so it is only called from event handlers, never from render or an
 * effect body.
 */
export function useDragSnapshot<T>(measureNow: (dragId: number) => T | undefined): DragSnapshot<T> {
  const [snapshot, setSnapshot] = useState<T | undefined>(undefined)

  const takeSnapshot = useCallback(
    (dragId: number) => {
      const next = measureNow(dragId)
      if (next) setSnapshot(next)
    },
    [measureNow],
  )

  const clearSnapshot = useCallback(() => setSnapshot(undefined), [])

  return { snapshot, takeSnapshot, clearSnapshot }
}
