/**
 * @vitest-environment jsdom
 */

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import type { ReactNode } from 'react'
import type { ComponentNode, FormDocument, Kit, Language } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from './Designer.js'
import type { DesignerProps } from './Designer.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}
function Field({ nodeProps, props }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{typeof props['label'] === 'string' ? props['label'] : ''}</div>
}

const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field } }

const kit: Kit = {
  id: 'fake',
  label: 'Fake',
  components: [
    {
      type: 'Screen',
      label: 'Screen',
      icon: 'screen',
      group: 'layout',
      container: true,
      root: true,
      defaultProps: {},
      props: [],
      events: [],
    },
    {
      type: 'Field',
      label: 'Field',
      icon: 'text',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [{ name: 'label', label: 'Label', editor: 'string', localizable: true }],
      events: ['onChange'],
    },
  ],
}

const ENGLISH: Language = { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }
const FRENCH: Language = { code: 'fr', name: 'French', bidi: 'ltr' }

function documentOf(languages: Language[]): FormDocument {
  const field: ComponentNode = {
    key: 'email',
    type: 'Field',
    props: { label: { kind: 'i18n', key: 'email_label' } },
  }
  return {
    version: '1',
    id: 'doc',
    name: 'Contact',
    root: { key: 'root', type: 'Screen', props: {}, children: [field] },
    actions: {},
    languages,
    defaultLanguage: 'en-US',
    translations: {
      'en-US': { email_label: 'Email' },
      fr: { email_label: 'Courriel' },
    },
    settings: {},
  }
}

interface Harness {
  user: ReturnType<typeof userEvent.setup>
  shell: HTMLElement
  latest: () => FormDocument
}

function setup(
  languages: Language[] = [ENGLISH, FRENCH],
  onSave?: (document: FormDocument) => void,
  viewProps?: Pick<DesignerProps, 'theme' | 'onThemeChange'>,
): Harness {
  const user = userEvent.setup()
  let current = documentOf(languages)
  const rendered = render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(document) => {
        current = document
      }}
      {...(onSave ? { onSave } : {})}
      {...viewProps}
    />,
  )
  const shell = rendered.container.querySelector<HTMLElement>('.fs-shell')
  if (!shell) throw new Error('no shell')
  return { user, shell, latest: () => current }
}

describe('the theme control', () => {
  it('sets no attribute at all for the system theme', () => {
    // Absence is how the stylesheet answers prefers-color-scheme. An explicit
    // "system" value would override the media query with nothing.
    const { shell } = setup()
    expect(shell.hasAttribute('data-fs-theme')).toBe(false)
  })

  it('forces light and dark', async () => {
    const { user, shell } = setup()
    const select = screen.getByLabelText('Designer theme')

    await user.selectOptions(select, 'dark')
    expect(shell.getAttribute('data-fs-theme')).toBe('dark')

    await user.selectOptions(select, 'light')
    expect(shell.getAttribute('data-fs-theme')).toBe('light')

    await user.selectOptions(select, 'system')
    expect(shell.hasAttribute('data-fs-theme')).toBe(false)
  })

  it('does not touch the document', async () => {
    const { user, latest } = setup()
    const before = JSON.stringify(latest())

    await user.selectOptions(screen.getByLabelText('Designer theme'), 'dark')

    expect(JSON.stringify(latest())).toBe(before)
  })

  it('can be controlled by a host and reports toolbar choices', async () => {
    const onThemeChange = vi.fn()
    const { user, shell } = setup([ENGLISH, FRENCH], undefined, {
      theme: 'dark',
      onThemeChange,
    })

    expect(shell.getAttribute('data-fs-theme')).toBe('dark')
    expect(screen.getByLabelText<HTMLSelectElement>('Designer theme').value).toBe('dark')

    await user.selectOptions(screen.getByLabelText('Designer theme'), 'light')

    expect(onThemeChange).toHaveBeenCalledWith('light')
    expect(shell.getAttribute('data-fs-theme')).toBe('dark')
  })
})

