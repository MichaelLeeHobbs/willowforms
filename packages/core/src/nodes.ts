import { isRecord } from './guards.js'
import type { ComponentNode, PropValue, ValidationRule } from './types.js'

export function isRowScope(node: ComponentNode): boolean {
  return node?.schema?.type === 'array' && Array.isArray(node.children)
}

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function childNodesOf(node: ComponentNode): ComponentNode[] {
  if (!Array.isArray(node.children)) return []
  return node.children.filter((child): child is ComponentNode => isRecord(child))
}

/** Form data is keyed by this, never by `node.key`. */
export function dataKeyOf(node: ComponentNode): string {
  return node.dataKey ?? node.key
}

/** The text that names a component to a person, as its kit draws it. Own properties only. */
export function labelOf(node: ComponentNode): PropValue | undefined {
  const props: unknown = node.props
  if (!isRecord(props)) return undefined
  const held = props as Record<string, PropValue | undefined>
  const own = (name: string): PropValue | undefined =>
    Object.hasOwn(held, name) ? held[name] : undefined
  return own('label') ?? own('text')
}

export function rulesOf(node: ComponentNode): ValidationRule[] {
  const rules = node.schema?.validations
  return Array.isArray(rules) ? rules : []
}

/**
 * How deep a tree core walks; `validateDocument` refuses a document nested deeper. Both kits, the
 * designer and a production server render draw this much whole with room to spare: each level costs
 * many stack frames, and React's server rendering can leave out what overflows without an error.
 */
export const MAX_TREE_DEPTH = 16
