# @willowforms/kit-mui

The Material UI kit for [WillowForms](https://github.com/MichaelLeeHobbs/willowforms), and the reference
implementation of the kit contract.

```bash
npm install @willowforms/kit-mui@beta @mui/material@9 @emotion/react @emotion/styled
```

```tsx
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

export const kit = muiKit
export const renderers = muiRendererKit
```

A kit has two halves that live in different packages. `muiKit` is the metadata half, a `Kit` from `@willowforms/core`, and the designer builds its palette and properties panel from it. `muiRendererKit` is the rendering half, a `RendererKit` from `@willowforms/renderer`, and it is all the form renderer ever sees. The designer takes both, because its canvas draws the form with the renderer.

It ships 26 component types, the same set as `@willowforms/kit-html`, so a document authored against one
kit renders against the other. One property's values differ: `Button.variant` is `contained`, `outlined`
or `text` here and `solid`, `outline` or `plain` there, and each kit accepts the other's names, so a
button keeps its emphasis across kits. Every other property means the same thing in both.

To write a kit of your own, start from `@willowforms/kit-html`, which has no component-library dependency. [The kit contract](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/02-kit-contract.md#writing-your-own-kit) lists what a kit must satisfy.

MIT.