describe('the canvas language control', () => {
  it('is absent when the document has only one language', () => {
    setup([ENGLISH])
    expect(screen.queryByLabelText('Canvas language')).toBeNull()
  })

  it('LOC-LANG-09: names a language with no display name by its tag', () => {
    setup([ENGLISH, { code: 'pt', dialect: 'BR', name: '', bidi: 'ltr' }])

    const options = within(screen.getByLabelText('Canvas language')).getAllByRole('option')

    expect(options.map((option) => option.textContent)).toEqual([
      'Default language',
      ENGLISH.name,
      'pt-BR',
    ])
  })

  it('renders the canvas in the chosen language', async () => {
    const { user } = setup()
    expect(screen.getByText('Email')).toBeTruthy()

    await user.selectOptions(screen.getByLabelText('Canvas language'), 'fr')

    expect(screen.getByText('Courriel')).toBeTruthy()
    expect(screen.queryByText('Email')).toBeNull()
  })

  it('goes back to the document default', async () => {
    const { user } = setup()
    const select = screen.getByLabelText('Canvas language')

    await user.selectOptions(select, 'fr')
    await user.selectOptions(select, '')

    expect(screen.getByText('Email')).toBeTruthy()
  })

  it('does not touch the document', async () => {
    const { user, latest } = setup()
    const before = JSON.stringify(latest())

    await user.selectOptions(screen.getByLabelText('Canvas language'), 'fr')

    expect(JSON.stringify(latest())).toBe(before)
  })

  it('DOC-SAVE-04: keeps every view preference out of the document', async () => {
    const { user, latest } = setup()
    const before = JSON.stringify(latest())

    await user.selectOptions(screen.getByLabelText('Canvas language'), 'fr')
    await user.selectOptions(screen.getByLabelText('Designer theme'), 'dark')
    const viewports = within(screen.getByRole('group', { name: 'Viewport' })).getAllByRole('button')
    expect(viewports.length).toBeGreaterThan(1)
    for (const viewport of viewports) {
      await user.click(viewport)
      expect(viewport.getAttribute('aria-pressed')).toBe('true')
    }
    const size = within(screen.getByRole('group', { name: 'Fixed canvas size' }))
    await user.selectOptions(size.getByLabelText('Orientation'), 'landscape')
    await user.selectOptions(size.getByLabelText('Size'), 'custom')
    await user.clear(size.getByLabelText('Width (px)'))
    await user.type(size.getByLabelText('Width (px)'), '500{Enter}')
    expect(size.getByText(/^500 × /)).toBeTruthy()
    onTestFinished(() => localStorage.clear())
    const divider = screen.getByRole('separator', { name: 'Resize Component properties' })
    fireEvent.keyDown(divider, { key: 'Home' })
    const right = Number(divider.getAttribute('aria-valuemin'))
    expect(Object.values(localStorage)).toEqual([JSON.stringify({ right })])
    await user.click(screen.getByRole('button', { name: 'Hide Component properties' }))
    expect(screen.queryByRole('button', { name: 'Hide Component properties' })).toBeNull()

    expect(JSON.stringify(latest())).toBe(before)
    expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('falls back when the language it is showing is removed', async () => {
    const { user } = setup()
    await user.selectOptions(screen.getByLabelText('Canvas language'), 'fr')
    expect(screen.getByText('Courriel')).toBeTruthy()

    await user.click(screen.getByRole('tab', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Remove French' }))

    expect(screen.getByText('Email')).toBeTruthy()
    expect(screen.queryByText('Courriel')).toBeNull()
    expect(screen.queryByText('email_label')).toBeNull()
  })

  it('forgets the removed language rather than waiting for it to come back', async () => {
    const { user } = setup()
    await user.selectOptions(screen.getByLabelText('Canvas language'), 'fr')
    expect(screen.getByText('Courriel')).toBeTruthy()

    await user.click(screen.getByRole('tab', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Remove French' }))

    await user.type(screen.getByLabelText('Code'), 'fr')
    await user.type(screen.getByLabelText('Name'), 'French')
    await user.click(screen.getByRole('button', { name: 'Add language' }))

    expect(screen.getByRole('button', { name: 'Remove French' })).toBeTruthy()
    expect(screen.getByLabelText<HTMLSelectElement>('Canvas language').value).toBe('')
    expect(screen.getByText('Email')).toBeTruthy()
  })
})

/**
 * Hosts pass inline arrows, and re-emitting on each host render loops when the host stores what it
 * is given.
 */
describe('emitting the document to the host', () => {
  const mounted = (): {
    emit: ReturnType<typeof vi.fn>
    document: FormDocument
    rerender: () => void
  } => {
    const emit = vi.fn<(document: FormDocument) => void>()
    const document = documentOf([ENGLISH])

    // A new arrow on every call, as a host's inline `onChange` is on every render.
    const host = (): ReactNode => (
      <Designer
        initialDocument={document}
        kit={kit}
        rendererKit={rendererKit}
        onChange={(document) => {
          emit(document)
        }}
      />
    )

    const view = render(host())

    return {
      emit,
      document,
      rerender: () => {
        view.rerender(host())
      },
    }
  }

  it('emits once on mount', () => {
    const { emit, document } = mounted()
    expect(emit).toHaveBeenCalledTimes(1)
    // The same object, which is how a host tells an untouched form from an edited one.
    expect(emit.mock.calls[0]?.[0]).toBe(document)
  })

  it('does not emit again when the host re-renders with a new arrow', () => {
    const { emit, rerender } = mounted()
    emit.mockClear()

    act(() => {
      rerender()
      rerender()
    })

    expect(emit).not.toHaveBeenCalled()
  })

  it('still emits when the document actually changes', async () => {
    const user = userEvent.setup()
    const { emit } = mounted()
    emit.mockClear()

    await user.click(screen.getByRole('tab', { name: 'Components' }))
    await user.click(screen.getByTitle('Add Field, or drag it onto the canvas'))

    expect(emit).toHaveBeenCalledTimes(1)
  })
})

describe('the Save button', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is absent when the host passes no onSave', () => {
    setup()
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
  })

  it('hands the host the current document', async () => {
    const onSave = vi.fn<(document: FormDocument) => void>()
    const { user, shell } = setup([ENGLISH, FRENCH], onSave)

    await user.click(screen.getByRole('tab', { name: 'Tree' }))
    const row = shell.querySelector<HTMLElement>('[data-fs-tree-row="email"]')
    if (!row) throw new Error('no tree row')
    await user.click(row)
    fireEvent.keyDown(shell, { key: 'Delete' })

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSave).toHaveBeenCalledTimes(1)
    const saved = onSave.mock.calls[0]?.[0]
    expect(
      saved?.root.children?.map((child) => child.key),
      'Save handed over a stale document',
    ).toEqual([])
  })

  it('WORK-NARR-16: closes the drawer of a narrow Preview before the host hears of the save', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(
          private readonly report: (entries: { borderBoxSize: { inlineSize: number }[] }[]) => void,
        ) {}
        observe(): void {
          this.report([{ borderBoxSize: [{ inlineSize: 500 }] }])
        }
        disconnect(): void {}
      },
    )
    const covered: boolean[] = []
    const { user, shell } = setup([ENGLISH, FRENCH], () => {
      covered.push(shell.querySelector('dialog[open]') !== null)
    })
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    await user.click(screen.getByRole('button', { name: 'More' }))
    const drawer = screen.getByRole('dialog', { name: 'More controls' })
    await user.click(within(drawer).getByRole('button', { name: 'Save' }))
    expect(covered).toEqual([false])
  })
})

