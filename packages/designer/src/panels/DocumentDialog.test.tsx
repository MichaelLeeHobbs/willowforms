/**
 * @vitest-environment jsdom
 */

import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import type { FormDocument, JsonSchema, Kit, ValidationRule } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { stubClipboard, stubClipboardWrites } from '../../../../test/clipboard.js'
import { Designer } from '../Designer.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}
function Field({ nodeProps }: NodeRendererProps): ReactNode {
  return <div {...nodeProps} />
}

const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field } }

const kit: Kit = {
  id: 'fake',
  label: 'Fake',
  components: [
    {
      type: 'Field',
      label: 'Field',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [{ name: 'label', label: 'Label', editor: 'string' }],
      events: [],
    },
  ],
}

function makeDocument(): FormDocument {
  return {
    version: '1',
    id: 'doc',
    name: 'Contact request',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'email',
          type: 'Field',
          props: { label: { kind: 'static', value: 'Email' } },
          schema: { type: 'string', validations: [{ key: 'required' }] },
        },
      ],
    },
    actions: {},
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
}

interface Harness {
  user: ReturnType<typeof userEvent.setup>
  latest: () => FormDocument
  open: () => Promise<void>
  editor: () => HTMLTextAreaElement
}

function setup(initial: FormDocument = makeDocument()): Harness {
  const user = userEvent.setup()
  let current = initial
  render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(document) => {
        current = document
      }}
    />,
  )

  return {
    user,
    latest: () => current,
    open: async () => {
      await user.click(screen.getByRole('button', { name: 'JSON' }))
    },
    editor: () => screen.getByLabelText<HTMLTextAreaElement>('Form document JSON'),
  }
}

async function replaceEditor(
  user: ReturnType<typeof userEvent.setup>,
  editor: HTMLTextAreaElement,
  text: string,
): Promise<void> {
  await user.clear(editor)
  await user.click(editor)
  await user.paste(text)
}

