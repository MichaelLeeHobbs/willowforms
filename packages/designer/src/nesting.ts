import { MAX_TREE_DEPTH, findNode, flatten } from '@willowforms/core'
import { pathTo } from '@willowforms/core/internal'
import type { ComponentNode } from '@willowforms/core'

// Each says why an edit was refused, to follow what could not be done.
export const NESTING_LIMIT = `a form can nest at most ${String(MAX_TREE_DEPTH)} components deep.`

/** An addition is placed in a container, so only a root that is none refuses it for another reason. */
export function whyNotAdded(root: ComponentNode): string {
  return Array.isArray(root.children) ? NESTING_LIMIT : 'the form itself holds no components.'
}

/** Tells a move `moveNode` refused for its depth from one that asked for the place the node is in. */
export function wouldNestTooDeep(root: ComponentNode, key: string, parentKey: string): boolean {
  const node = findNode(root, key)
  if (!node || pathTo(node, parentKey).length > 0) return false
  const below = Math.max(...flatten(node).map(({ depth }) => depth))
  return pathTo(root, parentKey).length + below > MAX_TREE_DEPTH
}
