import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
} from 'react'
import type { ComponentType, ErrorInfo, ReactNode } from 'react'
import {
  MAX_ROWS,
  NO_ROWS,
  addressOf,
  contextValues,
  dataKeyOf,
  encodeRow,
  evaluateCondition,
  expressionData,
  findLanguage,
  isRowScope,
  isRequired,
  itemLimits,
  isVisible,
  keyProblem,
  languageTag,
  languagesOf,
  pushRow,
  rowContext,
  readPath,
  runActions,
  rowsOf,
  styleSheetFor,
  same,
  unreadableTag,
  valueOf,
  walk,
} from '@willowforms/core'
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
  FormErrors,
  Device,
  Effect,
  EventName,
  JsonValue,
  Language,
  PropValue,
} from '@willowforms/core'

export { bool, changed, fillText, num, requiredProps, str } from './kit-props.js'

export type FormDensity = 'comfortable' | 'compact'

export interface NodeRendererProps {
  /** `undefined` preserves the kit's host defaults. */
  density?: FormDensity | undefined
  node: ComponentNode
  /** Bindings already resolved. */
  props: Record<string, JsonValue>
  /**
   * Spread onto the outermost DOM element: the designer hit-tests the canvas with
   * `closest('[data-fs-key]')`, so a component that drops these cannot be selected on the
   * canvas.
   */
  nodeProps: NodeAttributes
  value: JsonValue | undefined
  error: string | undefined
  /** Evaluated against the current form, context, and row. */
  required?: boolean | undefined
  /** Resolved in the repeater's enclosing scope. */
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
   * Set when this node's `renderWhen` says hide it but the host asked to see it
   * anyway. Absent otherwise, so `[data-fs-hidden]` selects exactly the nodes a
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
  /** Drawn when a document references a type this kit does not implement. */
  fallback?: NodeRenderer
}

interface RenderContext {
  scope: string
  root: ComponentNode
  lang: string | undefined
  dir: Language['bidi'] | undefined
  revealHidden: boolean
  kit: RendererKit
  data: FormData
  errors: FormErrors
  translations: Record<string, string>
  options: EvalOptions
  navigation: ReadonlyMap<string, NodeNavigation>
  dispatch: (node: ComponentNode, event: EventName, address: string, value?: JsonValue) => void
  onChange: (address: string, value: JsonValue) => void
  onError: ((error: Error, key: string) => void) | undefined
}

const Ctx = createContext<RenderContext | null>(null)
const DensityCtx = createContext<FormDensity | undefined>(undefined)

// Constants, not literals, so the memos that read them hold across renders.
const NO_ERRORS: FormErrors = Object.freeze({})
const NO_TRANSLATIONS: Record<string, string> = Object.freeze({})
const NO_NAVIGATION: ReadonlyMap<string, NodeNavigation> = new Map()
const NO_DATA: FormData = Object.freeze({})
/** The renderer's own notices are English whatever language the form is shown in. */
const NOTICE_LANGUAGE = { lang: 'en', dir: 'ltr' } as const

/**
 * Unknown kinds count as reading `data`: the other guess resolves a prop against an empty
 * form.
 */
