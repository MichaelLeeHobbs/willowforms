import { isRecord } from './guards.js'
import type { ComponentNode, ValidationRule } from './types.js'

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

export function validationsOf(node: ComponentNode): ValidationRule[] {
  const rules = node.schema?.validations
  return Array.isArray(rules) ? rules : []
}

/** How deep a tree core walks; `validateDocument` refuses a document nested deeper. */
export const MAX_TREE_DEPTH = 500