describe('the JSON dialog', () => {
  it('stays shut until asked for', () => {
    setup()
    expect(screen.queryByLabelText('Form document JSON')).toBeNull()
  })

  it('opens showing the current document', async () => {
    const { open, editor } = setup()

    await open()

    expect(JSON.parse(editor().value)).toMatchObject({ id: 'doc', name: 'Contact request' })
  })

  it('applies an edited document', async () => {
    const { user, open, editor, latest } = setup()

    await open()
    const edited = { ...makeDocument(), name: 'Renamed form' }
    await replaceEditor(user, editor(), JSON.stringify(edited))
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(latest().name).toBe('Renamed form')
    expect(screen.queryByLabelText('Form document JSON')).toBeNull()
  })

  it('refuses malformed JSON in the product’s words and keeps the document', async () => {
    const { user, open, editor, latest } = setup()

    await open()
    await replaceEditor(user, editor(), '{ not json')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    const items = within(screen.getByRole('alert')).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['Enter valid JSON.'])
    expect(latest().name).toBe('Contact request')
  })

  it('DOC-JSON-07: tells malformed JSON apart from a document that does not load', async () => {
    const { user, open, editor } = setup()
    await open()
    const refusal = async (text: string): Promise<(string | null)[]> => {
      await replaceEditor(user, editor(), text)
      await user.click(screen.getByRole('button', { name: 'Apply' }))
      return within(screen.getByRole('alert'))
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    }

    expect(await refusal('{ "root": ')).toEqual(['Enter valid JSON.'])
    const unloadable = await refusal('{ "root": null }')
    expect(unloadable.length).toBeGreaterThan(0)
    expect(unloadable).not.toContain('Enter valid JSON.')
  })

  it('DOC-JSON-11: takes an applied draft back with one Undo', async () => {
    const { user, open, editor, latest } = setup()
    const before = latest()
    await open()
    const root = { key: 'other', type: 'Screen', props: {}, children: [] }
    await replaceEditor(
      user,
      editor(),
      JSON.stringify({ ...makeDocument(), id: 'other', name: 'Another form', root }),
    )
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(latest()).toMatchObject({ id: 'other', name: 'Another form', root })

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(latest()).toEqual(before)
  })

  it('DOC-JSON-02: downloads the languages, translations, actions and version', async () => {
    const blobs: Blob[] = []
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob)
      return 'blob:form'
    })
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL: vi.fn() }),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      const carried = {
        version: '1' as const,
        languages: [
          { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' as const },
          { code: 'ar', name: 'Arabic', bidi: 'rtl' as const },
        ],
        translations: { 'en-US': { email_label: 'Email' }, ar: { email_label: 'البريد' } },
        actions: { save: { name: 'save', body: 'return []', params: { quiet: true } } },
      }
      const { user, open } = setup({ ...makeDocument(), ...carried })
      await open()
      await user.click(screen.getByRole('button', { name: 'Download' }))

      expect(click).toHaveBeenCalledOnce()
      expect(blobs).toHaveLength(1)
      expect(JSON.parse(await blobs[0]!.text())).toMatchObject(carried)
    } finally {
      click.mockRestore()
      vi.unstubAllGlobals()
    }
  })

  it('refuses JSON that is not a document', async () => {
    const { user, open, editor, latest } = setup()

    await open()
    await replaceEditor(user, editor(), '[1, 2, 3]')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(within(screen.getByRole('alert')).getByText(/must be an object/)).toBeTruthy()
    expect(latest().name).toBe('Contact request')
  })

  it('names every missing field rather than only the first', async () => {
    const { user, open, editor } = setup()

    await open()
    await replaceEditor(user, editor(), '{}')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    const messages = within(screen.getByRole('alert'))
      .getAllByRole('listitem')
      .map((li) => li.textContent)
    expect(messages).toHaveLength(6)
    expect(messages.join(' ')).toMatch(/version/)
    expect(messages.join(' ')).toMatch(/root/)
  })

  it('refuses a structurally invalid document, not just a malformed one', async () => {
    const { user, open, editor, latest } = setup()

    await open()
    const clashing = makeDocument()
    clashing.root.children = [
      { key: 'same', type: 'Field', props: {} },
      { key: 'same', type: 'Field', props: {} },
    ]
    await replaceEditor(user, editor(), JSON.stringify(clashing))
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(within(screen.getByRole('alert')).getByText(/Duplicate key: same/)).toBeTruthy()
    expect(latest().root.children).toHaveLength(1)
  })

  it('reverts the draft without touching the document', async () => {
    const { user, open, editor, latest } = setup()

    await open()
    await replaceEditor(user, editor(), '{"nonsense": true}')
    await user.click(screen.getByRole('button', { name: 'Revert' }))

    expect(JSON.parse(editor().value)).toMatchObject({ name: 'Contact request' })
    expect(latest().name).toBe('Contact request')
  })

  it('takes the errors back with the draft they were about', async () => {
    const { user, open, editor } = setup()

    await open()
    await replaceEditor(user, editor(), '{}')
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(screen.getByRole('alert')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Revert' }))

    expect(JSON.parse(editor().value)).toMatchObject({ name: 'Contact request' })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  const chooseFile = async (
    user: ReturnType<typeof userEvent.setup>,
    file: File,
  ): Promise<HTMLInputElement> => {
    const input = screen.getByLabelText<HTMLInputElement>('Import file')
    await user.upload(input, file)
    return input
  }

  const asFile = (name: string, text: string): File =>
    new File([text], name, { type: 'application/json' })

  const pendingFile = (
    name: string,
  ): {
    file: File
    promise: Promise<string>
    resolve: (text: string) => void
    reject: (reason: Error) => void
  } => {
    let resolve!: (text: string) => void
    let reject!: (reason: Error) => void
    const promise = new Promise<string>((accept, refuse) => {
      resolve = accept
      reject = refuse
    })
    const file = asFile(name, '')
    Object.defineProperty(file, 'text', { value: () => promise })
    return { file, promise, resolve, reject }
  }

  it('DOC-JSON-10: keeps the latest selected file when earlier reads finish later', async () => {
    const { user, open, editor } = setup()
    await open()
    const first = pendingFile('first.json')
    const second = pendingFile('second.json')
    await chooseFile(user, first.file)
    await chooseFile(user, second.file)
    await act(() => {
      second.resolve('{"latest":true}')
      return second.promise
    })
    expect(editor().value).toBe('{"latest":true}')
    await act(() => {
      first.resolve('{"old":true}')
      return first.promise
    })
    expect(editor().value).toBe('{"latest":true}')
    expect(within(screen.getByRole('dialog')).getByRole('status').textContent).toContain(
      'Loaded second.json',
    )
  })

  it.each(['edit', 'revert'])(
    'DOC-JSON-10: preserves an explicit %s after a file read starts',
    async (operation) => {
      const { user, open, editor } = setup()
      await open()
      const original = editor().value
      const pending = pendingFile('slow.json')
      await chooseFile(user, pending.file)
      if (operation === 'edit') await replaceEditor(user, editor(), '{"manual":true}')
      else await user.click(screen.getByRole('button', { name: 'Revert' }))
      await act(() => {
        pending.resolve('{"old":true}')
        return pending.promise
      })
      expect(editor().value).toBe(operation === 'edit' ? '{"manual":true}' : original)
      expect(within(screen.getByRole('dialog')).getByRole('status').textContent).toBe('')
    },
  )

  it('DOC-JSON-10: discards a file read that finishes after an apply', async () => {
    const { user, open, editor } = setup()
    await open()
    await replaceEditor(user, editor(), '{}')
    const pending = pendingFile('slow.json')
    await chooseFile(user, pending.file)
    // Refused, so the dialog is still open for the read to land in.
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    const refused = screen.getByRole('alert').textContent
    await act(() => {
      pending.resolve('{"old":true}')
      return pending.promise
    })
    expect(editor().value).toBe('{}')
    expect(screen.getByRole('alert').textContent).toBe(refused)
  })

  it('DOC-JSON-10: discards a file read that finishes after a close', async () => {
    const { user, open, editor, latest } = setup()
    await open()
    const original = editor().value
    const pending = pendingFile('slow.json')
    await chooseFile(user, pending.file)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await open()
    await act(() => {
      pending.resolve('{"old":true}')
      return pending.promise
    })
    expect(editor().value).toBe(original)
    expect(within(screen.getByRole('dialog')).getByRole('status').textContent).toBe('')
    expect(latest().name).toBe('Contact request')
  })

  it('does not report a stale read failure over a newer successful import', async () => {
    const { user, open, editor } = setup()
    await open()
    const pending = pendingFile('slow.json')
    await chooseFile(user, pending.file)
    await chooseFile(user, asFile('latest.json', '{"latest":true}'))
    await act(() => {
      pending.reject(new Error('unreadable'))
      return pending.promise.catch(() => undefined)
    })
    expect(editor().value).toBe('{"latest":true}')
    expect(within(screen.getByRole('dialog')).queryByRole('alert')).toBeNull()
    expect(within(screen.getByRole('dialog')).getByRole('status').textContent).toContain(
      'Loaded latest.json',
    )
  })

  it('cancels a pending read even when the next selected file exceeds the limit', async () => {
    const { user, open, editor } = setup()
    await open()
    const original = editor().value
    const pending = pendingFile('slow.json')
    await chooseFile(user, pending.file)
    const huge = asFile('huge.json', '{}')
    Object.defineProperty(huge, 'size', { value: 11 * 1024 * 1024 })
    await chooseFile(user, huge)
    await act(() => {
      pending.resolve('{"old":true}')
      return pending.promise
    })
    expect(editor().value).toBe(original)
    expect(within(screen.getByRole('dialog')).getByRole('alert').textContent).toContain('too large')
  })

  it('loads a chosen file into the editor rather than applying it', async () => {
    const { user, open, editor, latest } = setup()
    await open()

    const renamed = { ...JSON.parse(editor().value), name: 'From a file' } as Record<
      string,
      unknown
    >
    await chooseFile(user, asFile('form.json', JSON.stringify(renamed)))

    // In the editor, and not in the document: a bad file has to be visible and
    // fixable rather than replacing the form outright.
    expect(JSON.parse(editor().value)).toMatchObject({ name: 'From a file' })
    expect(latest().name).toBe('Contact request')
    expect(screen.getByText(/Loaded form\.json/)).toBeTruthy()
  })

  it('clears the file input, so the same file can be imported twice', async () => {
    const { user, open, editor } = setup()
    await open()

    const first = { ...JSON.parse(editor().value), name: 'First read' } as Record<string, unknown>
    const input = await chooseFile(user, asFile('form.json', JSON.stringify(first)))
    expect(input.value).toBe('')

    const second = { ...first, name: 'Second read' }
    await chooseFile(user, asFile('form.json', JSON.stringify(second)))

    expect(JSON.parse(editor().value)).toMatchObject({ name: 'Second read' })
  })

  it('refuses a file too large to be a form document', async () => {
    const { user, open, editor } = setup()
    await open()

    const huge = asFile('form.json', '{}')
    Object.defineProperty(huge, 'size', { value: 11 * 1024 * 1024 })
    Object.defineProperty(huge, 'text', {
      value: () => {
        throw new Error('the file was read after all')
      },
    })

    const before = editor().value
    await chooseFile(user, huge)

    expect(within(await screen.findByRole('alert')).getByText(/too large/)).toBeTruthy()
    expect(editor().value).toBe(before)
  })

  it('DOC-JSON-09: states the size limit it holds a file to before one is chosen', async () => {
    const { user, open, editor } = setup()
    await open()
    const input = screen.getByLabelText('Import file')
    const hint = document.getElementById(input.getAttribute('aria-describedby') ?? '')
    expect(hint?.textContent).toContain('JSON files up to 10 MiB')

    const sized = (text: string, size: number): File =>
      Object.defineProperty(asFile('form.json', text), 'size', { value: size })
    await chooseFile(user, sized('{"fits":true}', 10 * 1024 * 1024))
    expect(editor().value).toBe('{"fits":true}')
    await chooseFile(user, sized('{"over":true}', 10 * 1024 * 1024 + 1))
    expect(editor().value).toBe('{"fits":true}')
  })

  it('still takes a file of an ordinary size', async () => {
    const { user, open, editor } = setup()
    await open()

    const named = { ...JSON.parse(editor().value), name: 'Small enough' } as Record<string, unknown>
    await chooseFile(user, asFile('form.json', JSON.stringify(named)))

    expect(JSON.parse(editor().value)).toMatchObject({ name: 'Small enough' })
  })

  it('says so when the file cannot be read', async () => {
    const { user, open, editor } = setup()
    await open()

    const unreadable = asFile('form.json', '{}')
    // A file whose bytes are gone: the picker holds a handle, and the file can
    // be moved or a permission withdrawn between choosing it and reading it.
    Object.defineProperty(unreadable, 'text', {
      value: () => Promise.reject(new Error('gone')),
    })

    const before = editor().value
    await chooseFile(user, unreadable)

    expect(within(await screen.findByRole('alert')).getByText(/could not be read/)).toBeTruthy()
    expect(editor().value, 'a failed read replaced the draft').toBe(before)
  })

  it('starts from the document again after a cancelled edit', async () => {
    const { user, open, editor } = setup()

    await open()
    await replaceEditor(user, editor(), '{"abandoned": true}')
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await open()

    expect(JSON.parse(editor().value)).toMatchObject({ name: 'Contact request' })
  })

  it('exposes its views as a real tablist', async () => {
    const { open } = setup()
    await open()

    const tablist = screen.getByRole('tablist', { name: 'JSON view' })
    const tabs = within(tablist).getAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Document', 'JSON Schema'])

    const selected = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')
    expect(selected?.textContent).toBe('Document')

    const panel = document.querySelector('dialog [role="tabpanel"]')
    expect(panel?.getAttribute('aria-labelledby')).toBe(selected?.id)
    expect(selected?.getAttribute('aria-controls')).toBe(panel?.id)
  })

  it('puts one tab in the tab order and moves between them with the arrows', async () => {
    const { user, open } = setup()
    await open()

    const tablist = screen.getByRole('tablist', { name: 'JSON view' })
    const tabs = within(tablist).getAllByRole('tab')
    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1'])

    tabs[0]?.focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement?.textContent).toBe('JSON Schema')
    await user.keyboard('{ArrowLeft}')
    expect(document.activeElement?.textContent).toBe('Document')
  })

  it('shows a JSON Schema projection of the form', async () => {
    const { user, open } = setup()

    await open()
    await user.click(screen.getByRole('tab', { name: 'JSON Schema' }))

    const schema = JSON.parse(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'JSON Schema' }).value,
    ) as JsonSchema
    expect(schema.type).toBe('object')
    expect(schema.properties['email']).toMatchObject({ type: 'string', title: 'Email' })
    expect(schema.required).toEqual(['email'])
  })

  it('opens on a host document whose rules hold an entry that is not an object', async () => {
    const broken = makeDocument()
    const email = broken.root.children?.[0]
    if (!email?.schema) throw new Error('the fixture has no email field')
    email.schema.validations = [null, { key: 'required' }] as unknown as ValidationRule[]
    const { user, open } = setup(broken)

    await open()
    await user.click(screen.getByRole('tab', { name: 'JSON Schema' }))

    const schema = JSON.parse(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'JSON Schema' }).value,
    ) as JsonSchema
    expect(schema.required).toEqual(['email'])
  })

  it('DOC-SCH-09: lists each rule the schema does not carry, by its field', async () => {
    const lossy = makeDocument()
    const rule = (expression: string): ValidationRule => ({ key: 'custom', expression })
    lossy.root.children = [
      {
        key: 'email',
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [{ key: 'required' }, rule('a')] },
      },
      {
        key: 'backup',
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [{ key: 'matches', field: 'email' }] },
      },
    ]
    const { user, open } = setup(lossy)
    await open()
    await user.click(screen.getByRole('tab', { name: 'JSON Schema' }))

    expect(screen.getByText(/^An export, never storage/).textContent).toMatch(
      / No equivalent here for custom on email, matches on backup\.$/,
    )
  })

  it('does not let the schema view be edited', async () => {
    const { user, open } = setup()

    await open()
    await user.click(screen.getByRole('tab', { name: 'JSON Schema' }))

    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'JSON Schema' }).readOnly).toBe(
      true,
    )
  })

  const note = (): string =>
    within(screen.getByRole('dialog', { name: 'Form JSON' })).getByRole('status').textContent ?? ''

  it('says so when the clipboard is refused instead of appearing to work', async () => {
    const { user, open } = setup()
    stubClipboardWrites(() => Promise.reject(new Error('denied')))

    await open()
    await user.click(screen.getByRole('button', { name: 'Copy' }))

    await waitFor(() => expect(note()).toContain('refused clipboard access'))
  })

  it.each([
    ['not JSON', 'not json'],
    ['not a document', '{}'],
  ])('inserts the errors again when a draft that is %s is refused again', async (_what, draft) => {
    const { user, open, editor } = setup()
    await open()
    await replaceEditor(user, editor(), draft)
    const apply = screen.getByRole('button', { name: 'Apply' })

    await user.click(apply)
    const first = screen.getByRole('alert')

    await user.click(apply)
    const second = screen.getByRole('alert')
    expect(second.textContent).toBe(first.textContent)
    expect(second, 'the alert stayed on the page, so it is not read out again').not.toBe(first)
  })

  it('inserts the error again when a file is too large again', async () => {
    const { user, open } = setup()
    await open()
    const huge = (): File => {
      const file = asFile('huge.json', '{}')
      Object.defineProperty(file, 'size', { value: 11 * 1024 * 1024 })
      return file
    }

    await chooseFile(user, huge())
    const first = screen.getByRole('alert')

    await chooseFile(user, huge())
    expect(screen.getByRole('alert')).not.toBe(first)
  })

  it('changes the note when the same copy is refused again, so it is read out again', async () => {
    const { user, open } = setup()
    const written = stubClipboardWrites(() => Promise.reject(new Error('denied')))
    await open()

    await user.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(note()).toContain('refused clipboard access'))
    const first = note()

    await user.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(note()).not.toBe(first))
    expect(note()).toContain('refused clipboard access')
    expect(written).toHaveLength(2)
  })

  it('has its live region on the page before there is anything to say', async () => {
    const { open } = setup()

    await open()

    expect(note()).toBe('')
  })

  it('copies the draft and says it did', async () => {
    const { user, open, editor } = setup()
    const written = stubClipboardWrites()

    await open()
    const text = editor().value
    await user.click(screen.getByRole('button', { name: 'Copy' }))

    expect(written).toEqual([text])
    await waitFor(() => expect(note()).toContain('copied to the clipboard'))
  })

  it('says so when the browser offers no clipboard at all', async () => {
    const { user, open } = setup()
    stubClipboard(undefined)

    await open()
    await user.click(screen.getByRole('button', { name: 'Copy' }))

    await waitFor(() => expect(note()).toContain('offers no clipboard'))
  })
})

