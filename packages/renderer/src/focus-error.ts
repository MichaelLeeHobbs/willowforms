import { errorAt } from './errors.js'
import type { ShownErrors } from './errors.js'
import type { FocusRoot } from './focus-lost.js'

const CONTROLS = 'input, select, textarea, button, a[href], [role="combobox"], [tabindex]'
/** Where kits keep a control that takes focus from a script but never from the respondent. */
const UNREACHABLE = '[tabindex="-1"], [aria-hidden="true"], [aria-hidden="true"] *'

/**
 * Focuses the first component on the page that has an error, and says whether it found one. It looks
 * for `nodeProps`, which every kit spreads, so it does not depend on a kit's markup. A list's own
 * error leads to the first control inside the list; a component with no control is passed over.
 *
 * Call it once the errors are drawn, such as in an effect or after `flushSync`: a question on
 * another step has no control until that step is on the page.
 */
export function focusFirstError(form: ParentNode, errors: ShownErrors): boolean {
  for (const element of form.querySelectorAll('[data-fs-key]')) {
    const key = element.getAttribute('data-fs-key') ?? ''
    const row = element.getAttribute('data-fs-row')
    // Kits draw no error for empty text.
    if (!errorAt(errors, row ? row + '.' + key : key)) continue

    const inside = element.querySelectorAll<HTMLElement>(CONTROLS)
    for (const control of [element as HTMLElement, ...inside]) {
      if (!control.matches(CONTROLS) || control.matches(UNREACHABLE)) continue
      control.focus()
      // A disabled or undrawn control ignores `focus`. Not `:focus`, which matches nothing while the
      // window is in the background, as it may be when a server's answer brings the errors.
      if ((control.getRootNode() as FocusRoot).activeElement === control) return true
    }
  }
  return false
}