function readsData(node: ComponentNode): boolean {
  const props: unknown = node.props
  if (!props || typeof props !== 'object') return false

  return Object.values(props as Record<string, unknown>).some((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    const kind: unknown = (value as { kind?: unknown }).kind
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

export function resolveProp(
  value: PropValue,
  translations: Record<string, string>,
  data: FormData,
  options: EvalOptions = {},
): JsonValue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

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
 * An entry of a list prop (choices, breadcrumb items) names its translation in `labelKey`, and
 * kits read `label`, so the translation replaces it here. An entry whose key the bundle lacks
 * keeps its own `label`: a raw key among the choices is worse than the authored word.
 */
function translateLabels(value: JsonValue, translations: Record<string, string>): JsonValue {
  if (!Array.isArray(value)) return value

  let translated = false
  const entries = value.map((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry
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

  const props =
    node.props && typeof node.props === 'object' && !Array.isArray(node.props) ? node.props : {}

  for (const [name, value] of Object.entries(props)) {
    out[name] = translateLabels(resolveProp(value, translations, data, options), translations)
  }
  return out
}

/**
 * Shows the node's error: `validateForm` still validates a node of unknown
 * type, so a required one can block the submit.
 */
function MissingType({ node, nodeProps, error }: NodeRendererProps): ReactNode {
  return (
    <div
      {...nodeProps}
      {...NOTICE_LANGUAGE}
      role="alert"
      style={{ padding: 8, border: '1px dashed currentColor', opacity: 0.7 }}
    >
      No renderer for component type <code>{node.type}</code> (key <code>{node.key}</code>).
      {error ? <div>{error}</div> : null}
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
 * What drawing a node reads, compared by content: a host that writes a prop inline passes a
 * new object every render, and one that sets state in `onError` would then retry a node that
 * always throws forever. Callbacks the renderer only calls on an event are left out; the
 * kit's renderers and `evaluate` run while drawing, so they count by identity.
 */
interface DrawInputs {
  signature: string
  renderers: RendererKit['renderers']
  fallback: NodeRenderer | undefined
  data: FormData
  errors: FormErrors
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

function errorAt(errors: FormErrors, address: string): string | undefined {
  return Object.hasOwn(errors, address) ? errors[address] : undefined
}

function Row({
  path,
  name,
  index,
  value,
  children,
}: {
  path: RowPath
  name: string
  index: number
  value: JsonValue
  children: ReactNode
}): ReactNode {
  const context = useMemo(
    () => rowContext(pushRow(path, { key: name, index }), value),
    [path, name, index, value],
  )

  return <RowCtx.Provider value={context}>{children}</RowCtx.Provider>
}

// Junk entries are dropped, not drawn as a fallback: without a `key` one cannot be named or selected.
function childrenOf(node: ComponentNode): ComponentNode[] {
  if (!Array.isArray(node.children)) return []
  return node.children.filter(
    (child): child is ComponentNode =>
      Boolean(child) && typeof child === 'object' && typeof child.key === 'string',
  )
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

function RenderNodeBody({ node }: { node: ComponentNode }): ReactNode {
  const inheritedDensity = useContext(DensityCtx)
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

  const nodeProps = useMemo<NodeAttributes>(
    () => ({
      'data-fs-key': node.key,
      'data-fs-type': node.type,
      'data-fs-scope': scope,
      ...(density ? { 'data-fs-density': density } : {}),
      ...(row ? { 'data-fs-row': encodeRow(row.path) } : {}),
      ...(visible ? {} : { 'data-fs-hidden': 'true' as const }),
      ...(isRoot && lang !== undefined ? { lang } : {}),
      ...(isRoot && dir !== undefined ? { dir } : {}),
    }),
    [node.key, node.type, scope, visible, row, density, isRoot, lang, dir],
  )

  if (!visible && !revealHidden) return null

  const Component = kit.renderers[node.type] ?? kit.fallback ?? MissingType

  /* Rows are keyed by address index because submitted data has no stable row id. */

  const repeats = isRowScope(node)
  const all = repeats ? rowsOf(valueOf(row?.values ?? data, dataKey)) : EMPTY_ROWS
  const rows = all.length > MAX_ROWS ? all.slice(0, MAX_ROWS) : all
  const drawn = revealHidden && repeats && rows.length === 0 ? AUTHORED_ROW : rows

  const children = repeats
    ? drawn.map((value, index) => (
        <Row key={index} path={row?.path ?? NO_ROWS} name={dataKey} index={index} value={value}>
          {childrenOf(node).map((child) => (
            <RenderNode key={child.key} node={child} />
          ))}
        </Row>
      ))
    : childrenOf(node).map((child) => <RenderNode key={child.key} node={child} />)

  return (
    <NodeLifecycle nodeKey={node.key} events={events}>
      <DensityCtx.Provider value={density}>
        <Component
          density={density}
          node={node}
          props={props}
          nodeProps={nodeProps}
          value={valueOf(row?.values ?? data, dataKey)}
          error={errorAt(errors, addressOf(row?.path ?? NO_ROWS, node.key))}
          required={isRequired(node, data, scoped)}
          itemLimits={repeats ? itemLimits(node, data, scoped) : undefined}
          onChange={handleChange}
          events={events}
          navigation={ctx.navigation.get(node.key)}
        >
          {children}
        </Component>
      </DensityCtx.Provider>
    </NodeLifecycle>
  )
}

/**
 * Code outside the boundary (`encodeRow`, `isVisible`, the boundary's own props) must not
 * throw for any document.
 */
export function RenderNode({ node }: { node: ComponentNode }): ReactNode {
  const runtime = useRenderContext()
  const { scope, onError, data, options, revealHidden } = runtime
  const row = useContext(RowCtx)
  const density = useContext(DensityCtx)

  return (
    <NodeBoundary
      node={node}
      runtime={runtime}
      scope={scope}
      row={row ? encodeRow(row.path) : undefined}
      hidden={revealHidden && !isVisible(node, data, { ...options, ...(row ? { row } : {}) })}
      density={density}
      onError={onError}
    >
      <RenderNodeBody node={node} />
    </NodeBoundary>
  )
}

const EMPTY_ROWS: FormData[] = []

// Module-level: `Row` memoises its context on the row's `value`, so a fresh `{}`
// would hand every child a new context on each render.
const AUTHORED_ROW: FormData[] = [{}]

export interface FormNavigation {
  /** Context path whose literal comparisons define the flow. Defaults to `step`. */
  path?: string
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
    const record =
      source && typeof source === 'object' && !Array.isArray(source)
        ? source
        : ({} as Record<string, JsonValue>)
    const next = at === parts.length - 1 ? value : write(record[part], at + 1)
    return { ...record, [part]: next }
  }

  return write(current, 0) as FormContext
}

function navigationFor(
  root: ComponentNode,
  data: FormData,
  context: FormContext | undefined,
  path: string,
  onNavigate: (value: JsonValue) => void,
  evaluate: Evaluator | undefined,
): ReadonlyMap<string, NodeNavigation> {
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
  if (active < 0) return NO_NAVIGATION

  const previous = destinations[active - 1]
  const following = destinations[active + 1]
  const navigation: NodeNavigation = {
    position: active + 1,
    ...(previous !== undefined ? { back: () => onNavigate(previous) } : {}),
    ...(following !== undefined ? { next: () => onNavigate(following) } : {}),
  }
  return new Map(
    entries.filter(({ value }) => same(value, current)).map(({ key }) => [key, navigation]),
  )
}

export interface FormRendererProps {
  document: FormDocument
  kit: RendererKit
  data: FormData
  errors?: FormErrors
  /** A language tag. Defaults to the document default. */
  language?: string

  revealHidden?: boolean
  /**
   * Sandbox for computed bindings. Omit to render computed props as null. Pass the same
   * function every render: a new one retries a failed component with a computed binding,
   * and if `onError` sets state that retry repeats without end.
   */
  evaluate?: Evaluator
  /**
   * For a canvas that simulates a device by sizing a frame. Omit on a real page, or the
   * viewport no longer decides.
   */
  device?: Device
  /**
   * Never submitted. A path this does not hold quietly hides the component that reads it,
   * and on a server also skips validating it: call `missingContext(document.root, context)`
   * at startup.
   */
  context?: FormContext
  navigation?: FormNavigation
  /** Sandbox boundary for code actions. Built-in actions do not require it. */
  evaluateAction?: ActionEvaluator
  /** Receives one fully validated effect batch. The host decides how to apply it. */
  onEffects?: (effects: Effect[], dispatch: ActionDispatch) => void
  onActionError?: (message: string, dispatch: ActionDispatch) => void
  /**
   * A node's render threw, and its component was replaced with a notice. React writes its
   * own copy to the console, and nothing else here reports it.
   */
  onError?: (error: Error, key: string) => void
  /**
   * Per-component styling is one `<style>` element, which a `style-src` of `'self'` blocks:
   * every authored `css` is then missing, and `onError` does not see it. Pass the nonce the
   * response header carries.
   */
  nonce?: string
  /**
   * Inside a repeater the address carries the row, `addresses[1].line1`. Write it with
   * `applyChange` from `@willowforms/core`: `{ ...data, [address]: value }` silently loses
   * an answer given inside a repeater.
   */
  onChange: (address: string, value: JsonValue) => void
}

// 32-bit FNV-1a.
function fingerprint(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}

export function FormRenderer({
  document,
  kit,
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
}: FormRendererProps): ReactNode {
  const translations = useMemo(() => {
    const bundles: unknown = document.translations
    if (!bundles || typeof bundles !== 'object' || Array.isArray(bundles)) return NO_TRANSLATIONS
    const bundle: unknown = (bundles as Record<string, unknown>)[
      language ?? document.defaultLanguage
    ]
    if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle)) return NO_TRANSLATIONS

    const strings: Record<string, string> = {}
    for (const [key, value] of Object.entries(bundle)) {
      if (typeof value === 'string') strings[key] = value
    }
    return strings
  }, [document.translations, document.defaultLanguage, language])

  const shown = findLanguage(languagesOf(document), language ?? document.defaultLanguage)
  const lang = shown ? languageTag(shown) : undefined
  const dir = shown?.bidi

  // One stylesheet, not a `style` attribute per node: a kit owns its components' `style`.
  const root: unknown = document.root
  const rooted =
    Boolean(root) && typeof root === 'object' && typeof (root as { key?: unknown }).key === 'string'

  /*
   * The same on the server and the client, which a counter or a random string would not be.
   * `useId` is unique only within one React root: two roots rendered separately on a server
   * both start at the same id. The fingerprint separates them, and two forms it cannot
   * separate have identical stylesheets, so neither changes how the other looks.
   */
  const instance = useId()
  const unscoped = useMemo(
    () => (rooted ? styleSheetFor(document.root, { device }) : ''),
    [rooted, document.root, device],
  )
  const scope = instance + fingerprint(unscoped)

  const options = useMemo<EvalOptions>(() => ({ evaluate, context }), [evaluate, context])
  const nodeNavigation = useMemo(
    () =>
      navigation
        ? navigationFor(
            document.root,
            data,
            context,
            navigation.path ?? 'step',
            navigation.onNavigate,
            evaluate,
          )
        : NO_NAVIGATION,
    [document.root, data, context, navigation, evaluate],
  )
  const dispatch = useCallback(
    (node: ComponentNode, event: EventName, address: string, value?: JsonValue): void => {
      const refs = node.events?.[event]
      if (!Array.isArray(refs) || refs.length === 0) return
      const stored: unknown = document.actions
      const actions =
        stored && typeof stored === 'object' && !Array.isArray(stored)
          ? (stored as FormDocument['actions'])
          : {}
      const invocation = {
        event,
        nodeKey: node.key,
        address,
        ...(value === undefined ? {} : { value }),
      }
      const result = runActions(refs, actions, data, invocation, {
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
    [document.actions, data, context, evaluateAction, onEffects, onActionError],
  )

  const ctx = useMemo<RenderContext>(
    () => ({
      scope,
      root: document.root,
      lang,
      dir,
      revealHidden,
      kit,
      data,
      errors,
      translations,
      options,
      navigation: nodeNavigation,
      dispatch,
      onChange,
      onError,
    }),
    [
      scope,
      document.root,
      lang,
      dir,
      revealHidden,
      kit,
      data,
      errors,
      translations,
      options,
      nodeNavigation,
      dispatch,
      onChange,
      onError,
    ],
  )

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
      {sheet && <style {...(nonce === undefined ? {} : { nonce })}>{sheet}</style>}
      <DensityCtx.Provider value={undefined}>
        <RenderNode node={document.root} />
      </DensityCtx.Provider>
    </Ctx.Provider>
  )
}