describe('shell shortcuts while the dialog is open', () => {
  function treeRow(key: string): HTMLElement {
    const row = globalThis.document.querySelector<HTMLElement>('[data-fs-tree-row="' + key + '"]')
    if (!row) throw new Error('no tree row for ' + key)
    return row
  }

  async function selectedThenOpen(harness: Harness): Promise<void> {
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
    await harness.user.click(treeRow('email'))
    await harness.open()
  }

  it('does not delete the component behind it on Backspace', async () => {
    const harness = setup()
    await selectedThenOpen(harness)

    const apply = screen.getByRole('button', { name: 'Apply' })
    apply.focus()
    fireEvent.keyDown(apply, { key: 'Backspace' })

    expect(harness.latest().root.children?.map((c) => c.key)).toContain('email')
  })

  it('does not delete it on Delete either', async () => {
    const harness = setup()
    await selectedThenOpen(harness)

    const apply = screen.getByRole('button', { name: 'Apply' })
    apply.focus()
    fireEvent.keyDown(apply, { key: 'Delete' })

    expect(harness.latest().root.children?.map((c) => c.key)).toContain('email')
  })

  it('leaves Escape to the dialog rather than cancelling it', async () => {
    // `preventDefault` would cancel the native `<dialog>` close. jsdom has no
    // close watcher, so this checks only that the shell leaves Escape alone.
    const harness = setup()
    await selectedThenOpen(harness)

    const apply = screen.getByRole('button', { name: 'Apply' })
    apply.focus()
    const event = createEvent.keyDown(apply, { key: 'Escape' })
    fireEvent(apply, event)

    expect(event.defaultPrevented).toBe(false)
  })

  it('still claims the shortcut when the dialog is closed', async () => {
    const harness = setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
    await harness.user.click(treeRow('email'))

    const shell = globalThis.document.querySelector('.fs-shell')
    if (!shell) throw new Error('no shell')
    fireEvent.keyDown(shell, { key: 'Delete' })

    expect(harness.latest().root.children?.map((c) => c.key)).not.toContain('email')
  })
})

