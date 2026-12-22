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

## English only

The designer's own interface, its labels, messages and announcements, is in English, and there is no prop to replace them. The names of components and of their properties come from the kit, so a kit of your own can give them in another language, and says which in its `language` so that a screen reader pronounces them correctly. The forms it makes are not limited to English: an author can translate their labels, help text and messages.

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
