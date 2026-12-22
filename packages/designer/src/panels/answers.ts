import { createContext, useContext } from 'react'
import { MAX_TREE_DEPTH, dataKeyOf, isRecord } from '@willowforms/core'
import { childNodesOf, findParent, isRowScope } from '@willowforms/core/internal'
import type { ComponentNode, FormDocument } from '@willowforms/core'

import { ownText, withText } from './names.js'

export type AnswerScope = 'form' | 'row'

/** Carries the scope, since inside a row one name can mean two answers. */
export function encodeRef(scope: AnswerScope, dataKey: string): string {
  return scope + ':' + dataKey
}

/** Every `encodeRef` whose answer is yes or no, which decides the test a new condition starts with. */
export const YesNoAnswers = createContext<ReadonlySet<string>>(new Set())

/** The words shown beside each `encodeRef` in a picker. */
export const AnswerTexts = createContext<ReadonlyMap<string, string>>(new Map())

export function useAnswerName(): (scope: AnswerScope, dataKey: string) => string {
  const texts = useContext(AnswerTexts)
  return (scope, dataKey) => withText(dataKey, texts.get(encodeRef(scope, dataKey)))
}

/** Visits what a condition on the component `nodeKey` can name: the form's answers and its own row's. */
function eachAnswer(
  root: ComponentNode,
  nodeKey: string | undefined,
  visit: (ref: string, node: ComponentNode) => void,
): void {
  // Stops at a repeater, as core's `keyScopesFor` does: no reference reaches inside another row.
  const gather = (node: ComponentNode, scope: AnswerScope, depth: number): void => {
    if (!isRecord(node) || depth > MAX_TREE_DEPTH) return
    if (node.schema) visit(encodeRef(scope, dataKeyOf(node)), node)
    if (!isRowScope(node)) for (const child of childNodesOf(node)) gather(child, scope, depth + 1)
  }

  gather(root, 'form', 0)
  const row = nodeKey === undefined ? undefined : enclosingRow(root, nodeKey)
  if (row) for (const child of childNodesOf(row)) gather(child, 'row', 1)
}

export function yesNoAnswers(
  root: ComponentNode,
  nodeKey: string | undefined,
): ReadonlySet<string> {
  const yesNo = new Set<string>()
  const others = new Set<string>()
  eachAnswer(root, nodeKey, (ref, node) => {
    const into = node.schema?.type === 'boolean' ? yesNo : others
    into.add(ref)
  })

  // Two components in one scope can share a key.
  return new Set([...yesNo].filter((ref) => !others.has(ref)))
}

/** Leaves out the words of an answer whose components show different ones. */
export function answerTexts(
  document: FormDocument,
  nodeKey: string | undefined,
): ReadonlyMap<string, string> {
  const texts = new Map<string, string>()
  eachAnswer(document.root, nodeKey, (ref, node) => {
    const text = ownText(node, document)
    texts.set(ref, (texts.get(ref) ?? text) === text ? text : '')
  })
  return texts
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
