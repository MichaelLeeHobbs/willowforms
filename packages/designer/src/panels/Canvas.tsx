import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react'
import type {
  ActionEvaluator,
  ActionInvocation,
  Device,
  Effect,
  FormContext,
  FormData,
  FormErrors,
  JsonValue,
  Kit,
} from '@willowforms/core'
import {
  MAX_CONTEXT_VALUES,
  applyChange,
  autoValidateKeys,
  dataKeyOf,
  decodeAddress,
  contextValues,
  findNode,
  indexKit,
  jsonToString,
  same,
  validateForm,
} from '@willowforms/core'
import { ACTION_PROBLEMS, addressOf, findParent } from '@willowforms/core/internal'
import { FormRenderer, focusFirstError } from '@willowforms/renderer'
import type { ActionDispatch, NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { useAnnouncement } from '../announce.js'
import type { Direction } from '../keyboard.js'
import { resolveDrop } from '../dnd.js'
import type { DropTarget } from '../dnd.js'
import type { DragController } from '../drag.js'
import { useDropZone } from '../dropZone.js'
import type { Locate } from '../dropZone.js'
import {
  keyFromEventTarget,
  measureTree,
  originOf,
  rowFromEventTarget,
  toLocal,
  visiblePart,
} from '../geometry.js'
import { markNames } from '../language.js'
import type { DesignerApi } from '../store.js'
import { Say, useWording } from '../words/Say.js'
import { ENGLISH_WORDING, word } from '../words/words.js'
import type { Message, Word } from '../words/words.js'
import { SelectionLayer } from './SelectionLayer.js'
import { Drawer } from '../ResponsivePanel.js'
import type { DialogRef } from '../ResponsivePanel.js'
import { followsLinkWithinPage, keepFocusThroughLink } from '../linkFocus.js'
import { PreviewData } from './PreviewData.js'
import { BUILTIN_NAMES } from './names.js'
import { bundleFor } from './translations.js'

const NO_ERRORS: FormErrors = Object.freeze({})

/** Without `any`: that is the base CSS layer, not a device anyone can view. */
export type Viewport = Exclude<Device, 'any'>

export interface CanvasProps {
  preview: boolean
  onPreview: (preview: boolean) => void
  api: DesignerApi
  kit: Kit
  rendererKit: RendererKit
  drag: DragController
  /** Moves a component one step, as Alt and an arrow do in the tree. */
  onNudge: (key: string, direction: Direction) => void
  /** A view preference, never stored in the document. */
  viewport: Viewport
  fixedSize: { width: number; height: number } | undefined
  /** Language tag the canvas renders in. Undefined means the document's default. */
  language: string | undefined
  nonce: string | undefined
  /** The designer's toolbar, when Preview has one row: `more` then holds it and the bar's controls. */
  toolbar: ReactNode
  /** The drawer behind the row's More button. Null while there is no such row. */
  more: DialogRef
}

/**
 * Desktop has no width: the canvas is the viewport.
 *
 * Never clamped or scaled to fit; the canvas scrolls instead. A clamped frame
 * misstates the device, and a transform would make measured rectangles stop
 * matching pointer coordinates.
 */
const FRAME_WIDTH: Partial<Record<Viewport, number>> = {
  tablet: 768,
  mobile: 390,
}

/** Not a disabled fieldset, whose own text still sends a click. */
const disabledControl = (target: EventTarget): Element | null =>
  target instanceof Element ? target.closest(':is(button, input, select, textarea):disabled') : null

/**
 * The selection toolbar sits inside the surface, so it is exempt from the
 * capture-phase handlers that make a click select rather than operate.
 */
const isOwnChrome = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('.fs-selection') !== null

export const canvasSwallowsFocus = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest('.fs-canvas__surface:not(.is-preview)') !== null &&
  !isOwnChrome(target)

/** Stands in the form, whose language is not the interface's. */
function MissingType({ node, nodeProps, error, children }: NodeRendererProps): ReactNode {
  const { language, directionOf } = useWording()
  return (
    <div {...nodeProps}>
      <div role="alert" style={{ padding: 8, borderWidth: 1, borderStyle: 'dashed', opacity: 0.7 }}>
        <span lang={language} dir={directionOf(language)}>
          <Say
            word={word('canvas.noRenderer', { type: String(node.type), component: node.key })}
            wrap={{ type: 'code', component: 'code' }}
          />
        </span>
        {error ? <div>{error}</div> : null}
      </div>
      {children}
    </div>
  )
}

/** Reads the kit only when the renderer does, inside its boundary: a kit's own getters can throw. */
const withMissingType = (kit: RendererKit): Required<RendererKit> => ({
  get id() {
    return kit.id
  },
  get renderers() {
    return kit.renderers
  },
  get fallback() {
    return kit.fallback ?? MissingType
  },
})

const PROBLEMS = Object.entries(ACTION_PROBLEMS) as [keyof typeof ACTION_PROBLEMS, string][]

const inARow = (notes: readonly (string | Word)[]): Message =>
  notes.flatMap((note, at) => (at === 0 ? [note] : [' ', note]))

export function Canvas({
  api,
  kit,
  rendererKit,
  drag,
  onNudge,
  viewport,
  fixedSize,
  language,
  nonce,
  preview,
  onPreview,
  toolbar,
  more,
}: CanvasProps): ReactNode {
  const wording = useWording()
  const { say } = wording
  // With no words of the host's, the renderer's own notice already says it.
  const ownNotice = wording === ENGLISH_WORDING
  const drawingKit = useMemo(
    () => (ownNotice ? rendererKit : withMissingType(rendererKit)),
    [ownNotice, rendererKit],
  )
  const diagnosticsId = useId()
  const moreId = useId()
  const [diagnostics, setDiagnostics] = useState(false)

  const steps = useMemo(() => contextValues(api.document.root, 'step'), [api.document.root])
  const [step, setStep] = useState<JsonValue | undefined>(undefined)

  const current = step !== undefined && steps.some((value) => same(value, step)) ? step : steps[0]
  const context = useMemo<FormContext | undefined>(
    () => (current === undefined ? undefined : { step: current }),
    [current],
  )
  const messages = useMemo(
    () => bundleFor(api.document.translations, language ?? api.document.defaultLanguage),
    [api.document.defaultLanguage, api.document.translations, language],
  )
  const [data, setData] = useState<FormData>({})
  // What `data` becomes: a field's own action runs in the event that changes it.
  const dataRef = useRef(data)
  const [validated, setValidated] = useState(false)
  const [actionNote, setActionNote] = useAnnouncement()
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set())
  const [hover, setHover] = useState<{ key: string | undefined; row: string | undefined }>({
    key: undefined,
    row: undefined,
  })

  const [clicked, setClicked] = useState<{ key: string | undefined; row: string | undefined }>({
    key: undefined,
    row: undefined,
  })
  const hoverKey = hover.key
  const selectedRow = clicked.key === api.selectedKey ? clicked.row : undefined

  const frameWidth = fixedSize?.width ?? FRAME_WIDTH[viewport]

  const selected = api.selectedNode
  const selectedKey = api.selectedKey

  const parent = useMemo(
    () =>
      selectedKey && selectedKey !== api.document.root.key
        ? findParent(api.document.root, selectedKey)
        : undefined,
    [api.document.root, selectedKey],
  )

  const { addComponent, duplicateComponent, removeComponent } = api
  const [moves, setMoves] = useState(0)
  const selectionActions = useMemo(() => {
    if (!selected || !selectedKey || !parent) return undefined
    const index = parent.children?.findIndex((child) => child.key === selectedKey) ?? -1
    if (index === -1) return undefined

    return {
      canMoveUp: index > 0,
      canMoveDown: index < (parent.children?.length ?? 0) - 1,
      onMove: (direction: 'up' | 'down') => {
        onNudge(selectedKey, direction)
        setMoves((count) => count + 1)
      },
      onDuplicate: () => duplicateComponent(selectedKey),
      onAddSibling: () => {
        const def = indexKit(kit).get(selected.type)
        if (def) addComponent(def, parent.key, index + 1)
      },
      onRemove: () => removeComponent(selectedKey),
    }
  }, [
    selected,
    selectedKey,
    parent,
    kit,
    addComponent,
    duplicateComponent,
    onNudge,
    removeComponent,
  ])

  const selectedType = api.selectedNode?.type
  const selectedDef = useMemo(
    () => (selectedType === undefined ? undefined : indexKit(kit).get(selectedType)),
    [kit, selectedType],
  )

  const surfaceRef = useRef<HTMLDivElement>(null)
  const stepSelectRef = useRef<HTMLSelectElement>(null)
  const shownStep = useRef(current)
  /** Whether the last click in Preview was on a link within the page. */
  const onPageLink = useRef(false)
  /** Whether such a click ran the check whose result is about to be drawn. */
  const throughLink = useRef(false)
  useEffect(() => {
    // Turning Preview on changes no step, so focus stays on its button.
    if (same(shownStep.current, current)) return
    shownStep.current = current
    if (!preview || current === undefined) return
    if (surfaceRef.current) surfaceRef.current.scrollTop = 0
    stepSelectRef.current?.focus({ preventScroll: true })
    if (throughLink.current && stepSelectRef.current) keepFocusThroughLink(stepSelectRef.current)
  }, [current, preview])
  const showFirstError = useRef(false)

  const errors = useMemo(() => {
    if (!preview) return NO_ERRORS

    const all = validateForm(api.document.root, data, { context, messages })
    if (validated) return all

    // Before a submit, only touched `autoValidate` fields: docs/spec/06-inspector.md.
    // Errors use node keys; touched values use data keys in the same row path.
    const eager = autoValidateKeys(api.document.root)
    let shown: FormErrors | undefined
    for (const address of Object.keys(all)) {
      const decoded = decodeAddress(address)
      const key = decoded?.key ?? address
      const node = findNode(api.document.root, key)
      const dataAddress = node && decoded ? addressOf(decoded.path, dataKeyOf(node)) : address
      if (!eager.has(key) || !touched.has(dataAddress)) continue

      const message = all[address]
      if (message === undefined) continue
      shown ??= {}
      shown[address] = message
    }
    return shown ?? NO_ERRORS
  }, [preview, validated, api.document.root, data, touched, context, messages])

  // No dependency list: a check that finds what the last one found leaves `errors` as it was.
  useEffect(() => {
    const followed = throughLink.current
    throughLink.current = false
    if (!showFirstError.current) return
    showFirstError.current = false
    const surface = surfaceRef.current
    if (!surface || !focusFirstError(surface, errors) || !followed) return
    const { activeElement } = surface.getRootNode() as Document | ShadowRoot
    keepFocusThroughLink(activeElement as HTMLElement)
  })

  const onChange = useCallback(
    (address: string, value: JsonValue) => {
      setActionNote('')
      dataRef.current = applyChange(dataRef.current, address, value)
      setData(dataRef.current)
      setTouched((t) => (t.has(address) ? t : new Set(t).add(address)))
    },
    [setActionNote],
  )

  // An edit made in Preview, such as Undo, can make the note untrue. A layout effect, so it runs
  // before the effects that raise `onMount` and `onUnmount`, whose notes are about the edit.
  useLayoutEffect(() => {
    setActionNote('')
  }, [api.document.root, setActionNote])

  const checkAnswers = useCallback(() => {
    const scopes = steps.length ? steps.map((value) => ({ step: value })) : [context]
    const results = scopes.map((scope) =>
      validateForm(api.document.root, dataRef.current, { context: scope, messages }),
    )
    const count = new Set(results.flatMap((result) => Object.keys(result))).size
    const unchecked = steps.length >= MAX_CONTEXT_VALUES
    const notes: Word[] = []
    if (count > 0) notes.push(word('preview.invalid', { count }))
    if (unchecked) notes.push(word('preview.tooManySteps', { count: MAX_CONTEXT_VALUES }))
    if (notes.length === 0) notes.push(word('preview.valid'))
    setValidated(true)
    return {
      valid: count === 0 && !unchecked,
      invalidSteps: steps.filter((_, i) => Object.keys(results[i] ?? NO_ERRORS).length > 0),
      notes,
    }
  }, [steps, context, api.document.root, messages])

  /** What Preview says of a code action, by the text its effect carries: an effect holds only text. */
  const notRun = useRef(new Map<string, Word>())
  const onEffects = useCallback(
    (effects: Effect[], { event }: ActionDispatch) => {
      if (!preview) return
      const notes: (string | Word)[] = []
      const submitting = effects.some(
        (effect) => effect.kind === 'emit' && effect.event === 'submit',
      )
      if (submitting || effects.some((effect) => effect.kind === 'validate')) {
        const { valid, invalidSteps, notes: found } = checkAnswers()
        if (invalidSteps.length > 0) setStep(invalidSteps[0])
        // A change checks on every keystroke, and must not move the author out of the field. A new
        // step sends focus to the step switcher instead.
        showFirstError.current =
          event === 'onClick' && (invalidSteps.length === 0 || same(invalidSteps[0], current))
        throughLink.current = event === 'onClick' && onPageLink.current
        notes.push(...(valid && submitting ? [word('preview.submitted')] : found))
      }
      for (const effect of effects) {
        if (effect.kind === 'announce')
          notes.push(notRun.current.get(effect.message) ?? effect.message)
        else if (effect.kind === 'emit' && effect.event !== 'submit')
          notes.push(word('preview.event', { event: effect.event }))
        else if (effect.kind !== 'emit' && effect.kind !== 'validate')
          notes.push(word('preview.action', { action: BUILTIN_NAMES[effect.kind] }))
      }
      setActionNote(inARow(notes))
    },
    [preview, checkAnswers, current, setActionNote],
  )

  /**
   * Runs no code: an effect list that only says so keeps the event's other actions working, where
   * no evaluator would skip the action without a word.
   */
  const reported = useRef<{ invocation?: ActionInvocation; at: number }>({ at: 0 })
  const evaluateAction = useCallback<ActionEvaluator>(
    (_body, _data, _context, _params, invocation) => {
      // One run passes the same invocation to each of the event's code actions, in their order.
      const at = reported.current.invocation === invocation ? reported.current.at + 1 : 0
      reported.current = { invocation, at }
      const refs = findNode(api.document.root, invocation.nodeKey)?.events?.[invocation.event] ?? []
      const name = refs.filter((ref) => ref.type === 'code')[at]?.name
      const note =
        name === undefined
          ? word('preview.codeActionUnnamed')
          : word('preview.codeAction', { action: name })
      const message = say(note)
      notRun.current.set(message, note)
      return [{ kind: 'announce', message }]
    },
    [api.document.root, say],
  )

  // Unlike an action, stays on a step that has an error: docs/spec/05-canvas.md, "Preview".
  const onValidate = useCallback(() => {
    const { invalidSteps, notes } = checkAnswers()
    if (invalidSteps.length > 0 && !invalidSteps.some((value) => same(value, current)))
      setStep(invalidSteps[0])
    setActionNote(inARow(notes))
  }, [checkAnswers, current, setActionNote])

  const onActionError = useCallback(
    (message: string) => {
      const problem = PROBLEMS.find(([, text]) => text === message)?.[0]
      setActionNote(word('preview.actionFailed', { problem: problem ? word(problem) : message }))
    },
    [setActionNote],
  )

  const { select } = api
  const { state: dragState, begin, dragged, consumeClick } = drag

  const measure = useCallback((): Locate<DropTarget> | undefined => {
    const surface = surfaceRef.current
    if (!surface || preview) return undefined
    const defs = indexKit(kit)
    const candidates = measureTree(
      surface,
      api.document.root,
      (type) => defs.get(type)?.container === true,
    )
    const origin = originOf(surface)
    const shows = visiblePart(surface)
    return (clientX, clientY, draggedKey) => {
      if (!shows(clientX, clientY)) return undefined
      const [x, y] = toLocal(origin, clientX, clientY)
      return resolveDrop(candidates, x, y, draggedKey)
    }
  }, [api.document.root, kit, preview])

  const dropTarget = useDropZone('canvas', surfaceRef, drag, measure)

  const onMouseDownCapture = useCallback((event: MouseEvent) => {
    if (isOwnChrome(event.target)) return
    event.preventDefault()
    event.stopPropagation()
  }, [])

  const selectFrom = useCallback(
    (target: EventTarget) => {
      const key = keyFromEventTarget(target)
      select(key)
      setClicked({ key, row: rowFromEventTarget(target) })
    },
    [select],
  )

  const pressedDisabled = useRef<Element | null>(null)
  const onPointerDownCapture = useCallback(
    (event: ReactPointerEvent) => {
      pressedDisabled.current = null
      if (isOwnChrome(event.target)) return
      // Primary button only: a drifting right-press would move the component
      // under its own context menu.
      if (event.button !== 0) return
      pressedDisabled.current = disabledControl(event.target)

      event.preventDefault()

      const key = keyFromEventTarget(event.target)
      if (!key || key === api.document.root.key) return
      begin({ kind: 'move', key, label: key }, event)
    },
    [api.document.root.key, begin],
  )

  // A browser sends no click from a disabled control, so the release selects it.
  const onPointerUpCapture = (event: ReactPointerEvent): void => {
    const pressed = pressedDisabled.current
    pressedDisabled.current = null
    if (pressed && !dragged() && disabledControl(event.target) === pressed) selectFrom(event.target)
  }

  const onKeyDownCapture = useCallback((event: ReactKeyboardEvent) => {
    if (isOwnChrome(event.target)) return

    const shellShortcut =
      (event.ctrlKey || event.metaKey) && ['z', 'y', 'd'].includes(event.key.toLowerCase())
    const navigational =
      event.key === 'Tab' ||
      event.key === 'Escape' ||
      event.key.startsWith('Arrow') ||
      shellShortcut
    if (navigational) return
    event.preventDefault()
    event.stopPropagation()
  }, [])

  const onClickCapture = useCallback(
    (event: MouseEvent) => {
      if (isOwnChrome(event.target)) return
      // A checkbox ticks on the click itself, whatever happened to the `mousedown`.
      event.preventDefault()
      event.stopPropagation()
      if (consumeClick()) return
      selectFrom(event.target)
    },
    [consumeClick, selectFrom],
  )

  const editing = !preview

  const form = useMemo(
    () => (
      <FormRenderer
        document={api.document}
        rendererKit={drawingKit}
        data={data}
        errors={errors}
        revealHidden={editing}
        context={context}
        navigation={
          preview && current !== undefined
            ? {
                path: 'step',
                // Before the step changes: the renderer focuses the step it opens, and can
                // scroll the host page to it, only while nothing else has focus.
                onNavigate: (value: JsonValue) => {
                  stepSelectRef.current?.focus({ preventScroll: true })
                  setStep(value)
                },
              }
            : undefined
        }
        onChange={onChange}
        evaluateAction={preview ? evaluateAction : undefined}
        onEffects={preview ? onEffects : undefined}
        onActionError={preview ? onActionError : undefined}
        language={language}
        device={viewport}
        nonce={nonce}
      />
    ),
    [
      nonce,
      api.document,
      drawingKit,
      data,
      errors,
      editing,
      context,
      preview,
      current,
      onChange,
      evaluateAction,
      onEffects,
      onActionError,
      language,
      viewport,
    ],
  )

  /**
   * For a control whose result is on the form or in the note, which the drawer covers. Before the
   * result: a live region that changes behind an open modal is not read out.
   */
  const closeMore = (): void => more.current?.close()

  const tools = preview && (
    <>
      <PreviewData data={data} />
      <button
        type="button"
        onClick={() => {
          closeMore()
          onValidate()
        }}
      >
        <Say word={word('canvas.validate')} />
      </button>
      <button
        type="button"
        onClick={() => {
          closeMore()
          dataRef.current = {}
          setData(dataRef.current)
          setTouched(new Set())
          setValidated(false)
          setActionNote('')
        }}
      >
        <Say word={word('canvas.clearData')} />
      </button>
      <button
        type="button"
        aria-expanded={diagnostics}
        aria-controls={diagnosticsId}
        onClick={() => {
          closeMore()
          setDiagnostics((shown) => !shown)
        }}
      >
        <Say word={word('canvas.diagnostics')} />
      </button>
    </>
  )

  return (
    <div className="fs-canvas__inner">
      <div className={'fs-canvas__bar' + (toolbar ? ' fs-canvas__bar--row' : '')}>
        <button
          className={'fs-canvas__preview' + (preview ? '' : ' is-primary')}
          type="button"
          onClick={() => {
            onPreview(!preview)
            if (preview) setStep(undefined)
            setDiagnostics(false)
            setValidated(false)
            setActionNote('')
            setHover({ key: undefined, row: undefined })
          }}
        >
          <Say word={word(preview ? 'canvas.edit' : 'canvas.preview')} />
        </button>

        {steps.length > 1 && (
          <label className="fs-canvas__step">
            <span className="fs-canvas__step-name">
              <Say word={word('canvas.step')} />
            </span>
            <select
              ref={stepSelectRef}
              className="fs-canvas__step-choice"
              value={JSON.stringify(current) ?? ''}
              onChange={(e) => setStep(steps[e.target.selectedIndex])}
            >
              {steps.map((name) => (
                <option key={JSON.stringify(name)} value={JSON.stringify(name)}>
                  {jsonToString(name)}
                </option>
              ))}
            </select>
          </label>
        )}

        {toolbar ? (
          <>
            <button
              type="button"
              className="fs-more__open"
              aria-haspopup="dialog"
              aria-controls={moreId}
              onClick={() => more.current?.showModal()}
            >
              <Say word={word('canvas.more')} />
            </button>
            <Drawer
              dialog={more}
              id={moreId}
              className="fs-more"
              name={word('canvas.moreControls')}
            >
              <div className="fs-more__tools">{tools}</div>
              {toolbar}
            </Drawer>
          </>
        ) : (
          tools
        )}
      </div>

      {preview && (
        <div className="fs-canvas__notice" role="status">
          {actionNote}
        </div>
      )}

      {editing && api.document.root.children?.length === 0 && (
        <div className="fs-canvas__empty">
          <strong className="fs-empty__title">
            <Say word={word('canvas.emptyTitle')} />
          </strong>
          <span>
            <Say word={word('canvas.emptyHint')} />
          </span>
        </div>
      )}

      <div
        ref={surfaceRef}
        className={'fs-canvas__surface' + (preview ? ' is-preview' : '')}
        {...(editing
          ? {
              onMouseDownCapture,
              onPointerDownCapture,
              onPointerUpCapture,
              onClickCapture,
              onKeyDownCapture,
              // The row too: without it `nodeElement` outlines a repeater's row 0.
              onPointerOver: (event: ReactPointerEvent) =>
                setHover({
                  key: keyFromEventTarget(event.target),
                  row: rowFromEventTarget(event.target),
                }),
              onPointerLeave: () => setHover({ key: undefined, row: undefined }),
            }
          : {
              onClickCapture: (event: MouseEvent) => {
                onPageLink.current = followsLinkWithinPage(event)
              },
            })}
      >
        <div
          className="fs-canvas__frame"
          // For a form that cannot declare its own, when its default language is not one it lists.
          lang={api.document.defaultLanguage}
          data-fs-viewport={fixedSize ? 'fixed' : viewport}
          style={
            frameWidth === undefined
              ? undefined
              : { width: frameWidth, minHeight: fixedSize?.height }
          }
        >
          {fixedSize && (
            <div
              className="fs-canvas__page-guide"
              aria-hidden="true"
              style={{ height: fixedSize.height }}
            />
          )}
          {form}
        </div>

        {editing && (
          <SelectionLayer
            surfaceRef={surfaceRef}
            document={api.document}
            rendererKit={rendererKit}
            selectedKey={api.selectedKey}
            {...(selectedRow ? { selectedRow } : {})}
            selectedLabel={selectedDef?.label ?? selectedType}
            labelLanguage={
              selectedDef && markNames(kit, wording.language)(selectedDef, selectedDef.label)
            }
            hoverKey={dragState ? undefined : hoverKey}
            moves={moves}
            {...(dragState || hover.row === undefined ? {} : { hoverRow: hover.row })}
            {...(selectionActions ? { actions: selectionActions } : {})}
          />
        )}

        {editing && dropTarget && (
          <div
            className={'fs-drop' + (dropTarget.empty ? ' fs-drop--empty' : ' fs-drop--bar')}
            style={{
              top: dropTarget.indicator.top,
              left: dropTarget.indicator.left,
              width: dropTarget.indicator.width,
              height: dropTarget.indicator.height,
            }}
          />
        )}
      </div>

      {preview && (
        <div id={diagnosticsId} className="fs-canvas__data" hidden={!diagnostics}>
          <section>
            <h2 className="fs-panel__heading">
              <Say word={word('canvas.data')} />
            </h2>
            <pre tabIndex={0} role="group" aria-label={say(word('canvas.data'))}>
              {JSON.stringify(data, null, 2)}
            </pre>
          </section>
          <section>
            <h2 className="fs-panel__heading">
              <Say word={word('canvas.errors')} />
            </h2>
            <pre tabIndex={0} role="group" aria-label={say(word('canvas.errors'))}>
              {JSON.stringify(errors, null, 2)}
            </pre>
          </section>
        </div>
      )}
    </div>
  )
}
