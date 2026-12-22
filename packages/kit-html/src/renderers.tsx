import { Children, createContext, createElement, useContext, useId } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { REPEATER_TEXT, SEVERITY_TEXT, STEP_TEXT, htmlKit } from './definitions.js'
import {
  isRecord,
  isRequired,
  itemLimits,
  jsonToString,
  optionEntry,
  optionValue,
  optionsWithItems,
  selectedOption,
  safeHref,
  safeImageSource,
  backgroundImageStyle,
  safeStyleValue,
} from '@willowforms/core'
import type { JsonValue } from '@willowforms/core'
import {
  autofillProps,
  bool,
  changed,
  fillText,
  headingLevel,
  inputType,
  num,
  numberAnswer,
  numberInputValue,
  requiredProps,
  str,
  useRowFocus,
} from '@willowforms/renderer'
import type { NodeRenderer, NodeRendererProps, RendererKit } from '@willowforms/renderer'

const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback

function Screen({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  return (
    <div
      {...nodeProps}
      className="fsh-screen"
      style={{
        ...backgroundImageStyle(props),
        maxWidth: num(props['maxWidth'], 640),
        gap: num(props['gap'], 16),
      }}
    >
      {children}
    </div>
  )
}

function Stack({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  const direction = props['direction'] === 'row' ? 'row' : 'column'
  return (
    <div
      {...nodeProps}
      className="fsh-stack"
      style={{
        ...backgroundImageStyle(props),
        flexDirection: direction,
        gap: num(props['gap'], 16),
      }}
    >
      {children}
    </div>
  )
}

// `children` is already expanded: one entry per row up to the renderer's `MAX_ROWS`, or one
// placeholder row for an empty list on the canvas.
function Repeater({
  node,
  required = isRequired(node),
  itemLimits: limits = itemLimits(node),
  props,
  nodeProps,
  value,
  onChange,
  children,
  error,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const messageId = id + '-message'
  const rows = Array.isArray(value) ? value : []
  const renderedRows = Children.toArray(children)
  const { list, addButton, removing } = useRowFocus(rows.length)
  const title = str(props['label'])
  const label = str(props['label'], node.dataKey ?? node.key)
  const column = { flexDirection: 'column', gap: num(props['gap'], 16) } as const
  return (
    <div {...nodeProps} className="fsh-stack" style={{ ...backgroundImageStyle(props), ...column }}>
      <div
        ref={list}
        role="group"
        className="fsh-stack"
        style={column}
        {...(title ? { 'aria-labelledby': id + '-label' } : { 'aria-label': label })}
        aria-describedby={messageId}
      >
        {title && (
          <div id={id + '-label'} className="fsh-field__label">
            <LabelText text={title} required={required} />
          </div>
        )}
        {renderedRows.map((row, index) => (
          <div
            className="fsh-repeater__row"
            key={index}
            {...(index < rows.length && {
              role: 'group',
              'aria-label': fillText(str(props['rowName'], REPEATER_TEXT.rowName), {
                label,
                number: String(index + 1),
              }),
            })}
          >
            {row}
            {index < rows.length && (
              <button
                type="button"
                className="fsh-button fsh-button--plain fsh-repeater__remove"
                disabled={rows.length <= limits.min}
                aria-label={fillText(str(props['removeName'], REPEATER_TEXT.removeName), {
                  label,
                  number: String(index + 1),
                })}
                onClick={(event) => {
                  removing(event.currentTarget)
                  onChange(rows.filter((_, other) => other !== index))
                }}
              >
                {str(props['removeText'], REPEATER_TEXT.removeText)}
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        ref={addButton}
        type="button"
        className="fsh-button fsh-button--outline fsh-repeater__add"
        disabled={rows.length >= limits.max}
        onClick={() => onChange([...rows, {}])}
      >
        {fillText(str(props['addText'], REPEATER_TEXT.addText), { label })}
      </button>
      <p
        id={messageId}
        className={'fsh-field__message' + (error ? ' is-error' : '')}
        {...(error ? { role: 'alert' } : {})}
      >
        {error ?? str(props['helperText'])}
      </p>
    </div>
  )
}

function Step({ props, nodeProps, children, navigation }: NodeRendererProps): ReactNode {
  const positionId = useId()
  return (
    <div
      {...nodeProps}
      {...(navigation ? { role: 'group', 'aria-labelledby': positionId } : {})}
      className="fsh-stack"
      style={{
        ...backgroundImageStyle(props),
        flexDirection: 'column',
        gap: num(props['gap'], 16),
      }}
    >
      {children}
      {navigation && (
        <div className="fsh-step__navigation">
          <button
            type="button"
            className="fsh-button fsh-button--plain"
            disabled={!navigation.back}
            onClick={navigation.back}
          >
            {str(props['backText'], STEP_TEXT.backText)}
          </button>
          <span id={positionId} aria-live="polite">
            {fillText(str(props['positionText'], STEP_TEXT.positionText), {
              number: String(navigation.position),
            })}
          </span>
          <button
            type="button"
            className="fsh-button fsh-button--outline"
            disabled={!navigation.next}
            onClick={navigation.next}
          >
            {str(props['nextText'], STEP_TEXT.nextText)}
          </button>
        </div>
      )}
    </div>
  )
}

function Heading({ props, nodeProps }: NodeRendererProps): ReactNode {
  return createElement(
    headingLevel(props['level']),
    { ...nodeProps, className: 'fsh-heading' },
    str(props['text']),
  )
}

/** The asterisk is for the eye: `requiredProps` tells assistive technology. */
function LabelText({ text, required }: { text: string; required: boolean }): ReactNode {
  return (
    <>
      {text}
      {required && (
        <span className="fsh-field__required" aria-hidden="true">
          *
        </span>
      )}
    </>
  )
}

function Field({
  id,
  label,
  required,
  helper,
  error,
  nodeProps,
  children,
  inline = false,
  inputWidth = 80,
}: {
  id: string
  label: string
  required: boolean
  helper: string
  error: string | undefined
  nodeProps: NodeRendererProps['nodeProps']
  children: ReactNode
  inline?: boolean
  inputWidth?: number
}): ReactNode {
  const messageId = id + '-message'

  return (
    <div
      {...nodeProps}
      className={
        'fsh-field' + (inline ? ' fsh-field--label-inline' : '') + (error ? ' is-invalid' : '')
      }
      style={
        inline
          ? {
              gridTemplateColumns: `minmax(0, 1fr) minmax(0, ${String(Math.max(40, inputWidth))}px)`,
            }
          : undefined
      }
    >
      <label className="fsh-field__label" htmlFor={id}>
        <LabelText text={label} required={required} />
      </label>
      {children}
      <p
        id={messageId}
        className={'fsh-field__message' + (error ? ' is-error' : '')}
        {...(error ? { role: 'alert' } : {})}
      >
        {error ?? helper}
      </p>
    </div>
  )
}

function TextFieldNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const shared = {
    id,
    className: 'fsh-input',
    placeholder: str(props['placeholder']),
    ...autofillProps(props['autocomplete']),
    disabled: bool(props['disabled']),
    value: jsonToString(value),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': id + '-message',
    ...requiredProps(required),
    onBlur: () => events?.onBlur?.(),
    onFocus: () => events?.onFocus?.(),
  }

  return (
    <Field
      id={id}
      label={str(props['label'])}
      required={required}
      helper={str(props['helperText'])}
      error={error}
      nodeProps={nodeProps}
    >
      {bool(props['multiline']) ? (
        <textarea
          {...shared}
          rows={4}
          onChange={(e) => changed(onChange, events, e.target.value)}
        />
      ) : (
        <input
          {...shared}
          type="text"
          onChange={(e) => changed(onChange, events, e.target.value)}
        />
      )}
    </Field>
  )
}

function NumberFieldNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  return (
    <Field
      id={id}
      label={str(props['label'])}
      required={required}
      helper={str(props['helperText'])}
      error={error}
      nodeProps={nodeProps}
      inline={bool(props['inlineLabel'])}
      inputWidth={num(props['inputWidth'], 80)}
    >
      <input
        id={id}
        className="fsh-input"
        type={inputType('number', value)}
        // The browser's default of 1 calls every decimal invalid.
        step="any"
        disabled={bool(props['disabled'])}
        value={numberInputValue(value)}
        aria-invalid={error ? true : undefined}
        {...requiredProps(required)}
        aria-describedby={id + '-message'}
        onBlur={() => events?.onBlur?.()}
        onChange={(e) => changed(onChange, events, numberAnswer(e.target.value))}
      />
    </Field>
  )
}

function CheckboxNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const messageId = id + '-message'
  return (
    <div {...nodeProps} className={'fsh-field fsh-field--inline' + (error ? ' is-invalid' : '')}>
      <input
        id={id}
        className="fsh-checkbox"
        type="checkbox"
        disabled={bool(props['disabled'])}
        checked={value === true}
        aria-invalid={error ? true : undefined}
        {...requiredProps(required)}
        aria-describedby={messageId}
        onChange={(e) => changed(onChange, events, e.target.checked)}
      />
      <label className="fsh-field__label" htmlFor={id}>
        <LabelText text={str(props['label'])} required={required} />
      </label>
      <p
        id={messageId}
        className={'fsh-field__message' + (error ? ' is-error' : '')}
        {...(error ? { role: 'alert' } : {})}
      >
        {error ?? str(props['helperText'])}
      </p>
    </div>
  )
}

function SelectNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const raw = props['options']
  const options = Array.isArray(raw) ? raw : []

  return (
    <Field
      id={id}
      label={str(props['label'])}
      required={required}
      helper={str(props['helperText'])}
      error={error}
      nodeProps={nodeProps}
      inline={bool(props['inlineLabel'])}
      inputWidth={num(props['inputWidth'], 120)}
    >
      <select
        id={id}
        className="fsh-input"
        {...autofillProps(props['autocomplete'])}
        disabled={bool(props['disabled'])}
        value={selectedOption(options, value)}
        aria-invalid={error ? true : undefined}
        {...requiredProps(required)}
        aria-describedby={id + '-message'}
        onChange={(e) => changed(onChange, events, optionValue(options, e.target.value))}
      >
        <option value="">{str(props['placeholder'], 'Choose…')}</option>
        {options.map((option, i) => {
          const { value: v, label } = optionEntry(option, i, options)
          return (
            <option key={String(i) + ':' + v} value={v}>
              {label}
            </option>
          )
        })}
      </select>
    </Field>
  )
}

function ButtonNode({ props, nodeProps, events }: NodeRendererProps): ReactNode {
  const variant = str(props['variant'], 'solid')
  const safe =
    variant === 'outline' || variant === 'outlined'
      ? 'outline'
      : variant === 'plain' || variant === 'text'
        ? 'plain'
        : 'solid'
  return (
    <button
      {...nodeProps}
      type="button"
      className={'fsh-button fsh-button--' + safe}
      disabled={bool(props['disabled'])}
      onClick={() => events?.onClick?.()}
    >
      {str(props['text'], 'Button')}
    </button>
  )
}

function Grid({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  const fill = bool(props['fillWidth'])
  const columns = fill
    ? Math.max(1, Math.floor(num(props['columns'], 2)))
    : num(props['columns'], 2)
  const minWidth = fill
    ? Math.max(1, num(props['minColumnWidth'], 200))
    : num(props['minColumnWidth'], 200)
  const gap = fill ? Math.max(0, num(props['gap'], 16)) : num(props['gap'], 16)
  const track = fill
    ? `max(${minWidth}px, calc((100% - ${(columns - 1) * gap}px) / ${columns}))`
    : `${minWidth}px`
  return (
    <div
      {...nodeProps}
      className={'fsh-grid' + (fill ? ' fsh-grid--fill' : '')}
      style={{
        ...backgroundImageStyle(props),
        gridTemplateColumns: `repeat(auto-fit, minmax(min(${track}, 100%), 1fr))`,
        gap,
        width: fill ? '100%' : undefined,
        maxWidth: !fill && columns > 0 ? columns * (minWidth + gap) : undefined,
      }}
    >
      {children}
    </div>
  )
}

function boxBackground(props: NodeRendererProps['props']): CSSProperties {
  const background = safeStyleValue(str(props['background']))
  const image = backgroundImageStyle(props)
  if (!background) return image
  if (!('backgroundImage' in image)) return { background }
  if (/gradient\(|^none$/i.test(background)) return image
  return { backgroundColor: background, ...image }
}

function Box({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  return (
    <div
      {...nodeProps}
      className="fsh-box"
      style={{
        padding: num(props['padding'], 16),
        borderRadius: num(props['radius'], 0),
        ...boxBackground(props),
      }}
    >
      {children}
    </div>
  )
}

function Card({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  const title = str(props['title'])
  const subtitle = str(props['subtitle'])
  const variant = props['variant'] === 'elevated' ? 'elevated' : 'outlined'
  return (
    <section
      {...nodeProps}
      style={backgroundImageStyle(props)}
      className={'fsh-card fsh-card--' + variant}
    >
      {(title || subtitle) && (
        <header className="fsh-card__header">
          {title && <h3 className="fsh-card__title">{title}</h3>}
          {subtitle && <p className="fsh-card__subtitle">{subtitle}</p>}
        </header>
      )}
      {children}
    </section>
  )
}

const TEXT_VARIANTS = ['body', 'small', 'caption'] as const

function Text({ props, nodeProps }: NodeRendererProps): ReactNode {
  const variant = oneOf(props['variant'], TEXT_VARIANTS, 'body')
  const raw = props['align']
  const align = raw === 'center' || raw === 'end' ? raw : 'start'
  return (
    <p {...nodeProps} className={'fsh-text fsh-text--' + variant} style={{ textAlign: align }}>
      {str(props['text'])}
    </p>
  )
}

function Divider({ props, nodeProps }: NodeRendererProps): ReactNode {
  const vertical = props['orientation'] === 'vertical'
  return (
    <hr
      {...nodeProps}
      className={'fsh-divider' + (vertical ? ' fsh-divider--vertical' : '')}
      {...(vertical ? { 'aria-orientation': 'vertical' as const } : {})}
    />
  )
}

function Image({ props, nodeProps }: NodeRendererProps): ReactNode {
  const width = num(props['width'], 0)
  const rawFit = props['fit']
  const fit = rawFit === 'contain' || rawFit === 'fill' ? rawFit : 'cover'
  return (
    <img
      {...nodeProps}
      className="fsh-image"
      src={safeImageSource(props['src'])}
      alt={str(props['alt'])}
      style={{
        objectFit: fit,
        width: width > 0 ? width : '100%',
        height: num(props['height'], 0) > 0 ? num(props['height'], 0) : 'auto',
        maxWidth: '100%',
        minHeight: safeImageSource(props['src']) ? undefined : 80,
      }}
    />
  )
}

function TextAreaNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  return (
    <Field
      id={id}
      label={str(props['label'])}
      required={required}
      helper={str(props['helperText'])}
      error={error}
      nodeProps={nodeProps}
    >
      <textarea
        id={id}
        className="fsh-input"
        rows={num(props['rows'], 4)}
        placeholder={str(props['placeholder'])}
        {...autofillProps(props['autocomplete'])}
        disabled={bool(props['disabled'])}
        value={jsonToString(value)}
        aria-invalid={error ? true : undefined}
        {...requiredProps(required)}
        aria-describedby={id + '-message'}
        onBlur={() => events?.onBlur?.()}
        onFocus={() => events?.onFocus?.()}
        onChange={(e) => changed(onChange, events, e.target.value)}
      />
    </Field>
  )
}

function ButtonGroupNode({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  const vertical = props['orientation'] === 'vertical'
  // `group`, not `toolbar`: toolbar promises arrow-key navigation this does
  // not provide.
  return (
    <div
      {...nodeProps}
      role="group"
      className={'fsh-button-group' + (vertical ? ' fsh-button-group--vertical' : '')}
    >
      {children}
    </div>
  )
}

function SwitchNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const messageId = id + '-message'
  return (
    <div {...nodeProps} className="fsh-field">
      <label className="fsh-switch" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          role="switch"
          className="fsh-switch__input"
          checked={bool(value)}
          disabled={bool(props['disabled'])}
          aria-invalid={error ? true : undefined}
          {...requiredProps(required)}
          aria-describedby={messageId}
          onChange={(e) => changed(onChange, events, e.target.checked)}
        />
        <span className="fsh-switch__track" aria-hidden="true" />
        <span>
          <LabelText text={str(props['label'])} required={required} />
        </span>
      </label>
      <p
        id={messageId}
        className={'fsh-field__message' + (error ? ' is-error' : '')}
        {...(error ? { role: 'alert' } : {})}
      >
        {error ?? str(props['helperText'])}
      </p>
    </div>
  )
}

interface RadioContext {
  name: string
  selected: string
  options: readonly JsonValue[]
  onSelect: (value: JsonValue) => void
}

const RadioGroupContext = createContext<RadioContext | undefined>(undefined)

function RadioGroupNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
  children,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const messageId = id + '-message'
  const raw = props['options']
  const options = Array.isArray(raw) ? raw : []
  const listed = optionsWithItems(node, options)
  const selected = selectedOption(listed, value)

  return (
    <fieldset
      {...nodeProps}
      role="radiogroup"
      className="fsh-field"
      disabled={bool(props['disabled'])}
      aria-invalid={error ? true : undefined}
      {...requiredProps(required)}
      aria-describedby={messageId}
    >
      <legend className="fsh-field__label">
        <LabelText text={str(props['label'])} required={required} />
      </legend>
      <RadioGroupContext.Provider
        value={{
          name: id,
          selected,
          options: listed,
          onSelect: (next) => changed(onChange, events, next),
        }}
      >
        <div
          className={
            'fsh-radios fsh-radios--' +
            oneOf(props['direction'], ['row', 'column'] as const, 'column')
          }
        >
          {options.map((option, i) => {
            const { value: v, label } = optionEntry(option, i, listed)
            return (
              <label key={String(i) + ':' + v} className="fsh-radio">
                <input
                  type="radio"
                  name={id}
                  value={v}
                  // Never checked for `''`: an unanswered group's value is
                  // `''` too.
                  checked={v !== '' && selected === v}
                  onChange={() => changed(onChange, events, optionValue(listed, v))}
                />
                <span>{label}</span>
              </label>
            )
          })}
          {children}
        </div>
      </RadioGroupContext.Provider>
      <p
        id={messageId}
        className={'fsh-field__message' + (error ? ' is-error' : '')}
        {...(error ? { role: 'alert' } : {})}
      >
        {error ?? str(props['helperText'])}
      </p>
    </fieldset>
  )
}

function RadioItemNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const group = useContext(RadioGroupContext)
  const value = str(props['value'])

  return (
    <label {...nodeProps} className="fsh-radio">
      <input
        type="radio"
        name={group?.name}
        value={value}
        // Never checked for `''`: an unanswered group's value is `''` too.
        checked={group ? value !== '' && group.selected === value : false}
        disabled={!group || bool(props['disabled'])}
        // Through `optionValue`, like the group's own options, so both submit
        // the same answer type.
        onChange={() => group?.onSelect(optionValue(group.options, value))}
      />
      <span>{str(props['label'])}</span>
    </label>
  )
}

function DatePickerNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  return (
    <Field
      id={id}
      label={str(props['label'])}
      required={required}
      helper={str(props['helperText'])}
      error={error}
      nodeProps={nodeProps}
    >
      <input
        id={id}
        type={inputType('date', value)}
        {...autofillProps(props['autocomplete'])}
        className="fsh-input"
        min={str(props['min']) || undefined}
        max={str(props['max']) || undefined}
        disabled={bool(props['disabled'])}
        value={jsonToString(value)}
        aria-invalid={error ? true : undefined}
        {...requiredProps(required)}
        aria-describedby={id + '-message'}
        onBlur={() => events?.onBlur?.()}
        onChange={(e) => changed(onChange, events, e.target.value || null)}
      />
    </Field>
  )
}

const SEVERITIES = ['info', 'success', 'warning', 'error'] as const

// A shape per severity, so a reader who cannot tell the stripe colours apart can (WCAG 1.4.1).
const SEVERITY_GLYPHS: Record<(typeof SEVERITIES)[number], ReactNode> = {
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  success: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 2.5 2.5 5.5-5.5" />
    </>
  ),
  warning: <path d="M12 3.5 2.5 20h19zM12 10v4.5M12 17v.5" />,
  error: <path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3zM9 9l6 6M15 9l-6 6" />,
}

function AlertNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const severity = oneOf(props['severity'], SEVERITIES, 'info')
  const title = str(props['title'])
  // Only an error is `role="alert"`: an authored alert is on screen from first
  // paint, and announcing them all would read every notice before the form.
  return (
    <div
      {...nodeProps}
      className={'fsh-alert fsh-alert--' + severity}
      {...(severity === 'error' ? { role: 'alert' as const } : { role: 'note' as const })}
    >
      <svg className="fsh-alert__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {SEVERITY_GLYPHS[severity]}
      </svg>
      <div className="fsh-alert__body">
        <span className="fsh-alert__severity">
          {str(props['severityText'], SEVERITY_TEXT[severity])}
        </span>
        {title && <strong className="fsh-alert__title">{title}</strong>}
        <span>{str(props['text'])}</span>
      </div>
    </div>
  )
}

function ProgressNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const circular = props['variant'] === 'circular'
  const raw = props['value']
  const determinate = typeof raw === 'number' && Number.isFinite(raw)
  const value = determinate ? Math.min(100, Math.max(0, raw)) : 0

  return (
    <div
      {...nodeProps}
      role="progressbar"
      aria-label={str(props['label'], 'Progress')}
      // Omitted entirely when indeterminate, which is how the platform says
      // "running, length unknown" rather than "zero percent done".
      {...(determinate ? { 'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': 100 } : {})}
      className={'fsh-progress' + (circular ? ' fsh-progress--circular' : '')}
    >
      <span
        className={'fsh-progress__fill' + (determinate ? '' : ' fsh-progress__fill--sweeping')}
        style={determinate ? { inlineSize: value + '%' } : undefined}
      />
    </div>
  )
}

function LinkNode({ props, nodeProps, events }: NodeRendererProps): ReactNode {
  const href = safeHref(props['href'])
  const blank = props['target'] === 'blank'
  if (!href) {
    return (
      <span {...nodeProps} className="fsh-link is-inert">
        {str(props['text'], 'Link')}
      </span>
    )
  }
  return (
    <a
      {...nodeProps}
      className="fsh-link"
      href={href}
      {...(blank ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onClick={() => events?.onClick?.()}
    >
      {str(props['text'], 'Link')}
    </a>
  )
}

function BreadcrumbsNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const raw = props['items']
  const items = Array.isArray(raw) ? raw : []
  const last = items.length - 1

  return (
    <nav {...nodeProps} aria-label={str(props['label'], 'Breadcrumb')}>
      <ol className="fsh-breadcrumbs">
        {items.map((item, i) => {
          const entry = isRecord(item) ? item : undefined
          const text = typeof entry?.['label'] === 'string' ? entry['label'] : String(i + 1)
          const href = safeHref(entry?.['href'])
          return (
            <li key={text + ':' + String(i)}>
              {i === last || !href ? (
                <span {...(i === last ? { 'aria-current': 'page' as const } : {})}>{text}</span>
              ) : (
                <a className="fsh-link" href={href}>
                  {text}
                </a>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

const renderers: Record<string, NodeRenderer> = {
  Screen,
  Stack,
  Step,
  Repeater,
  Heading,
  TextField: TextFieldNode,
  NumberField: NumberFieldNode,
  Checkbox: CheckboxNode,
  Select: SelectNode,
  Button: ButtonNode,
  Grid,
  Box,
  Card,
  Text,
  Divider,
  Image,
  TextArea: TextAreaNode,
  ButtonGroup: ButtonGroupNode,
  Switch: SwitchNode,
  RadioGroup: RadioGroupNode,
  RadioItem: RadioItemNode,
  DatePicker: DatePickerNode,
  Alert: AlertNode,
  Progress: ProgressNode,
  Link: LinkNode,
  Breadcrumbs: BreadcrumbsNode,
}

export const htmlRendererKit: RendererKit = {
  id: 'html',
  renderers: Object.fromEntries(
    htmlKit.components.map(({ type, defaultProps }) => {
      const Renderer = renderers[type]!
      return [
        type,
        function WithDefaults(input: NodeRendererProps): ReactNode {
          const props = { ...defaultProps, ...input.props }
          if (
            input.density === 'compact' &&
            input.props['gap'] === undefined &&
            defaultProps['gap'] !== undefined
          )
            props['gap'] = 12
          return <Renderer {...input} props={props} />
        },
      ]
    }),
  ),
}
