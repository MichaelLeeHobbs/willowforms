import { isRecord } from '@willowforms/core'
import type { ComponentNode, FormDocument } from '@willowforms/core'

import { bundleFor, i18nKey, textFor } from './translations.js'

const MAX_TEXT = 60

/** The words a component shows on the form, read in the default language; `''` for none. */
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
