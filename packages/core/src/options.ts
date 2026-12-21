import { same } from './condition.js'
import { declaredOf, jsonToString, valuesFor } from './json.js'
import { isRecord } from './guards.js'
import { childNodesOf } from './nodes.js'
import type { ComponentNode, JsonValue } from './types.js'

/**
 * The value a kit renders for the option an answer came from, so the control shows it: the
 * option holding that value, or for a scalar answer none holds, one spelled like it, as the
 * number 1 is an option of `'1'`. An answer spelled like the position of an option that declares
 * another value did not come from that option. `''` when nothing is chosen.
 */
export function selectedOption(options: readonly unknown[], answer: JsonValue | undefined): string {
  if (answer === undefined) return ''
  const values = valuesFor(options)
  const at = Array.from(options, declaredOf).findIndex(
    (entry) => entry !== undefined && same(entry.declared, answer),
  )
  if (at !== -1) return values[at] ?? ''

  const spelled = jsonToString(answer)
  const entry = declaredOf(options[values.indexOf(spelled)])
  return entry && jsonToString(entry.declared) !== spelled ? '' : spelled
}

/**
 * A group's options followed by the spelling of each of its Radio items' static values, for
 * `optionEntry`, `selectedOption` and `optionValue`. Listed as declared values, the items'
 * spellings push an option rendered by position past them, so that option never answers or
 * shows as an item. An item spelled like a value an option declares is left out, because it
 * answers as that option. The list itself when no item adds a spelling.
 */
export function optionsWithItems<T>(
  node: ComponentNode,
  options: readonly T[],
): readonly (T | string)[] {
  const declared = new Set(options.map((option) => jsonToString(declaredOf(option)?.declared)))
  const spellings = optionItemsOf(node).flatMap((item) => {
    const props: unknown = item.props
    const value = isRecord(props) && Object.hasOwn(props, 'value') ? props['value'] : undefined
    if (!isRecord(value) || value['kind'] !== 'static') return []
    const spelled = jsonToString(value['value'] as JsonValue)
    return spelled === '' || declared.has(spelled) ? [] : [spelled]
  })
  return spellings.length ? [...options, ...spellings] : options
}

/**
 * The `RadioItem`s that answer to this node: any depth below it, except below a nested
 * `RadioGroup`, which answers for its own. Both kits hand an item its group through context,
 * so a Box between them changes nothing.
 */
export function optionItemsOf(node: ComponentNode): ComponentNode[] {
  const items: ComponentNode[] = []
  const pending = childNodesOf(node).reverse()
  for (let next = pending.pop(); next; next = pending.pop()) {
    if (next.type === 'RadioItem') items.push(next)
    else if (next.type !== 'RadioGroup') pending.push(...childNodesOf(next).reverse())
  }
  return items
}
