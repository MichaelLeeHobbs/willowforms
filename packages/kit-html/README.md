# @willowforms/kit-html

A dependency-free HTML kit for [WillowForms](https://github.com/MichaelLeeHobbs/willowforms): semantic
elements and a stylesheet, no component library.

```bash
npm install @willowforms/kit-html@beta @willowforms/renderer@beta @willowforms/core@beta
```

Fill in a form:

```tsx
import { useState } from 'react'
import { applyChange } from '@willowforms/core'
import type { FormData, FormDocument } from '@willowforms/core'
import { htmlRendererKit } from '@willowforms/kit-html'
import { FormRenderer } from '@willowforms/renderer'
import '@willowforms/kit-html/styles.css'

export function Form({ document }: { document: FormDocument }) {
  const [data, setData] = useState<FormData>({})
  return (
    <FormRenderer
      document={document}
      rendererKit={htmlRendererKit}
      data={data}
      onChange={(address, value) => setData((current) => applyChange(current, address, value))}
    />
  )
}
```

Design one, which needs the designer too:

```bash
npm install @willowforms/designer@beta
```

```tsx
import { createDocument } from '@willowforms/core'
import { Designer } from '@willowforms/designer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import '@willowforms/designer/styles.css'
import '@willowforms/kit-html/styles.css'

const contact = createDocument('Contact us', 'contact')

export function Editor() {
  return <Designer initialDocument={contact} kit={htmlKit} rendererKit={htmlRendererKit} />
}
```

A kit has two halves. `htmlRendererKit` draws the components, and is what `FormRenderer` takes as `rendererKit`. `htmlKit` is the metadata the designer builds its palette and properties panel from; the designer takes both.

`htmlKit` names its components, properties and choices in English. To show them in another language, pass the designer `withKitNames(htmlKit, { language, names })` from `@willowforms/core`, and start from `kitNames(htmlKit)`, the English table. [The designer's README](https://github.com/MichaelLeeHobbs/willowforms/blob/main/packages/designer/README.md#in-another-language) has an example.

## Why this exists

WillowForms claims that adding a kit is a new package rather than a rewrite of the designer. This package
is the evidence: it was added without touching `@willowforms/core`, `@willowforms/renderer`, or
`@willowforms/designer`, and the designer builds its palette and properties panel from the metadata here
without ever importing it directly.

It ships the same 26 component types as `@willowforms/kit-mui`, so a document authored against one kit
renders against the other. Nothing in the kit contract requires that; it is a courtesy this repo keeps
so swapping kits is a one-line change in the host.

Every property has the same name, editor and choices in both, and `test/kit-contract.test.tsx` fails if one diverges. Both also draw a Button whose stored `variant` is one of Material UI's own words: `contained`, `outlined` or `text`.

## Accessibility is the kit's job

Each field is named by a real `<label for>`, and a radio group by its `<fieldset>`'s `<legend>`; errors are announced through `aria-describedby` with
`role="alert"`, an invalid field carries `aria-invalid`, and every interactive element has a visible
focus ring. The renderer cannot supply any of that: it knows nothing about the markup a kit produces.

## Theming

Every token is a custom property on `.fsh-screen`:

```css
.fsh-screen {
  --fsh-accent: #6d28d9;
  --fsh-radius: 10px;
}
```

Light is the base. A form follows the device's light or dark preference. To choose for it, set `data-fsh-theme` to `light` or `dark` on an element around the form, such as `<html>` or a wrapper:

```html
<div data-fsh-theme="light"><!-- the form --></div>
```

A `.fsh-screen` override that loads after the stylesheet applies in both; [the theming spec](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/11-theming.md#light-and-dark) shows how to set a value for dark only.

## Writing your own kit

Copy this package. Export a `Kit` and a `RendererKit` sharing an `id`, and have every renderer spread
`nodeProps` onto its outermost DOM element, which is what the designer's canvas selection and drop
targeting are built on. [The kit contract](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/02-kit-contract.md#rules-every-kit-must-satisfy) lists the integration and accessibility rules a kit must also meet.

MIT.
