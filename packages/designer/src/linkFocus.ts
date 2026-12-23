import type { MouseEvent } from 'react'

/** Whether the browser answers this click by following a link to a place on the page it is on. */
export function followsLinkWithinPage(click: MouseEvent): boolean {
  const link = (click.target as Element).closest('a')
  // With one of these keys the browser opens the link somewhere else.
  if (!link || click.ctrlKey || click.metaKey || click.shiftKey) return false
  if (link.target !== '' && link.target !== '_self') return false
  // A link in an SVG has an object here, which names no page.
  const [address, place] = String(link.href).split('#', 2)
  return place !== undefined && address === link.ownerDocument.URL.split('#', 1)[0]
}

/**
 * Call it when a click that `followsLinkWithinPage` has moved focus to `control`. The browser follows
 * the link afterwards, and takes focus and the scroll position to the place it names. This then
 * focuses `control` again and brings it back into view. A key or a press before then means the
 * person has moved on.
 */
export function keepFocusThroughLink(control: HTMLElement): void {
  const page = control.ownerDocument
  const view = page.defaultView
  if (!view) return
  const over = new AbortController()
  const { signal } = over
  const stop = (): void => over.abort()
  for (const input of ['keydown', 'pointerdown', 'click'])
    page.addEventListener(input, stop, { capture: true, signal })
  // Browsers disagree on whether `popstate` comes before or after the move, so the next frame is
  // the first moment that is after it in all of them.
  view.addEventListener(
    'popstate',
    () => {
      view.requestAnimationFrame(() => {
        if (signal.aborted) return
        stop()
        control.focus()
        control.scrollIntoView({ block: 'nearest' })
      })
    },
    { once: true, signal },
  )
}
