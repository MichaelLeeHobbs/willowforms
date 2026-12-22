import { useCallback, useEffect, useId, useMemo, useRef } from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react'
import type { ComponentNode, Kit } from '@willowforms/core'
import { flatten, indexKit } from '@willowforms/core'

import { resolveTreeDrop } from '../dnd.js'
import type { TreeDropTarget, TreeRow } from '../dnd.js'
import type { DragController } from '../drag.js'
import { useDropZone } from '../dropZone.js'
import type { Locate } from '../dropZone.js'
import { originOf, toLocal, visiblePart } from '../geometry.js'
import { describeDuplicate, focusTarget, moveTarget, nudge } from '../keyboard.js'
import type { Direction } from '../keyboard.js'
import { markNames } from '../language.js'
import { Say, useWording } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Message, Word } from '../words/words.js'
import { InLanguage } from './InLanguage.js'
import { RemoveButton } from './RemoveButton.js'

const MOVES: {
  direction: Direction
  label: Word
  name: (component: string | undefined) => Word
}[] = [
  {
    direction: 'up',
    label: word('tree.up'),
    name: (component) =>
      component ? word('component.moveUp', { component }) : word('tree.moveUpNothing'),
  },
  {
    direction: 'down',
    label: word('tree.down'),
    name: (component) =>
      component ? word('component.moveDown', { component }) : word('tree.moveDownNothing'),
  },
  {
    direction: 'right',
    label: word('tree.in'),
    name: (component) =>
      component ? word('tree.moveIn', { component }) : word('tree.moveInNothing'),
  },
  {
    direction: 'left',
    label: word('tree.out'),
    name: (component) =>
      component ? word('tree.moveOut', { component }) : word('tree.moveOutNothing'),
  },
]

export interface TreeProps {
  root: ComponentNode
  kit: Kit
  textOf: (node: ComponentNode) => string
  /** The language that text is in. */
  language: string
  selectedKey: string | undefined
  onSelect: (key: string) => void
  onRemove: (key: string) => boolean

  onMove: (key: string, parentKey: string, index: number) => boolean
  onDuplicate: (key: string) => string | undefined
  announce: (message: Message) => void
  drag: DragController
}

