# @willowforms/renderer

The form renderer for [WillowForms](https://github.com/MichaelLeeHobbs/willowforms) documents.

Ships independently of the designer, because most consumers embed a form and never embed the designer.
It walks a document and resolves property bindings; it knows nothing about which component library draws
the result.

```bash
npm install @willowforms/renderer@beta @willowforms/core@beta @willowforms/kit-mui@beta @mui/material@9 @emotion/react @emotion/styled
```

```tsx
import { FormRenderer } from '@willowforms/renderer'
import { muiRendererKit } from '@willowforms/kit-mui'
import { applyChange } from '@willowforms/core'
import type { FormData, FormDocument, FormErrors } from '@willowforms/core'

declare const form: FormDocument
declare const data: FormData
declare const errors: FormErrors
declare const setData: (update: (current: FormData) => FormData) => void

export const view = (
  <FormRenderer
    document={form}
    kit={muiRendererKit}
    data={data}
    errors={errors}
    onChange={(address, value) => setData((current) => applyChange(current, address, value))}
  />
)
```

## Several forms in separate server-rendered roots

Give each React root its own `identifierPrefix`, the same on the server render and on `hydrateRoot` for that root. Kits tie labels, descriptions and errors to their controls with `useId`, which is unique only within the roots one copy of React numbers, so two forms a server renders separately, or two client roots from separate copies of React, otherwise share ids: the second form's label focuses the first form's input. One root, or client-only roots of one copy of React, need nothing. See [the public API](../../docs/spec/12-api.md#rendering-a-form).

## Writing a kit

A renderer receives resolved props and must spread `nodeProps` onto its outermost DOM element:

```tsx
import { jsonToString } from '@willowforms/core'
import type { NodeRendererProps } from '@willowforms/renderer'

export function TextFieldNode({ nodeProps, value, onChange }: NodeRendererProps) {
  return (
    <input {...nodeProps} value={jsonToString(value)} onChange={(e) => onChange(e.target.value)} />
  )
}
```

`jsonToString`, not `String(value ?? '')`. Both in-repo kits started with the latter and moved off it: a
value that is an object renders as `[object Object]` straight into the input, which is a form the user
cannot correct by typing.

For the other props, the package exports the readers both in-repo kits use: `str`, `num`, `bool`, `numberInputValue`, `requiredProps`, `changed`, `fillText` and `headingLevel`. `str(props['label'], 'Field')` renders a number as its text and falls back on an empty or missing value; `num` falls back on `NaN` and `Infinity`. Pass a number input `numberInputValue(value)`, not a string: React rewrites a string-valued number input while someone types a decimal. `headingLevel(props['level'])` returns a `HeadingLevel`, `h1` to `h6`, and `h2` for anything else, so a document's `level` never becomes a `script` or `iframe` tag.

That puts `data-fs-key`, `data-fs-type` and `data-fs-scope` in the output. The scope is what keeps two
forms on one page apart, `02-kit-contract.md` calls it load-bearing, and `test/kit-contract.test.tsx`
enforces it per kit. The designer's canvas selection is built on `data-fs-key`,
which doubles as a stable selector for end-to-end tests against a live form. The scope changes when the form's styling does, so do not select by it. A kit that drops it still
draws its components, but they cannot be selected in the designer and the document's per-component CSS no longer reaches them.

## Computed bindings

`computed` props need a JS evaluator, which is not bundled. Pass one via `evaluate` and own the sandbox.
Without it, computed props resolve to `null` and the form still renders.

MIT.
