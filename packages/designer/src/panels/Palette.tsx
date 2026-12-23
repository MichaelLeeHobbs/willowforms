import { useId, useMemo, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { ComponentDef, Kit, PaletteGroup } from '@willowforms/core'
import { groupKit } from '@willowforms/core/internal'

import { Icon } from '../Icon.js'
import { markNames } from '../language.js'
import { availablePresets } from '../presets.js'
import type { AuthoringPreset } from '../presets.js'
import { Say, useWording } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

const GROUP_LABELS: Record<PaletteGroup, Word> = {
  inputs: word('palette.inputs'),
  selection: word('palette.selection'),
  layout: word('palette.layout'),
  display: word('palette.display'),
  feedback: word('palette.feedback'),
  navigation: word('palette.navigation'),
  custom: word('palette.custom'),
}

export interface PaletteProps {
  kit: Kit
  onAdd: (def: ComponentDef) => void
  onAddPreset?: (preset: AuthoringPreset) => void
  /** Press. The drag controller decides whether it was a click or a drag. */
  onDragStart: (def: ComponentDef, event: ReactPointerEvent) => void

  consumeClick: () => boolean
  /** Held by the pane so switching tabs preserves the search. */
  query: string
  onQuery: (next: string) => void
}

export function Palette({
  kit,
  query,
  onQuery,
  onAdd,
  onAddPreset,
  onDragStart,
  consumeClick,
}: PaletteProps): ReactNode {
  const { attrs, say, language } = useWording()
  const markName = markNames(kit, language)
  const idBase = useId()
  const [presetsOpen, setPresetsOpen] = useState(false)
  const groups = useMemo(() => groupKit(kit), [kit])
  const presets = useMemo(() => availablePresets(kit), [kit])
  const matchingPresets = onAddPreset
    ? presets.filter((preset) =>
        say([preset.label, ' ', preset.description])
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : []

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return groups
    return groups
      .map((g) => ({
        ...g,
        components: g.components.filter(
          (c) => c.label.toLowerCase().includes(q) || c.type.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.components.length > 0)
  }, [groups, query])

  return (
    <section className="fs-palette">
      <div className="fs-palette__search">
        <label className="fs-visually-hidden" htmlFor={idBase + '-fs-palette-search'}>
          <Say word={word('palette.search')} />
        </label>
        <input
          id={idBase + '-fs-palette-search'}
          type="search"
          {...(query === '' ? attrs({ placeholder: word('palette.search') }) : {})}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>

      {matchingPresets.length > 0 && (
        <section aria-label={say(word('startingLayout.group'))}>
          {query.trim() ? (
            <h3 className="fs-palette__group-title">
              <Say word={word('startingLayout.group')} />
            </h3>
          ) : (
            <button
              className="fs-palette__disclosure"
              type="button"
              aria-expanded={presetsOpen}
              aria-controls={idBase + '-presets'}
              onClick={() => setPresetsOpen((open) => !open)}
            >
              <Icon name="chevron" /> <Say word={word('startingLayout.group')} />
              <span aria-hidden="true">{matchingPresets.length}</span>
            </button>
          )}
          <div
            id={idBase + '-presets'}
            className="fs-palette__presets"
            hidden={!presetsOpen && !query.trim()}
          >
            {matchingPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="fs-palette__preset"
                aria-labelledby={idBase + '-' + preset.id}
                aria-describedby={idBase + '-' + preset.id + '-hint'}
                onClick={() => onAddPreset?.(preset)}
              >
                <Icon name={preset.icon} />
                <span>
                  <span id={idBase + '-' + preset.id}>
                    <Say word={preset.label} />
                  </span>
                  <small id={idBase + '-' + preset.id + '-hint'}>
                    <Say word={preset.description} />
                  </small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {filtered.length === 0 && matchingPresets.length === 0 ? (
        <p className="fs-empty">
          <Say
            word={
              groups.length === 0
                ? word('palette.empty')
                : word('palette.noMatch', { search: query })
            }
          />
        </p>
      ) : (
        filtered.map((group) => (
          <div
            key={group.group}
            className="fs-palette__group"
            role="group"
            aria-labelledby={idBase + '-group-' + group.group}
          >
            <h3 id={idBase + '-group-' + group.group} className="fs-palette__group-title">
              <Say word={GROUP_LABELS[group.group] ?? group.group} />
            </h3>
            <div className="fs-palette__items">
              {group.components.map((def) => (
                <button
                  key={def.type}
                  type="button"
                  className="fs-palette__item"
                  onClick={() => {
                    if (consumeClick()) return
                    onAdd(def)
                  }}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return
                    onDragStart(def, event)
                  }}
                  {...attrs({ title: word('palette.add', { component: def.label }) })}
                >
                  {def.icon ? <Icon name={def.icon} /> : null}
                  <span lang={markName(def, def.label)}>{def.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  )
}
