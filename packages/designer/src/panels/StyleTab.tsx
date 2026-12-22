import { useContext, useId } from 'react'
import type { ReactNode } from 'react'
import { indexKit, backgroundImageProps, safeDeclarations, safeStyleValue } from '@willowforms/core'
import {
  keyScopesFor,
  parseDeclarations,
  readDeclaration,
  setDeclaration,
} from '@willowforms/core/internal'
import type { Device, Kit } from '@willowforms/core'

import type { DesignerApi } from '../store.js'
import { DraftInput } from './DraftInput.js'
import type { DraftResult } from './DraftInput.js'
import { PropRows } from './Properties.js'
import { RawEditing } from './rawEditing.js'
import { FriendlyStyle } from './FriendlyStyle.js'
import { kitLanguage } from '../language.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

interface Control {
  name: string
  label: Word
  /** CSS as it is, or words around it. */
  example: string | Word
}

const CONTROLS: Control[] = [
  { name: 'padding', label: word('css.padding'), example: word('css.paddingExample') },
  { name: 'margin', label: word('css.margin'), example: word('css.marginExample') },
  // eslint-disable-next-line words/no-restricted-syntax -- CSS, the same in every language.
  { name: 'text-align', label: word('css.align'), example: 'start, center, end' },
  { name: 'width', label: word('css.width'), example: '100%, 320px' },
  { name: 'background', label: word('css.background'), example: 'var(--brand), #eee' },
  // eslint-disable-next-line words/no-restricted-syntax -- CSS, the same in every language.
  { name: 'border', label: word('css.border'), example: '1px solid #ccc' },
  { name: 'border-radius', label: word('css.radius'), example: '6px' },
]

const DEVICE_LABEL: Record<Device, Word> = {
  any: word('style.everyWidth'),
  desktop: word('style.desktopOnly'),
  tablet: word('style.tabletOnly'),
  mobile: word('style.mobileOnly'),
}

export interface StyleTabProps {
  api: DesignerApi
  kit: Kit

  device: Device
  onDevice: (next: Device) => void
}

export function StyleTab({ api, kit, device, onDevice }: StyleTabProps): ReactNode {
  const idBase = useId()
  const rawEditing = useContext(RawEditing)
  const { language: interfaceLanguage } = useWording()
  const node = api.selectedNode

  if (!node) {
    return (
      <section className="fs-style">
        <p className="fs-empty">
          <Say word={word('style.noSelection')} />
        </p>
      </section>
    )
  }

  const def = indexKit(kit).get(node.type)
  const styleProps = (def?.props ?? []).filter((prop) => prop.section === 'style')

  const backgroundProps = styleProps.filter((prop) =>
    backgroundImageProps.some((imageProp) => imageProp.name === prop.name),
  )
  const componentProps = styleProps.filter((prop) => !backgroundProps.includes(prop))

  const stored = node.css?.[device]
  const text = typeof stored === 'string' ? stored : ''
  const scopes = keyScopesFor(api.document.root, node.key)

  return (
    <section className="fs-style">
      {componentProps.length > 0 && (
        <>
          <h2 className="fs-style__heading">
            <Say word={word('style.fromComponent')} />
          </h2>
          <PropRows
            api={api}
            node={node}
            schemas={componentProps}
            scopes={scopes}
            defaults={def?.defaultProps}
            nameLanguage={kitLanguage(kit, interfaceLanguage)}
          />
        </>
      )}

      {backgroundProps.length > 0 && (
        <details className="fs-style-tools__section">
          <summary>
            <Say word={word('style.backgroundImage')} />
          </summary>
          <PropRows
            api={api}
            node={node}
            schemas={backgroundProps}
            scopes={scopes}
            defaults={def?.defaultProps}
            nameLanguage={kitLanguage(kit, interfaceLanguage)}
          />
        </details>
      )}
      <h2 className="fs-style__heading">
        <Say word={word('style.appearance')} />
      </h2>

      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-style-device'}>
          <Say word={word('style.appliesTo')} />
        </label>
        <div className="fs-prop-row__control">
          <select
            id={idBase + '-fs-style-device'}
            value={device}
            onChange={(e) => onDevice(e.target.value as Device)}
          >
            {(['any', 'desktop', 'tablet', 'mobile'] as const).map((name) => (
              <WordOption key={name} value={name} word={DEVICE_LABEL[name]} />
            ))}
          </select>
        </div>
        <p className="fs-prop-row__hint">
          <Say word={word(device === 'any' ? 'style.everyWidthHint' : 'style.deviceHint')} />
        </p>
      </div>

      <FriendlyStyle
        key={node.key + ':friendly:' + device}
        text={text}
        base={device === 'any' ? '' : typeof node.css?.any === 'string' ? node.css.any : ''}
        onChange={(next) => api.setNodeCss(node.key, device, next)}
      />
      {rawEditing && (
        <details className="fs-style-tools__section">
          <summary>
            <Say word={word('css.heading')} />
          </summary>
          {CONTROLS.map((control) => (
            <DeclarationField
              key={node.key + ':' + device + ':' + control.name}
              control={control}
              value={readDeclaration(text, control.name)}
              onCommit={(draft) => {
                const next = draft.trim()
                if (next && !safeStyleValue(next))
                  return { ok: false, reason: word('css.valueRefused') }
                const written = setDeclaration(text, control.name, next)
                // Clearing can uncover an earlier fallback, which is what it is for.
                if (next && readDeclaration(written, control.name) !== next)
                  return { ok: false, reason: word('css.unclosedBelow') }
                api.setNodeCss(node.key, device, written)
                return { ok: true }
              }}
            />
          ))}

          <RawCss
            key={node.key + ':' + device}
            value={text}
            onCommit={(next) => api.setNodeCss(node.key, device, next)}
          />
        </details>
      )}
    </section>
  )
}

