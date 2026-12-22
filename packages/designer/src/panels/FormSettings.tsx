/** Removing a language deliberately leaves its translation bundle in the document (LOC-LANG-14). */

import { useContext, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { nameOf, spokenNames } from '../language.js'
import { indexKit, isRecord, languageTag, languagesOf, prop } from '@willowforms/core'
import { whyKeyRefused } from '@willowforms/core/internal'
import type { CodeAction, Kit, Language } from '@willowforms/core'

import { useAnnouncement } from '../announce.js'
import type { DesignerApi } from '../store.js'
import { ParamsInput } from './ParamsInput.js'
import { RawEditing, ReadOnlyNote } from './rawEditing.js'
import { RemoveButton } from './RemoveButton.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { word, wordOf } from '../words/words.js'

export interface FormSettingsProps {
  api: DesignerApi
  kit?: Kit
}

function CodeActionEditor({
  action,
  onChange,
  onRemove,
}: {
  action: CodeAction
  onChange: (next: CodeAction) => void
  onRemove: () => void
}): ReactNode {
  const paramsId = useId()
  const readOnly = !useContext(RawEditing)

  return (
    <li>
      <div className="fs-action-definition" role="group" aria-label={action.name}>
        <div className="fs-action__head">
          <code>{action.name}</code>
          <RemoveButton label={word('action.remove', { action: action.name })} onClick={onRemove} />
        </div>
        <label>
          <Say word={word('codeAction.body')} />
          <textarea
            className="fs-code__area"
            rows={6}
            readOnly={readOnly}
            aria-describedby={readOnly ? paramsId + '-body-note' : undefined}
            value={action.body}
            onChange={(event) => onChange({ ...action, body: event.target.value })}
          />
        </label>
        {readOnly && <ReadOnlyNote id={paramsId + '-body-note'} what="code" />}
        <label htmlFor={paramsId}>
          <Say word={word('codeAction.parameters')} />
        </label>
        <ParamsInput
          id={paramsId}
          params={action.params}
          onChange={(params) => onChange({ ...action, params })}
        />
      </div>
    </li>
  )
}

export function FormSettings({ api, kit }: FormSettingsProps): ReactNode {
  const { attrs } = useWording()
  const idBase = useId()
  const { document } = api
  const supportsDensity =
    kit &&
    indexKit(kit)
      .get(document.root.type)
      ?.props.some((entry) => entry.name === 'density')
  const authoredDensity = document.root.props['density']
  const density =
    authoredDensity?.kind === 'static' &&
    (authoredDensity.value === 'compact' || authoredDensity.value === 'comfortable')
      ? authoredDensity.value
      : 'inherit'

  const languages = languagesOf(document)
  const names = spokenNames(languages)
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useAnnouncement()
  const [actionName, setActionName] = useState('')
  const [actionError, setActionError] = useAnnouncement()
  const actions = isRecord(document.actions) ? document.actions : {}

  const addAction = (): void => {
    const nextName = actionName.trim()
    const problem = whyKeyRefused(nextName)
    if (problem) {
      setActionError(wordOf(problem))
      return
    }
    if (Object.hasOwn(actions, nextName)) {
      setActionError(word('codeAction.exists', { action: nextName }))
      return
    }
    api.setCodeActions({ ...actions, [nextName]: { name: nextName, body: '', params: {} } })
    setActionName('')
    setActionError('')
  }

  const add = (): void => {
    const raw = code.trim()

    const parsed = /^([A-Za-z]{2,3})(?:-([A-Za-z]{2}|\d{3}))?$/.exec(raw)
    if (!parsed) {
      setError(
        word(raw.split('-').length > 2 ? 'language.scriptUnsupported' : 'language.codeNeeded'),
      )
      return
    }

    const [, primary = '', region] = parsed
    const language: Language = {
      code: primary.toLowerCase(),
      ...(region ? { dialect: region.toUpperCase() } : {}),
      // No fallback to the code: the list draws the tag alone when there is no
      // name, and a fallback would draw it twice.
      name: name.trim(),
      bidi: 'ltr',
    }
    const tag = languageTag(language)
    if (languages.some((l) => languageTag(l).toLowerCase() === tag.toLowerCase())) {
      setError(word('language.exists', { language: tag }))
      return
    }

    api.setLanguages([...languages, language])
    setCode('')
    setName('')
    setError('')
  }

  const remove = (at: number): void => {
    if (languages.length === 1) return
    api.setLanguages(languages.filter((_, index) => index !== at))
  }

  return (
    <div className="fs-form-settings">
      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-form-name'}>
          <Say word={word('form.name')} />
        </label>
        <input
          id={idBase + '-fs-form-name'}
          type="text"
          lang={document.defaultLanguage}
          value={document.name}
          onChange={(e) => api.renameDocument(e.target.value)}
        />
      </div>

      {supportsDensity && (
        <div className="fs-prop-row">
          <label htmlFor={idBase + '-fs-form-density'}>
            <Say word={word('form.density')} />
          </label>
          <select
            id={idBase + '-fs-form-density'}
            value={density}
            onChange={(event) => {
              const value = event.target.value
              if (value === 'compact' || value === 'comfortable' || value === 'inherit')
                api.setProp(
                  document.root.key,
                  'density',
                  value === 'inherit' ? undefined : prop(value),
                )
            }}
          >
            <WordOption value="inherit" word={word('form.densityInherited')} />
            <WordOption value="comfortable" word={word('form.densityComfortable')} />
            <WordOption value="compact" word={word('form.densityCompact')} />
          </select>
        </div>
      )}

      <h3 className="fs-rules__heading">
        <Say word={word('language.heading')} />{' '}
        <span className="fs-rules__count">{languages.length}</span>
      </h3>

      <ul className="fs-languages" data-fs-removes="">
        {languages.map((language, at) => {
          const tag = languageTag(language)
          const isDefault = tag === document.defaultLanguage
          const spoken = names[at]!
          return (
            // Keyed by position and tag: a document can hold one tag twice, and a duplicated React
            // key can drop a row.
            <li key={String(at) + ':' + tag} className="fs-languages__item">
              <span className="fs-languages__name">
                {nameOf(language) ? (
                  <>
                    {language.name} <code>{tag}</code>
                  </>
                ) : (
                  <code>{tag}</code>
                )}
              </span>

              <div className="fs-languages__controls">
                <label>
                  <input
                    type="radio"
                    name={idBase + '-fs-default-language'}
                    {...attrs({
                      'aria-label': word('language.defaultNamed', { language: spoken }),
                    })}
                    checked={isDefault}
                    onChange={() => api.setLanguages(languages, tag)}
                  />
                  <Say word={word('language.default')} />
                </label>

                <label>
                  <input
                    type="checkbox"
                    {...attrs({
                      'aria-label': word('language.rightToLeftNamed', { language: spoken }),
                    })}
                    checked={language.bidi === 'rtl'}

                    onChange={(e) =>
                      api.setLanguages(
                        languages.map((l, i) =>
                          i === at ? { ...l, bidi: e.target.checked ? 'rtl' : 'ltr' } : l,
                        ),
                      )
                    }
                  />
                  <Say word={word('language.rightToLeft')} />
                </label>

                <RemoveButton
                  className="fs-rule__remove"
                  label={word('language.remove', { language: spoken })}
                  // A document with no languages renders every translation as its
                  // raw key, so the last one cannot be removed.

                  disabled={languages.length === 1}
                  onClick={() => remove(at)}
                />
              </div>
            </li>
          )
        })}
      </ul>

      <div className="fs-languages__add">
        <div className="fs-prop-row">
          <label htmlFor={idBase + '-fs-language-code'}>
            <Say word={word('language.code')} />
          </label>
          <input
            id={idBase + '-fs-language-code'}
            type="text"
            // eslint-disable-next-line words/no-restricted-syntax -- a language code, the same in every language.
            placeholder="fr"
            value={code}
            // `role="alert"` is read out when it appears; the description lets a
            // returning screen-reader user hear the refusal.
            aria-invalid={error ? true : undefined}
            {...(error ? { 'aria-describedby': idBase + '-fs-language-error' } : {})}

            onChange={(e) => {
              setCode(e.target.value)
              setError('')
            }}
            // Not a `<form>`: the designer can sit inside a host's form, and a
            // nested one would submit it. Enter is handled here instead.
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              add()
            }}
          />
        </div>
        <div className="fs-prop-row">
          <label htmlFor={idBase + '-fs-language-name'}>
            <Say word={word('language.name')} />
          </label>
          <input
            id={idBase + '-fs-language-name'}
            type="text"
            {...(name === '' ? attrs({ placeholder: word('language.namePlaceholder') }) : {})}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <button type="button" onClick={add}>
          <Say word={word('language.add')} />
        </button>
        {error !== '' && (
          <p id={idBase + '-fs-language-error'} className="fs-languages__error" role="alert">
            {error}
          </p>
        )}
      </div>

      <h3 className="fs-rules__heading">
        <Say word={word('codeAction.heading')} />{' '}
        <span className="fs-rules__count">{Object.keys(actions).length}</span>
      </h3>
      <p className="fs-rules__note">
        <Say word={word('codeAction.hint')} />
      </p>
      <div data-fs-removes="">
        {Object.keys(actions).length > 0 && (
          <ul className="fs-actions__list">
            {Object.keys(actions)
              .sort()
              .map((actionKey) => {
                const action = actions[actionKey]!
                return (
                  <CodeActionEditor
                    key={actionKey}
                    action={action}
                    onChange={(next) => api.setCodeActions({ ...actions, [actionKey]: next })}
                    onRemove={() => {
                      const next = { ...actions }
                      delete next[actionKey]
                      api.setCodeActions(next)
                    }}
                  />
                )
              })}
          </ul>
        )}
        <div className="fs-rules__add">
          <input
            type="text"
            {...attrs({
              'aria-label': word('codeAction.newName'),
              placeholder: word('codeAction.namePlaceholder'),
            })}
            value={actionName}
            aria-invalid={actionError ? true : undefined}
            {...(actionError ? { 'aria-describedby': idBase + '-fs-action-error' } : {})}
            onChange={(event) => {
              setActionName(event.target.value)
              setActionError('')
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              addAction()
            }}
          />
          <button type="button" onClick={addAction}>
            <Say word={word('codeAction.add')} />
          </button>
        </div>
      </div>
      {actionError !== '' && (
        <p id={idBase + '-fs-action-error'} className="fs-languages__error" role="alert">
          {actionError}
        </p>
      )}
    </div>
  )
}
