import { same } from './condition.js'
import { declaredOf, isScalar, jsonToString, valuesFor } from './json.js'
import { childNodesOf } from './nodes.js'
import type { ComponentNode, JsonValue } from './types.js'

/**
 * The value a kit renders for the option an answer came from, so the control shows it.
 * A scalar answer is its own spelling, which is how `optionValue` matched it, unless that
 * spelling is an object option's position: the answer did not come from that option.
 */
export function selectedOption(options: readonly unknown[], answer: JsonValue | undefined): string {
  const values = valuesFor(options)
  if (answer === undefined || isScalar(answer)) {
    const spelled = jsonToString(answer)
    const entry = declaredOf(options[values.indexOf(spelled)])
    return entry && !isScalar(entry.declared) ? '' : spelled
  }
  const at = Array.from(options, declaredOf).findIndex(
    (entry) => entry !== undefined && !isScalar(entry.declared) && same(entry.declared, answer),
  )
  return at === -1 ? '' : (values[at] ?? '')
}

/**
 * The `RadioItem`s that answer to this node: any depth below it, except below a nested
 * `RadioGroup`, which answers for its own. Both kits hand an item its group through context,
 * so a Box between them changes nothing.
 */
export function choiceItemsOf(node: ComponentNode): ComponentNode[] {
  const items: ComponentNode[] = []
  const pending = childNodesOf(node).reverse()
  for (let next = pending.pop(); next; next = pending.pop()) {
    if (next.type === 'RadioItem') items.push(next)
    else if (next.type !== 'RadioGroup') pending.push(...childNodesOf(next).reverse())
  }
  return items
}
