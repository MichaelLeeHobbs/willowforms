import { createContext } from 'react'
import {
  MAX_TREE_DEPTH,
  childNodesOf,
  dataKeyOf,
  findParent,
  isRecord,
  isRowScope,
} from '@willowforms/core'
import type { ComponentNode } from '@willowforms/core'

export type AnswerScope = 'form' | 'row'

/** Carries the scope, since inside a row one name can mean two answers. */
export function encodeRef(scope: AnswerScope, dataKey: string): string {
  return scope + ':' + dataKey
}

/** Every `encodeRef` whose answer is yes or no, which decides the test a new condition starts with. */
export const YesNoAnswers = createContext<ReadonlySet<string>>(new Set())

/** What a condition on the component `nodeKey` can name: the form's answers and its own row's. */
export function yesNoAnswers(
  root: ComponentNode,
  nodeKey: string | undefined,
): ReadonlySet<string> {
  const yesNo = new Set<string>()
  const others = new Set<string>()
  // Stops at a repeater, as core's `keyScopesFor` does: no reference reaches inside another row.
  const gather = (node: ComponentNode, scope: AnswerScope, depth: number): void => {
    if (!isRecord(node) || depth > MAX_TREE_DEPTH) return
    if (node.schema) {
      const into = node.schema.type === 'boolean' ? yesNo : others
      into.add(encodeRef(scope, dataKeyOf(node)))
    }
    if (!isRowScope(node)) for (const child of childNodesOf(node)) gather(child, scope, depth + 1)
  }

  gather(root, 'form', 0)
  const row = nodeKey === undefined ? undefined : enclosingRow(root, nodeKey)
  if (row) for (const child of childNodesOf(row)) gather(child, 'row', 1)

  // Two components in one scope can share a key.
  return new Set([...yesNo].filter((ref) => !others.has(ref)))
}

function enclosingRow(root: ComponentNode, nodeKey: string): ComponentNode | undefined {
  let above = findParent(root, nodeKey)
  // Bounded, because duplicate node keys in a malformed document can lead back down the tree.
  for (let hops = 0; above && hops <= MAX_TREE_DEPTH; hops++) {
    if (isRowScope(above)) return above
    above = findParent(root, above.key)
  }
  return undefined
}
