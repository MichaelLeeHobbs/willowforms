import { useEffect, useRef } from 'react'
import type { Ref } from 'react'

import { focusContainer } from './focus-container.js'
import { focusIsLost } from './focus-lost.js'
import type { FocusRoot } from './focus-lost.js'

export interface RowFocus {
  /** For the group round the rows, named by the list's label. */
  list: Ref<HTMLDivElement>
  /** For the list's Add button. */
  addButton: Ref<HTMLButtonElement>
  /** Call with the Remove button a respondent pressed, before reporting the shorter list. */
  removing: (pressed: HTMLButtonElement) => void
}

/**
 * Keeps keyboard focus in a list of rows when one is removed. A kit keys its rows by index, so the
 * pressed Remove button stays and names the row that took its place; when it left with the last row,
 * or the list reached its minimum and disabled it, focus goes to Add, or to the list itself while Add
 * is disabled too.
 *
 * @param rows How many rows the answer has.
 */
export function useRowFocus(rows: number): RowFocus {
  const list = useRef<HTMLDivElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  // With its root, which a button that has left the page can no longer tell.
  const pressed = useRef<{ button: HTMLButtonElement; root: FocusRoot } | null>(null)

  useEffect(() => {
    if (!pressed.current) return
    const { button, root } = pressed.current
    pressed.current = null
    if (button.isConnected && !button.disabled) return
    // A respondent who has moved on while a host saved the list stays where they are.
    if (!focusIsLost(root, button)) return
    if (addButton.current && !addButton.current.disabled) addButton.current.focus()
    else if (list.current) focusContainer(list.current)
  }, [rows])

  return {
    list,
    addButton,
    removing: (button) => {
      // Safari does not focus a button that is clicked, so there is no focus to keep.
      const root = button.getRootNode() as FocusRoot
      pressed.current = root.activeElement === button ? { button, root } : null
    },
  }
}
