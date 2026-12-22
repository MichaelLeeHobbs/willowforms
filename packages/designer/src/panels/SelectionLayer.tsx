/**
 * Frames are drawn in a sibling overlay, found by `data-fs-key` and measured,
 * never wrapped around a kit component, so the kit's layout is untouched.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import type { FormDocument } from '@willowforms/core'
import type { RendererKit } from '@willowforms/renderer'

import { Icon } from '../Icon.js'
import { measureIn, nodeElement } from '../geometry.js'
import type { Rect } from '../geometry.js'
import { InLanguage } from './InLanguage.js'
import { RemoveButton } from './RemoveButton.js'
import { Say, useWording } from '../words/Say.js'
import { word } from '../words/words.js'

/** The room the toolbar and name label take above a frame, by their rules in designer.css. */
const CHROME = 36

function measure(surface: HTMLElement, key: string | undefined, row?: string): Rect | undefined {
  if (!key) return undefined
  const element = nodeElement(surface, key, row)
  if (!element) return undefined
  return measureIn(surface, element)
}

function samePlace(a: Rect | undefined, b: Rect | undefined): boolean {
  if (!a || !b) return a === b
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
}

function keepIfSame(previous: Rect | undefined, next: Rect | undefined): Rect | undefined {
  return samePlace(previous, next) ? previous : next
}

/** Not `scrollIntoView`, which also scrolls every ancestor, the host page included. */
function reveal(scroller: HTMLElement, element: HTMLElement): void {
  const box = element.getBoundingClientRect()
  const view = scroller.getBoundingClientRect()
  const top = box.top - CHROME

  if (top < view.top) scroller.scrollTop -= view.top - top
  else if (box.bottom > view.bottom) {
    scroller.scrollTop += Math.min(box.bottom - view.bottom, top - view.top)
  }

  if (box.left < view.left) scroller.scrollLeft -= view.left - box.left
  else if (box.right > view.right) scroller.scrollLeft += box.right - view.right
}

function frameStyle(box: Rect): CSSProperties {
  return { top: box.top, left: box.left, width: box.width, height: box.height }
}

export interface SelectionLayerProps {
  surfaceRef: RefObject<HTMLDivElement | null>
  /** Only used to re-measure after an edit changes a component's size. */
  document: FormDocument
  /** Only used to re-measure, because another kit draws new elements for the same document. */
  rendererKit: RendererKit
  selectedKey: string | undefined
  /**
   * Which drawn copy was pointed at: a repeater repeats keys in the DOM. Absent
   * outside a repeater and for a selection made in the tree.
   */
  selectedRow?: string
  hoverRow?: string
  selectedLabel: string | undefined
  labelLanguage: string | undefined
  hoverKey: string | undefined
  /** How often the toolbar has moved a component, which can carry it out of view. */
  moves: number
  /** Omitted for the root, which cannot be duplicated, removed, or given a sibling. */
  actions?: SelectionActions
}

/** How far the toolbar reaches past the frame's end, by its rule in designer.css. */
const EDGE = 2

interface SelectionActions {
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (direction: 'up' | 'down') => void
  onDuplicate: () => void
  onAddSibling: () => void
  onRemove: () => void
}

