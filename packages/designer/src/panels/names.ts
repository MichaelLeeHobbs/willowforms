import { isRecord } from '@willowforms/core'
import type { ComponentNode, Effect, FieldSchema, FormDocument } from '@willowforms/core'

import { bundleFor, i18nKey, textFor } from './translations.js'

export const FIELD_TYPE_NAMES: Record<FieldSchema['type'], string> = {
  string: 'Text',
  number: 'Number',
  boolean: 'Yes / No',
  date: 'Date',
  array: 'List',
  object: 'Group',
  file: 'File',
}

export const BUILTIN_NAMES: Record<Effect['kind'], string> = {
  setValue: 'Set field value',
  clearValue: 'Clear field value',
  focus: 'Focus component',
  announce: 'Announce message',
  setContext: 'Set website value',
  validate: 'Validate form',
  emit: 'Emit event',
  halt: 'Stop actions',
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
