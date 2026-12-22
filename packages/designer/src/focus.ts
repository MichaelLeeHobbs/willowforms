import { flushSync } from 'react-dom'

// eslint-disable-next-line words/no-restricted-syntax -- a CSS selector.
const CONTROLS = 'button, input, select, textarea, summary'

/**
 * Makes a change that takes away the control the author pressed, then focuses the first of `places`
 * that takes focus. For one that does not, such as a group, the first control inside it is tried.
 */
export function focusAfter(change: () => void, places: () => (Element | null | undefined)[]): void {
  // Focus can only go to what the change has drawn.
  flushSync(change)
  for (const place of places()) {
    if (!place?.isConnected) continue
    for (const each of [place, ...place.querySelectorAll(CONTROLS)] as HTMLElement[]) {
      each.focus()
      if ((each.getRootNode() as Document | ShadowRoot).activeElement === each) return
    }
  }
}
