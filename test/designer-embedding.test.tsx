// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react'
import type { BoundFunctions, queries } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { createDocument, prop } from '@willowforms/core'
import type { ComponentNode, FormDocument, Kit } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { Designer } from '../packages/designer/src/Designer.js'

function open(
  children: ComponentNode[],
  wrapper?: (props: { children: ReactNode }) => ReactNode,
): ReturnType<typeof render> {
  const document = createDocument('Beta review', 'beta')
  document.root.children = children
  return render(
    <Designer initialDocument={document} kit={htmlKit} rendererKit={htmlRendererKit} />,
    { ...(wrapper ? { wrapper } : {}) },
  )
}

const email: ComponentNode = {
  key: 'emailField',
  dataKey: 'emailAddress',
  type: 'TextField',
  props: { label: prop('Email') },
  schema: { type: 'string', autoValidate: true, validations: [{ key: 'email' }] },
}

describe('embedded designers', () => {
  it('keeps labels and disclosure controls scoped to each embedded designer', () => {
    const first = open([email])
    const second = open([email])
    for (const view of [first, second]) {
      const shell = within(view.container)
      fireEvent.click(view.container.querySelector('[data-fs-key="emailField"]')!)
      for (const tab of ['Properties', 'Style', 'Rules', 'Settings']) {
        fireEvent.click(shell.getByRole('tab', { name: tab }))
        for (const label of view.container.querySelectorAll<HTMLLabelElement>('label[for]')) {
          expect(label.control, label.htmlFor).not.toBeNull()
          expect(view.container.contains(label.control), label.htmlFor).toBe(true)
        }
      }
    }
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("WORK-SHELL-14: keeps its shortcuts inside the host's own open dialog", () => {
    const { container } = open([email], ({ children }) => <dialog open>{children}</dialog>)
    const shell = container.querySelector('.fs-shell')!
    const drawn = (): Element | null => container.querySelector('[data-fs-key="emailField"]')
    fireEvent.click(drawn()!)

    fireEvent.keyDown(shell, { key: 'Delete' })
    expect(drawn()).toBeNull()
    fireEvent.keyDown(shell, { key: 'z', ctrlKey: true })
    expect(drawn()).not.toBeNull()
  })

  it('HOST-DSGN-01: keeps the form being edited when the host supplies a different starting document', () => {
    const form = (name: string, ...children: ComponentNode[]): FormDocument => {
      const document = createDocument(name, name)
      document.root.children = children
      return document
    }
    const city: ComponentNode = { ...email, key: 'cityField', props: { label: prop('City') } }
    const name: ComponentNode = { ...email, key: 'nameField', props: { label: prop('Name') } }
    const designer = (document: FormDocument): ReactElement => (
      <Designer initialDocument={document} kit={htmlKit} rendererKit={htmlRendererKit} />
    )
    const view = render(designer(form('First', email, city)))
    const shell = within(view.container)
    const drawn = (): (string | null)[] =>
      [...view.container.querySelectorAll('.fs-canvas__frame [data-fs-key$="Field"]')].map(
        (element) => element.getAttribute('data-fs-key'),
      )
    fireEvent.click(view.container.querySelector('[data-fs-key="cityField"]')!)
    fireEvent.keyDown(view.container.querySelector('.fs-shell')!, { key: 'Delete' })
    expect(drawn()).toEqual(['emailField'])

    view.rerender(designer(form('Second', name)))

    expect(drawn(), 'the form with its edit').toEqual(['emailField'])
    expect(shell.getByRole('heading', { level: 1 }).textContent).toBe('First')
    fireEvent.click(shell.getByRole('button', { name: 'Undo' }))
    expect(drawn(), 'its undo history').toEqual(['emailField', 'cityField'])
  })

  describe('in a French page, editing a German form with a Spanish translation', () => {
    const plz: ComponentNode = {
      ...email,
      key: 'plzField',
      props: { label: prop('Postleitzahl'), helperText: { kind: 'i18n', key: 'hint' } },
      events: {
        onChange: [{ name: 'announce', type: 'builtin', params: { message: 'Danke' } }],
      },
      schema: {
        type: 'string',
        validations: [{ key: 'required', message: prop('Bitte angeben') }, { key: 'email' }],
      },
    }
    const farbe: ComponentNode = {
      key: 'farbeField',
      type: 'Select',
      props: {
        label: prop('Farbe'),
        options: prop([
          { value: 'r', label: 'Rot', labelKey: 'rot' },
          { value: 'b', label: 'Blau' },
        ]),
      },
    }
    const satz: ComponentNode = {
      key: 'satz',
      type: 'Text',
      props: { text: prop('Willkommen') },
    }

    function openGerman(
      kit = htmlKit,
      defaultLanguage = 'de',
    ): {
      shell: ReturnType<typeof render>
      pick: (key: string) => void
      inside: (selector: string) => BoundFunctions<typeof queries>
    } {
      const form = createDocument('Anmeldung', 'anmeldung')
      form.root.children = [plz, farbe, satz]
      form.languages = [
        { code: 'de', name: 'Deutsch', bidi: 'ltr' },
        { code: 'es', name: 'Español', bidi: 'ltr' },
      ]
      form.defaultLanguage = defaultLanguage
      form.translations = {
        de: { hint: 'Fünf Ziffern' },
        es: { hint: 'Cinco cifras', rot: 'Rojo' },
      }
      const shell = render(
        <Designer initialDocument={form} kit={kit} rendererKit={htmlRendererKit} />,
        { wrapper: ({ children }: { children: ReactNode }) => <div lang="fr">{children}</div> },
      )
      const pick = (key: string): void => {
        fireEvent.click(
          shell.container.querySelector('.fs-canvas__frame [data-fs-key="' + key + '"]')!,
        )
      }
      const inside = (selector: string): BoundFunctions<typeof queries> =>
        within(shell.container.querySelector<HTMLElement>(selector)!)
      return { shell, pick, inside }
    }

    const languageOf = (element: Element): string | null | undefined =>
      element.closest('[lang]')?.getAttribute('lang')

    it("A11Y-SR-26: marks the designer's own text as English and the form as German, on the canvas and in Preview", () => {
      const { shell, pick } = openGerman()
      const inForm = (): Element =>
        within(shell.container.querySelector<HTMLElement>('.fs-canvas__frame')!).getByText(
          'Postleitzahl',
        )
      pick('plzField')

      const own = [
        shell.getByRole('button', { name: 'Undo' }),
        shell.getByRole('tab', { name: 'Tree' }),
        shell.getByRole('tab', { name: 'Rules' }),
        shell.getByText('Helper text', { selector: 'label' }),
        ...shell.getAllByRole('status'),
        shell.container.querySelector('dialog')!,
      ]
      for (const element of own)
        expect(languageOf(element), element.outerHTML.slice(0, 80)).toBe('en')
      expect(languageOf(inForm()), 'on the canvas').toBe('de')

      fireEvent.click(shell.getByRole('button', { name: 'Preview' }))
      expect(languageOf(shell.getByRole('button', { name: 'Diagnostics' }))).toBe('en')
      expect(languageOf(inForm()), 'in Preview').toBe('de')
    })

    it("A11Y-SR-27: marks each of the form's own words the designer shows with the language they are in", () => {
      const { shell, pick } = openGerman()
      const holding = (value: string): string | null | undefined =>
        languageOf(
          within(shell.container.querySelector<HTMLElement>('.fs-inspector')!).getByDisplayValue(
            value,
          ),
        )
      expect(languageOf(shell.getByRole('heading', { level: 1, name: 'Anmeldung' }))).toBe('de')

      fireEvent.click(shell.getByRole('tab', { name: 'Tree' }))
      const row = shell.container.querySelector<HTMLElement>('[data-fs-tree-row="plzField"]')!
      expect(languageOf(within(row).getByText('Postleitzahl')), 'its text in the tree').toBe('de')
      expect(languageOf(within(row).getByText('plzField')), 'its key in the tree').toBe('en')

      pick('plzField')
      expect(holding('Postleitzahl'), 'a text property').toBe('de')
      expect(holding('Fünf Ziffern'), 'the default language of a translation').toBe('de')
      expect(holding('Cinco cifras'), 'another language of a translation').toBe('es')
      fireEvent.click(shell.getByRole('tab', { name: 'Rules' }))
      expect(holding('Bitte angeben'), 'a rule message').toBe('de')
      const unset = shell.container.querySelector('input[placeholder^="Enter a valid email"]')!
      expect(languageOf(unset), "core's English message in an empty box").toBe('en')
      fireEvent.click(shell.getByRole('tab', { name: 'Actions' }))
      expect(holding('Danke'), 'an announced message').toBe('de')
      // An `aria-label` would be read in the box's own language.
      expect(shell.getByDisplayValue('Danke').getAttribute('aria-label')).toBeNull()
      expect(
        languageOf(shell.getByRole('textbox', { name: 'Message' }).closest('label')!),
        "that field's label",
      ).toBe('en')
      pick('farbeField')
      fireEvent.click(shell.getByRole('tab', { name: 'Properties' }))
      expect(holding('Rot'), "a choice's label").toBe('de')
      const legend = shell.getByText('1. Rot', { selector: 'legend' })
      expect(languageOf(legend), "a choice's own row").toBe('de')
      expect(holding('Rojo'), "a choice's translation").toBe('es')
      const untranslated = shell.container.querySelector('input[placeholder="Blau"]')!
      expect(languageOf(untranslated), 'a label standing in for its translation').toBe('de')
      pick('satz')
      expect(holding('Willkommen'), 'a text of several lines').toBe('de')

      fireEvent.click(shell.getByRole('tab', { name: 'Settings' }))
      expect(languageOf(shell.getByDisplayValue('Anmeldung')), 'the form name').toBe('de')
    })

    it('A11Y-SR-27: marks a form whose default language is not one it lists', () => {
      const { shell } = openGerman(htmlKit, 'nl')
      const drawn = within(shell.container.querySelector<HTMLElement>('.fs-canvas__frame')!)
      expect(languageOf(drawn.getByText('Postleitzahl'))).toBe('nl')
    })

    it.each([
      ['it', 'it'],
      [undefined, 'en'],
    ])(
      'KIT-CUST-16: a kit that states the language %s has its names marked as %s',
      (language, marked) => {
        const kit: Kit = {
          ...htmlKit,
          ...(language === undefined ? {} : { language }),
          components: htmlKit.components.map((def) =>
            def.type === 'TextField'
              ? {
                  ...def,
                  label: 'Campo',
                  props: [
                    {
                      name: 'tono',
                      label: 'Tono',
                      hint: 'Il colore',
                      editor: 'select',
                      options: [{ label: 'Chiaro', value: 'light' }],
                    },
                    { name: 'riga', label: 'Riga', editor: 'string', section: 'advanced' },
                    { name: 'bordo', label: 'Bordo', editor: 'string', section: 'style' },
                    {
                      name: 'backgroundImage',
                      label: 'Sfondo',
                      editor: 'string',
                      section: 'style',
                    },
                  ],
                }
              : def,
          ),
        }
        const { shell, pick, inside } = openGerman(kit)
        const offered = inside('.fs-panel--left').getByText('Campo')
        expect(languageOf(offered), 'palette').toBe(marked)
        fireEvent.pointerDown(offered, { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
        fireEvent.pointerMove(window, { clientX: 14, clientY: 60, pointerId: 1 })
        const dragged = shell.container.querySelector('.fs-drag-label')!
        expect(dragged.textContent).toBe('Campo')
        expect(languageOf(dragged), 'following the pointer').toBe(marked)
        fireEvent.keyDown(window, { key: 'Escape' })
        fireEvent.pointerUp(window, { pointerId: 1 })
        // A browser sends this click after the release, and the designer ignores it.
        fireEvent.click(offered)

        pick('plzField')
        expect(languageOf(inside('.fs-selection__label').getByText('Campo')), 'canvas').toBe(marked)
        const inspector = inside('.fs-inspector')
        expect(languageOf(inspector.getByRole('heading', { name: 'Campo' }))).toBe(marked)
        for (const name of ['Tono', 'Il colore', 'Chiaro', 'Riga'])
          expect(languageOf(inspector.getByText(name)), name).toBe(marked)
        expect(languageOf(inspector.getByText('Key')), "the designer's own label").toBe('en')
        fireEvent.click(shell.getByRole('tab', { name: 'Style' }))
        expect(languageOf(inspector.getByText('Bordo'))).toBe(marked)
        expect(languageOf(inspector.getByText('Sfondo')), 'background').toBe(marked)
        fireEvent.click(shell.getByRole('tab', { name: 'Rules' }))
        for (const label of inspector.getAllByText('Message'))
          expect(languageOf(label), "a rule's own label").toBe('en')

        fireEvent.click(shell.getByRole('tab', { name: 'Tree' }))
        const row = inside('[data-fs-tree-row="plzField"]')
        expect(languageOf(row.getByText(/Campo$/)), 'tree').toBe(marked)
        expect(languageOf(row.getByText('Postleitzahl'))).toBe('de')
      },
    )

    it('KIT-CUST-16: does not mark the type of a component the kit lacks as a name of the kit', () => {
      const components = htmlKit.components.filter((def) => def.type !== 'TextField')
      const { shell, pick, inside } = openGerman({ ...htmlKit, language: 'it', components })
      pick('plzField')
      expect(languageOf(inside('.fs-selection__label').getByText('TextField')), 'canvas').toBe('en')
      expect(
        languageOf(inside('.fs-inspector').getByRole('heading', { name: 'TextField' })),
        'Inspector',
      ).toBe('en')
      fireEvent.click(shell.getByRole('tab', { name: 'Tree' }))
      const row = inside('[data-fs-tree-row="plzField"]')
      expect(languageOf(row.getByText(/TextField$/)), 'tree').toBe('en')
    })
  })
})