/** Names the stored declarations that are refused, where the text splits into any. */
function whyNotApplied(css: string): Word {
  const names = parseDeclarations(css)
    .filter(([name, value]) => !safeDeclarations(name + ': ' + value))
    .map(([name]) => name)
  return names.length > 0
    ? word('css.notAppliedBecause', { names: { allOf: [...new Set(names)], plain: true } })
    : word('css.notApplied')
}

const canWrite = (css: string): boolean => css.trim() === '' || safeDeclarations(css) !== undefined

function DeclarationField({
  control,
  value,
  onCommit,
}: {
  control: Control
  value: string

  onCommit: (draft: string) => DraftResult
}): ReactNode {
  const { attrs } = useWording()
  const idBase = useId()

  return (
    <div className="fs-prop-row">
      <label htmlFor={idBase + '-fs-style-' + control.name}>
        <Say word={control.label} />
      </label>
      <DraftInput
        id={idBase + '-fs-style-' + control.name}
        {...(value === '' ? attrs({ placeholder: control.example }) : {})}
        value={value}
        keepRefused
        onCommit={onCommit}
      />
    </div>
  )
}

function RawCss({
  value,
  onCommit,
}: {
  value: string
  onCommit: (next: string) => void
}): ReactNode {
  const idBase = useId()

  return (
    <div className="fs-prop-row">
      <label htmlFor={idBase + '-fs-style-raw'}>
        <Say word={word('css.text')} />
      </label>
      <div className="fs-prop-row__control">
        <DraftInput
          id={idBase + '-fs-style-raw'}
          className="fs-code__area"
          rows={5}
          spellCheck={false}
          // eslint-disable-next-line words/no-restricted-syntax -- CSS, the same in every language.
          placeholder="padding: 8px;&#10;color: var(--brand);"
          hintId={idBase + '-fs-style-raw-hint'}
          keepRefused
          value={value}
          onCommit={(draft) => {
            if (!canWrite(draft)) return { ok: false, reason: word('css.textRefused') }
            onCommit(draft)
            return { ok: true }
          }}
        />
      </div>
      <p
        id={idBase + '-fs-style-raw-hint'}
        className={'fs-prop-row__hint' + (canWrite(value) ? '' : ' is-error')}
      >
        <Say word={canWrite(value) ? word('css.hint') : whyNotApplied(value)} />
      </p>
    </div>
  )
}
