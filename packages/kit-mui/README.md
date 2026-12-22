# @willowforms/kit-mui

The Material UI kit for [WillowForms](https://github.com/MichaelLeeHobbs/willowforms), and the reference
implementation of the kit contract.

```bash
npm install @willowforms/kit-mui@beta @willowforms/renderer@beta @willowforms/core@beta @mui/material@9 @emotion/react @emotion/styled
```

Fill in a form:

```tsx
import { useState } from 'react'
import { applyChange } from '@willowforms/core'
import type { FormData, FormDocument } from '@willowforms/core'
import { muiRendererKit } from '@willowforms/kit-mui'
import { FormRenderer } from '@willowforms/renderer'

export function Form({ document }: { document: FormDocument }) {
  const [data, setData] = useState<FormData>({})
  return (
    <FormRenderer
      document={document}
      rendererKit={muiRendererKit}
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
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import '@willowforms/designer/styles.css'

const contact = createDocument('Contact us', 'contact')

export function Editor() {
  return <Designer initialDocument={contact} kit={muiKit} rendererKit={muiRendererKit} />
}
```

A kit has two halves that live in different packages. `muiKit` is the metadata half, a `Kit` from `@willowforms/core`, and the designer builds its palette and properties panel from it. `muiRendererKit` is the rendering half, a `RendererKit` from `@willowforms/renderer`, and it is all the form renderer ever sees. The designer takes both, because its canvas draws the form with the renderer.

`muiKit` names its components, properties and choices in English. To show them in another language, pass the designer `withKitNames(muiKit, { language, names })` from `@willowforms/core`, and start from `kitNames(muiKit)`, the English table. [The designer's README](https://github.com/MichaelLeeHobbs/willowforms/blob/main/packages/designer/README.md#in-another-language) has an example.

It ships 26 component types, the same set as `@willowforms/kit-html`, so a document authored against one
kit renders against the other. Every property has the same name, editor and choices in both. A Button's `variant` is `solid`, `outline` or `plain`, and a document that stores Material UI's own `contained`, `outlined` or `text` is still drawn that way.

The kit follows your Material UI theme. It draws three things more strongly than Material UI's defaults, which fall under the 3:1 contrast WCAG asks for: a resting field's outline, an off Switch's track and a light warning Alert's icon. Your theme's own colours for them win. [Theming](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/11-theming.md) shows how to set them.

To write a kit of your own, start from `@willowforms/kit-html`, which has no component-library dependency. [The kit contract](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/02-kit-contract.md#writing-your-own-kit) lists what a kit must satisfy.

MIT.
