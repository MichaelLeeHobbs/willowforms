/**
 * Pointer events rather than HTML5 drag-and-drop or a library: see docs/spec/05-canvas.md, "Drag
 * and drop".
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { ComponentDef } from '@willowforms/core'

import type { MarkName } from './language.js'

const THRESHOLD = 4

export type DragSource =
  { kind: 'new'; def: ComponentDef } | { kind: 'move'; key: string; label: string }

export interface DropCommit {
  parentKey: string
  index: number
}

/** Client coordinates. Return undefined for a point outside this zone. */
export type DropResolver = (
  clientX: number,
  clientY: number,

  draggedKey: string | undefined,
) => DropCommit | undefined

interface DragState {
  id: number
  source: DragSource
  /** Client coordinates. */
  x: number
  y: number
}

export interface DragController {
  /** Present only once the threshold has been passed. */
  state: DragState | undefined
  /** Call from `onPointerDown`. Does not start a drag on its own. */
  begin: (source: DragSource, event: ReactPointerEvent) => void

  registerZone: (name: string, resolve: DropResolver) => () => void
  /** True until the release of a press that became a drag, one since abandoned included. */
  dragged: () => boolean
  /** True once after a drag, for a click handler to skip its work. Reading it clears it. */
  consumeClick: () => boolean
}

/** `?? 0` because a hand-built event may have no `pointerId`. */
const pointerOf = (event: { pointerId?: number }): number => event.pointerId ?? 0

export function useDrag(
  onCommit: (source: DragSource, target: DropCommit) => void,
): DragController {
  const [state, setState] = useState<DragState | undefined>(undefined)

  const pending = useRef<
    { source: DragSource; pointerId: number; x: number; y: number } | undefined
  >(undefined)
  const zones = useRef(new Map<string, DropResolver>())
  const at = useRef({ x: 0, y: 0 })
  const nextId = useRef(0)
  const moved = useRef(false)
  const swallowClick = useRef(false)

  const abandoned = useRef(false)

  const commit = useRef(onCommit)
  useEffect(() => {
    commit.current = onCommit
  }, [onCommit])

  const begin = useCallback((source: DragSource, event: ReactPointerEvent) => {
    // A second press from the same pointer means the page never saw the first one released.
    if (pending.current && pending.current.pointerId !== pointerOf(event)) return

    pending.current = {
      source,
      pointerId: pointerOf(event),
      x: event.clientX,
      y: event.clientY,
    }
    at.current = { x: event.clientX, y: event.clientY }
    moved.current = false
    abandoned.current = false
  }, [])

  const registerZone = useCallback((name: string, resolve: DropResolver) => {
    zones.current.set(name, resolve)
    return () => {
      zones.current.delete(name)
    }
  }, [])

  const dragged = useCallback(() => moved.current || abandoned.current, [])

  const consumeClick = useCallback(() => {
    const swallow = swallowClick.current
    swallowClick.current = false
    return swallow
  }, [])

  useEffect(() => {
    const cancel = (): void => {
      pending.current = undefined
      moved.current = false
      setState(undefined)
    }

    const onMove = (event: PointerEvent): void => {
      const press = pending.current
      if (!press) return
      if (pointerOf(event) !== press.pointerId) return

      // The release went somewhere the page cannot see, such as a native context menu.
      const hovers = event.pointerType === 'mouse' || event.pointerType === 'pen'
      if (hovers && (event.buttons & 1) === 0) {
        lost()
        return
      }

      if (!moved.current) {
        const travelled = Math.hypot(event.clientX - press.x, event.clientY - press.y)
        if (travelled < THRESHOLD) return
        moved.current = true
        nextId.current += 1
      }
      at.current = { x: event.clientX, y: event.clientY }
      setState({ id: nextId.current, source: press.source, x: event.clientX, y: event.clientY })
    }

    const onUp = (event: PointerEvent): void => {
      const press = pending.current
      if (press && pointerOf(event) !== press.pointerId) return
      const dragged = moved.current

      // Zones resolve at release rather than from a target an earlier effect
      // published. See docs/spec/05-canvas.md, "Release".
      const x = Number.isFinite(event.clientX) ? event.clientX : at.current.x
      const y = Number.isFinite(event.clientY) ? event.clientY : at.current.y

      const draggedKey = press?.source.kind === 'move' ? press.source.key : undefined

      let landed: DropCommit | undefined
      if (dragged) {
        for (const resolve of zones.current.values()) {
          try {
            landed = resolve(x, y, draggedKey)
          } catch {
            landed = undefined
          }
          if (landed) break
        }
      }

      if (dragged && press && landed) {
        try {
          commit.current(press.source, landed)
        } catch (error) {
          setTimeout(() => {
            throw error
          })
        }
      }
      swallowClick.current = dragged || abandoned.current
      abandoned.current = false
      cancel()
    }

    const abandon = (): void => {
      if (!pending.current) return
      swallowClick.current = moved.current
      abandoned.current = moved.current
      cancel()
    }

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      // Or the browser also closes a dialog the host has the designer in.
      if (moved.current) event.preventDefault()
      abandon()
    }

    const onCancel = (event: PointerEvent): void => {
      const press = pending.current
      if (press && pointerOf(event) !== press.pointerId) return
      abandon()
    }

    /*
     * Without pointer capture, a release outside the window is never seen, so losing focus or
     * visibility, or a move with the main button up, stands in for one.
     */
    const lost = (): void => {
      if (!pending.current) return
      abandoned.current = moved.current
      cancel()
    }

    const lowerSwallow = (): void => {
      swallowClick.current = false

      abandoned.current = false
    }

    // A touch drag has no click to swallow, and a keyboard activation is a click with no press.
    // On the way down, because a handler below may stop the key.
    const onAnyKey = (): void => {
      swallowClick.current = false
    }

    // WebKit starts a selection where a drag out of an unselectable row first meets text.
    const onSelectStart = (event: Event): void => {
      if (pending.current) event.preventDefault()
    }

    window.addEventListener('keydown', onAnyKey, true)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('click', lowerSwallow)
    window.addEventListener('pointerdown', lowerSwallow)
    window.addEventListener('blur', lost)
    window.addEventListener('selectstart', onSelectStart)
    document.addEventListener('visibilitychange', lost)
    return () => {
      window.removeEventListener('keydown', onAnyKey, true)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('click', lowerSwallow)
      window.removeEventListener('pointerdown', lowerSwallow)
      window.removeEventListener('blur', lost)
      window.removeEventListener('selectstart', onSelectStart)
      document.removeEventListener('visibilitychange', lost)
    }
  }, [])

  return { state, begin, registerZone, dragged, consumeClick }
}

export function dragLabel(source: DragSource): string {
  return source.kind === 'new' ? source.def.label : source.label
}

/** The `lang` of that label, where it is a name from the kit. A component that moves goes by its key. */
export const dragLanguage = (source: DragSource, markName: MarkName): string | undefined =>
  source.kind === 'new' ? markName(source.def, source.def.label) : undefined
