import { useId, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { HTMLAttributes, ReactElement, ReactNode, RefObject } from 'react'
import { findLanguage, flatten, indexKit, languageTag, languagesOf } from '@willowforms/core'
import type { ComponentDef, Device, FormDocument, IconName, Kit } from '@willowforms/core'
import type { RendererKit } from '@willowforms/renderer'

import { useAnnouncement } from './announce.js'
import { dragLabel, dragLanguage, useDrag } from './drag.js'
import type { DragSource, DropCommit } from './drag.js'
import { Icon } from './Icon.js'
import { describeDuplicate, nudge } from './keyboard.js'
import type { Direction } from './keyboard.js'
import { markNames, spokenNames } from './language.js'
import { movedTooDeep, notAdded, wouldNestTooDeep } from './nesting.js'
import {
  DEFAULT_FIXED_SIZE,
  FixedCanvasControls,
  deviceAtWidth,
  fixedDimensions,
} from './FixedCanvas.js'
import type { FixedCanvasSize } from './FixedCanvas.js'
import { ResponsivePanel, useNarrowShell } from './ResponsivePanel.js'
import { PanelResize, PaneWidth, paneName, usePanelWidths } from './PanelResize.js'
import { Canvas, canvasSwallowsFocus } from './panels/Canvas.js'
import type { Viewport } from './panels/Canvas.js'
import { DocumentDialog } from './panels/DocumentDialog.js'
import { Inspector } from './panels/Inspector.js'
import { LeftPane } from './panels/LeftPane.js'
import { useDesigner } from './store.js'
import type { DesignerApi } from './store.js'
import { Say, WordOption, WordingProvider, useWording } from './words/Say.js'
import { word } from './words/words.js'
import type { DesignerWording, Message, Word } from './words/words.js'

export interface DesignerProps {
  /** Read once at mount. To load another form, remount with a different React key. */
  initialDocument: FormDocument
  kit: Kit
  /** Canvas renderers for the same kit. */
  rendererKit: RendererKit
  /**
   * Called once at mount with `initialDocument` itself (twice under StrictMode in development), then
   * on every change.
   */
  onChange?: ((document: FormDocument) => void) | undefined
  /**
   * The toolbar shows a Save button only when this is passed: WillowForms does not persist. See
   * [the shell contract](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/04-shell.md#toolbar).
   */
  onSave?: ((document: FormDocument) => void) | undefined
  /**
   * Controlled colour mode for the designer chrome, not the form on the canvas: a renderer kit owns
   * its own theme, which a host can mirror from `onThemeChange`.
   */
  theme?: DesignerTheme | undefined
  onThemeChange?: ((theme: DesignerTheme) => void) | undefined
  /**
   * The canvas draws authored `css` from one `<style>` element, which a `style-src` without
   * `'unsafe-inline'` drops silently. Pass the nonce the page's policy names.
   */
  nonce?: string | undefined
  /**
   * False turns off editing raw CSS, expressions, JSON and code action source. What a document
   * already holds is kept. Not a security control: an imported file can still carry any of them. See
   * [the public API](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/12-api.md#embedding-the-designer).
   */
  rawEditing?: boolean | undefined
  /**
   * The designer's own words in another language; English without it. A word left out shows in
   * English. It may change while the designer is open. See
   * [the public API](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/12-api.md#the-designers-own-words).
   */
  wording?: DesignerWording | undefined
}

/**
 * `system` is the absence of the attribute, not a third palette: the stylesheet already answers
 * `prefers-color-scheme`. See [the theming contract](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/11-theming.md).
 */
export type DesignerTheme = 'system' | 'light' | 'dark'

export function Designer({ wording, ...shell }: DesignerProps): ReactElement {
  return (
    <WordingProvider wording={wording}>
      <Shell {...shell} />
    </WordingProvider>
  )
}

function Shell({
  initialDocument,
  kit,
  rendererKit,
  onChange,
  onSave,
  theme: controlledTheme,
  onThemeChange,
  nonce,
  rawEditing = true,
}: Omit<DesignerProps, 'wording'>): ReactElement {
  const wording = useWording()
  const { say } = wording
  const idBase = useId()
  const api = useDesigner(initialDocument)

  const emit = useRef(onChange)
  useEffect(() => {
    emit.current = onChange
  }, [onChange])

  useEffect(() => {
    emit.current?.(api.document)
  }, [api.document])

  const shellRef = useRef<HTMLDivElement>(null)
  const narrow = useNarrowShell(shellRef)
  const [preview, setPreview] = useState(false)
  /** Preview on a narrow page has one row of controls, so the form gets the height. */
  const oneRow = narrow && preview
  const more = useRef<HTMLDialogElement>(null)
  const focusHandlers = useFocusKeptIn(shellRef, oneRow)
  const [drawer, setDrawer] = useState<'left' | 'right' | undefined>()

  const [jsonOpen, setJsonOpen] = useState(false)

  const [announcement, announce] = useAnnouncement({ forgetOnNewWording: true })

  // Through `useAnnouncement`, so the same failure twice in a row is read out again.
  const [refusal, setRefusal] = useAnnouncement()

  const refuse = useCallback(
    (reason: Word) => {
      setRefusal(reason)
      // An open drawer covers the message.
      setDrawer(undefined)
    },
    [setRefusal],
  )

  /**
   * A kit's `defaultRenderWhen` can throw, and the add then leaves the document unchanged. The
   * author is told in the shell; the error is rethrown on a timer so its kit's author still sees it
   * uncaught.
   */
  const added = useCallback(
    (component: string | Word, add: () => boolean): boolean => {
      try {
        const done = add()
        if (done) setRefusal('')
        else refuse(notAdded(component, api.document.root))
        return done
      } catch (error) {
        refuse(
          word('component.notAdded', {
            component,
            error: error instanceof Error ? error.message : String(error),
          }),
        )
        setTimeout(() => {
          throw error
        })
        return false
      }
    },
    [api, refuse, setRefusal],
  )

  const moveComponent = useCallback(
    (key: string, parentKey: string, index?: number): boolean => {
      const done = api.moveComponent(key, parentKey, index)
      if (done) setRefusal('')
      else if (wouldNestTooDeep(api.document.root, key, parentKey)) refuse(movedTooDeep(key))
      return done
    },
    [api, refuse, setRefusal],
  )

  const commitDrop = useCallback(
    (source: DragSource, target: DropCommit) => {
      if (source.kind === 'new') {
        if (
          added(source.def.label, () =>
            api.addComponent(source.def, target.parentKey, target.index),
          )
        ) {
          announce(
            word('component.addedTo', {
              component: source.def.label,
              container: target.parentKey,
            }),
          )
        }
      } else if (moveComponent(source.key, target.parentKey, target.index)) {
        announce(word('component.movedTo', { component: source.key, container: target.parentKey }))
      }
    },
    [added, api, announce, moveComponent],
  )

  const selectFromCanvas = useCallback(
    (key: string | undefined) => {
      api.select(key)
      announce(key ? word('component.selected', { component: key }) : word('selection.cleared'))
    },
    [api, announce],
  )

  const canvasApi = useMemo(
    () => ({
      ...api,
      select: selectFromCanvas,
      addComponent: (def: ComponentDef, parentKey?: string, index?: number) => {
        const done = added(def.label, () => api.addComponent(def, parentKey, index))
        if (done) announce(word('component.added', { component: def.label }))
        return done
      },
      duplicateComponent: (key: string) => {
        const copy = api.duplicateComponent(key)
        announce(describeDuplicate(key, copy))
        return copy
      },
      removeComponent: (key: string) => {
        const removed = api.removeComponent(key)
        if (removed) {
          announce(word('component.removed', { component: key }))
          // The button that did it goes with the component, and focus with the button.
          shellRef.current?.focus({ preventScroll: true })
        }
        return removed
      },
    }),
    [added, announce, api, selectFromCanvas],
  )

  const nudgeFromCanvas = useCallback(
    (key: string, direction: Direction) => {
      const defs = indexKit(kit)
      const { said } = nudge(
        flatten(api.document.root),
        key,
        direction,
        (type) => defs.get(type)?.container === true,
        moveComponent,
      )
      announce(said)
    },
    [announce, api, kit, moveComponent],
  )

  const drag = useDrag(commitDrop)

  useKeyboardShortcuts(api, shellRef, announce, drag.state !== undefined)

  const [viewport, setViewport] = useState<Viewport>('desktop')
  const [fixed, setFixed] = useState(false)
  const [fixedSize, setFixedSize] = useState(DEFAULT_FIXED_SIZE)
  const dimensions = fixedDimensions(fixedSize)
  const [uncontrolledTheme, setUncontrolledTheme] = useState<DesignerTheme>('system')
  const theme = controlledTheme ?? uncontrolledTheme
  const chooseTheme = useCallback(
    (next: DesignerTheme) => {
      if (controlledTheme === undefined) setUncontrolledTheme(next)
      onThemeChange?.(next)
    },
    [controlledTheme, onThemeChange],
  )

  const [styleDevice, setStyleDevice] = useState<Device>('any')

  const [collapsed, setCollapsed] = useState({ left: false, right: false })
  const { widths, resize } = usePanelWidths()
  const toggle = useCallback((side: 'left' | 'right') => {
    setCollapsed((current) => ({ ...current, [side]: !current[side] }))
  }, [])

  const [language, setLanguage] = useState<string | undefined>(undefined)

  /*
   * A removed language would render every translation as its raw key. Derived
   * rather than corrected in an effect, so no frame shows that.
   */
  const languages = languagesOf(api.document)
  const stillThere = language !== undefined && findLanguage(languages, language) !== undefined
  const activeLanguage = stillThere ? language : undefined

  /*
   * Forgotten as well as masked, or re-adding the language later jumps the
   * canvas back to it. Set during render: an effect would paint the stale frame
   * first.
   */
  if (language !== undefined && !stillThere) setLanguage(undefined)

  const toolbar = (
    <Toolbar
      api={api}
      onOpenJson={() => setJsonOpen(true)}
      viewport={fixed ? 'fixed' : viewport}
      fixedSize={fixedSize}
      onFixedSize={(next) => {
        setFixedSize(next)
        setStyleDevice(deviceAtWidth(fixedDimensions(next).width))
      }}
      onViewport={(next) => {
        setFixed(next === 'fixed')
        if (next !== 'fixed') setViewport(next)
        setStyleDevice(next === 'fixed' ? deviceAtWidth(dimensions.width) : next)
      }}
      theme={theme}
      onTheme={chooseTheme}
      language={activeLanguage}
      onLanguage={setLanguage}
      {...(onSave
        ? {
            onSave: () => {
              // A host may answer on its page, which the drawer covers.
              more.current?.close()
              onSave(api.document)
            },
          }
        : {})}
    />
  )

  return (
    <div
      ref={shellRef}
      tabIndex={-1}
      {...focusHandlers}
      onPointerDown={(event) => {
        const target = event.target
        /*
         * Except canvas elements, which the canvas stops from focusing while editing: without that
         * exception the shell never gets focus and the shortcuts go dead after a canvas click.
         */
        if (
          target instanceof Element &&
          !canvasSwallowsFocus(target) &&
          target.closest(
            'input, textarea, select, button, a[href], [tabindex]:not([tabindex="-1"])',
          )
        ) {
          return
        }
        shellRef.current?.focus({ preventScroll: true })
      }}
      className="fs-shell"
      lang={wording.language}
      data-fs-preview={preview || undefined}
      data-testid="willowforms-designer"
      {...(theme === 'system' ? {} : { 'data-fs-theme': theme })}
    >
      {!oneRow && toolbar}
      {narrow && !preview && (
        <nav className="fs-mobile-panels" aria-label={say(word('region.panes'))}>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-controls={idBase + '-left'}
            onClick={() => setDrawer('left')}
          >
            <Say word={paneName('left')} />
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-controls={idBase + '-right'}
            onClick={() => setDrawer('right')}
          >
            <Say word={paneName('right')} />
          </button>
        </nav>
      )}
      {refusal !== '' && (
        <div className="fs-add-error">
          <p className="fs-add-error__text" role="alert">
            {refusal}
          </p>
          <button
            type="button"
            onClick={() => {
              setRefusal('')
              // The button unmounts with the strip, which would leave focus, and the shortcuts, on the page.
              shellRef.current?.focus({ preventScroll: true })
            }}
          >
            <Say word={word('message.dismiss')} />
          </button>
        </div>
      )}
      <div className="fs-body" data-fs-desktop-editing={(!narrow && !preview) || undefined}>
        {!preview && !narrow && (
          <PaneHandle
            side="left"
            controls={idBase + '-left'}
            collapsed={collapsed.left}
            onToggle={() => toggle('left')}
          />
        )}

        <ResponsivePanel
          id={idBase + '-left'}
          side="left"
          narrow={narrow}
          width={widths.left}
          onClose={() => setDrawer(undefined)}
          hidden={preview || (narrow ? drawer !== 'left' : collapsed.left)}
        >
          <LeftPane
            api={api}
            kit={kit}
            rawEditing={rawEditing}
            drag={drag}
            announce={announce}
            onMove={moveComponent}
            onAdd={(def) => {
              if (added(def.label, () => api.addComponent(def, api.selectedKey))) {
                announce(word('component.added', { component: def.label }))
                setDrawer(undefined)
              }
            }}
            onAddPreset={(preset) => {
              if (added(preset.label, () => api.addPreset(preset.id, kit, api.selectedKey))) {
                announce(word('component.added', { component: preset.label }))
                setDrawer(undefined)
              }
            }}
            onDragStart={(def, event) => {
              if (!narrow) drag.begin({ kind: 'new', def }, event)
            }}
          />
          {!narrow && (
            <PaneWidth
              side="left"
              controls={idBase + '-left'}
              onResize={(width, save) => resize('left', width, save)}
              announce={announce}
            />
          )}
        </ResponsivePanel>

        {!preview && !narrow && !collapsed.left && (
          <PanelResize
            side="left"
            controls={idBase + '-left'}
            preferred={widths.left}
            onResize={(width, save) => resize('left', width, save)}
          />
        )}

        <main className="fs-canvas" aria-label={say(word('region.canvas'))}>
          <Canvas
            api={canvasApi}
            kit={kit}
            rendererKit={rendererKit}
            drag={drag}
            onNudge={nudgeFromCanvas}
            viewport={fixed ? deviceAtWidth(dimensions.width) : viewport}
            fixedSize={fixed ? dimensions : undefined}
            preview={preview}
            onPreview={(next) => {
              setPreview(next)
              // It is about an edit, and Preview makes none.
              if (next) setRefusal('')
            }}
            language={activeLanguage}
            nonce={nonce}
            toolbar={oneRow && toolbar}
            more={more}
          />
        </main>

        {!preview && !narrow && !collapsed.right && (
          <PanelResize
            side="right"
            controls={idBase + '-right'}
            preferred={widths.right}
            onResize={(width, save) => resize('right', width, save)}
          />
        )}

        <ResponsivePanel
          id={idBase + '-right'}
          side="right"
          narrow={narrow}
          width={widths.right}
          onClose={() => setDrawer(undefined)}
          hidden={preview || (narrow ? drawer !== 'right' : collapsed.right)}
        >
          <Inspector
            api={api}
            kit={kit}
            rawEditing={rawEditing}
            device={styleDevice}
            onDevice={(next) => {
              if (next !== 'any') {
                setViewport(next)
                setFixed(false)
              }
              setStyleDevice(next)
            }}
          />
          {!narrow && (
            <PaneWidth
              side="right"
              controls={idBase + '-right'}
              onResize={(width, save) => resize('right', width, save)}
              announce={announce}
            />
          )}
        </ResponsivePanel>

        {!preview && !narrow && (
          <PaneHandle
            side="right"
            controls={idBase + '-right'}
            collapsed={collapsed.right}
            onToggle={() => toggle('right')}
          />
        )}
      </div>

      <div className="fs-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <DocumentDialog
        open={jsonOpen}
        document={api.document}
        rawEditing={rawEditing}
        onClose={() => setJsonOpen(false)}
        onReplace={api.replaceDocument}
      />

      {drag.state && (
        <div
          className="fs-drag-label"
          lang={dragLanguage(drag.state.source, markNames(kit, wording.language))}
          style={{ top: drag.state.y, left: drag.state.x }}
          aria-hidden="true"
        >
          {dragLabel(drag.state.source)}
        </div>
      )}
    </div>
  )
}

function PaneHandle({
  side,
  controls,
  collapsed,
  onToggle,
}: {
  side: 'left' | 'right'
  controls: string
  collapsed: boolean
  onToggle: () => void
}): ReactNode {
  const { attrs } = useWording()
  const label = word(collapsed ? 'pane.show' : 'pane.hide', { pane: paneName(side) })
  const pointsStart = side === 'left' ? !collapsed : collapsed
  return (
    <button
      type="button"
      className={'fs-pane-handle fs-pane-handle--' + side}
      aria-expanded={!collapsed}
      aria-controls={controls}
      {...attrs({ 'aria-label': label, title: label })}
      onClick={onToggle}
    >
      <span className={'fs-pane-handle__glyph' + (pointsStart ? ' is-flipped' : '')}>
        <Icon name="chevron" size={14} />
      </span>
    </button>
  )
}

const VIEWPORTS: { id: Viewport | 'fixed'; label: Word; icon: IconName }[] = [
  { id: 'desktop', label: word('viewport.desktop'), icon: 'screen' },
  { id: 'tablet', label: word('viewport.tablet'), icon: 'tablet' },
  { id: 'mobile', label: word('viewport.mobile'), icon: 'mobile' },
  { id: 'fixed', label: word('viewport.fixed'), icon: 'file' },
]

function Toolbar({
  api,
  onOpenJson,
  onSave,
  viewport,
  onViewport,
  fixedSize,
  onFixedSize,
  theme,
  onTheme,
  language,
  onLanguage,
}: {
  api: DesignerApi
  onOpenJson: () => void
  onSave?: () => void
  viewport: Viewport | 'fixed'
  onViewport: (next: Viewport | 'fixed') => void
  fixedSize: FixedCanvasSize
  onFixedSize: (size: FixedCanvasSize) => void
  theme: DesignerTheme
  onTheme: (next: DesignerTheme) => void
  language: string | undefined
  onLanguage: (next: string | undefined) => void
}): ReactNode {
  const { say, attrs } = useWording()
  const idBase = useId()
  const languages = languagesOf(api.document)
  const names = spokenNames(languages)

  return (
    <header className="fs-toolbar">
      <h1 className="fs-toolbar__title" lang={api.document.defaultLanguage}>
        {api.document.name}
      </h1>
      <div className="fs-toolbar__actions">
        {/* Not `disabled`, which would drop focus at the last step. */}
        <button
          type="button"
          onClick={api.undo}
          aria-disabled={!api.canUndo}
          {...attrs({ 'aria-label': word('toolbar.undo') })}
        >
          <Say word={word('toolbar.undo')} />
        </button>
        <button
          type="button"
          onClick={api.redo}
          aria-disabled={!api.canRedo}
          {...attrs({ 'aria-label': word('toolbar.redo') })}
        >
          <Say word={word('toolbar.redo')} />
        </button>
        <button type="button" onClick={onOpenJson}>
          <Say word={word('toolbar.json')} />
        </button>

        {onSave && (
          <button type="button" onClick={onSave}>
            <Say word={word('toolbar.save')} />
          </button>
        )}

        {languages.length > 1 && (
          <div className="fs-toolbar__field">
            <label className="fs-visually-hidden" htmlFor={idBase + '-fs-toolbar-language'}>
              <Say word={word('toolbar.language')} />
            </label>
            <select
              id={idBase + '-fs-toolbar-language'}
              value={language ?? ''}
              onChange={(e) => onLanguage(e.target.value || undefined)}
            >
              <WordOption value="" word={word('toolbar.defaultLanguage')} />
              {/* Keyed by position too: nothing dedupes `languages` by tag. */}
              {languages.map((entry, at) => (
                <option key={String(at) + ':' + languageTag(entry)} value={languageTag(entry)}>
                  {names[at]}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="fs-toolbar__field">
          <label className="fs-visually-hidden" htmlFor={idBase + '-fs-toolbar-theme'}>
            <Say word={word('toolbar.theme')} />
          </label>
          <select
            id={idBase + '-fs-toolbar-theme'}
            value={theme}
            onChange={(e) => {
              const chosen = e.target.value
              if (chosen === 'system' || chosen === 'light' || chosen === 'dark') onTheme(chosen)
            }}
          >
            <WordOption value="system" word={word('theme.system')} />
            <WordOption value="light" word={word('theme.light')} />
            <WordOption value="dark" word={word('theme.dark')} />
          </select>
        </div>

        <div className="fs-toolbar__group" role="group" aria-label={say(word('viewport.choose'))}>
          {VIEWPORTS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={'fs-toolbar__toggle' + (viewport === option.id ? ' is-active' : '')}
              aria-pressed={viewport === option.id}
              {...attrs({ title: option.label })}
              onClick={() => onViewport(option.id)}
            >
              <Icon name={option.icon} />
              <span className="fs-visually-hidden">
                <Say word={option.label} />
              </span>
            </button>
          ))}
        </div>
      </div>
      {viewport === 'fixed' && <FixedCanvasControls size={fixedSize} onChange={onFixedSize} />}
    </header>
  )
}

/**
 * Moving the controls to or from the one-row bar removes the one that has focus, and the browser
 * then puts focus on the page's body. This gives it to the shell instead.
 */
function useFocusKeptIn(
  shell: RefObject<HTMLDivElement | null>,
  oneRow: boolean,
): Pick<HTMLAttributes<HTMLDivElement>, 'onFocus' | 'onBlur'> {
  const focused = useRef<Element | undefined>(undefined)
  useLayoutEffect(() => {
    const element = shell.current
    if (!element || focused.current?.isConnected !== false) return
    // Not when something on the host's page has taken focus since.
    const { activeElement, body } = element.ownerDocument
    if (activeElement === body) element.focus({ preventScroll: true })
  }, [oneRow, shell])
  return {
    onFocus: (event) => {
      focused.current = event.target
    },
    // React does not report the blur of an element it removes.
    onBlur: ({ target }) => {
      // A window that loses focus blurs the element it keeps active.
      if (target.ownerDocument.activeElement !== target) focused.current = undefined
    },
  }
}

const TEXTLESS_INPUTS: ReadonlySet<string> = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
])

/** Whether the control edits text, which it has its own undo and Delete for. */
function editsText(target: Element): boolean {
  if (target instanceof HTMLInputElement) return !TEXTLESS_INPUTS.has(target.type)
  return (
    target.tagName === 'TEXTAREA' || (target instanceof HTMLElement && target.isContentEditable)
  )
}

function useKeyboardShortcuts(
  api: DesignerApi,
  shell: RefObject<HTMLDivElement | null>,
  announce: (message: Message) => void,

  isDragging: boolean,
): void {
  const { undo, redo, removeComponent, select, selectedKey } = api

  const dragging = useRef(isDragging)
  useEffect(() => {
    dragging.current = isDragging
  }, [isDragging])

  // A shortcut can remove the control it was pressed on. The browser then moves focus to the body,
  // outside the shell, where the next shortcut would not be heard.
  const pressedOn = useRef<Element | undefined>(undefined)
  useLayoutEffect(() => {
    const control = pressedOn.current
    pressedOn.current = undefined
    const element = shell.current
    if (!element || !control || control.isConnected) return
    if (element.contains(element.ownerDocument.activeElement)) return
    const home = element.querySelector<HTMLElement>('.fs-drawer[open] button') ?? element
    home.focus({ preventScroll: true })
  })

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (!target || editsText(target)) return

      // Only the shell's own: a dialog around it is the host's, open for the designer itself.
      if (target.closest('.fs-shell dialog[open]:not(.fs-drawer)')) return
      if (target.closest('.fs-shell[data-fs-preview="true"]')) return

      const mod = event.ctrlKey || event.metaKey

      const claim = (): void => {
        event.preventDefault()
        pressedOn.current = target
      }

      if (mod && event.key.toLowerCase() === 'z') {
        claim()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if (mod && event.key.toLowerCase() === 'y') {
        claim()
        redo()
        return
      }

      const backspaceIsSafe =
        target.classList.contains('fs-shell') || target.matches('[data-fs-tree-row]')

      if (event.key === 'Backspace' && !backspaceIsSafe) return

      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedKey) {
        claim()
        if (removeComponent(selectedKey))
          announce(word('component.removed', { component: selectedKey }))
        return
      }
      if (event.key === 'Escape' && selectedKey) {
        if (dragging.current) return
        // Escape closes an open drawer or an open list there.
        if (target.closest('.fs-drawer, select')) return

        claim()
        select(undefined)
        announce(word('selection.cleared'))
      }
    },
    [undo, redo, removeComponent, select, selectedKey, announce],
  )

  /*
   * Bound to the shell, not `window`, so the host page keeps its own Ctrl+Z, Delete, Backspace and
   * Escape.
   */
  useEffect(() => {
    const element = shell.current
    if (!element) return
    element.addEventListener('keydown', onKeyDown)
    return () => element.removeEventListener('keydown', onKeyDown)
  }, [onKeyDown, shell])
}
