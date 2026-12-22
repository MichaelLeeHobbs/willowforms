import type { FlatNode } from '@willowforms/core'

import { word } from './words/words.js'
import type { Word } from './words/words.js'

export type Direction = 'up' | 'down' | 'left' | 'right'

export interface MoveTarget {
  parentKey: string
  index: number
}

export function describeDuplicate(component: string, copy: string | undefined): Word {
  return copy
    ? word('component.duplicated', { component, copy })
    : word('component.notDuplicated', { component })
}

const at = (treeRows: FlatNode[], key: string): number =>
  treeRows.findIndex((r) => r.node.key === key)

export function focusTarget(
  treeRows: FlatNode[],
  key: string,
  direction: Direction,
): string | undefined {
  const index = at(treeRows, key)
  if (index === -1) return undefined
  const row = treeRows[index]
  if (!row) return undefined

  if (direction === 'down') return treeRows[index + 1]?.node.key
  if (direction === 'up') return treeRows[index - 1]?.node.key

  if (direction === 'right') {
    const first = row.node.children?.[0]
    return first?.key
  }

  return row.parentKey
}

export function moveTarget(
  treeRows: FlatNode[],
  key: string,
  direction: Direction,
  isContainer: (type: string) => boolean,
): MoveTarget | undefined {
  const index = at(treeRows, key)
  if (index === -1) return undefined

  const row = treeRows[index]
  if (!row?.parentKey) return undefined

  const siblings: FlatNode[] = []
  for (let i = index; i >= 0; i -= 1) {
    const each = treeRows[i]
    if (!each || each.depth < row.depth) break
    if (each.depth === row.depth) siblings.unshift(each)
  }
  for (let i = index + 1; i < treeRows.length; i += 1) {
    const each = treeRows[i]
    if (!each || each.depth < row.depth) break
    if (each.depth === row.depth) siblings.push(each)
  }
  const position = siblings.indexOf(row)

  if (direction === 'up') {
    if (position <= 0) return undefined
    return { parentKey: row.parentKey, index: position - 1 }
  }

  if (direction === 'down') {
    if (position === -1 || position >= siblings.length - 1) return undefined
    return { parentKey: row.parentKey, index: position + 1 }
  }

  if (direction === 'right') {
    const previous = siblings[position - 1]
    if (!previous) return undefined
    if (!isContainer(previous.node.type) || !Array.isArray(previous.node.children)) {
      return undefined
    }
    return { parentKey: previous.node.key, index: previous.node.children.length }
  }

  let parent: FlatNode | undefined
  for (let i = index - 1; i >= 0; i -= 1) {
    const each = treeRows[i]
    if (!each) continue
    if (each.depth === row.depth - 1) {
      parent = each
      break
    }
    if (each.depth < row.depth - 1) break
  }

  if (!parent?.parentKey) return undefined
  return { parentKey: parent.parentKey, index: parent.index + 1 }
}

/** One step in a direction, however it was asked for, and what the live region says of it. */
export function nudge(
  treeRows: FlatNode[],
  key: string,
  direction: Direction,
  isContainer: (type: string) => boolean,
  move: (key: string, parentKey: string, index: number) => boolean,
): { moved: boolean; said: Word } {
  const target = moveTarget(treeRows, key, direction, isContainer)
  const moved = target !== undefined && move(key, target.parentKey, target.index)
  return {
    moved,
    said: moved ? describeMove(key, direction) : word('component.notMoved', { component: key }),
  }
}

export function describeMove(component: string, direction: Direction): Word {
  switch (direction) {
    case 'up':
      return word('component.movedUp', { component })
    case 'down':
      return word('component.movedDown', { component })
    case 'right':
      return word('component.movedIn', { component })
    case 'left':
      return word('component.movedOut', { component })
  }
}
