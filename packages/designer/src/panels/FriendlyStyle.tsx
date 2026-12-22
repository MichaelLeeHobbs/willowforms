import { useContext, useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { safeDeclarations, safeStyleValue } from '@willowforms/core'
import { parseDeclarations, printDeclarations } from '@willowforms/core/internal'

import { DraftInput } from './DraftInput.js'
import { RawEditing } from './rawEditing.js'
import type { RenameResult } from '../store.js'

const SIDES = ['top', 'right', 'bottom', 'left'] as const
const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'] as const
const ALIGNMENTS = ['left', 'center', 'right']
/** What the text formatting buttons can say of each property. */
const FORMATS = [
  ['font-weight', /^(normal|bold|400|700)$/],
  ['font-style', /^(normal|italic)$/],
  ['text-decoration-line', /^(none|underline|line-through| )+$/],
] as const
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

interface Applied {
  /** Empty when `custom` is what applies. */
  value: string
  /** What applies when CSS cannot say it for this property alone. */
  custom: string
  logical: boolean
  important: boolean
}

/** What applies to a side if the form's language starts lines there, and if it ends them there. */
type Ends = Partial<Record<'start' | 'end', Applied>>

/** The properties a logical one can stand for, whichever side the form's language starts on. */
function physical(name: string): string[] {
  if (name === 'inline-size') return ['width']
  const corner = /^border-(start|end)-(?:start|end)-radius$/.exec(name)
  if (corner) {
    const edge = corner[1] === 'start' ? 'top' : 'bottom'
    return ['left', 'right'].map((side) => `border-${edge}-${side}-radius`)
  }
  const [, box, axis, end, part = ''] =
    /^(padding|margin|border)-(inline|block)-(start|end)(-\w+)?$/.exec(name) ?? []
  if (!box) return []
  const sides = axis === 'inline' ? ['left', 'right'] : [end === 'start' ? 'top' : 'bottom']
  return sides.map((side) => `${box}-${side}${part}`)
}

function endsOf(name: string): (keyof Ends)[] {
  const end = /-inline-(start|end)(?:-\w+)?$|^border-\w+-(start|end)-radius$/.exec(name)
  const only = end?.[1] ?? end?.[2]
  return only === 'start' || only === 'end' ? [only] : ['start', 'end']
}

/** One answer for a side: both of them, when the form's language decides between two. */
function either({ start, end }: Ends): Applied | undefined {
  if (!start || !end) return start ?? end
  const [first, second] = [start, end].map(({ value, custom }) => value || custom)
  return first === second
    ? start
    : {
        value: '',
        custom: first + ' or ' + second,
        logical: true,
        important: start.important || end.important,
      }
}

/**
 * What applies to each property. The browser says which properties a declaration sets, and drops one
 * it does not accept. A shorthand holding `var()` or `env()` sets properties whose values read back
 * empty, and a logical property leaves its physical ones empty, so those are kept as written.
 */
function appliedBy(css: string): (name: string) => Applied | undefined {
  const applied = new Map<string, Ends>()
  const read = (name: string): Applied | undefined => either(applied.get(name) ?? {})
  if (typeof document === 'undefined') return read
  const { style } = document.createElement('span')
  for (const [name, text] of parseDeclarations(css)) {
    style.cssText = name + ':' + text
    // The name itself too: a browser may treat `text-align` as a shorthand.
    const names = style.length > 0 ? new Set([name, ...Array.from(style)]) : []
    for (const longhand of names) {
      const important = style.getPropertyPriority(longhand) !== ''
      const value = style.getPropertyValue(longhand)
      const set = (property: string, entry: Applied): void => {
        const held = applied.get(property) ?? {}
        for (const end of endsOf(longhand))
          if (important || !held[end]?.important) held[end] = entry
        applied.set(property, held)
      }
      set(longhand, { value, custom: value ? '' : text, logical: false, important })
      for (const property of physical(longhand))
        set(property, { value: '', custom: name + ': ' + text, logical: true, important })
    }
  }
  return read
}

export function FriendlyStyle({
  text,
  base,
  onChange,
}: {
  text: string
  base: string
  onChange: (text: string) => void
}): ReactNode {
  const id = useId()
  const rawEditing = useContext(RawEditing)
  // The renderer leaves a refused base out, and an open quote in it would hide this layer.
  const under = (safeDeclarations(base) ?? '') + ';'
  // Read only. What the browser normalized is never written back: declarations it does not support
  // must survive.
  const css = useMemo(() => appliedBy(under + text), [under, text])
  const read = (name: string): string => css(name)?.value ?? ''
  const customOf = (name: string): string => css(name)?.custom ?? ''
  const show = (name: string): string => read(name) || customOf(name)
  /** The value every part shares, or each part's own, such as "left 4px", when they differ. */
  const readParts = (parts: readonly string[], suffix: string): { all: string; each: string } => {
    const names = parts.map((part) => `border-${part}-${suffix}`)
    if (new Set(names.map(show)).size === 1)
      return { all: read(names[0]!), each: customOf(names[0]!) }
    const named = names.map((name, at) =>
      !show(name) || css(name)?.logical
        ? show(name)
        : parts[at]!.replace('-', ' ') + ' ' + show(name),
    )
    return { all: '', each: [...new Set(named)].filter(Boolean).join(', ') }
  }
  const thickness = readParts(SIDES, 'width')
  const appearance = readParts(SIDES, 'style')
  const borderColor = readParts(SIDES, 'color')
  const rounding = readParts(CORNERS, 'radius')
  const alignment = read('text-align')
  const otherAlignment = ALIGNMENTS.includes(alignment) ? '' : alignment
  const otherFormats = FORMATS.map(([name, known]) => (known.test(show(name)) ? '' : show(name)))
  const otherFormat = [...new Set(otherFormats)].filter(Boolean).join(', ')
  const write = (values: Record<string, string>): RenameResult => {
    const declarations = parseDeclarations(text).filter(([name]) => !(name in values))
    for (const [name, value] of Object.entries(values)) {
      if (value) declarations.push([name, value + (css(name)?.important ? ' !important' : '')])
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
      <fieldset
        className="fs-style-tools__group"
        aria-describedby={otherAlignment ? id + '-alignment-custom' : undefined}
      >
        <legend>Text alignment</legend>
        <div className="fs-style-tools__buttons">
          {ALIGNMENTS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={alignment === value}
              onClick={() => write({ 'text-align': value })}
            >
              {value[0]!.toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
        {otherAlignment && (
          <CustomValue
            id={id + '-alignment-custom'}
            value={otherAlignment}
            replace="choose another"
          />
        )}
      </fieldset>
      <fieldset
        className="fs-style-tools__group"
        aria-describedby={otherFormat ? id + '-format-custom' : undefined}
      >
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
        {otherFormat && <CustomValue id={id + '-format-custom'} value={otherFormat} />}
      </fieldset>
      <label className="fs-style-tools__field">
        Font family
        <select
          aria-label="Font family"
          value={show('font-family')}
          onChange={(e) => write({ 'font-family': e.target.value })}
        >
          {!FONTS.some(([, value]) => value === show('font-family')) && (
            <option value={show('font-family')}>Custom — {show('font-family')}</option>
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
        value={show('font-size')}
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
        value={show('width')}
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
                  value={show(name + '-' + side)}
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
          custom={customOf('background-color')}
          onChange={(value) => write({ 'background-color': value })}
        />
        <Length
          label="Border thickness"
          value={thickness.all || thickness.each}
          onChange={(value) => {
            const widths = SIDES.map((side) => `border-${side}-width`)
            const rest = parseDeclarations(text).filter(([name]) => !widths.includes(name))
            const left = appliedBy(under + printDeclarations(rest))
            const values: Record<string, string> = {}
            for (const side of SIDES) {
              const width = `border-${side}-width`
              const style = `border-${side}-style`
              values[width] = value
              if (value) {
                if (!customOf(style))
                  values[style] = ['', 'none'].includes(read(style)) ? 'solid' : read(style)
              }
              // A style with no width under it draws the browser's medium one.
              else if (!left(width)) values[style] = ''
            }
            return write(values)
          }}
        />
        <div className="fs-style-tools__field">
          <label htmlFor={id + '-appearance'}>Border appearance</label>
          <select
            id={id + '-appearance'}
            aria-describedby={appearance.each ? id + '-appearance-custom' : undefined}
            value={appearance.each ? 'custom' : appearance.all}
            onChange={(e) =>
              write(
                Object.fromEntries(SIDES.map((side) => [`border-${side}-style`, e.target.value])),
              )
            }
          >
            <option value="">Default</option>
            {/* Disabled, because it names no style that all four sides could be given. */}
            {appearance.each && (
              <option value="custom" disabled>
                Custom
              </option>
            )}
            {appearance.all && !BORDER_STYLES.includes(appearance.all) && (
              <option value={appearance.all}>Other: {appearance.all}</option>
            )}
            {BORDER_STYLES.map((v) => (
              <option key={v} value={v}>
                {v[0]!.toUpperCase() + v.slice(1)}
              </option>
            ))}
          </select>
          {appearance.each && (
            <CustomValue
              id={id + '-appearance-custom'}
              value={appearance.each}
              replace="choose another"
            />
          )}
        </div>
        <Color
          label="Border color"
          value={borderColor.all}
          custom={borderColor.each}
          onChange={(value) =>
            write(Object.fromEntries(SIDES.map((side) => [`border-${side}-color`, value])))
          }
        />
        <Length
          label="Corner rounding"
          value={rounding.all || rounding.each}
          percent
          onChange={(value) =>
            write(Object.fromEntries(CORNERS.map((corner) => [`border-${corner}-radius`, value])))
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
  const custom = value && !match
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
          placeholder={custom ? 'Custom' : 'Default'}
          hintId={custom ? id + '-custom' : undefined}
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
      {custom && <CustomValue id={id + '-custom'} value={value} replace="enter a size" />}
    </div>
  )
}

function CustomValue({
  id,
  value,
  replace,
}: {
  id: string
  value: string
  /** What the author does to replace it, such as "enter a size". */
  replace?: string
}): ReactNode {
  const rawEditing = useContext(RawEditing)
  return (
    <span id={id} className="fs-style-tools__hint">
      Custom: {value}.{rawEditing && ` Edit in Advanced CSS${replace ? ' or ' + replace : ''}.`}
      {!rawEditing && replace && ` ${replace[0]!.toUpperCase()}${replace.slice(1)} to replace it.`}
    </span>
  )
}

function Color({
  label,
  value,
  custom,
  onChange,
}: {
  label: string
  value: string
  /** What is set instead, when one colour cannot say it. */
  custom?: string
  onChange: (value: string) => RenameResult
}): ReactNode {
  const id = useId()
  return (
    <div className="fs-style-tools__field">
      <label htmlFor={id}>{label}</label>
      <ColorInput
        id={id}
        hintId={custom ? id + '-custom' : undefined}
        label={label}
        value={value}
        placeholder={custom ? 'Custom' : 'Default'}
        colourOnly
        onChange={onChange}
      />
      {custom && <CustomValue id={id + '-custom'} value={custom} replace="enter a color" />}
    </div>
  )
}

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function ColorInput({
  id,
  hintId,
  label,
  value,
  placeholder = 'Default',
  colourOnly,
  onChange,
}: {
  id: string
  hintId?: string | undefined
  /** Names the swatch, since the visible label belongs to the text box. */
  label: string
  value: string
  placeholder?: string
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
          placeholder={placeholder}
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
