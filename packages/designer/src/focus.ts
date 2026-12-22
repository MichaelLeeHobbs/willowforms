import { flushSync } from 'react-dom'

const CONTROLS = 'button, input, select, textarea, summary'

/**
 * Makes a change that takes away the control the author pressed, then focuses the first of `places`
 * that takes focus. For one that does not, such as a group, the first control inside it is tried.
 */
export function focusAfter(change: () => void, places: () => (Element | null | undefined)[]): void {
  // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- focus can only go to what the change has drawn
  flushSync(change)
  for (const place of places()) {
    if (!place?.isConnected) continue
    for (const each of [place, ...place.querySelectorAll(CONTROLS)]) {
      if (!(each instanceof HTMLElement)) continue
      each.focus()
      if (document.activeElement === each) return
    }
  }
}
