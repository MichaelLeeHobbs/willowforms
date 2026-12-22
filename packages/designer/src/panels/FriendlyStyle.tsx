import { useContext, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { safeDeclarations, safeStyleValue } from '@willowforms/core'
import { parseDeclarations, printDeclarations } from '@willowforms/core/internal'

import { DraftInput } from './DraftInput.js'
import { RawEditing } from './rawEditing.js'
import type { RenameResult } from '../store.js'

const SIDES = ['top', 'right', 'bottom', 'left'] as const
const BORDER_STYLES = ['none', 'solid', 'dashed', 'dotted', 'double']
const FONTS = [
  ['Default font', ''],
  ['System UI', 'system-ui, sans-serif'],
  ['Sans serif', 'sans-serif'],
  ['Serif', 'serif'],
  ['Monospace', 'ui-monospace, monospace'],
  ['Arial', 'Arial, sans-serif'],
  ['Verdana', 'Verdana, sans-serif'],
  ['Trebuchet MS', '"Trebuchet MS", sans-serif'],
  ['Georgia', 'Georgia, serif'],
  ['Cambria', 'Cambria, Georgia, serif'],
  ['Times New Roman', '"Times New Roman", serif'],
] as const

export function FriendlyStyle({
  text,
  base,
  onChange,
}: {
  text: string
  base: string
  onChange: (text: string) => void
}): ReactNode {
  const rawEditing = useContext(RawEditing)
  // Let the browser expand shorthands and resolve declaration order. Never serialize
  // its normalized copy: unsupported declarations in the original must survive.
  const resolve = (layer: string): CSSStyleDeclaration | undefined => {
    if (typeof document === 'undefined') return undefined
    const style = document.createElement('span').style
    // The renderer leaves a refused base out, and an open quote in it would hide this layer.
    style.cssText = (safeDeclarations(base) ?? '') + ';' + layer
    return style
  }
  const css = resolve(text)
  const read = (name: string): string => css?.getPropertyValue(name) ?? ''
  const borderStyle = read('border-top-style')
  const write = (values: Record<string, string>): RenameResult => {
    const declarations = parseDeclarations(text).filter(([name]) => !(name in values))
    for (const [name, value] of Object.entries(values)) {
      if (value)
        declarations.push([name, value + (css?.getPropertyPriority(name) ? ' !important' : '')])
    }
    const next = printDeclarations(declarations)
    const safe = Object.values(values).every((value) => !value || safeStyleValue(value))
    // An unclosed quote in the stored text takes in whatever is written after it.
    if (!safe || parseDeclarations(next).length !== declarations.length)
      return {
        ok: false,
        reason: rawEditing
          ? 'Close the quotes and brackets in Advanced CSS first.'
          : 'This component’s styling has an unclosed quote or bracket, so nothing can be added to it.',
      }
    onChange(next)
    return { ok: true }
  }
  return (
    <div className="fs-style-tools">
      <fieldset className="fs-style-tools__group">
        <legend>Text alignment</legend>
        <div className="fs-style-tools__buttons">
          {['left', 'center', 'right'].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={read('text-align') === value}
              onClick={() => write({ 'text-align': value })}
            >
              {value[0]!.toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="fs-style-tools__group">
        <legend>Text formatting</legend>
        <div className="fs-style-tools__buttons fs-style-tools__buttons--format">
          {(
            [
              [
                'Bold',
                'font-weight',
                '700',
                '400',
                read('font-weight') === 'bold' || Number(read('font-weight')) >= 600,
              ],
              ['Italic', 'font-style', 'italic', 'normal', read('font-style') === 'italic'],
              [
                'Underline',
                'text-decoration-line',
                'underline',
                'none',
                read('text-decoration-line').includes('underline'),
              ],
              [
                'Strikethrough',
                'text-decoration-line',
                'line-through',
                'none',
                read('text-decoration-line').includes('line-through'),
              ],
            ] as const
          ).map(([label, name, on, off, active]) => (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => {
                const other =
                  name === 'text-decoration-line'
                    ? read(name)
                        .split(/\s+/)
                        .filter((v) => v && v !== 'none' && v !== on)
                    : []
                write({
                  [name]:
                    name === 'text-decoration-line'
                      ? [...other, ...(active ? [] : [on])].join(' ') || 'none'
                      : active
                        ? off
                        : on,
                })
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="fs-style-tools__field">
        Font family
        <select
          aria-label="Font family"
          value={read('font-family')}
          onChange={(e) => write({ 'font-family': e.target.value })}
        >
          {read('font-family') && !FONTS.some(([, value]) => value === read('font-family')) && (
            <option value={read('font-family')}>Custom — {read('font-family')}</option>
          )}
          {FONTS.map(([label, value]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Length
        label="Text size"
        value={read('font-size')}
        onChange={(value) => write({ 'font-size': value })}
        percent
      />
      <Color
        label="Text color"
        value={read('color')}
        onChange={(value) => write({ color: value })}
      />
      <Length
        label="Component width"
        value={read('width')}
        onChange={(value) => write({ width: value })}
        percent
      />
      <p className="fs-style-tools__hint">
        Alignment positions text inside the component. Use the parent layout&apos;s alignment to
        position whole components.
      </p>
      <details className="fs-style-tools__section">
        <summary>Spacing</summary>
        {(['padding', 'margin'] as const).map((name) => (
          <fieldset key={name} className="fs-style-tools__group">
            <legend>{name === 'padding' ? 'Inside spacing' : 'Outside spacing'}</legend>
            <div className="fs-style-tools__sides">
              {SIDES.map((side) => (
                <Length
                  key={side}
                  label={side[0]!.toUpperCase() + side.slice(1)}
                  accessibleLabel={`${name === 'padding' ? 'Inside' : 'Outside'} ${side}`}
                  value={read(name + '-' + side)}
                  onChange={(value) => write({ [name + '-' + side]: value })}
                  negative={name === 'margin'}
                  percent
                />
              ))}
            </div>
          </fieldset>
        ))}
      </details>
      <details className="fs-style-tools__section">
        <summary>Background and border</summary>
        <Color
          label="Background color"
          value={read('background-color')}
          onChange={(value) => write({ 'background-color': value })}
        />
        <Length
          label="Border thickness"
          value={read('border-top-width')}
          onChange={(value) => {
            const widths = SIDES.map((side) => `border-${side}-width`)
            const left = resolve(
              printDeclarations(parseDeclarations(text).filter(([name]) => !widths.includes(name))),
            )
            const values: Record<string, string> = {}
            for (const side of SIDES) {
              const width = `border-${side}-width`
              const style = `border-${side}-style`
              values[width] = value
              if (value) values[style] = ['', 'none'].includes(read(style)) ? 'solid' : read(style)
              // A style with no width under it draws the browser's medium one.
              else if (!left?.getPropertyValue(width)) values[style] = ''
            }
            return write(values)
          }}
        />
        <label className="fs-style-tools__field">
          Border appearance
          <select
            value={borderStyle}
            onChange={(e) =>
              write(
                Object.fromEntries(SIDES.map((side) => [`border-${side}-style`, e.target.value])),
              )
            }
          >
            <option value="">Default</option>
            {borderStyle && !BORDER_STYLES.includes(borderStyle) && (
              <option value={borderStyle}>Other: {borderStyle}</option>
            )}
            {BORDER_STYLES.map((v) => (
              <option key={v} value={v}>
                {v[0]!.toUpperCase() + v.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <Color
          label="Border color"
          value={read('border-top-color')}
          onChange={(value) =>
            write(Object.fromEntries(SIDES.map((side) => [`border-${side}-color`, value])))
          }
        />
        <Length
          label="Corner rounding"
          value={read('border-top-left-radius')}
          onChange={(value) =>
            write(
              Object.fromEntries(
                ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((corner) => [
                  `border-${corner}-radius`,
                  value,
                ]),
              ),
            )
          }
        />
      </details>
    </div>
  )
}

function Length({
  label,
  accessibleLabel = label,
  value,
  onChange,
  negative,
  percent,
}: {
  label: string
  accessibleLabel?: string
  value: string
  onChange: (value: string) => RenameResult
  negative?: boolean
  percent?: boolean
}): ReactNode {
  const id = useId()
  const match = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|rem|em|%)?$/.exec(value)
  const unit = match?.[2] ?? 'px'
  const stored = match?.[1] ?? ''
  const [seen, setSeen] = useState(value)
  const [chosenUnit, setChosenUnit] = useState(unit)
  const rawEditing = useContext(RawEditing)
  if (seen !== value) {
    setSeen(value)
    setChosenUnit(unit)
  }
  return (
    <div className="fs-style-tools__field">
      <label htmlFor={id}>{label}</label>
      <span className="fs-style-tools__length">
        <DraftInput
          id={id}
          type="number"
          aria-label={accessibleLabel}
          min={negative ? undefined : 0}
          step="any"
          value={stored}
          placeholder={value && !match ? 'Custom' : 'Default'}
          keepRefused
          onCommit={(draft, { badInput }) => {
            const size = Number(draft)
            if (badInput || !Number.isFinite(size) || (!negative && size < 0))
              return { ok: false, reason: 'Enter a valid size.' }
            return onChange(draft === '' ? '' : draft + chosenUnit)
          }}
        />
        <select
          aria-label={accessibleLabel + ' unit'}
          value={chosenUnit}
          onChange={(e) => {
            if (stored === '' || onChange(stored + e.target.value).ok) setChosenUnit(e.target.value)
          }}
        >
          <option value="px">px</option>
          <option value="rem">rem</option>
          <option value="em">em</option>
          {percent && <option value="%">%</option>}
        </select>
      </span>
      {value && !match && (
        <span className="fs-style-tools__hint">
          Custom: {value}.{' '}
          {rawEditing ? 'Edit in Advanced CSS or enter a size.' : 'Enter a size to replace it.'}
        </span>
      )}
    </div>
  )
}

function Color({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => RenameResult
}): ReactNode {
  const id = useId()
  return (
    <div className="fs-style-tools__field">
      <label htmlFor={id}>{label}</label>
      <ColorInput id={id} label={label} value={value} colourOnly onChange={onChange} />
    </div>
  )
}

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function ColorInput({
  id,
  hintId,
  label,
  value,
  colourOnly,
  onChange,
}: {
  id: string
  hintId?: string | undefined
  /** Names the swatch, since the visible label belongs to the text box. */
  label: string
  value: string
  /**
   * Refuses what `color` cannot hold. A kit property may take more: a Box background holds a
   * gradient, so the property panel leaves this off.
   */
  colourOnly?: boolean
  onChange: (value: string) => RenameResult
}): ReactNode {
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  const [refusal, setRefusal] = useState('')
  if (seen !== value) {
    setSeen(value)
    setDraft(value)
    setRefusal('')
  }
  const css =
    !colourOnly || typeof document === 'undefined'
      ? undefined
      : document.createElement('span').style
  if (css) css.color = draft
  const valid =
    !colourOnly || !draft || (Boolean(css?.color) && Boolean(safeDeclarations('color:' + draft)))
  const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(value)
  const swatch = /^#[\da-f]{6}$/i.test(value)
    ? value
    : rgb
      ? '#' +
        rgb
          .slice(1)
          .map((v) => Number(v).toString(16).padStart(2, '0'))
          .join('')
      : '#000000'
  const error = valid ? refusal : 'Enter a color name or choose a color.'
  const offer = (next: string): void => {
    const result = onChange(next)
    setRefusal(result.ok ? '' : result.reason)
  }
  const commit = (): void => {
    if (valid && draft !== value) offer(draft)
  }
  return (
    <>
      <div className="fs-color">
        <input
          id={id}
          className="fs-color__text"
          value={draft}
          placeholder="Default"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? id + '-error' : hintId}
          onChange={(e) => {
            setDraft(e.target.value)
            setRefusal('')
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
            }
            if (e.key === 'Escape') {
              if (draft !== value) e.preventDefault()
              setDraft(value)
              setRefusal('')
            }
          }}
        />
        <input
          type="color"
          className="fs-color__swatch"
          aria-label={'Choose ' + label.toLowerCase()}
          value={swatch}
          onChange={(e) => offer(e.target.value)}
        />
      </div>
      {error && (
        <span id={id + '-error'} className="fs-prop-row__error" role="alert">
          {error}
        </span>
      )}
    </>
  )
}
