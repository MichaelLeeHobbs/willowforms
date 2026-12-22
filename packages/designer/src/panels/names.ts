import { isRecord } from '@willowforms/core'
import type { ComponentNode, Effect, FieldSchema, FormDocument } from '@willowforms/core'

import { word } from '../words/words.js'
import type { Word } from '../words/words.js'
import { bundleFor, i18nKey, textFor } from './translations.js'

export const FIELD_TYPE_NAMES: Record<FieldSchema['type'], Word> = {
  string: word('dataType.text'),
  number: word('dataType.number'),
  boolean: word('dataType.yesNo'),
  date: word('dataType.date'),
  array: word('dataType.list'),
  object: word('dataType.group'),
  file: word('dataType.file'),
}

export const BUILTIN_NAMES: Record<Effect['kind'], Word> = {
  setValue: word('actionName.setValue'),
  clearValue: word('actionName.clearValue'),
  focus: word('actionName.focus'),
  announce: word('actionName.announce'),
  setContext: word('actionName.setContext'),
  validate: word('actionName.validate'),
  emit: word('actionName.emit'),
  halt: word('actionName.halt'),
}

const MAX_TEXT = 60

/** The words a component stores, read in the default language; `''` for none. */
export function ownText(
  node: ComponentNode,
  { translations, defaultLanguage }: Pick<FormDocument, 'translations' | 'defaultLanguage'>,
): string {
  const props: unknown = node.props
  for (const name of ['label', 'text', 'title']) {
    const value = isRecord(props) ? props[name] : undefined
    const key = i18nKey(value)
    const held =
      key !== undefined
        ? textFor(bundleFor(translations, defaultLanguage), key)
        : isRecord(value) && value['kind'] === 'static'
          ? value['value']
          : undefined
    const text = typeof held === 'string' ? held.trim().replace(/\s+/g, ' ') : ''
    if (!text) continue
    const characters = [...text]
    return characters.length > MAX_TEXT ? characters.slice(0, MAX_TEXT - 1).join('') + '…' : text
  }
  return ''
}

export function withText(key: string, text: string | undefined): string {
  return text && text !== key ? text + ' — ' + key : key
}
