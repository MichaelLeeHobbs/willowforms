/** Where a form is drawn: a page, or a shadow root inside one. */
export type FocusRoot = Document | ShadowRoot

/**
 * Whether focus was dropped rather than moved: it is still on `left`, or on nothing in `root` and in
 * every shadow root and page around it. Reads outwards, because a closed shadow root cannot be read
 * from outside, and tells a shadow root by its host, because one in another window is not an
 * instance of this window's `ShadowRoot`.
 */
export function focusIsLost(root: FocusRoot, left?: Element): boolean {
  let place = root
  let expected = left
  for (;;) {
    const active = place.activeElement
    const holds = Boolean(active) && active === expected
    if (active && !holds && !('body' in place && active === place.body)) return false
    if ('host' in place) {
      // A host that has focus while nothing inside it does was focused itself.
      expected = holds ? place.host : undefined
      place = place.host.getRootNode() as FocusRoot
    } else {
      // A page keeps focus on a frame whose own focus was dropped.
      const frame = place.defaultView?.frameElement
      if (!frame) return true
      expected = frame
      place = frame.getRootNode() as FocusRoot
    }
  }
}