export function Tree({
  root,
  kit,
  textOf,
  language,
  selectedKey,
  onSelect,
  onRemove,
  onDuplicate,
  onMove,
  announce,
  drag,
}: TreeProps): ReactNode {
  const { say, language: interfaceLanguage } = useWording()
  const listRef = useRef<HTMLUListElement>(null)
  const movesRef = useRef<HTMLDivElement>(null)
  const hintId = useId()

  const { begin, consumeClick } = drag

  const measure = useCallback((): Locate<TreeDropTarget> | undefined => {
    const list = listRef.current
    if (!list) return undefined

    const defs = indexKit(kit)
    const origin = originOf(list)
    const treeRows: TreeRow[] = []

    const byKey = new Map<string, HTMLElement>()
    for (const each of list.querySelectorAll<HTMLElement>('[data-fs-tree-row]')) {
      const key = each.getAttribute('data-fs-tree-row')
      if (key !== null && !byKey.has(key)) byKey.set(key, each)
    }

    const visit = (node: ComponentNode, parentKey: string | undefined, index: number): void => {
      const element = byKey.get(node.key)
      if (element) {
        const box = element.getBoundingClientRect()
        treeRows.push({
          key: node.key,
          parentKey,
          index,
          container: defs.get(node.type)?.container === true,
          rect: {
            top: box.top - origin.y,
            left: box.left - origin.x,
            width: box.width,
            height: box.height,
          },
        })
      }
      node.children?.forEach((child, i) => visit(child, node.key, i))
    }

    visit(root, undefined, 0)
    const width = Math.max(0, ...treeRows.map((row) => row.rect.width))
    const shows = visiblePart(list)
    return (clientX, clientY, draggedKey) => {
      const [x, y] = toLocal(origin, clientX, clientY)
      if (width === 0 || x < 0 || x > width || !shows(clientX, clientY)) return undefined
      return resolveTreeDrop(treeRows, y, draggedKey)
    }
  }, [kit, root])

  const target = useDropZone('tree', listRef, drag, measure)

  const onTreeRowPointerDown = useCallback(
    (node: ComponentNode, event: ReactPointerEvent) => {
      if (node.key === root.key) return

      if (event.button !== 0) return
      begin({ kind: 'move', key: node.key, label: node.key }, event)
    },
    [begin, root.key],
  )

  const focusTreeRow = useCallback(
    (key: string) => {
      onSelect(key)
      listRef.current
        ?.querySelector<HTMLElement>(`[data-fs-tree-row="${CSS.escape(key)}"]`)
        ?.focus()
    },
    [onSelect],
  )

  const scheduled = useRef(0)
  const focusTreeRowSoon = useCallback(
    (key: string) => {
      cancelAnimationFrame(scheduled.current)
      scheduled.current = requestAnimationFrame(() => focusTreeRow(key))
    },
    [focusTreeRow],
  )

  useEffect(
    () => () => {
      cancelAnimationFrame(scheduled.current)
    },
    [],
  )

  const treeRows = useMemo(() => flatten(root), [root])
  const defs = useMemo(() => indexKit(kit), [kit])

  const isContainer = useCallback(
    (type: string): boolean => defs.get(type)?.container === true,
    [defs],
  )

  const step = useCallback(
    (key: string, direction: Direction): boolean => {
      const { moved, said } = nudge(treeRows, key, direction, isContainer, onMove)
      announce(said)
      return moved
    },
    [announce, isContainer, onMove, treeRows],
  )

  const describe = useCallback(
    (node: ComponentNode): Description => {
      const def = defs.get(node.type)
      return {
        type: def?.label ?? node.type,
        typeLanguage: def && markNames(kit, interfaceLanguage)(def, def.label),
        text: textOf(node),
        language,
      }
    },
    [defs, kit, interfaceLanguage, textOf, language],
  )

  const removeTreeRow = useCallback(
    (node: ComponentNode) => {
      const position = treeRows.findIndex((r) => r.node.key === node.key)
      const depth = treeRows[position]?.depth ?? 0
      const beyond = treeRows.findIndex((r, i) => i > position && r.depth <= depth)
      const after = (beyond === -1 ? undefined : treeRows[beyond]) ?? treeRows[position - 1]

      if (!onRemove(node.key)) return
      announce(word('component.removed', { component: node.key }))
      if (after) focusTreeRowSoon(after.node.key)
    },
    [announce, focusTreeRowSoon, onRemove, treeRows],
  )

  const onTreeRowKeyDown = useCallback(
    (node: ComponentNode, event: ReactKeyboardEvent<HTMLDivElement>) => {
      const DIRECTIONS: Record<string, Direction> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      }
      const direction = DIRECTIONS[event.key]

      if (direction) {
        event.preventDefault()

        if (event.altKey) {
          if (step(node.key, direction)) focusTreeRowSoon(node.key)
          return
        }

        const next = focusTarget(treeRows, node.key, direction)
        if (next) focusTreeRow(next)
        return
      }

      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault()
        const target = event.key === 'Home' ? treeRows[0] : treeRows[treeRows.length - 1]
        if (target) focusTreeRow(target.node.key)
        return
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onSelect(node.key)
        return
      }

      if ((event.key === 'd' || event.key === 'D') && (event.ctrlKey || event.metaKey)) {
        // The browser's own Ctrl+D adds a bookmark.
        event.preventDefault()
        if (node.key === root.key) {
          announce(word('component.rootNotDuplicated'))
          return
        }
        const copy = onDuplicate(node.key)
        announce(describeDuplicate(node.key, copy))
        if (copy) focusTreeRowSoon(copy)
        return
      }

      if ((event.key === 'Delete' || event.key === 'Backspace') && node.key !== root.key) {
        event.preventDefault()
        // The shell also handles Delete; without this one keypress removes the
        // component twice.
        event.stopPropagation()
        removeTreeRow(node)
      }
    },
    [
      announce,
      focusTreeRow,
      focusTreeRowSoon,
      onDuplicate,
      onSelect,
      removeTreeRow,
      root,
      step,
      treeRows,
    ],
  )

  const tabStop =
    selectedKey && treeRows.some((r) => r.node.key === selectedKey) ? selectedKey : root.key
  const movable = tabStop === root.key ? undefined : tabStop

  return (
    <section className="fs-tree">
      <p id={hintId} className="fs-tree__hint">
        <Say word={word('tree.hint')} />
      </p>
      <ul
        role="tree"
        aria-label={say(word('tree.name'))}
        aria-describedby={hintId}
        className="fs-tree__list"
        ref={listRef}
        onFocus={({ target }) => {
          // Firefox ignores a row's `scroll-margin` on focus and leaves it under the move buttons.
          // Not for a press, which would move the row from under the pointer.
          if (!movesRef.current || !target.matches(':focus-visible')) return
          const under =
            target.getBoundingClientRect().bottom - movesRef.current.getBoundingClientRect().top
          const pane = target.closest('[role="tabpanel"]')
          if (pane && under > 0) pane.scrollTop += under
        }}
      >
        <TreeItem
          node={root}
          depth={0}
          describe={describe}
          selectedKey={selectedKey}
          onSelect={onSelect}
          onRemove={removeTreeRow}
          onTreeRowPointerDown={onTreeRowPointerDown}
          onTreeRowKeyDown={onTreeRowKeyDown}
          tabStop={tabStop}
          consumeClick={consumeClick}
          target={target}
          isRoot
        />
      </ul>
      {/* After the tree, so that Tab from the tab strip still lands on the selected row. */}
      <div
        className="fs-tree__moves"
        role="group"
        aria-label={say(word('tree.moves'))}
        ref={movesRef}
      >
        {MOVES.map(({ direction, label, name }) => (
          <button
            key={direction}
            type="button"
            aria-label={say(name(movable))}
            // Not `disabled`, which would drop focus, and the shortcuts, at the last step or
            // when Delete takes the component away.
            aria-disabled={!movable || !moveTarget(treeRows, movable, direction, isContainer)}
            onClick={() => movable && step(movable, direction)}
          >
            <Say word={label} />
          </button>
        ))}
      </div>
    </section>
  )
}

