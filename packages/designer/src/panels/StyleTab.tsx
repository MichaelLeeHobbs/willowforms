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

import type { DesignerApi, RenameResult } from '../store.js'
import { DraftInput } from './DraftInput.js'
import { PropRows } from './Properties.js'
import { RawEditing } from './rawEditing.js'
import { FriendlyStyle } from './FriendlyStyle.js'
import { kitLanguage } from '../language.js'
import { useWording } from '../words/Say.js'

const CONTROLS: { name: string; label: string; placeholder: string }[] = [
  { name: 'padding', label: 'Padding', placeholder: '8px, or 8px 16px' },
  { name: 'margin', label: 'Margin', placeholder: '0, or 8px auto' },
  { name: 'text-align', label: 'Align', placeholder: 'start, center, end' },
  { name: 'width', label: 'Width', placeholder: '100%, 320px' },
  { name: 'background', label: 'Background', placeholder: 'var(--brand), #eee' },
  { name: 'border', label: 'Border', placeholder: '1px solid #ccc' },
  { name: 'border-radius', label: 'Radius', placeholder: '6px' },
]

const DEVICE_LABEL: Record<Device, string> = {
  any: 'Every width',
  desktop: 'Desktop only',
  tablet: 'Tablet only',
  mobile: 'Mobile only',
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
        <p className="fs-empty">Select a component to style it.</p>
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
          <h2 className="fs-style__heading">From this component</h2>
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
          <summary>Background image</summary>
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
      <h2 className="fs-style__heading">Appearance</h2>

      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-style-device'}>Applies to</label>
        <div className="fs-prop-row__control">
          <select
            id={idBase + '-fs-style-device'}
            value={device}
            onChange={(e) => onDevice(e.target.value as Device)}
          >
            {(['any', 'desktop', 'tablet', 'mobile'] as const).map((name) => (
              <option key={name} value={name}>
                {DEVICE_LABEL[name]}
              </option>
            ))}
          </select>
        </div>
        <p className="fs-prop-row__hint">
          {device === 'any'
            ? 'The base layer, applied at every width. A device overrides it at its own.'
            : 'Overrides the base layer at this width. The canvas is showing it.'}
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
          <summary>Advanced CSS</summary>
          {CONTROLS.map((control) => (
            <DeclarationField
              key={node.key + ':' + device + ':' + control.name}
              control={control}
              value={readDeclaration(text, control.name)}
              onCommit={(draft) => {
                const next = draft.trim()
                if (next && !safeStyleValue(next)) return { ok: false, reason: REFUSED_VALUE }
                const written = setDeclaration(text, control.name, next)
                // Clearing can uncover an earlier fallback, which is what it is for.
                if (next && readDeclaration(written, control.name) !== next)
                  return {
                    ok: false,
                    reason: 'Close the quotes and brackets in the CSS below first.',
                  }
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

// Names everything `safeDeclarations` refuses (docs/spec/06-inspector.md, CONF-STYLE-14).
const REFUSED_TEXT =
  'styling may not contain braces, <, @, backslashes, the comment markers /* and */, ' +
  'a line break inside quotes, unclosed quotes or brackets, view-transition-name, ' +
  'or calls to url(), src(), image(), image-set(), element(), cross-fade() or filter().'

const REFUSED_VALUE =
  'That value cannot be written as CSS: one value may not contain ; or !, and ' + REFUSED_TEXT

/** Names the stored declarations that are refused, where the text splits into any. */
function refusedNames(css: string): string {
  const names = parseDeclarations(css)
    .filter(([name, value]) => !safeDeclarations(name + ': ' + value))
    .map(([name]) => name)
  return names.length > 0 ? ' because of ' + [...new Set(names)].join(', ') : ''
}

const canWrite = (css: string): boolean => css.trim() === '' || safeDeclarations(css) !== undefined

function DeclarationField({
  control,
  value,
  onCommit,
}: {
  control: { name: string; label: string; placeholder: string }
  value: string

  onCommit: (draft: string) => RenameResult
}): ReactNode {
  const idBase = useId()

  return (
    <div className="fs-prop-row">
      <label htmlFor={idBase + '-fs-style-' + control.name}>{control.label}</label>
      <DraftInput
        id={idBase + '-fs-style-' + control.name}
        placeholder={control.placeholder}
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
      <label htmlFor={idBase + '-fs-style-raw'}>CSS</label>
      <div className="fs-prop-row__control">
        <DraftInput
          id={idBase + '-fs-style-raw'}
          className="fs-code__area"
          rows={5}
          spellCheck={false}
          placeholder="padding: 8px;&#10;color: var(--brand);"
          hintId={idBase + '-fs-style-raw-hint'}
          keepRefused
          value={value}
          onCommit={(draft) => {
            if (!canWrite(draft))
              return {
                ok: false,
                reason: 'Declarations only, and this will not be applied: ' + REFUSED_TEXT,
              }
            onCommit(draft)
            return { ok: true }
          }}
        />
      </div>
      <p
        id={idBase + '-fs-style-raw-hint'}
        className={'fs-prop-row__hint' + (canWrite(value) ? '' : ' is-error')}
      >
        {canWrite(value)
          ? 'Declarations only, applied to this component. Selectors cannot reach inside it.'
          : 'None of this styling is applied' + refusedNames(value) + ': ' + REFUSED_TEXT}
      </p>
    </div>
  )
}