// No axe rule requires arrow keys on tabs.
describe('the dialog view tabs', () => {
  async function openTabs(): Promise<Harness> {
    const harness = setup()
    await harness.open()
    return harness
  }

  it('moves between views with the arrow keys', async () => {
    const harness = await openTabs()

    const document_ = screen.getByRole('tab', { name: 'Document' })
    document_.focus()
    fireEvent.keyDown(document_, { key: 'ArrowRight' })

    expect(screen.getByRole('tab', { name: 'JSON Schema' })).toHaveProperty('ariaSelected', 'true')
    expect(harness.latest().name).toBe('Contact request')
  })

  it('wraps around, and Home and End reach the ends', async () => {
    await openTabs()

    const document_ = screen.getByRole('tab', { name: 'Document' })
    document_.focus()
    fireEvent.keyDown(document_, { key: 'End' })
    expect(screen.getByRole('tab', { name: 'JSON Schema' })).toHaveProperty('ariaSelected', 'true')

    fireEvent.keyDown(screen.getByRole('tab', { name: 'JSON Schema' }), { key: 'Home' })
    expect(screen.getByRole('tab', { name: 'Document' })).toHaveProperty('ariaSelected', 'true')
  })

  it('gives the selected tab a panel that exists', async () => {
    await openTabs()

    const dialog = within(screen.getByRole('dialog'))
    const selected = dialog.getByRole('tab', { selected: true })
    const panelId = selected.getAttribute('aria-controls')

    expect(panelId, 'the selected tab controls nothing').toBeTruthy()
    expect(globalThis.document.getElementById(panelId ?? '')).toBeTruthy()
    expect(dialog.getByRole('tabpanel')).toBeTruthy()
  })

  it('still closes', async () => {
    const harness = await openTabs()
    await harness.user.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByLabelText('Form document JSON')).toBeNull()
  })
})