describe('a host serving a nonce-based style policy', () => {
  function canvasSheet(nonce?: string): {
    user: ReturnType<typeof userEvent.setup>
    sheet: () => HTMLStyleElement
  } {
    const user = userEvent.setup()
    const styled = documentOf([ENGLISH])
    const field = styled.root.children?.[0]
    if (!field) throw new Error('no field')
    field.css = { any: 'padding: 24px' }
    const { container } = render(
      <Designer
        initialDocument={styled}
        kit={kit}
        rendererKit={rendererKit}
        {...(nonce === undefined ? {} : { nonce })}
      />,
    )
    const sheet = (): HTMLStyleElement => {
      const element = container.querySelector<HTMLStyleElement>('.fs-canvas style')
      if (!element?.textContent?.includes('padding: 24px')) throw new Error('no canvas sheet')
      return element
    }
    return { user, sheet }
  }

  it("carries the host's nonce onto the canvas's style element, editing and in Preview", async () => {
    const { user, sheet } = canvasSheet('abc123')
    expect(sheet().getAttribute('nonce')).toBe('abc123')

    await user.click(screen.getByRole('button', { name: 'Preview' }))
    expect(screen.getByRole('button', { name: 'Back to editing' })).toBeTruthy()
    expect(sheet().getAttribute('nonce')).toBe('abc123')
  })

  it('adds no nonce when the host gave none', () => {
    const { sheet } = canvasSheet()
    expect(sheet().hasAttribute('nonce')).toBe(false)
  })
})

