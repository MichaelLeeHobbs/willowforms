import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { safeImageSource } from '@willowforms/core'
import { MAX_EMBEDDED_IMAGE_BYTES } from '@willowforms/core/internal'

import { useAnnouncement } from '../announce.js'
import { Icon } from '../Icon.js'
import { Say, useWording } from '../words/Say.js'
import { word } from '../words/words.js'

export function ImageSource({
  id,
  hintId,
  value,
  onChange,
}: {
  id: string
  hintId?: string | undefined
  value: string
  onChange: (value: string) => void
}): ReactNode {
  const { attrs } = useWording()
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  const [error, setError] = useAnnouncement()
  const [failed, setFailed] = useState('')
  const request = useRef({ version: 0 })
  const address = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const pending = request.current
    pending.version++
    return () => {
      pending.version++
    }
  }, [value])
  if (seen !== value) {
    setSeen(value)
    setDraft(value)
    setError('')
  }
  const preview = attrs({ alt: word('image.preview') })
  const edited = draft.trim() !== value.trim()
  const embedded = /^data:/i.test(value) && !edited
  const source = safeImageSource(value)
  const problem =
    error ||
    (edited ? (
      ''
    ) : value && !source ? (
      <Say word={word('image.notAllowed')} />
    ) : failed === source && source ? (
      <Say word={word('image.notLoaded')} />
    ) : (
      ''
    ))
  const commit = (): void => {
    if (draft.trim() && !safeImageSource(draft)) {
      setError(word('image.badAddress'))
      return
    }
    setError('')
    if (!edited) return
    setFailed('')
    onChange(draft.trim())
  }
  return (
    <div className="fs-image-source">
      <input
        ref={address}
        id={id}
        type="text"
        {...(embedded
          ? attrs({ value: word('image.embedded') })
          : { value: draft, ...(draft ? {} : attrs({ placeholder: word('image.placeholder') })) })}
        readOnly={embedded}
        aria-invalid={!!problem}
        aria-describedby={
          problem ? id + '-error' : id + '-source-hint' + (hintId ? ' ' + hintId : '')
        }
        onChange={(event) => {
          request.current.version++
          setDraft(event.target.value)
          setError('')
        }}
        onBlur={() => {
          if (edited && !error) commit()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            commit()
          }
          if (event.key === 'Escape') {
            if (draft !== value) event.preventDefault()
            setDraft(value)
            setError('')
          }
        }}
      />
      {source && (
        <div className="fs-image-source__preview">
          <img
            src={source}
            {...preview}
            alt={preview.alt}
            onError={() => setFailed(source)}
            onLoad={() => setFailed('')}
          />
        </div>
      )}
      <label className="fs-image-source__file">
        <Say word={word('image.embed')} />
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            const current = ++request.current.version
            if (
              file.size > MAX_EMBEDDED_IMAGE_BYTES ||
              !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)
            ) {
              setError(word('image.badFile'))
              return
            }
            const reader = new FileReader()
            reader.onerror = () => {
              if (current === request.current.version) setError(word('image.unreadable'))
            }
            reader.onload = () => {
              if (current !== request.current.version) return
              const next =
                typeof reader.result === 'string' ? safeImageSource(reader.result) : undefined
              if (!next) {
                setError(word('image.unsupported'))
                return
              }
              setDraft(next)
              setError('')
              setFailed('')
              onChange(next)
            }
            reader.readAsDataURL(file)
          }}
        />
      </label>
      {(draft || value) && (
        <button
          type="button"
          className="fs-remove"
          onClick={() => {
            request.current.version++
            setDraft('')
            setError('')
            setFailed('')
            onChange('')
            // The button goes with the image, and focus would go with it.
            address.current?.focus()
          }}
        >
          <Icon name="trash" size={13} />
          <Say word={word('image.remove')} />
        </button>
      )}
      <p id={id + '-source-hint'} className="fs-prop-row__hint">
        <Say word={word('image.hint')} />
      </p>
      {problem !== '' && (
        <p id={id + '-error'} className="fs-prop-row__error" role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}
