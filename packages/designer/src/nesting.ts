import { MAX_TREE_DEPTH, findNode, flatten } from '@willowforms/core'
import { pathTo } from '@willowforms/core/internal'
import type { ComponentNode } from '@willowforms/core'

import { word } from './words/words.js'
import type { Word } from './words/words.js'

export const movedTooDeep = (component: string): Word =>
  word('component.notMovedTooDeep', { component, count: MAX_TREE_DEPTH })

/** An addition is placed in a container, so only a root that is none refuses it for another reason. */
export function notAdded(component: string | Word, root: ComponentNode): Word {
  return Array.isArray(root.children)
    ? word('component.notAddedTooDeep', { component, count: MAX_TREE_DEPTH })
    : word('component.notAddedNoContainer', { component })
}

/** Tells a move `moveNode` refused for its depth from one that asked for the place the node is in. */
export function wouldNestTooDeep(root: ComponentNode, key: string, parentKey: string): boolean {
  const node = findNode(root, key)
  if (!node || pathTo(node, parentKey).length > 0) return false
  const below = Math.max(...flatten(node).map(({ depth }) => depth))
  return pathTo(root, parentKey).length + below > MAX_TREE_DEPTH
}