describe('the Preview button', () => {
  it('says what it will do, and reports no pressed state beside that', async () => {
    const { user } = setup()
    const button = screen.getByRole('button', { name: 'Preview' })
    expect(button.hasAttribute('aria-pressed')).toBe(false)

    await user.click(button)

    expect(button.textContent).toBe('Back to editing')
    expect(button.hasAttribute('aria-pressed')).toBe(false)
  })
})

it('BUILD-UNDO-12: keeps view changes out of the undo history', async () => {
  const { user, shell, latest } = setup()
  const before = latest()
  const undo = screen.getByRole('button', { name: 'Undo' })
  const press = (name: string): Promise<void> => user.click(screen.getByRole('button', { name }))
  const right = screen.getByLabelText('Component properties')
  const divider = screen.getByRole('separator', { name: 'Resize Component properties' })

  // Each hands back what it changed, so that no view change here is one that did nothing.
  const views: Record<string, () => boolean | Promise<boolean>> = {
    selection: async () => {
      await user.click(screen.getByRole('tab', { name: 'Tree' }))
      await user.click(shell.querySelector('[data-fs-tree-row="email"]')!)
      return screen.getByLabelText<HTMLInputElement>('Key').value === 'email'
    },
    viewport: async () => {
      await press('Mobile')
      return shell.querySelector('.fs-canvas__frame')?.getAttribute('data-fs-viewport') === 'mobile'
    },
    theme: async () => {
      await user.selectOptions(screen.getByLabelText('Designer theme'), 'dark')
      return shell.getAttribute('data-fs-theme') === 'dark'
    },
    'canvas size': async () => {
      await press('Fixed size')
      const group = within(screen.getByRole('group', { name: 'Fixed canvas size' }))
      await user.selectOptions(group.getByLabelText('Size'), 'a4')
      return shell.querySelector<HTMLElement>('.fs-canvas__frame')?.style.width === '794px'
    },
    'pane size': () => {
      const was = right.style.width
      fireEvent.keyDown(divider, { key: 'ArrowLeft' })
      return right.style.width !== was
    },
    'a hidden pane': async () => {
      await press('Hide Component properties')
      return right.hidden === true
    },
    'the canvas language': async () => {
      await user.selectOptions(screen.getByLabelText('Canvas language'), 'fr')
      return shell.querySelector('[data-fs-key="email"]')?.textContent === 'Courriel'
    },
    preview: async () => {
      await press('Preview')
      await press('Back to editing')
      return true
    },
  }
  for (const [name, change] of Object.entries(views)) {
    expect(await change(), name + ' did not change').toBe(true)
    expect(undo.getAttribute('aria-disabled'), name).toBe('true')
  }
  expect(latest()).toBe(before)
})