export function SelectionLayer({
  surfaceRef,
  document,
  rendererKit,
  selectedKey,
  selectedRow,
  hoverRow,
  selectedLabel,
  labelLanguage,
  hoverKey,
  moves,
  actions,
}: SelectionLayerProps): ReactNode {
  const { attrs } = useWording()
  const [selected, setSelected] = useState<Rect | undefined>(undefined)
  const [shift, setShift] = useState('none')
  const [selectedHidden, setSelectedHidden] = useState(false)
  const [hover, setHover] = useState<Rect | undefined>(undefined)

  const what = useRef({ selectedKey, selectedRow, hoverKey, hoverRow })

  const remeasure = useCallback(() => {
    const surface = surfaceRef.current
    if (!surface) return
    const {
      selectedKey: key,
      selectedRow: row,
      hoverKey: hovered,
      hoverRow: hoveredRow,
    } = what.current
    const nextSelected = measure(surface, key, row)
    setSelectedHidden(
      Boolean(key && nodeElement(surface, key, row)?.closest('[data-fs-hidden="true"]')),
    )
    // Same copy, not just same node: another repeater row of the selection
    // still needs its own hover frame.
    const sameCopy = hovered === key && hoveredRow === row
    const nextHover = measure(surface, sameCopy ? undefined : hovered, hoveredRow)

    setSelected((current) => keepIfSame(current, nextSelected))
    if (nextSelected) {
      const { left, width } = nextSelected
      // On a component narrower than the toolbar, it moves so that its start stays on the canvas.
      setShift(
        getComputedStyle(surface).direction === 'rtl'
          ? `translateX(min(0px, ${surface.clientWidth - left + EDGE}px - 100%))`
          : `translateX(max(0px, 100% - ${left + width + EDGE}px))`,
      )
    }
    setHover((current) => keepIfSame(current, nextHover))
  }, [surfaceRef])

  // The ref is written here, not in its own effect: a layout effect runs before
  // a plain one, so `remeasure` would read the previous selection.
  useLayoutEffect(() => {
    what.current = { selectedKey, selectedRow, hoverKey, hoverRow }
    remeasure()
  }, [remeasure, document, rendererKit, selectedKey, selectedRow, hoverKey, hoverRow])

  useEffect(() => {
    const surface = surfaceRef.current
    if (!surface) return

    const observer = new ResizeObserver(remeasure)
    observer.observe(surface)
    // The form root, not the frames: observing our own output would loop.
    // `document` is a dependency because React replaces this element when the
    // root's type or key changes, and `rendererKit` because another kit draws its own.
    const root = surface.querySelector('[data-fs-key]')
    if (root) observer.observe(root)

    // Captured, because a scroll inside the form does not bubble.
    surface.addEventListener('scroll', remeasure, { passive: true, capture: true })
    window.addEventListener('resize', remeasure)

    return () => {
      observer.disconnect()
      surface.removeEventListener('scroll', remeasure, { capture: true })
      window.removeEventListener('resize', remeasure)
    }
  }, [surfaceRef, remeasure, document, rendererKit])

  useLayoutEffect(() => {
    const surface = surfaceRef.current
    if (!surface || !selectedKey) return
    const element = nodeElement(surface, selectedKey, selectedRow)
    if (!element) return

    // A styled form scrolls inside its own box, which is inside the canvas's.
    const form = element.closest<HTMLElement>('[data-fs-contained] > *')
    if (form) reveal(form, element)
    reveal(surface, element)
  }, [surfaceRef, selectedKey, selectedRow, moves])

  return (
    <>
      {hover && <div className="fs-selection fs-selection--hover" style={frameStyle(hover)} />}
      {selected && (
        <div className="fs-selection fs-selection--active" style={frameStyle(selected)}>
          <span className="fs-selection__label">
            {selectedLabel === undefined ? (
              <Say word={word('selection.unnamed')} />
            ) : (
              <InLanguage language={labelLanguage}>{selectedLabel}</InLanguage>
            )}
            {selectedHidden && <Say word={[' · ', word('selection.hidden')]} />}
          </span>

          {actions && selectedKey !== undefined && (
            <div className="fs-selection__toolbar" style={{ transform: shift }}>
              {(
                [
                  ['up', actions.canMoveUp, 'component.moveUp', 'selection.moveUp'],
                  ['down', actions.canMoveDown, 'component.moveDown', 'selection.moveDown'],
                ] as const
              ).map(([direction, possible, name, tooltip]) => (
                <button
                  key={direction}
                  type="button"
                  className={'fs-selection__move is-' + direction}
                  {...attrs({
                    'aria-label': word(name, { component: selectedKey }),
                    title: word(tooltip),
                  })}
                  // Not `disabled`, which would drop focus, and the shortcuts, at the last step.
                  aria-disabled={!possible}
                  onClick={() => actions.onMove(direction)}
                >
                  <Icon name="chevron" size={13} />
                </button>
              ))}
              <button
                type="button"
                {...attrs({
                  'aria-label': word('component.duplicate', { component: selectedKey }),
                  title: word('selection.duplicate'),
                })}
                onClick={actions.onDuplicate}
              >
                <Icon name="copy" size={13} />
              </button>
              <button
                type="button"
                {...attrs({
                  'aria-label': word('component.addSibling', { component: selectedKey }),
                  title: word('selection.addSibling'),
                })}
                onClick={actions.onAddSibling}
              >
                <Icon name="plus" size={13} />
              </button>
              <RemoveButton
                className="is-danger"
                label={word('component.remove', { component: selectedKey })}
                title={word('selection.remove')}
                onClick={actions.onRemove}
              />
            </div>
          )}
        </div>
      )}
    </>
  )
}
