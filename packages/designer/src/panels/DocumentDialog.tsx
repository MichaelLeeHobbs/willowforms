import { useId, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { FormDocument } from '@willowforms/core'
import { toJsonSchema } from '@willowforms/core'
import { readDocument, schemaLosses } from '@willowforms/core/internal'

import { useAnnouncement } from '../announce.js'
import { copyText } from '../clipboard.js'
import { ReadOnlyNote } from './rawEditing.js'
import { Tabs } from './Tabs.js'
import { Say, useWording } from '../words/Say.js'
import { word, wordOf } from '../words/words.js'
import type { Word } from '../words/words.js'

// Bound memory use before decoding a file into the editor.
const MAX_IMPORT = 10 * 1024 * 1024

type View = 'document' | 'schema'

const VIEWS: { id: View; label: Word }[] = [
  { id: 'document', label: word('json.document') },
  { id: 'schema', label: word('json.schema') },
]

export interface DocumentDialogProps {
  open: boolean
  document: FormDocument
  rawEditing: boolean
  onClose: () => void
  onReplace: (document: FormDocument) => void
}

export function DocumentDialog({
  open,
  document,
  rawEditing,
  onClose,
  onReplace,
}: DocumentDialogProps): ReactNode {
  const { say } = useWording()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="fs-dialog" onClose={onClose} aria-label={say(word('json.title'))}>
      {open && (
        <DialogBody
          document={document}
          rawEditing={rawEditing}
          onClose={onClose}
          onReplace={onReplace}
        />
      )}
    </dialog>
  )
}

type DialogBodyProps = Omit<DocumentDialogProps, 'open'>

