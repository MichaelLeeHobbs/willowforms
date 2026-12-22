import {
  Component,
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ComponentType, ErrorInfo, ReactElement, ReactNode } from 'react'
import {
  isRecord,
  MAX_ROWS,
  applyChange,
  contextValues,
  dataKeyOf,
  evaluateCondition,
  findLanguage,
  isRequired,
  itemLimits,
  isVisible,
  keyProblem,
  languageTag,
  languagesOf,
  same,
  valueOf,
  walk,
} from '@willowforms/core'
import {
  NO_ROWS,
  addressOf,
  childNodesOf,
  encodeRow,
  expressionData,
  isRowScope,
  pushRow,
  rowContext,
  readPath,
  runActions,
  rowsOf,
  styleSheetFor,
  unreadableTag,
} from '@willowforms/core/internal'
import type {
  ActionEvaluator,
  ComponentNode,
  EvalOptions,
  RowContext,
  RowPath,
  Evaluator,
  FormContext,
  FormData,
  FormDocument,
  Device,
  Effect,
  EventName,
  JsonValue,
  Language,
  PropValue,
} from '@willowforms/core'

import { sha256Hex } from './digest.js'
import { errorAt } from './errors.js'
import type { ShownErrors } from './errors.js'
import { focusContainer } from './focus-container.js'
import { focusIsLost } from './focus-lost.js'
import type { FocusRoot } from './focus-lost.js'

export {
  autofillProps,
  bool,
  changed,
  fillText,
  inputType,
  num,
  numberAnswer,
  numberInputValue,
  requiredProps,
  str,
} from './kit-props.js'
export type { ShownErrors } from './errors.js'
export { focusFirstError } from './focus-error.js'
export { headingLevel } from './heading-level.js'
export type { HeadingLevel } from './heading-level.js'
export { useRowFocus } from './row-focus.js'
export type { RowFocus } from './row-focus.js'

export type FormDensity = 'comfortable' | 'compact'

export interface NodeRendererProps {
  /** `undefined` preserves the kit's host defaults. */
  density?: FormDensity | undefined
  node: ComponentNode
  /** Bindings already resolved. */
  props: Record<string, JsonValue>
  /**
   * Spread onto the outermost DOM element: a component that drops these cannot be selected on
   * the canvas.
   */
  nodeProps: NodeAttributes
  value: JsonValue | undefined
  error: string | undefined
  /** Evaluated against the current form, context, and row. */
  required?: boolean | undefined
  itemLimits?: { min: number; max: number } | undefined
  onChange: (value: JsonValue) => void
  events?: NodeEventHandlers | undefined
  navigation?: NodeNavigation | undefined
  children?: ReactNode
}

export type NodeEventHandlers = Partial<Record<EventName, (value?: JsonValue) => void>>

export interface NodeNavigation {
  /** One-based, among the steps reachable with the current answers. */
  position: number
  back?: (() => void) | undefined
  next?: (() => void) | undefined
}

export interface NodeAttributes {
  'data-fs-density'?: FormDensity
  'data-fs-key': string
  'data-fs-type': string
  /**
   * Set when this node's `renderWhen`, or an enclosing component's, says hide it but the host
   * asked to see it anyway. Absent otherwise, so `[data-fs-hidden]` selects exactly the nodes a
   * person filling in the form would not be shown.
   */
  'data-fs-hidden'?: 'true'
  /**
   * A key is unique only within its document: without this, one form's stylesheet styles
   * another's nodes. Per rendered form, not per document, because the same document can be
   * rendered twice. Two forms in separate React roots share one only when their stylesheets
   * are the same, so it does not identify a form.
   */
  'data-fs-scope': string
  /**
   * Separate from `data-fs-key`: per-component CSS has to reach every row, while a click
   * has to land on one.
   */
  'data-fs-row'?: string
  /**
   * On the root only, from the language the form is shown in, so a right-to-left form lays
   * out right to left whatever the page's direction. Absent for a language the document
   * does not list.
   */
  dir?: Language['bidi']
  lang?: string
}

export type NodeRenderer = ComponentType<NodeRendererProps>

/**
 * Keep `renderers` one object across renders: a new one retries every failed component, and
 * if `onError` sets state that retry repeats without end.
 */
export interface RendererKit {
  id: string
  renderers: Record<string, NodeRenderer>
  fallback?: NodeRenderer | undefined
}

