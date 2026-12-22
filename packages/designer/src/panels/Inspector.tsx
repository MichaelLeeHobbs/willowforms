import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Device, Kit } from '@willowforms/core'

import type { DesignerApi } from '../store.js'
import { word } from '../words/words.js'
import { AnswerTexts, YesNoAnswers, answerTexts, yesNoAnswers } from './answers.js'
import { Properties } from './Properties.js'
import { RawEditing } from './rawEditing.js'
import { Rules } from './Rules.js'
import { Actions } from './Actions.js'
import { StyleTab } from './StyleTab.js'
import { Tabs } from './Tabs.js'
import type { TabDef } from './Tabs.js'

type TabId = 'properties' | 'style' | 'actions' | 'rules'

const TABS: TabDef<TabId>[] = [
  { id: 'properties', label: word('inspector.properties') },
  { id: 'style', label: word('inspector.style') },
  { id: 'actions', label: word('inspector.actions') },
  { id: 'rules', label: word('inspector.rules') },
]

export interface InspectorProps {
  api: DesignerApi
  kit: Kit
  rawEditing: boolean
  device: Device
  onDevice: (next: Device) => void
}

export function Inspector({ api, kit, rawEditing, device, onDevice }: InspectorProps): ReactNode {
  const [active, setActive] = useState<TabId>('properties')
  const { root } = api.document
  const selected = api.selectedNode?.key
  const yesNo = useMemo(() => yesNoAnswers(root, selected), [root, selected])
  const texts = useMemo(() => answerTexts(api.document, selected), [api.document, selected])

  return (
    <section className="fs-inspector">
      <Tabs label={word('inspector.tabs')} tabs={TABS} active={active} onSelect={setActive}>
        <RawEditing.Provider value={rawEditing}>
          <YesNoAnswers.Provider value={yesNo}>
            <AnswerTexts.Provider value={texts}>
              {active === 'properties' && <Properties api={api} kit={kit} />}
              {active === 'style' && (
                <StyleTab api={api} kit={kit} device={device} onDevice={onDevice} />
              )}
              {active === 'actions' && <Actions api={api} kit={kit} />}
              {active === 'rules' && <Rules api={api} />}
            </AnswerTexts.Provider>
          </YesNoAnswers.Provider>
        </RawEditing.Provider>
      </Tabs>
    </section>
  )
}
