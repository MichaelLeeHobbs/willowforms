import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { FormData } from '@willowforms/core'

import { useAnnouncement } from '../announce.js'
import { copyText } from '../clipboard.js'
import { Say, useWording } from '../words/Say.js'
import { word } from '../words/words.js'

export function PreviewData({ data }: { data: FormData }): ReactNode {
  const { attrs, say } = useWording()
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useAnnouncement()

  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal()
      editor.current?.focus()
    }
  }, [open])

  const copy = async (): Promise<void> => {
    const outcome = await copyText(JSON.stringify(data, null, 2))
    if (outcome === 'copied') {
      setNote(word('formData.copied'))
      return
    }
    editor.current?.focus()
    editor.current?.select()
    setNote(word(outcome === 'unavailable' ? 'formData.noClipboard' : 'formData.clipboardRefused'))
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setNote('')
          setOpen(true)
        }}
      >
        <Say word={word('formData.json')} />
      </button>
      <dialog
        ref={dialog}
        className="fs-dialog fs-preview-data"
        aria-label={say(word('formData.title'))}
        aria-describedby={open ? id + '-description' : undefined}
        onClose={() => setOpen(false)}
      >
        {open && (
          <>
            <h2 id={id + '-title'} className="fs-panel__heading">
              <Say word={word('formData.title')} />
            </h2>
            <p id={id + '-description'} className="fs-preview-data__description">
              <Say word={word('formData.hint')} />
            </p>
            <textarea
              ref={editor}
              className="fs-dialog__editor"
              {...attrs({ 'aria-label': word('formData.json') })}
              readOnly
              spellCheck={false}
              value={JSON.stringify(data, null, 2)}
            />
            <div className="fs-dialog__actions">
              <button
                type="button"
                onClick={() => {
                  void copy()
                }}
              >
                <Say word={word('formData.copy')} />
              </button>
              <button
                type="button"
                onClick={() => {
                  editor.current?.focus()
                  editor.current?.select()
                }}
              >
                <Say word={word('formData.selectAll')} />
              </button>
              <button type="button" onClick={() => dialog.current?.close()}>
                <Say word={word('dialog.close')} />
              </button>
            </div>
            <p className="fs-dialog__note" role="status">
              {note}
            </p>
          </>
        )}
      </dialog>
    </>
  )
}