interface RenderContext {
  scope: string
  root: ComponentNode
  lang: string | undefined
  dir: Language['bidi'] | undefined
  revealHidden: boolean
  kit: RendererKit
  data: FormData
  errors: ShownErrors
  translations: Record<string, string>
  options: EvalOptions
  navigation: ReadonlyMap<string, NodeNavigation>
  dispatch: (node: ComponentNode, event: EventName, address: string, value?: JsonValue) => void
  onChange: (address: string, value: JsonValue) => void
  onError: ((error: Error, key: string) => void) | undefined
}

const Ctx = createContext<RenderContext | null>(null)
const DensityCtx = createContext<FormDensity | undefined>(undefined)
const HiddenCtx = createContext(false)

// Constants, not literals, so the memos that read them hold across renders.
const NO_ERRORS: ShownErrors = Object.freeze({})
const NO_TRANSLATIONS: Record<string, string> = Object.freeze({})
const NO_NAVIGATION: ReadonlyMap<string, NodeNavigation> = new Map()
const NO_DATA: FormData = Object.freeze({})
const NOTICE_LANGUAGE = { lang: 'en', dir: 'ltr' } as const

/**
 * Unknown kinds count as reading `data`: the other guess resolves a prop against an empty
 * form.
 */
function readsData(node: ComponentNode): boolean {
  const props: unknown = node.props
  if (!props || typeof props !== 'object') return false

  return Object.values(props as Record<string, unknown>).some((value) => {
    if (!isRecord(value)) return false
    const kind: unknown = value['kind']
    return kind !== 'static' && kind !== 'i18n'
  })
}

function signatureOf(node: ComponentNode): string {
  try {
    return JSON.stringify(node) ?? ''
  } catch {
    return ''
  }
}

function useRenderContext(): RenderContext {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('WillowForms renderer components must be used inside <FormRenderer>.')
  return ctx
}

function resolveProp(
  value: PropValue,
  translations: Record<string, string>,
  data: FormData,
  options: EvalOptions = {},
): JsonValue {
  if (!isRecord(value)) return null

  switch (value.kind) {
    case 'static':
      return value.value
    case 'i18n':
      return Object.hasOwn(translations, value.key)
        ? (translations[value.key] ?? value.key)
        : value.key
    case 'condition':
      return evaluateCondition(value.condition, data, options.context, options.row)
    case 'computed':
      if (!options.evaluate) return null

      try {
        const scoped = expressionData(data, options.row)
        return options.evaluate(value.expression, scoped, options.context)
      } catch {
        return null
      }

    default:
      return unreadableTag(value, null)
  }
}

/**
 * An entry whose `labelKey` has no text keeps its own `label`, unlike a property: see
 * docs/spec/07-bindings.md, "Labels inside a list".
 */
function translateLabels(value: JsonValue, translations: Record<string, string>): JsonValue {
  if (!Array.isArray(value)) return value

  let translated = false
  const entries = value.map((entry) => {
    if (!isRecord(entry)) return entry
    const key = Object.hasOwn(entry, 'labelKey') ? entry['labelKey'] : undefined
    if (typeof key !== 'string' || !Object.hasOwn(translations, key)) return entry
    const text = translations[key]
    if (text === undefined) return entry
    translated = true
    return { ...entry, label: text }
  })
  return translated ? entries : value
}

function resolveProps(
  node: ComponentNode,
  translations: Record<string, string>,
  data: FormData,
  options: EvalOptions,
): Record<string, JsonValue> {
  const out: Record<string, JsonValue> = {}

  const props = isRecord(node.props) ? node.props : {}

  for (const [name, value] of Object.entries(props)) {
    out[name] = translateLabels(resolveProp(value, translations, data, options), translations)
  }
  return out
}

/**
 * Shows the node's error and its children: `validateForm` still validates both, so a required
 * question here can block the submit. The children stay outside the alert, or every change in them
 * would be read out.
 */
function MissingType({ node, nodeProps, error, children }: NodeRendererProps): ReactNode {
  return (
    <div {...nodeProps}>
      <div
        {...NOTICE_LANGUAGE}
        role="alert"
        style={{ padding: 8, border: '1px dashed currentColor', opacity: 0.7 }}
      >
        No renderer for component type <code>{node.type}</code> (key <code>{node.key}</code>).
        {error ? <div>{error}</div> : null}
      </div>
      {children}
    </div>
  )
}

const RowCtx = createContext<RowContext | undefined>(undefined)

interface NodeBoundaryProps {
  node: ComponentNode
  runtime: RenderContext
  scope: string

  row: string | undefined
  hidden: boolean
  density: FormDensity | undefined
  onError: ((error: Error, key: string) => void) | undefined
  children: ReactNode
}

