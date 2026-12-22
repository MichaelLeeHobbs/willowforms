/** @vitest-environment jsdom */

import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createDocument, instantiate } from '@willowforms/core'
import type { ComponentNode, FormDocument, Kit } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import type { RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

const KITS: [Kit, RendererKit][] = [
  [htmlKit, htmlRendererKit],
  [muiKit, muiRendererKit],
]

function made(kit: Kit, type: string, key: string, document: FormDocument): ComponentNode {
  const def = kit.components.find((each) => each.type === type)
  const node = def && instantiate(def, document.root)
  if (!node) throw new Error(kit.id + ' cannot make a ' + type)
  node.key = key
  // A Step's condition names the key it was made with.
  const shown = def.defaultRenderWhen?.(key)
  if (shown) node.renderWhen = shown
  return node
}

function french(document: FormDocument, strings: Record<string, string>): void {
  document.languages.push({ code: 'fr', name: 'Français', bidi: 'ltr' })
  document.translations['fr'] = strings
}

describe.each(KITS.map(([kit, renderers]) => ({ id: kit.id, kit, renderers })))(
  '$id',
  ({ kit, renderers }) => {
    it(`LOC-TRN-01: ${kit.id} translates a Repeater's buttons and the name of each row`, () => {
      const document = createDocument('Guests', 'guests')
      const repeater = made(kit, 'Repeater', 'guests', document)
      repeater.dataKey = 'guests'
      repeater.props['label'] = { kind: 'i18n', key: 'guests_label' }
      repeater.props['addText'] = { kind: 'i18n', key: 'guests_add' }
      repeater.props['removeText'] = { kind: 'i18n', key: 'guests_remove' }
      repeater.props['removeName'] = { kind: 'i18n', key: 'guests_remove_name' }
      repeater.props['rowName'] = { kind: 'i18n', key: 'guests_row_name' }
      document.root.children = [repeater]
      french(document, {
        guests_label: 'invité',
        guests_add: 'Ajouter un {label}',
        guests_remove: 'Retirer',
        guests_remove_name: 'Retirer le {label} numéro {number}',
        guests_row_name: '{label} numéro {number}',
      })

      const { container } = render(
        <FormRenderer
          document={document}
          rendererKit={renderers}
          language="fr"
          data={{ guests: [{}, {}] }}
          onChange={() => undefined}
        />,
      )
      const form = within(container)

      expect(form.getByRole('button', { name: 'Ajouter un invité' })).toBeTruthy()
      const second = form.getByRole('button', { name: 'Retirer le invité numéro 2' })
      expect(second.textContent).toBe('Retirer')
      expect(form.getByRole('group', { name: 'invité numéro 2' }).contains(second)).toBe(true)
      expect(form.queryByRole('button', { name: /Add|Remove/ })).toBeNull()
    })

    it(`LOC-TRN-01: ${kit.id} translates a Step's navigation`, () => {
      const document = createDocument('Pages', 'pages')
      const first = made(kit, 'Step', 'first', document)
      first.props['backText'] = { kind: 'i18n', key: 'step_back' }
      first.props['nextText'] = { kind: 'i18n', key: 'step_next' }
      first.props['positionText'] = { kind: 'i18n', key: 'step_position' }
      const second = made(kit, 'Step', 'second', document)
      document.root.children = [first, second]
      french(document, {
        step_back: 'Précédent',
        step_next: 'Suivant',
        step_position: 'Étape {number}',
      })

      render(
        <FormRenderer
          document={document}
          rendererKit={renderers}
          language="fr"
          data={{}}
          context={{ step: 'first' }}
          navigation={{ onNavigate: () => undefined }}
          onChange={() => undefined}
        />,
      )
      expect(screen.getAllByText('Étape 1')).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'Précédent' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Suivant' })).toBeTruthy()
      expect(screen.queryByRole('button', { name: /Back|Next/ })).toBeNull()
    })

    it(`LOC-TRN-01: ${kit.id} translates the word naming an Alert's severity`, () => {
      const document = createDocument('Notice', 'notice')
      const alert = made(kit, 'Alert', 'notice', document)
      alert.props['severity'] = { kind: 'static', value: 'warning' }
      alert.props['text'] = { kind: 'i18n', key: 'notice_text' }
      alert.props['severityText'] = { kind: 'i18n', key: 'notice_severity' }
      document.root.children = [alert]
      french(document, { notice_text: 'Le bureau ferme à midi.', notice_severity: 'Avertissement' })

      const { container } = render(
        <FormRenderer
          document={document}
          rendererKit={renderers}
          language="fr"
          data={{}}
          onChange={() => undefined}
        />,
      )
      const drawn = container.querySelector('[data-fs-key="notice"]')?.textContent ?? ''

      expect(drawn).toContain('Avertissement')
      expect(drawn).toContain('Le bureau ferme à midi.')
      expect(drawn).not.toContain('Warning')
    })

    it(`${kit.id} says Add, Remove, Back and Next in a document that sets no text`, () => {
      const document = createDocument('Defaults', 'defaults')
      const repeater = made(kit, 'Repeater', 'guests', document)
      repeater.dataKey = 'guests'
      for (const name of ['addText', 'removeText', 'removeName', 'rowName'])
        delete repeater.props[name]
      const step = made(kit, 'Step', 'first', document)
      for (const name of ['backText', 'nextText', 'positionText']) delete step.props[name]
      step.children = [repeater]
      document.root.children = [step]

      render(
        <FormRenderer
          document={document}
          rendererKit={renderers}
          data={{ guests: [{}] }}
          context={{ step: 'first' }}
          navigation={{ onNavigate: () => undefined }}
          onChange={() => undefined}
        />,
      )

      expect(screen.getByRole('button', { name: 'Add Items' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Remove Items item 1' }).textContent).toBe('Remove')
      expect(screen.getByRole('group', { name: 'Items 1' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy()
      expect(screen.getByText('Step 1')).toBeTruthy()
    })
  },
)

/** Strings a kit takes that are data a respondent never reads as words. */
const NOT_TEXT = ['RadioItem.value', 'DatePicker.min', 'DatePicker.max', 'Link.href']

const textProps = (kit: Kit, localizable: boolean): string[] =>
  kit.components.flatMap((def) =>
    def.props
      .filter(
        (prop) =>
          (prop.editor === 'string' || prop.editor === 'multiline') &&
          Boolean(prop.localizable) === localizable,
      )
      .map((prop) => def.type + '.' + prop.name),
  )

describe.each(KITS.map(([kit]) => ({ id: kit.id, kit })))('$id text properties', ({ kit }) => {
  it(`LOC-TRN-01: ${kit.id} marks every text property translatable`, () => {
    expect(textProps(kit, false).filter((name) => !NOT_TEXT.includes(name))).toEqual([])
  })

  it(`${kit.id} still declares the text those checks rely on`, () => {
    const translatable = textProps(kit, true)
    for (const name of [
      'TextField.label',
      'TextField.placeholder',
      'TextField.helperText',
      'Select.placeholder',
      'Heading.text',
      'Text.text',
      'Button.text',
      'Link.text',
      'Image.alt',
      'Card.title',
      'Alert.text',
      'Alert.severityText',
      'Progress.label',
      'Breadcrumbs.label',
      'Repeater.addText',
      'Step.nextText',
    ]) {
      expect(translatable, name).toContain(name)
    }
    // A stale entry would excuse a property that no longer exists.
    expect(textProps(kit, false)).toEqual(expect.arrayContaining(NOT_TEXT))
  })
})