describe('the undo and redo shortcuts', () => {
  async function withAnEdit(): Promise<Harness> {
    const harness = setup()
    await harness.user.click(screen.getByRole('tab', { name: 'Tree' }))
    const row = harness.shell.querySelector<HTMLElement>('[data-fs-tree-row="email"]')
    if (!row) throw new Error('no tree row')
    await harness.user.click(row)
    fireEvent.keyDown(harness.shell, { key: 'Delete' })

    expect(harness.latest().root.children).toEqual([])
    return harness
  }

  const drawn = (harness: Harness): string[] =>
    [...harness.shell.querySelectorAll('.fs-canvas__frame [data-fs-key]')]
      .map((element) => element.getAttribute('data-fs-key') ?? '')
      .filter((key) => key !== 'root')

  it('BUILD-TREE-15: Delete on the root removes nothing, says nothing and keeps the selection', async () => {
    const { user, shell, latest } = setup()
    await user.click(screen.getByRole('tab', { name: 'Tree' }))
    const row = shell.querySelector<HTMLElement>('[data-fs-tree-row="root"]')
    if (!row) throw new Error('no root row')
    await user.click(row)
    expect(row.getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(row, { key: 'Delete' })

    expect(latest().root.children?.map((child) => child.key)).toEqual(['email'])
    expect(shell.querySelector('.fs-visually-hidden[role="status"]')?.textContent).toBe('')
    expect(row.getAttribute('aria-selected')).toBe('true')
  })

  it('takes an edit back on Ctrl+Z and puts it back on Ctrl+Y', async () => {
    const harness = await withAnEdit()
    const { shell, latest } = harness

    fireEvent.keyDown(shell, { key: 'z', ctrlKey: true })
    expect(latest().root.children?.map((child) => child.key)).toEqual(['email'])
    expect(drawn(harness)).toEqual(['email'])

    fireEvent.keyDown(shell, { key: 'y', ctrlKey: true })
    expect(latest().root.children).toEqual([])
  })

  it('redoes on Ctrl+Shift+Z as well', async () => {
    const { shell, latest } = await withAnEdit()

    fireEvent.keyDown(shell, { key: 'z', ctrlKey: true })
    expect(latest().root.children?.map((child) => child.key)).toEqual(['email'])

    fireEvent.keyDown(shell, { key: 'Z', ctrlKey: true, shiftKey: true })
    expect(latest().root.children).toEqual([])
  })

  it('WORK-SHELL-01: keys pressed with focus on the host page leave the form alone', async () => {
    const harness = await withAnEdit()
    const { shell, user } = harness
    fireEvent.keyDown(shell, { key: 'z', ctrlKey: true })
    fireEvent.click(shell.querySelector('[data-fs-tree-row="email"]')!)
    const redo = screen.getByRole('button', { name: 'Redo' })
    const selected = (): string | null =>
      shell.querySelector('[data-fs-tree-row="email"]')?.getAttribute('aria-selected') ?? null

    const host = document.createElement('button')
    document.body.append(host)
    onTestFinished(() => host.remove())
    const seen: boolean[] = []
    const listen = (event: KeyboardEvent): void => void seen.push(event.defaultPrevented)
    window.addEventListener('keydown', listen)
    onTestFinished(() => window.removeEventListener('keydown', listen))

    const keys = '{Control>}z{/Control}{Control>}y{/Control}{Delete}{Backspace}{Escape}'
    for (const focused of [host, document.body]) {
      act(() => (focused === host ? host.focus() : host.blur()))
      expect(document.activeElement).toBe(focused)
      await user.keyboard(keys)

      expect(drawn(harness)).toEqual(['email'])
      expect(selected()).toBe('true')
      expect(redo.getAttribute('aria-disabled')).toBe('false')
    }
    expect(seen.length).toBeGreaterThan(0)
    expect(seen, 'the host keeps its own shortcuts').not.toContain(true)

    act(() => shell.focus())
    await user.keyboard('{Delete}')
    expect(drawn(harness), 'the same key inside the designer').toEqual([])
  })

  it('WORK-BAR-06: Redo is disabled unless an undone edit is there to redo', async () => {
    const { user, shell } = setup()
    const disabled = (): boolean =>
      screen.getByRole('button', { name: 'Redo' }).getAttribute('aria-disabled') === 'true'
    const undo = (): Promise<void> => user.click(screen.getByRole('button', { name: 'Undo' }))
    const remove = async (): Promise<void> => {
      await user.click(shell.querySelector('.fs-canvas__frame [data-fs-key="email"]')!)
      fireEvent.keyDown(shell, { key: 'Delete' })
    }

    expect(disabled(), 'a form just opened').toBe(true)
    await remove()
    expect(disabled(), 'an edit').toBe(true)
    await undo()
    expect(disabled(), 'an edit undone').toBe(false)
    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(disabled(), 'redone').toBe(true)
    await undo()
    await remove()
    expect(disabled(), 'a new edit after an undo').toBe(true)
  })

  it('answers to the meta key, for the half of the world on a Mac', async () => {
    const { shell, latest } = await withAnEdit()

    fireEvent.keyDown(shell, { key: 'z', metaKey: true })
    expect(latest().root.children?.map((child) => child.key)).toEqual(['email'])
  })

  it('BUILD-UNDO-03: undoes from a checkbox or a select, which have no text to undo', async () => {
    const { user, latest } = await withAnEdit()
    await user.click(screen.getByRole('tab', { name: 'Settings' }))
    const [checkbox] = screen.getAllByRole('checkbox')
    if (!checkbox) throw new Error('Settings has no checkbox')

    for (const control of [checkbox, screen.getByLabelText('Designer theme')]) {
      control.focus()
      fireEvent.keyDown(control, { key: 'z', ctrlKey: true })
      expect(latest().root.children?.map((child) => child.key)).toEqual(['email'])
      fireEvent.keyDown(control, { key: 'y', ctrlKey: true })
      expect(latest().root.children).toEqual([])
    }
  })

  it('leaves the shortcut alone while a text field has focus', async () => {
    const { user, latest } = await withAnEdit()

    await user.click(screen.getByRole('tab', { name: 'Settings' }))
    const name = screen.getByLabelText('Form name')
    await user.click(name)
    fireEvent.keyDown(name, { key: 'z', ctrlKey: true })

    expect(latest().root.children, 'the designer took the field own undo').toEqual([])
  })
})

describe('collapsing a pane', () => {
  const handle = (side: 'left' | 'right'): HTMLElement =>
    screen.getByRole('button', {
      name: new RegExp(
        '^(Hide|Show) ' + (side === 'left' ? 'Components and structure' : 'Component properties'),
      ),
    })

  it('shows both panes to begin with', () => {
    setup()
    expect(handle('left').getAttribute('aria-expanded')).toBe('true')
    expect(handle('right').getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByLabelText('Components and structure').hidden).toBe(false)
  })

  it('hides a pane and says so', async () => {
    const { user } = setup()
    await user.click(handle('left'))

    expect(handle('left').getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByLabelText('Components and structure').hidden).toBe(true)
  })

  it('leaves the grip reachable once the pane is gone', async () => {
    const { user } = setup()
    await user.click(handle('left'))

    expect(handle('left').hidden).toBe(false)
    await user.click(handle('left'))
    expect(screen.getByLabelText('Components and structure').hidden).toBe(false)
  })

  it('collapses each pane independently', async () => {
    const { user } = setup()
    await user.click(handle('right'))

    expect(handle('right').getAttribute('aria-expanded')).toBe('false')
    expect(handle('left').getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByLabelText('Components and structure').hidden).toBe(false)
  })

  it('does not touch the document', async () => {
    const { user, latest } = setup()
    const before = JSON.stringify(latest())

    await user.click(handle('left'))
    await user.click(handle('right'))

    expect(JSON.stringify(latest())).toBe(before)
  })

  it('names the pane it controls, in both states', async () => {
    // Checked by id because axe skips an unresolved `aria-controls` on a collapsed control.
    const { user, shell } = setup()

    for (const side of ['left', 'right'] as const) {
      const controls = handle(side).getAttribute('aria-controls')
      expect(controls, side + ' grip names no pane').toBeTruthy()
      expect(shell.querySelector('[id="' + controls + '"]')).not.toBeNull()
    }

    await user.click(handle('left'))
    const controls = handle('left').getAttribute('aria-controls')
    expect(shell.querySelector('[id="' + controls + '"]')).not.toBeNull()
  })
})

describe('a palette entry pressed and dragged', () => {
  function dragAndReturn(button: HTMLElement): void {
    fireEvent.pointerDown(button, { clientX: 10, clientY: 10, bubbles: true })
    fireEvent.pointerMove(window, { clientX: 12, clientY: 12 })
    fireEvent.pointerMove(window, { clientX: 90, clientY: 90 })
    fireEvent.pointerUp(window, { clientX: 10, clientY: 10 })
    fireEvent.click(button, { bubbles: true })
  }

  it('does not add a component when the drag is abandoned over it', async () => {
    const harness = setup()
    await harness.user.click(screen.getByRole('tab', { name: 'Components' }))

    const before = harness.latest().root.children?.length ?? 0
    dragAndReturn(screen.getByRole('button', { name: 'Field' }))

    expect(harness.latest().root.children?.length ?? 0).toBe(before)
  })

  it('still adds one on a plain click', async () => {
    const harness = setup()
    await harness.user.click(screen.getByRole('tab', { name: 'Components' }))

    const before = harness.latest().root.children?.length ?? 0
    await harness.user.click(screen.getByRole('button', { name: 'Field' }))

    expect(harness.latest().root.children?.length ?? 0).toBe(before + 1)
  })
})

describe('shell shortcuts and a target they cannot read', () => {
  const selectEmail = async (harness: Harness): Promise<void> => {
    await harness.user.click(screen.getByRole('tab', { name: 'Tree' }))
    const row = harness.shell.querySelector<HTMLElement>('[data-fs-tree-row="email"]')
    if (!row) throw new Error('no tree row')
    await harness.user.click(row)
  }

  const keys = (harness: Harness): (string | undefined)[] =>
    (harness.latest().root.children ?? []).map((child) => child.key)

  it('does not delete on Backspace from a target it cannot attribute', async () => {
    const harness = setup()
    await selectEmail(harness)

    const before = keys(harness)
    expect(before, 'the fixture has no email row, so this proves nothing').toContain('email')

    const svg = harness.shell.querySelector('svg')
    expect(svg, 'the chrome renders no SVG, so this fixture is wrong').not.toBeNull()

    fireEvent.keyDown(svg as SVGElement, { key: 'Backspace', bubbles: true })

    expect(keys(harness)).toEqual(before)
  })

  it('still deletes on Backspace from the shell itself', async () => {
    const harness = setup()
    await selectEmail(harness)

    fireEvent.keyDown(harness.shell, { key: 'Backspace' })

    expect(keys(harness)).not.toContain('email')
  })

  it('still deletes on Delete, which is unambiguous from anywhere', async () => {
    const harness = setup()
    await selectEmail(harness)

    fireEvent.keyDown(harness.shell, { key: 'Delete' })

    expect(keys(harness)).not.toContain('email')
  })
})
