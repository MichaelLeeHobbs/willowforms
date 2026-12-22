# @willowforms/designer

The visual form designer. MIT licensed, which is the entire point.

Several comparable products open their runtime and sell the builder under a commercial licence.
[WillowForms](https://github.com/MichaelLeeHobbs/willowforms) ships both under MIT.

```bash
npm install @willowforms/designer@beta @willowforms/core@beta @willowforms/renderer@beta @willowforms/kit-mui@beta @mui/material@9 @emotion/react @emotion/styled
```

```tsx
import { createDocument } from '@willowforms/core'
import type { FormDocument } from '@willowforms/core'
import { Designer } from '@willowforms/designer'
import '@willowforms/designer/styles.css'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

declare const save: (next: FormDocument) => void

const newForm = createDocument('Untitled form', crypto.randomUUID())

export const designer = (
  <Designer initialDocument={newForm} kit={muiKit} rendererKit={muiRendererKit} onChange={save} />
)
```

`createDocument(name, id)` makes an empty form. For a stored form, call `loadDocument(stored)`: it returns `{ ok: true, document }` at the current version, or `{ ok: false, errors }`.

`initialDocument` is **not** a controlled prop. It is read once, at mount, and every later value is ignored. [The public API](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/12-api.md#embedding-the-designer) states the contract.

`onChange` is how the document leaves the designer. It is called once at mount with the document you passed in, before the author has changed anything, and then on every change. React's StrictMode makes that first call twice in development. To decide whether there is anything to save, compare what it gives you with the document you last saved: it is the same object until the author edits.

To replace the document a designer is editing, change its React `key` so a new one mounts.

## In another language

The designer's own words, its labels, messages and announcements, are English unless you pass others in `wording`:

```tsx
import { Designer, ENGLISH_WORDS } from '@willowforms/designer'
import type { DesignerProps, DesignerWording } from '@willowforms/designer'

const german: DesignerWording = {
  language: 'de',
  words: {
    'toolbar.undo': 'Rückgängig',
    'toolbar.redo': 'Wiederholen',
    'component.movedUp': '{component} wurde nach oben verschoben.',
    'preview.invalid': {
      one: 'Prüfen Sie {count} Feld, bevor Sie absenden.',
      other: 'Prüfen Sie {count} Felder, bevor Sie absenden.',
    },
  },
}

declare const props: Omit<DesignerProps, 'wording'>

export const germanDesigner = <Designer {...props} wording={german} />

/** What is still to translate. */
export const missing = Object.keys(ENGLISH_WORDS).filter((key) => !(key in german.words))
```

`ENGLISH_WORDS` is the whole table, for a translator to start from. Its source, `src/words/english.ts` in this package, has a comment beside each text the English leaves open. A name in braces stands for a value and can move anywhere in the sentence. An entry that holds `{count}` takes one text, or one for each plural form of the language. A key you leave out shows in English, so a new release that adds words does not break a table you already have. Screen readers are told that it is English, except where it names an element with other content. To have TypeScript list the keys you lack, type the table as `DesignerWords`, which must have every one.

The names of components, their properties and choices come from the kit, so they have a table of their own. `withKitNames` gives any kit back with its names replaced:

```tsx
import { kitNames, withKitNames } from '@willowforms/core'
import type { KitNaming } from '@willowforms/core'
import { muiKit } from '@willowforms/kit-mui'

const names: KitNaming['names'] = {
  'component.TextField': 'Textfeld',
  'property.label': 'Beschriftung',
  'hint.helperText': 'Steht unter dem Feld, solange es keinen Fehler gibt.',
  'option.direction.row': 'Zeile',
  // One component's own name for a property others share.
  'Breadcrumbs.property.label': 'Name der Navigation',
  // What a new Text field starts with. It is the author's from then on.
  'TextField.text.label': 'Beschriftung',
}

/** Pass it as the designer's `kit`. The `rendererKit` stays as it is. */
export const germanKit = withKitNames(muiKit, { language: 'de', names })

/** What is still to translate, and what the kit has no name for. */
export const untranslated = Object.keys(kitNames(muiKit)).filter((key) => !(key in names))
export const unknown = Object.keys(names).filter((key) => !(key in kitNames(muiKit)))
```

`kitNames(muiKit)` is the whole English table, for a translator to start from: `JSON.stringify` it. A name you leave out stays in English and is marked as English. Make the kit once, outside your component, because each call answers a new one. Forms already saved draw as before. [The kit contract](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/02-kit-contract.md#a-kits-names-from-a-table) lists the keys, and says how to combine a named kit with components of your own.

No translation ships with the package. A kit you write in another language says which in its `language`. The forms the designer makes do not depend on it: an author translates their labels, help text and messages in the designer. [The public API](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/12-api.md#the-designers-own-words) lists what is not replaced.

## No component library

The designer has no UI-library dependency. Its chrome is plain CSS, and it builds the palette from
`ComponentDef[]` and the properties panel from `PropSchema[]`, never from concrete components. Adding a
second kit is a new package, not a rewrite of the designer.

## Theming

Every token is a custom property on `.fs-shell`, so a host restyles the designer by overriding tokens
rather than fighting specificity:

```css
.fs-shell {
  --fs-primary: #6d28d9;
  --fs-radius: 10px;
}
```

Light is the base. Dark is a token swap under both `prefers-color-scheme` and an explicit
`[data-fs-theme="dark"]`, so a host that manages its own theme can force either. A `.fs-shell` override
that loads after the stylesheet applies in both; [the theming spec](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/11-theming.md#light-and-dark) shows how to set a value for dark only.

`theme` controls the toolbar choice and designer chrome. `onThemeChange` reports changes so the host can
apply the same mode to the renderer kit's own theme provider:

```tsx
import { Designer } from '@willowforms/designer'
import type { DesignerProps, DesignerTheme } from '@willowforms/designer'

declare const mode: DesignerTheme
declare const setMode: (mode: DesignerTheme) => void
declare const props: Omit<DesignerProps, 'theme' | 'onThemeChange'>

;<Designer theme={mode} onThemeChange={setMode} {...props} />
```

The themes remain independently owned: this callback aligns them without making the designer depend on
the component library used by the kit.

MIT.