/**
 * Compared by content, except the kit's renderers and `evaluate`, which run while drawing and
 * count by identity. Event-only callbacks are left out. See docs/spec/12-api.md,
 * "Rendering a form".
 */
interface DrawInputs {
  signature: string
  renderers: RendererKit['renderers']
  fallback: NodeRenderer | undefined
  data: FormData
  errors: ShownErrors
  translations: Record<string, string>
  context: FormContext | undefined
  evaluate: Evaluator | undefined
  navigation: NodeNavigation | undefined
  revealHidden: boolean
  density: FormDensity | undefined
}

function drawInputsOf(props: NodeBoundaryProps): DrawInputs {
  const { node, runtime } = props
  return {
    signature: signatureOf(node),
    renderers: runtime.kit.renderers,
    fallback: runtime.kit.fallback,
    data: runtime.data,
    errors: runtime.errors,
    translations: runtime.translations,
    context: runtime.options.context,
    evaluate: runtime.options.evaluate,
    navigation: runtime.navigation.get(node.key),
    revealHidden: runtime.revealHidden,
    density: props.density,
  }
}

// Only a computed binding calls `evaluate`. A substring match can only overcount, which
// costs a retry, never a missed one.
function callsEvaluate(signature: string): boolean {
  return signature === '' || signature.includes('"computed"')
}

function sameNavigation(a: NodeNavigation | undefined, b: NodeNavigation | undefined): boolean {
  if (!a || !b) return a === b
  return a.position === b.position && !a.back === !b.back && !a.next === !b.next
}

function sameDrawInputs(a: DrawInputs, b: DrawInputs): boolean {
  return (
    a.signature === b.signature &&
    a.renderers === b.renderers &&
    a.fallback === b.fallback &&
    (a.evaluate === b.evaluate || !callsEvaluate(a.signature)) &&
    a.revealHidden === b.revealHidden &&
    a.density === b.density &&
    sameNavigation(a.navigation, b.navigation) &&
    same(a.data, b.data) &&
    same(a.errors, b.errors) &&
    same(a.translations, b.translations) &&
    same(a.context, b.context)
  )
}

type BoundaryState = {
  failed: boolean
  inputs: DrawInputs | null
}

class NodeBoundary extends Component<NodeBoundaryProps, BoundaryState> {
  // `inputs` stays `null` until the render after a throw records it:
  // `getDerivedStateFromError` has no props to compute it from.
  override state: BoundaryState = { failed: false, inputs: null }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  static getDerivedStateFromProps(
    props: NodeBoundaryProps,
    state: BoundaryState,
  ): BoundaryState | null {
    if (!state.failed) return null

    let inputs: DrawInputs
    try {
      inputs = drawInputsOf(props)
    } catch {
      // A kit's own getters can throw, and this runs outside the boundary.
      return null
    }
    if (state.inputs === null) return { failed: true, inputs }
    if (sameDrawInputs(inputs, state.inputs)) return null
    return { failed: false, inputs: null }
  }

  override componentDidCatch(error: Error, _info: ErrorInfo): void {
    // Reported, not logged: React already writes caught errors to the console.
    this.props.onError?.(error, this.props.node.key)
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children

    return (
      <div
        role="alert"
        data-fs-key={this.props.node.key}
        data-fs-type={this.props.node.type}
        data-fs-scope={this.props.scope}
        {...(this.props.row === undefined ? {} : { 'data-fs-row': this.props.row })}
        {...(this.props.hidden ? { 'data-fs-hidden': 'true' } : {})}
        /*
         * The attributes above keep a broken node selectable, so they do not
         * prove a kit rendered; an assertion that one did must check this too.
         */
        data-fs-failed=""
        {...NOTICE_LANGUAGE}
        style={{ padding: 8, border: '1px dashed currentColor', opacity: 0.7 }}
      >
        <code>{this.props.node.type}</code> (key <code>{this.props.node.key}</code>) could not be
        rendered.
      </div>
    )
  }
}

const Row = memo(function Row({
  path,
  dataKey,
  index,
  value,
  children,
}: {
  path: RowPath
  dataKey: string
  index: number
  value: JsonValue
  children: ReactNode
}): ReactNode {
  // Apart from the answers, or one in this row would redraw every repeater inside it.
  const own = useMemo(() => pushRow(path, { key: dataKey, index }), [path, dataKey, index])
  const context = useMemo(() => rowContext(own, value), [own, value])

  return <RowCtx.Provider value={context}>{children}</RowCtx.Provider>
})

