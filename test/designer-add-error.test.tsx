// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDocument, indexKit, instantiate } from '@willowforms/core'
import type { FormDocument, Kit } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { Designer } from '../packages/designer/src/Designer.js'

const broken: Kit = {
  ...htmlKit,
  components: htmlKit.components.map((def) =>
    def.type === 'TextField'
      ? {
          ...def,
          defaultRenderWhen: () => {
            throw new Error('kit exploded')
          },
        }
      : def,
  ),
}

interface Harness {
  shell: HTMLElement
  latest: () => FormDocument
}

function open(withField = false): Harness {
  const document = createDocument('Form', 'form')
  if (withField) {
    const field = instantiate(indexKit(htmlKit).get('TextField')!, document.root)!
    document.root.children = [field]
  }
  let latest = document
  const view = render(
    <Designer
      initialDocument={document}
      kit={broken}
      rendererKit={htmlRendererKit}
      onChange={(next) => {
        latest = next
      }}
    />,
  )
  const shell = view.container.querySelector<HTMLElement>('.fs-shell')
  if (!shell) throw new Error('no shell')
  return { shell, latest: () => latest }
}

function palette(): HTMLElement {
  fireEvent.click(screen.getByRole('tab', { name: 'Components' }))
  return screen.getByRole('complementary', { name: 'Components and structure' })
}

const alertIn = (shell: HTMLElement): HTMLElement | null =>
  shell.querySelector<HTMLElement>('.fs-add-error [role="alert"]')

/** The add's error, rethrown on a timer so a kit author sees it as uncaught. */
function rethrown(): void {
  expect(() => vi.runOnlyPendingTimers()).toThrow('kit exploded')
}

describe("WORK-SHELL-10: a kit's defaultRenderWhen that throws when a component is added", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('says so from a palette click, adds nothing, and still reports it', () => {
    const { shell, latest } = open()
    const before = latest()

    fireEvent.click(within(palette()).getByRole('button', { name: 'Text field' }))

    expect(alertIn(shell)?.textContent).toBe('Text field could not be added: kit exploded')
    expect(latest()).toBe(before)
    rethrown()
  })

  it('says so from a starting layout that holds the component', () => {
    const { shell, latest } = open()
    const before = latest()
    const pane = within(palette())
    fireEvent.click(pane.getByRole('button', { expanded: false, name: /starting layouts/i }))

    fireEvent.click(pane.getByRole('button', { name: 'Ruled section' }))

    expect(alertIn(shell)?.textContent).toBe('Ruled section could not be added: kit exploded')
    expect(latest()).toBe(before)
    rethrown()
  })

  it('says so from Add a sibling on the canvas', () => {
    const { shell, latest } = open(true)
    const key = latest().root.children![0]!.key
    fireEvent.click(shell.querySelector(`.fs-canvas [data-fs-key="${key}"]`)!)

    fireEvent.click(screen.getByRole('button', { name: 'Add a sibling after ' + key }))

    expect(alertIn(shell)?.textContent).toBe('Text field could not be added: kit exploded')
    expect(latest().root.children).toHaveLength(1)
    rethrown()
  })

  it('says so from a drop', () => {
    // jsdom has no layout. Every element gets one box so a release over it reaches the commit;
    // where the component would land is not what this asserts.
    const box = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, 0, 800, 600))
    try {
      const { shell, latest } = open()
      const before = latest()
      const button = within(palette()).getByRole('button', { name: 'Text field' })

      act(() => {
        fireEvent.pointerDown(button, { clientX: 10, clientY: 10, pointerId: 1, bubbles: true })
        window.dispatchEvent(
          new PointerEvent('pointermove', { clientX: 200, clientY: 200, pointerId: 1 }),
        )
        window.dispatchEvent(
          new PointerEvent('pointermove', { clientX: 400, clientY: 300, pointerId: 1 }),
        )
        window.dispatchEvent(
          new PointerEvent('pointerup', { clientX: 400, clientY: 300, pointerId: 1 }),
        )
      })

      expect(alertIn(shell)?.textContent).toBe('Text field could not be added: kit exploded')
      expect(latest()).toBe(before)
      rethrown()
    } finally {
      box.mockRestore()
    }
  })

  it('clears on Dismiss and on the next add that succeeds', () => {
    const { shell } = open()
    const pane = within(palette())

    fireEvent.click(pane.getByRole('button', { name: 'Text field' }))
    rethrown()
    fireEvent.click(
      within(shell.querySelector<HTMLElement>('.fs-add-error')!).getByRole('button', {
        name: 'Dismiss',
      }),
    )
    expect(shell.querySelector('.fs-add-error')).toBeNull()

    fireEvent.click(pane.getByRole('button', { name: 'Text field' }))
    rethrown()
    expect(alertIn(shell)).not.toBeNull()
    fireEvent.click(pane.getByRole('button', { name: 'Heading' }))
    expect(shell.querySelector('.fs-add-error')).toBeNull()
  })

  it('changes the alert when the same add fails again, so a retry is read out', () => {
    const { shell } = open()
    const pane = within(palette())

    fireEvent.click(pane.getByRole('button', { name: 'Text field' }))
    rethrown()
    const first = alertIn(shell)?.textContent
    fireEvent.click(pane.getByRole('button', { name: 'Text field' }))
    rethrown()

    expect(alertIn(shell)?.textContent).not.toBe(first)
    expect(alertIn(shell)?.textContent).toContain('Text field could not be added: kit exploded')
  })

  it('gives focus back to the shell on Dismiss, so its shortcuts keep working', () => {
    const { shell } = open()

    fireEvent.click(within(palette()).getByRole('button', { name: 'Text field' }))
    rethrown()
    const dismiss = within(shell.querySelector<HTMLElement>('.fs-add-error')!).getByRole('button', {
      name: 'Dismiss',
    })
    dismiss.focus()
    fireEvent.click(dismiss)

    expect(document.activeElement).toBe(shell)
  })
})
