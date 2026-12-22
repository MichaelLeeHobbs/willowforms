import { useContext, useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { safeDeclarations, safeStyleValue } from '@willowforms/core'
import { parseDeclarations, printDeclarations } from '@willowforms/core/internal'

import { DraftInput } from './DraftInput.js'
import type { DraftResult } from './DraftInput.js'
import { RawEditing } from './rawEditing.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { isEnglish, word } from '../words/words.js'
import type { Fill, Message, Word } from '../words/words.js'

const SIDES = ['top', 'right', 'bottom', 'left'] as const
const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'] as const
const ALIGNMENTS = ['left', 'center', 'right'] as const
const PART_NAMES: Record<(typeof SIDES)[number] | (typeof CORNERS)[number], Word> = {
  top: word('border.top'),
  right: word('border.right'),
  bottom: word('border.bottom'),
  left: word('border.left'),
  'top-left': word('border.topLeft'),
  'top-right': word('border.topRight'),
  'bottom-right': word('border.bottomRight'),
  'bottom-left': word('border.bottomLeft'),
}
const SPACING = {
  padding: {
    label: word('spacing.inside'),
    top: word('spacing.insideTop'),
    right: word('spacing.insideRight'),
    bottom: word('spacing.insideBottom'),
    left: word('spacing.insideLeft'),
  },
  margin: {
    label: word('spacing.outside'),
    top: word('spacing.outsideTop'),
    right: word('spacing.outsideRight'),
    bottom: word('spacing.outsideBottom'),
    left: word('spacing.outsideLeft'),
  },
}
/** What the text formatting buttons can say of each property. */
const FORMATS = [
  ['font-weight', /^(normal|bold|400|700)$/],
  ['font-style', /^(normal|italic)$/],
  ['text-decoration-line', /^(none|underline|line-through| )+$/],
] as const
const BORDER_STYLES: Record<string, Word> = {
  none: word('border.styleNone'),
  solid: word('border.styleSolid'),
  dashed: word('border.styleDashed'),
  dotted: word('border.styleDotted'),
  double: word('border.styleDouble'),
}
/* eslint-disable words/no-restricted-syntax -- font names, the same in every language. */
const FONTS = [
  [word('font.default'), ''],
  [word('font.system'), 'system-ui, sans-serif'],
  [word('font.sansSerif'), 'sans-serif'],
  [word('font.serif'), 'serif'],
  [word('font.monospace'), 'ui-monospace, monospace'],
  ['Arial', 'Arial, sans-serif'],
  ['Verdana', 'Verdana, sans-serif'],
  ['Trebuchet MS', '"Trebuchet MS", sans-serif'],
  ['Georgia', 'Georgia, serif'],
  ['Cambria', 'Cambria, Georgia, serif'],
  ['Times New Roman', '"Times New Roman", serif'],
] as const
/* eslint-enable words/no-restricted-syntax -- the end of the font names. */
const UNITS = ['px', 'rem', 'em'] as const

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

/** Stands between two values where the form's language decides which applies. CSS text cannot hold it. */
const EITHER = String.fromCharCode(0)

function customText(value: string): string | Word {
  const [first = '', second] = value.split(EITHER)
  return second === undefined ? first : word('style.either', { first, second })
}

/** One answer for a side: both of them, when the form's language decides between two. */
function either({ start, end }: Ends): Applied | undefined {
  if (!start || !end) return start ?? end
  const [first, second] = [start, end].map(({ value, custom }) => value || custom)
  return first === second
    ? start
    : {
        value: '',
        custom: first + EITHER + second,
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
  const { say } = useWording()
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
  const readParts = (
    parts: readonly (keyof typeof PART_NAMES)[],
    suffix: string,
  ): { all: string; each: Fill } => {
    const names = parts.map((part) => `border-${part}-${suffix}`)
    if (new Set(names.map(show)).size === 1)
      return { all: read(names[0]!), each: customText(customOf(names[0]!)) }
    const named = new Map<string, string | Word>()
    for (const [at, name] of names.entries()) {
      const value = customText(show(name))
      const side = PART_NAMES[parts[at]!]
      if (css(name)?.logical) named.set(show(name), value)
      else if (value) named.set(name, word('border.sideValue', { side, value }))
    }
    return { all: '', each: { allOf: [...named.values()], plain: true } }
  }
  const thickness = readParts(SIDES, 'width')
  const appearance = readParts(SIDES, 'style')
  const borderColor = readParts(SIDES, 'color')
  const rounding = readParts(CORNERS, 'radius')
  const alignment = read('text-align')
  const otherAlignment = ALIGNMENTS.some((value) => value === alignment) ? '' : alignment
  const otherFormats = FORMATS.map(([name, known]) => (known.test(show(name)) ? '' : show(name)))
  const otherFormat = [...new Set(otherFormats)].filter(Boolean).join(', ')
  const write = (values: Record<string, string>): DraftResult => {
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
        reason: word(rawEditing ? 'css.unclosedInAdvanced' : 'css.unclosed'),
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
        <legend>
          <Say word={word('textAlign.label')} />
        </legend>
        <div className="fs-style-tools__buttons">
          {ALIGNMENTS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={alignment === value}
              onClick={() => write({ 'text-align': value })}
            >
              <Say word={word(`textAlign.${value}`)} />
            </button>
          ))}
        </div>
        {otherAlignment && (
          <CustomValue id={id + '-alignment-custom'} value={otherAlignment} replace="another" />
        )}
      </fieldset>
      <fieldset
        className="fs-style-tools__group"
        aria-describedby={otherFormat ? id + '-format-custom' : undefined}
      >
        <legend>
          <Say word={word('textFormat.label')} />
        </legend>
        <div className="fs-style-tools__buttons fs-style-tools__buttons--format">
          {(
            [
              [
                'textFormat.bold',
                'font-weight',
                '700',
                '400',
                read('font-weight') === 'bold' || Number(read('font-weight')) >= 600,
              ],
              [
                'textFormat.italic',
                'font-style',
                'italic',
                'normal',
                read('font-style') === 'italic',
              ],
              [
                'textFormat.underline',
                'text-decoration-line',
                'underline',
                'none',
                read('text-decoration-line').includes('underline'),
              ],
              [
                'textFormat.strikethrough',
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
              <Say word={word(label)} />
            </button>
          ))}
        </div>
        {otherFormat && <CustomValue id={id + '-format-custom'} value={otherFormat} />}
      </fieldset>
      <label className="fs-style-tools__field">
        <Say word={word('font.label')} />
        <select
          aria-label={say(word('font.label'))}
          value={show('font-family')}
          onChange={(e) => write({ 'font-family': e.target.value })}
        >
          {!FONTS.some(([, value]) => value === show('font-family')) && (
            <WordOption
              value={show('font-family')}
              word={word('font.custom', { font: show('font-family') })}
            />
          )}
          {FONTS.map(([label, value]) =>
            typeof label === 'string' ? (
              <option key={value} value={value}>
                {label}
              </option>
            ) : (
              <WordOption key={value} value={value} word={label} />
            ),
          )}
        </select>
      </label>
      <Length
        label={word('style.textSize')}
        value={show('font-size')}
        onChange={(value) => write({ 'font-size': value })}
        percent
      />
      <Color
        label={word('style.textColor')}
        value={read('color')}
        onChange={(value) => write({ color: value })}
      />
      <Length
        label={word('style.width')}
        value={show('width')}
        onChange={(value) => write({ width: value })}
        percent
      />
      <p className="fs-style-tools__hint">
        <Say word={word('style.alignmentHint')} />
      </p>
      <details className="fs-style-tools__section">
        <summary>
          <Say word={word('spacing.heading')} />
        </summary>
        {(['padding', 'margin'] as const).map((name) => (
          <fieldset key={name} className="fs-style-tools__group">
            <legend>
              <Say word={SPACING[name].label} />
            </legend>
            <div className="fs-style-tools__sides">
              {SIDES.map((side) => (
                <Length
                  key={side}
                  label={word(`spacing.${side}`)}
                  accessibleLabel={SPACING[name][side]}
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
        <summary>
          <Say word={word('style.backgroundAndBorder')} />
        </summary>
        <Color
          label={word('style.backgroundColor')}
          value={read('background-color')}
          custom={customText(customOf('background-color'))}
          onChange={(value) => write({ 'background-color': value })}
        />
        <Length
          label={word('border.thickness')}
          value={thickness.all}
          custom={thickness.each}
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
          <label htmlFor={id + '-appearance'}>
            <Say word={word('border.style')} />
          </label>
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
            <WordOption value="" word={word('style.default')} />
            {/* Disabled, because it names no style that all four sides could be given. */}
            {appearance.each ? (
              <WordOption value="custom" disabled word={word('style.custom')} />
            ) : null}
            {appearance.all && !Object.hasOwn(BORDER_STYLES, appearance.all) && (
              <WordOption
                value={appearance.all}
                word={word('style.other', { value: appearance.all })}
              />
            )}
            {Object.entries(BORDER_STYLES).map(([style, name]) => (
              <WordOption key={style} value={style} word={name} />
            ))}
          </select>
          {appearance.each ? (
            <CustomValue id={id + '-appearance-custom'} value={appearance.each} replace="another" />
          ) : null}
        </div>
        <Color
          label={word('border.color')}
          value={borderColor.all}
          custom={borderColor.each}
          onChange={(value) =>
            write(Object.fromEntries(SIDES.map((side) => [`border-${side}-color`, value])))
          }
        />
        <Length
          label={word('border.rounding')}
          value={rounding.all}
          custom={rounding.each}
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
  custom: given = '',
  onChange,
  negative,
  percent,
}: {
  label: Word
  accessibleLabel?: Word
  value: string
  /** What is set instead, when one size cannot say it. */
  custom?: Fill
  onChange: (value: string) => DraftResult
  negative?: boolean
  percent?: boolean
}): ReactNode {
  const { attrs, say } = useWording()
  const id = useId()
  const match = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|rem|em|%)?$/.exec(value)
  const unit = match?.[2] ?? 'px'
  const stored = match?.[1] ?? ''
  const [seen, setSeen] = useState(value)
  const [chosenUnit, setChosenUnit] = useState(unit)
  const custom = value && !match ? customText(value) : given
  if (seen !== value) {
    setSeen(value)
    setChosenUnit(unit)
  }
  return (
    <div className="fs-style-tools__field">
      <label htmlFor={id}>
        <Say word={label} />
      </label>
      <span className="fs-style-tools__length">
        <DraftInput
          id={id}
          type="number"
          {...attrs({
            'aria-label': accessibleLabel,
            placeholder: word(custom ? 'style.custom' : 'style.default'),
          })}
          min={negative ? undefined : 0}
          step="any"
          value={stored}
          hintId={custom ? id + '-custom' : undefined}
          keepRefused
          onCommit={(draft, { badInput }) => {
            const size = Number(draft)
            if (badInput || !Number.isFinite(size) || (!negative && size < 0))
              return { ok: false, reason: word('style.notSize') }
            return onChange(draft === '' ? '' : draft + chosenUnit)
          }}
        />
        <select
          aria-label={say(word('style.unit', { property: accessibleLabel }))}
          value={chosenUnit}
          onChange={(e) => {
            if (stored === '' || onChange(stored + e.target.value).ok) setChosenUnit(e.target.value)
          }}
        >
          {[...UNITS, ...(percent ? (['%'] as const) : [])].map((each) => (
            <option key={each} value={each}>
              {each}
            </option>
          ))}
        </select>
      </span>
      {custom ? <CustomValue id={id + '-custom'} value={custom} replace="size" /> : null}
    </div>
  )
}

function CustomValue({
  id,
  value,
  replace = 'value',
}: {
  id: string
  value: Fill
  /** What the author gives to replace it. `value` when these controls cannot. */
  replace?: 'value' | 'another' | 'size' | 'color'
}): ReactNode {
  const rawEditing = useContext(RawEditing)
  return (
    <span id={id} className="fs-style-tools__hint">
      <Say
        word={
          rawEditing
            ? word(`customStyle.${replace}Advanced`, { value })
            : word(`customStyle.${replace}`, { value })
        }
      />
    </span>
  )
}

function Color({
  label,
  value,
  custom,
  onChange,
}: {
  label: Word
  value: string
  /** What is set instead, when one colour cannot say it. */
  custom?: Fill
  onChange: (value: string) => DraftResult
}): ReactNode {
  const id = useId()
  return (
    <div className="fs-style-tools__field">
      <label htmlFor={id}>
        <Say word={label} />
      </label>
      <ColorInput
        id={id}
        hintId={custom ? id + '-custom' : undefined}
        label={label}
        value={value}
        placeholder={word(custom ? 'style.custom' : 'style.default')}
        colourOnly
        onChange={onChange}
      />
      {custom ? <CustomValue id={id + '-custom'} value={custom} replace="color" /> : null}
    </div>
  )
}

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function ColorInput({
  id,
  hintId,
  label,
  value,
  placeholder = word('style.default'),
  colourOnly,
  onChange,
}: {
  id: string
  hintId?: string | undefined
  /** Names the swatch, since the visible label belongs to the text box. */
  label: string | Word
  value: string
  placeholder?: Word
  /**
   * Refuses what `color` cannot hold. A kit property may take more: a Box background holds a
   * gradient, so the property panel leaves this off.
   */
  colourOnly?: boolean
  onChange: (value: string) => DraftResult
}): ReactNode {
  const { attrs, language, say } = useWording()
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  const [refusal, setRefusal] = useState<Message>('')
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
  const error = valid ? refusal : word('style.notColor')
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
          {...(draft === '' ? attrs({ placeholder }) : {})}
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
          {...attrs({
            'aria-label': word('style.chooseColor', {
              property: isEnglish(language) ? say(label).toLowerCase() : label,
            }),
          })}
          value={swatch}
          onChange={(e) => offer(e.target.value)}
        />
      </div>
      {error && (
        <span id={id + '-error'} className="fs-prop-row__error" role="alert">
          <Say word={error} />
        </span>
      )}
    </>
  )
}