// Junk entries are dropped, not drawn as a fallback: without a `key` one cannot be named or selected.
function childrenOf(node: ComponentNode): ComponentNode[] {
  return childNodesOf(node).filter((child) => typeof child.key === 'string')
}

const EVENT_NAMES: EventName[] = [
  'onChange',
  'onClick',
  'onBlur',
  'onFocus',
  'onMount',
  'onUnmount',
]

function NodeLifecycle({
  nodeKey,
  events,
  children,
}: {
  nodeKey: string
  events: NodeEventHandlers
  children: ReactNode
}): ReactNode {
  const latest = useRef(events)

  useEffect(() => {
    latest.current = events
  }, [events])

  useEffect(() => {
    latest.current.onMount?.()
    return () => latest.current.onUnmount?.()
  }, [nodeKey])

  return children
}

interface DrawnProps extends NodeRendererProps {
  component: NodeRenderer
}

/** A computed prop, or a host's inline `context`, resolves to new objects that hold the same thing. */
const BY_CONTENT: ReadonlySet<string> = new Set<keyof DrawnProps>(['props', 'itemLimits'])

function sameDrawn(before: DrawnProps, after: DrawnProps): boolean {
  return (Object.keys(after) as (keyof DrawnProps)[]).every(
    (name) =>
      before[name] === after[name] ||
      (BY_CONTENT.has(name) && same(before[name] as JsonValue, after[name] as JsonValue)),
  )
}

/**
 * Every node's conditions run again on every answer, but a kit's component is by far the greater
 * cost, so it is drawn only when something handed to it changes.
 */
const Drawn = memo(function Drawn({ component: Component, ...props }: DrawnProps): ReactNode {
  return <Component {...props} />
}, sameDrawn)

function RenderNodeBody({ node }: { node: ComponentNode }): ReactNode {
  const inheritedDensity = useContext(DensityCtx)
  const enclosedHidden = useContext(HiddenCtx)
  const ctx = useRenderContext()
  const { scope, revealHidden, kit, data, errors, translations, options, onChange, dispatch } = ctx
  const row = useContext(RowCtx)
  const isRoot = node === ctx.root
  const { lang, dir } = ctx

  // Row included, or the renderer and validateForm disagree about what is on screen.
  const scoped = useMemo<EvalOptions>(
    () => ({ ...options, ...(row ? { row } : {}) }),
    [options, row],
  )

  const visible = isVisible(node, data, scoped)
  const hidden = enclosedHidden || !visible

  // `data` is a new object on every answer change. `NO_DATA` means a new `data` alone does
  // not give a node whose props read none of it a new `props` object.
  const forProps = readsData(node) ? data : NO_DATA
  const props = useMemo(
    () => resolveProps(node, translations, forProps, scoped),
    [node, translations, forProps, scoped],
  )
  const density =
    props['density'] === 'compact' || props['density'] === 'comfortable'
      ? props['density']
      : inheritedDensity

  const dataKey = dataKeyOf(node)
  const address = useMemo(() => addressOf(row?.path ?? NO_ROWS, dataKey), [row, dataKey])
  const handleChange = useCallback(
    (value: JsonValue) => onChange(address, value),
    [onChange, address],
  )
  const events = useMemo<NodeEventHandlers>(() => {
    const handlers: NodeEventHandlers = {}
    for (const event of EVENT_NAMES) {
      if (!Array.isArray(node.events?.[event]) || node.events[event]?.length === 0) continue
      handlers[event] = (value) => dispatch(node, event, address, value)
    }
    return handlers
  }, [node, address, dispatch])

  const rowAddress = row ? encodeRow(row.path) : undefined
  const nodeProps = useMemo<NodeAttributes>(
    () => ({
      'data-fs-key': node.key,
      'data-fs-type': node.type,
      'data-fs-scope': scope,
      ...(density ? { 'data-fs-density': density } : {}),
      ...(rowAddress === undefined ? {} : { 'data-fs-row': rowAddress }),
      ...(hidden ? { 'data-fs-hidden': 'true' as const } : {}),
      ...(isRoot && lang !== undefined ? { lang } : {}),
      ...(isRoot && dir !== undefined ? { dir } : {}),
    }),
    [node.key, node.type, scope, hidden, rowAddress, density, isRoot, lang, dir],
  )

  const value = valueOf(row?.values ?? data, dataKey)
  const repeats = isRowScope(node)
  const rowsValue = repeats ? value : undefined
  const path = row?.path ?? NO_ROWS
  const fields = useMemo(
    () => childrenOf(node).map((child) => <RenderNode key={child.key} node={child} />),
    [node],
  )
  const children = useMemo(() => {
    if (!repeats) return fields

    const rows = rowsOf(rowsValue).slice(0, MAX_ROWS)
    const drawn = revealHidden && rows.length === 0 ? AUTHORED_ROW : rows
    /* Rows are keyed by address index because submitted data has no stable row id. */
    return drawn.map((held, index) => (
      <Row key={index} path={path} dataKey={dataKey} index={index} value={held}>
        {fields}
      </Row>
    ))
  }, [repeats, fields, rowsValue, revealHidden, path, dataKey])

  if (!visible && !revealHidden) return null

  // Own keys only: `type` is document text, and "toString" would find `Object.prototype.toString`.
  const known = Object.hasOwn(kit.renderers, node.type) ? kit.renderers[node.type] : undefined
  const component = known ?? kit.fallback ?? MissingType

  return (
    <NodeLifecycle nodeKey={node.key} events={events}>
      <DensityCtx.Provider value={density}>
        <HiddenCtx.Provider value={hidden}>
          <Drawn
            component={component}
            density={density}
            node={node}
            props={props}
            nodeProps={nodeProps}
            value={value}
            error={errorAt(errors, addressOf(path, node.key))}
            required={isRequired(node, data, scoped)}
            itemLimits={repeats ? itemLimits(node, data, scoped) : undefined}
            onChange={handleChange}
            events={events}
            navigation={ctx.navigation.get(node.key)}
          >
            {children}
          </Drawn>
        </HiddenCtx.Provider>
      </DensityCtx.Provider>
    </NodeLifecycle>
  )
}

