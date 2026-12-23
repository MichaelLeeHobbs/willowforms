/**
 * Call it when a click has moved focus to `control`. If the click was on a link within the page, the
 * browser follows the link afterwards, and takes focus and the scroll position to the place it names.
 * This then focuses `control` again and brings it back into view. Any other link or button is left
 * as it is. A key or a press before then means the person has moved on.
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
  // Only a move within the page raises this. Browsers disagree on whether it comes before or after
  // the move, so the next frame is the first moment that is after it in all of them.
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