function DialogBody({ document, rawEditing, onClose, onReplace }: DialogBodyProps): ReactNode {
  const { attrs, say } = useWording()
  const idBase = useId()
  const documentJson = JSON.stringify(document, null, 2)
  const schemaJson = JSON.stringify(toJsonSchema(document), null, 2)
  const losses = schemaLosses(document).map(({ key, rule }) =>
    typeof rule === 'string'
      ? word('json.schemaLoss', { rule, component: key })
      : wordOf({ ...rule, values: { ...rule.values, component: key } }),
  )

  const [view, setView] = useState<View>('document')
  const [draft, setDraft] = useState(documentJson)
  const [errors, setErrors] = useState<Word[]>([])
  const [refusals, setRefusals] = useState(0)
  const refuse = useCallback((reasons: Word[]) => {
    setErrors(reasons)
    setRefusals((count) => count + 1)
  }, [])
  const [note, setNote] = useAnnouncement()
  const fileRead = useRef({ version: 0 })
  useEffect(() => {
    const pending = fileRead.current
    return () => {
      pending.version++
    }
  }, [])

  const apply = useCallback(() => {
    fileRead.current.version++
    setNote('')
    let parsed: unknown
    try {
      parsed = JSON.parse(draft)
    } catch {
      refuse([word('json.invalid')])
      return
    }

    const loaded = readDocument(parsed)
    if (!loaded.ok) {
      refuse(loaded.problems.map(({ problem }) => wordOf(problem)))
      return
    }

    setErrors([])
    onReplace(loaded.document)
    onClose()
  }, [draft, onClose, onReplace, refuse, setNote])

  const copy = useCallback(
    (text: string, copied: Word) => {
      void copyText(text).then((outcome) => {
        if (outcome === 'copied') setNote(copied)
        else if (outcome === 'unavailable') setNote(word('json.noClipboard'))
        else setNote(word('json.clipboardRefused'))
      })
    },
    [setNote],
  )

  const download = useCallback((text: string, filename: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const link = window.document.createElement('a')
    link.href = url
    link.download = filename

    // Attached through the click and revoked on a later task, so neither is gone before
    // the browser starts the download.
    link.style.display = 'none'
    window.document.body.appendChild(link)
    link.click()
    window.document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }, [])

  const onFile = useCallback(
    (file: File | undefined) => {
      if (!file) return
      const version = ++fileRead.current.version
      setNote('')
      if (file.size > MAX_IMPORT) {
        refuse([word('json.fileTooLarge')])
        return
      }
      setErrors([])
      setNote(word('json.fileReading', { file: file.name }))
      file
        .text()
        .then((text) => {
          if (version !== fileRead.current.version) return
          setDraft(text)
          setErrors([])
          setNote(word('json.fileLoaded', { file: file.name }))
        })
        .catch(() => {
          if (version !== fileRead.current.version) return
          setNote('')
          refuse([word('json.fileUnreadable')])
        })
    },
    [refuse, setNote],
  )

  const slug = slugify(document.name)

  return (
    <>
      <Tabs
        label={word('json.views')}
        tabs={VIEWS}
        active={view}
        onSelect={setView}
        aside={
          <button
            type="button"
            className="fs-dialog__close"
            onClick={onClose}
            {...attrs({ 'aria-label': word('dialog.close') })}
          >
            &times;
          </button>
        }
      >
        {view === 'document' ? (
          <>
            <label className="fs-visually-hidden" htmlFor={idBase + '-fs-document-json'}>
              <Say word={word('json.text')} />
            </label>
            <textarea
              id={idBase + '-fs-document-json'}
              className="fs-dialog__editor"
              spellCheck={false}
              readOnly={!rawEditing}
              aria-describedby={rawEditing ? undefined : idBase + '-read-only'}
              value={draft}
              onChange={(e) => {
                fileRead.current.version++
                setDraft(e.target.value)
                setNote('')
              }}
            />
            {!rawEditing && <ReadOnlyNote id={idBase + '-read-only'} what="JSON" />}

            {errors.length > 0 && (
              <ul key={refusals} className="fs-dialog__errors" role="alert">
                {/* Position in the key: `validateDocument` can repeat a message. */}
                {errors.map((reason, index) => (
                  <li key={String(index) + ':' + say(reason)}>
                    <Say word={reason} />
                  </li>
                ))}
              </ul>
            )}

            <div className="fs-dialog__actions">
              <button type="button" className="is-primary" onClick={apply}>
                <Say word={word('json.apply')} />
              </button>
              <button type="button" onClick={() => copy(draft, word('json.documentCopied'))}>
                <Say word={word('json.copy')} />
              </button>
              <button type="button" onClick={() => download(draft, slug + '.json')}>
                <Say word={word('json.download')} />
              </button>
              <label className="fs-dialog__file">
                <Say word={word('json.import')} />
                <input
                  type="file"
                  accept="application/json,.json"
                  className="fs-visually-hidden"
                  aria-describedby={idBase + '-import-hint'}
                  onChange={(e) => {
                    onFile(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  fileRead.current.version++
                  setDraft(documentJson)
                  setErrors([])
                  setNote('')
                }}
              >
                <Say word={word('json.revert')} />
              </button>
            </div>
            <p id={idBase + '-import-hint'} className="fs-dialog__note">
              <Say word={word('json.importHint')} />
            </p>
          </>
        ) : (
          <>
            <label className="fs-visually-hidden" htmlFor={idBase + '-fs-schema-json'}>
              <Say word={word('json.schema')} />
            </label>
            <textarea
              id={idBase + '-fs-schema-json'}
              className="fs-dialog__editor"
              spellCheck={false}
              readOnly
              value={schemaJson}
            />

            <p className="fs-dialog__note">
              <Say word={word('json.schemaHint')} />
              {losses.length > 0 && (
                <>
                  {' '}
                  <Say
                    word={word('json.schemaLosses', { losses: { allOf: losses, plain: true } })}
                  />
                </>
              )}
            </p>

            <div className="fs-dialog__actions">
              <button type="button" onClick={() => copy(schemaJson, word('json.schemaCopied'))}>
                <Say word={word('json.copy')} />
              </button>
              <button type="button" onClick={() => download(schemaJson, slug + '.schema.json')}>
                <Say word={word('json.download')} />
              </button>
            </div>
          </>
        )}

        {/* Always here: a live region inserted with its text is not reliably read out. */}
        <p className="fs-dialog__note" role="status">
          {note}
        </p>
      </Tabs>
    </>
  )
}

function slugify(name: unknown): string {
  if (typeof name !== 'string') return 'form'
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || 'form'
}