/**
 * Code outside the boundary (`encodeRow`, `isVisible`, the boundary's own props) must not
 * throw for any document.
 */
function RenderNode({ node }: { node: ComponentNode }): ReactNode {
  const runtime = useRenderContext()
  const { scope, onError, data, options, revealHidden } = runtime
  const row = useContext(RowCtx)
  const density = useContext(DensityCtx)
  const enclosedHidden = useContext(HiddenCtx)

  return (
    <NodeBoundary
      node={node}
      runtime={runtime}
      scope={scope}
      row={row ? encodeRow(row.path) : undefined}
      hidden={
        revealHidden &&
        (enclosedHidden || !isVisible(node, data, { ...options, ...(row ? { row } : {}) }))
      }
      density={density}
      onError={onError}
    >
      <RenderNodeBody node={node} />
    </NodeBoundary>
  )
}

// Module-level: `Row` memoises its context on the row's `value`, so a fresh `{}`
// would hand every child a new context on each render.
const AUTHORED_ROW: FormData[] = [{}]

export interface FormNavigation {
  /** Context path whose literal comparisons define the flow. Defaults to `step`. */
  path?: string | undefined
  /** The host owns the navigation state; this only reports the destination. */
  onNavigate: (value: JsonValue) => void
}

export interface ActionDispatch {
  nodeKey: string
  event: EventName
  address: string
}

function contextWith(
  current: FormContext | undefined,
  path: string,
  value: JsonValue,
): FormContext | undefined {
  const parts = path.split('.')
  if (parts.length === 0 || parts.some((part) => keyProblem(part))) return undefined

  const write = (source: JsonValue | undefined, at: number): JsonValue => {
    const part = parts[at]
    if (!part) return value
    const record = isRecord(source) ? source : ({} as Record<string, JsonValue>)
    const next = at === parts.length - 1 ? value : write(record[part], at + 1)
    return { ...record, [part]: next }
  }

  return write(current, 0) as FormContext
}

interface StepPlace {
  /** The components that show the current step. */
  keys: string[]
  position: number
  previous: JsonValue | undefined
  following: JsonValue | undefined
}

