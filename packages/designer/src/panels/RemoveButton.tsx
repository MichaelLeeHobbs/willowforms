import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from 'react'

import { focusAfter } from '../focus.js'
import { Icon } from '../Icon.js'
import { useWording } from '../words/Say.js'
import type { Word } from '../words/words.js'

export interface RemoveButtonProps extends Omit<
  ComponentPropsWithoutRef<'button'>,
  'aria-label' | 'children' | 'title' | 'type'
> {
  label: Word
  title?: Word
}

const LIST = '[data-fs-removes]'

/** A list's own Remove buttons, without those of a list inside one of its items. */
function removesOf(list: Element): HTMLElement[] {
  return [...list.querySelectorAll<HTMLElement>('.fs-remove')].filter(
    (button) => button.closest(LIST) === list,
  )
}

/**
 * How the designer draws removing something, so that × only ever closes. Inside an element marked
 * `data-fs-removes`, focus goes on to the next item's button. When none is left it goes to the
 * control marked `data-fs-add`, or to the first control there. Elsewhere the caller moves it.
 */
export function RemoveButton({
  label,
  title,
  className,
  onClick,
  ...rest
}: RemoveButtonProps): ReactNode {
  const { attrs } = useWording()
  const remove = (event: MouseEvent<HTMLButtonElement>): void => {
    const button = event.currentTarget
    const list = button.closest(LIST)
    if (!list) return onClick?.(event)
    const at = removesOf(list).indexOf(button)
    focusAfter(
      () => onClick?.(event),
      () => {
        const left = removesOf(list)
        const add = list.querySelector('[data-fs-add]')
        return [left[at], left.at(-1), add, list, list.parentElement]
      },
    )
  }
  return (
    <button
      {...rest}
      onClick={remove}
      type="button"
      className={'fs-remove' + (className ? ' ' + className : '')}
      {...attrs({ 'aria-label': label, title })}
    >
      <Icon name="trash" size={13} />
    </button>
  )
}