interface Description {
  type: string
  typeLanguage: string | undefined
  text: string
  language: string
}

interface TreeItemProps {
  node: ComponentNode
  depth: number
  describe: (node: ComponentNode) => Description
  selectedKey: string | undefined
  onSelect: (key: string) => void
  onRemove: (node: ComponentNode) => void
  onTreeRowPointerDown: (node: ComponentNode, event: ReactPointerEvent) => void
  onTreeRowKeyDown: (node: ComponentNode, event: ReactKeyboardEvent<HTMLDivElement>) => void
  tabStop: string
  consumeClick: () => boolean
  target: TreeDropTarget | undefined
  isRoot?: boolean
}

function TreeItem({
  node,
  depth,
  describe,
  selectedKey,
  onSelect,
  onRemove,
  onTreeRowPointerDown,
  onTreeRowKeyDown,
  tabStop,
  consumeClick,
  target,
  isRoot = false,
}: TreeItemProps): ReactNode {
  const selected = node.key === selectedKey
  const { type, typeLanguage, text, language } = describe(node)
  const children = node.children ?? []
  const drop = target?.rowKey === node.key ? target.mode : undefined

  return (
    <li role="none">
      <div
        role="treeitem"
        data-fs-tree-row={node.key}
        aria-selected={selected}
        aria-level={depth + 1}
        aria-expanded={children.length > 0 ? true : undefined}
        tabIndex={tabStop === node.key ? 0 : -1}
        className={
          'fs-tree__row' + (selected ? ' is-selected' : '') + (drop ? ' is-drop-' + drop : '')
        }
        style={{ paddingInlineStart: 8 + depth * 12 }}
        onPointerDown={(e) => onTreeRowPointerDown(node, e)}
        onClick={() => {
          if (consumeClick()) return
          onSelect(node.key)
        }}
        onKeyDown={(e) => {
          // Not from its Remove button, which can hold focus after a press.
          if (e.target === e.currentTarget) onTreeRowKeyDown(node, e)
        }}
      >
        <span className="fs-tree__text">
          <span className="fs-tree__key">{node.key}</span>{' '}
          <span className="fs-tree__type">
            {text && (
              <>
                <InLanguage language={language}>{text}</InLanguage>
                {' · '}
              </>
            )}
            <InLanguage language={typeLanguage}>{type}</InLanguage>
          </span>
        </span>
        {!isRoot && (
          <RemoveButton
            className="fs-tree__remove"
            label={word('component.remove', { component: node.key })}
            tabIndex={-1}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onRemove(node)
            }}
          />
        )}
      </div>

      {children.length > 0 && (
        <ul role="group" className="fs-tree__list">
          {children.map((child) => (
            <TreeItem
              key={child.key}
              node={child}
              depth={depth + 1}
              describe={describe}
              selectedKey={selectedKey}
              onSelect={onSelect}
              onRemove={onRemove}
              onTreeRowPointerDown={onTreeRowPointerDown}
              onTreeRowKeyDown={onTreeRowKeyDown}
              tabStop={tabStop}
              consumeClick={consumeClick}
              target={target}
            />
          ))}
        </ul>
      )}
    </li>
  )
}