function stepPlaceOf(
  root: ComponentNode,
  data: FormData,
  context: FormContext | undefined,
  path: string,
  evaluate: Evaluator | undefined,
): StepPlace | undefined {
  const entries: { key: string; value: JsonValue }[] = []
  // Each node's enclosing components that read the form rather than a repeater row: a
  // container inside a row has no row to be evaluated against here.
  const enclosingOf = new Map<ComponentNode, { chain: readonly ComponentNode[]; inRows: boolean }>()

  walk(root, (node, parent) => {
    const above = parent ? enclosingOf.get(parent) : undefined
    const enclosing = above?.chain ?? []
    const inRows = Boolean(above?.inRows) || (parent !== undefined && isRowScope(parent))
    enclosingOf.set(node, { chain: inRows ? enclosing : [...enclosing, node], inRows })
    if (!node.renderWhen) return
    const shell: ComponentNode = {
      key: node.key,
      type: node.type,
      props: {},
      renderWhen: node.renderWhen,
    }
    for (const value of contextValues(shell, path)) {
      const candidate = contextWith(context, path, value)
      if (!candidate) continue
      const scope: EvalOptions = { evaluate, context: candidate }
      // `validateForm` skips a hidden container's whole subtree, so a step under one is
      // neither checked nor reachable.
      if (!isVisible(node, data, scope) || !enclosing.every((n) => isVisible(n, data, scope))) {
        continue
      }
      if (!entries.some((entry) => entry.key === node.key && same(entry.value, value))) {
        entries.push({ key: node.key, value })
      }
    }
  })

  const destinations: JsonValue[] = []
  for (const { value } of entries) {
    if (!destinations.some((destination) => same(destination, value))) destinations.push(value)
  }
  const current = readPath(context, path)
  const active = destinations.findIndex((value) => same(value, current))
  if (active < 0) return undefined

  return {
    keys: entries.filter(({ value }) => same(value, current)).map(({ key }) => key),
    position: active + 1,
    previous: destinations[active - 1],
    following: destinations[active + 1],
  }
}

interface StepRequest {
  from: JsonValue | undefined
}

function focusStep(target: HTMLElement): void {
  focusContainer(target)
  // `focus` does not scroll to the top of a step that is already partly in view.
  if (target.getBoundingClientRect().top < 0) target.scrollIntoView()
}

/**
 * Moves focus into the step that Back or Next opened. The pressed button leaves with its own step,
 * which drops focus to the page; focus that has gone anywhere else since stays there.
 */
function useStepFocus(
  form: { readonly current: HTMLElement | null },
  scope: string,
  navigation: ReadonlyMap<string, NodeNavigation>,
  step: JsonValue | undefined,
  request: StepRequest | null,
): void {
  const shown = useRef(navigation)
  const answered = useRef<StepRequest | null>(null)
  useEffect(() => {
    const before = shown.current
    shown.current = navigation
    // Unanswered until the step changes: a host may save or validate first, then move.
    if (!request || request === answered.current || same(request.from, step)) return
    answered.current = request
    const drawn = form.current
    if (!drawn || !focusIsLost(drawn.getRootNode() as FocusRoot)) return
    const opened = [...drawn.querySelectorAll<HTMLElement>('[data-fs-key]')].filter(
      ({ dataset: { fsScope, fsKey } }) =>
        fsScope === scope && fsKey !== undefined && navigation.has(fsKey) && !before.has(fsKey),
    )
    // A step can share its page with other components; the `Step` is the one that names the position.
    const target = opened.find(({ dataset }) => dataset['fsType'] === 'Step') ?? opened[0]
    if (target) focusStep(target)
  }, [form, scope, navigation, step, request])
}

export interface FormRendererProps {
  document: FormDocument
  /** The kit's rendering half, such as `muiRendererKit`. The metadata half is for the designer. */
  rendererKit: RendererKit
  data: FormData
  /** What `validateForm` returns, or a host's own text for an address, such as a server's reply. */
  errors?: ShownErrors | undefined
  /** A language tag. Defaults to the document default. */
  language?: string | undefined

  revealHidden?: boolean | undefined
  /**
   * Sandbox for computed bindings. Omit to render computed props as null. Pass the same
   * function every render: a new one retries a failed component with a computed binding,
   * and if `onError` sets state that retry repeats without end.
   */
  evaluate?: Evaluator | undefined
  /**
   * For a canvas that simulates a device by sizing a frame. Omit on a real page, or the
   * viewport no longer decides.
   */
  device?: Device | undefined
  /**
   * Never submitted. A path this does not hold quietly hides the component that reads it,
   * and on a server also skips validating it: `prepareDocument` refuses the form there, and
   * `missingContext(document.root, context)` names the path here.
   */
  context?: FormContext | undefined
  navigation?: FormNavigation | undefined
  /** Sandbox boundary for code actions. Built-in actions do not require it. */
  evaluateAction?: ActionEvaluator | undefined
  /** Receives one fully validated effect batch. The host decides how to apply it. */
  onEffects?: ((effects: Effect[], dispatch: ActionDispatch) => void) | undefined
  onActionError?: ((message: string, dispatch: ActionDispatch) => void) | undefined
  /**
   * A node's render threw, and its component was replaced with a notice. React writes its
   * own copy to the console, and nothing else here reports it.
   */
  onError?: ((error: Error, key: string) => void) | undefined
  /**
   * Per-component styling is one `<style>` element, which a `style-src` of `'self'` blocks:
   * every authored `css` is then missing, and `onError` does not see it. Pass the nonce the
   * response header carries.
   */
  nonce?: string | undefined
  /**
   * Inside a repeater the address carries the row, `addresses[1].line1`. Write it with
   * `applyChange` from `@willowforms/core`: `{ ...data, [address]: value }` silently loses
   * an answer given inside a repeater.
   */
  onChange: (address: string, value: JsonValue) => void
}

