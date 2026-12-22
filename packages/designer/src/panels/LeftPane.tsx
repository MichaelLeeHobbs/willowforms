import { useCallback, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { ComponentDef, ComponentNode, Kit } from '@willowforms/core'

import type { DragController } from '../drag.js'
import type { DesignerApi } from '../store.js'
import type { AuthoringPreset } from '../presets.js'
import { FormSettings } from './FormSettings.js'
import { word } from '../words/words.js'
import type { Message } from '../words/words.js'
import { ownText } from './names.js'
import { Palette } from './Palette.js'
import { RawEditing } from './rawEditing.js'
import { Tabs } from './Tabs.js'
import type { TabDef } from './Tabs.js'
import { Tree } from './Tree.js'

type TabId = 'components' | 'tree' | 'settings'

const TABS: TabDef<TabId>[] = [
  { id: 'components', label: word('leftPane.components') },
  { id: 'tree', label: word('leftPane.tree') },
  { id: 'settings', label: word('leftPane.settings') },
]

export interface LeftPaneProps {
  api: DesignerApi
  kit: Kit
  rawEditing: boolean
  drag: DragController
  announce: (message: Message) => void
  onMove: DesignerApi['moveComponent']
  onAdd: (def: ComponentDef) => void
  onAddPreset?: (preset: AuthoringPreset) => void
  onDragStart: (def: ComponentDef, event: ReactPointerEvent) => void
}

export function LeftPane({
  api,
  kit,
  rawEditing,
  drag,
  announce,
  onMove,
  onAdd,
  onAddPreset,
  onDragStart,
}: LeftPaneProps): ReactNode {
  const [active, setActive] = useState<TabId>('components')

  const [query, setQuery] = useState('')

  const textOf = useCallback(
    (node: ComponentNode): string => ownText(node, api.document),
    [api.document],
  )

  // Not the region's own name: two elements with one accessible name make every query ambiguous.
  return (
    <Tabs label={word('leftPane.tabs')} tabs={TABS} active={active} onSelect={setActive}>
      {active === 'components' && (
        <Palette
          kit={kit}
          query={query}
          onQuery={setQuery}
          onAdd={onAdd}
          {...(onAddPreset ? { onAddPreset } : {})}
          onDragStart={onDragStart}
          consumeClick={drag.consumeClick}
        />
      )}
      {active === 'tree' && (
        <Tree
          root={api.document.root}
          kit={kit}
          textOf={textOf}
          language={api.document.defaultLanguage}
          selectedKey={api.selectedKey}
          onSelect={api.select}
          onRemove={api.removeComponent}
          onDuplicate={api.duplicateComponent}
          onMove={onMove}
          announce={announce}
          drag={drag}
        />
      )}
      {active === 'settings' && (
        <RawEditing.Provider value={rawEditing}>
          <FormSettings api={api} kit={kit} />
        </RawEditing.Provider>
      )}
    </Tabs>
  )
}