type EventInputs = Pick<
  FormRendererProps,
  'data' | 'context' | 'evaluateAction' | 'onEffects' | 'onActionError' | 'onChange' | 'navigation'
> & { actions: unknown }

/**
 * Keeps a styled form inside its own box, whatever its authored positions, margins and shadows ask
 * for: painting stops at the form's edge, and wider content scrolls there. In the stylesheet that
 * carries the authored styling, so a CSP that drops one drops both.
 *
 * Two boxes, because Firefox ignores `min-height: min-content` and a box that scrolls can then shrink to
 * nothing in a host's flex column. The outer one does not scroll, so it keeps the form's height there; the
 * inner one may shrink, so where the host limits the outer one's height the form scrolls instead of
 * painting over what follows. `:where` lets the host's own rules win on the outer one, `display: none`
 * included, unless they are in a cascade layer.
 */
const CONTAINED =
  ':where([data-fs-contained]){display:flex;flex-direction:column;min-width:0;min-height:min-content}\n' +
  '[data-fs-contained]>*{flex:1 1 auto;min-height:0;contain:paint;overflow:auto}\n'

export function FormRenderer({
  document,
  rendererKit,
  data,
  errors = NO_ERRORS,
  language,
  revealHidden = false,
  evaluate,
  device,
  context,
  navigation,
  evaluateAction,
  onEffects,
  onActionError,
  onError,
  nonce,
  onChange,
}: FormRendererProps): ReactElement {
  const translations = useMemo(() => {
    const bundles: unknown = document.translations
    if (!isRecord(bundles)) return NO_TRANSLATIONS
    const bundle: unknown = bundles[language ?? document.defaultLanguage]
    if (!isRecord(bundle)) return NO_TRANSLATIONS

    const strings: Record<string, string> = {}
    for (const [key, value] of Object.entries(bundle)) {
      if (typeof value === 'string') strings[key] = value
    }
    return strings
  }, [document.translations, document.defaultLanguage, language])

  const shown = findLanguage(languagesOf(document), language ?? document.defaultLanguage)
  const lang = shown ? languageTag(shown) : undefined
  const dir = shown?.bidi

  const root: unknown = document.root
  const rooted =
    Boolean(root) && typeof root === 'object' && typeof (root as { key?: unknown }).key === 'string'

  /*
   * The same on the server and the client, which a counter or a random string would not be.
   * `useId` repeats across React roots: two a server renders separately both start at the
   * same id. The digest of the stylesheet separates them unless the two stylesheets are the
   * same text, and it is cryptographic so that a hostile document cannot match another's.
   */
  const instance = useId()
  const digest = useMemo(
    () => sha256Hex(rooted ? styleSheetFor(document.root, { device }) : '').slice(0, 32),
    [rooted, document.root, device],
  )
  const scope = instance + digest

  const options = useMemo<EvalOptions>(() => ({ evaluate, context }), [evaluate, context])
  const stepPath = navigation?.path ?? 'step'
  const [stepRequest, setStepRequest] = useState<StepRequest | null>(null)
  // What only an event reads is kept out of the context, or a host's inline callback, and every
  // answer, would redraw every component. An insertion effect runs before a child's mount effect.
  const host: EventInputs = {
    actions: document.actions,
    data,
    context,
    evaluateAction,
    onEffects,
    onActionError,
    onChange,
    navigation,
  }
  const latest = useRef(host)
  useInsertionEffect(() => {
    latest.current = host
  })
  // What a component that is leaving was drawn with: React runs every passive cleanup of a commit
  // before any passive effect, so this still holds the render before the one that removed it.
  const drawn = useRef(host)
  useEffect(() => {
    drawn.current = host
  })

  const navigates = navigation !== undefined
  const place = useMemo(
    () => (navigates ? stepPlaceOf(document.root, data, context, stepPath, evaluate) : undefined),
    [navigates, document.root, data, context, stepPath, evaluate],
  )
  const goTo = useCallback(
    (step: JsonValue): void => {
      setStepRequest({ from: readPath(latest.current.context, stepPath) })
      latest.current.navigation?.onNavigate(step)
    },
    [stepPath],
  )
  const position = place?.position ?? 0
  const previous = place?.previous
  const following = place?.following
  const current = useMemo<NodeNavigation>(
    () => ({
      position,
      ...(previous === undefined ? {} : { back: () => goTo(previous) }),
      ...(following === undefined ? {} : { next: () => goTo(following) }),
    }),
    [position, previous, following, goTo],
  )
  const nodeNavigation = useMemo(
    () => (place ? new Map(place.keys.map((key) => [key, current])) : NO_NAVIGATION),
    [place, current],
  )
  const form = useRef<HTMLDivElement>(null)
  useStepFocus(form, scope, nodeNavigation, readPath(context, stepPath), stepRequest)

  const answer = useCallback((address: string, value: JsonValue): void => {
    setStepRequest(null)
    latest.current.onChange(address, value)
  }, [])
  const dispatch = useCallback(
    (node: ComponentNode, event: EventName, address: string, value?: JsonValue): void => {
      const inputs = event === 'onUnmount' ? drawn.current : latest.current
      const { data, context, evaluateAction, onEffects, onActionError } = inputs
      const refs = node.events?.[event]
      if (!Array.isArray(refs) || refs.length === 0) return
      const stored: unknown = inputs.actions
      const actions = isRecord(stored) ? (stored as FormDocument['actions']) : {}
      const invocation = {
        event,
        nodeKey: node.key,
        address,
        ...(value === undefined ? {} : { value }),
      }
      // The host's own copy of a change arrives with its next render, after this has run.
      const answers =
        event === 'onChange' && value !== undefined ? applyChange(data, address, value) : data
      const result = runActions(refs, actions, answers, invocation, {
        context,
        evaluate: evaluateAction,
      })
      const meta: ActionDispatch = { nodeKey: node.key, event, address }
      if (!result.ok) {
        onActionError?.(result.error, meta)
        return
      }
      if (result.effects.length > 0) onEffects?.(result.effects, meta)
    },
    [],
  )

  const ctx = useMemo<RenderContext>(
    () => ({
      scope,
      root: document.root,
      lang,
      dir,
      revealHidden,
      kit: rendererKit,
      data,
      errors,
      translations,
      options,
      navigation: nodeNavigation,
      dispatch,
      onChange: answer,
      onError,
    }),
    [
      scope,
      document.root,
      lang,
      dir,
      revealHidden,
      rendererKit,
      data,
      errors,
      translations,
      options,
      nodeNavigation,
      dispatch,
      answer,
      onError,
    ],
  )

  // One stylesheet, not a `style` attribute per node: a kit owns its components' `style`.
  const sheet = useMemo(
    () => (rooted ? styleSheetFor(document.root, { device, scope }) : ''),
    [rooted, document.root, device, scope],
  )

  if (!rooted) {
    return (
      <div role="alert" data-fs-scope={scope} data-fs-failed="" {...NOTICE_LANGUAGE}>
        This form has no root component.
      </div>
    )
  }

  return (
    <Ctx.Provider value={ctx}>
      {/* No default nonce: one this library made up would not match the host's CSP header. */}
      {sheet && (
        // Not a text child: React 18 writes one into server HTML with its quotes escaped, which a
        // browser does not read back inside `<style>`. `styleSheetFor` lets no `<` through.
        <style
          nonce={nonce}
          // eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml -- core's own CSS, which cannot hold markup
          dangerouslySetInnerHTML={{ __html: CONTAINED + sheet }}
        />
      )}
      {/*
       * Both boxes are drawn for an unstyled form too: adding one later would remount every field. A
       * styled form scrolls in the inner one, so it needs the form's direction: a box scrolls only
       * towards its own end.
       */}
      <div
        ref={form}
        data-fs-form=""
        {...(sheet ? { 'data-fs-contained': '', ...(dir === undefined ? {} : { dir }) } : {})}
      >
        <div>
          <DensityCtx.Provider value={undefined}>
            <HiddenCtx.Provider value={false}>
              <RenderNode node={document.root} />
            </HiddenCtx.Provider>
          </DensityCtx.Provider>
        </div>
      </div>
    </Ctx.Provider>
  )
}
