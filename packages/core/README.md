# @willowforms/core

The document model, tree operations, and validation engine behind
[WillowForms](https://github.com/MichaelLeeHobbs/willowforms).

No React, no component library. That is deliberate: the same validation runs in the browser during
preview and in Node on a server, so a form's rules are written once and cannot drift between the two.

```bash
npm install @willowforms/core@beta
```

In the browser, `validateForm` finds what to show the respondent:

```ts
import { validateForm } from '@willowforms/core'
import type { FormData, FormDocument } from '@willowforms/core'

declare const form: FormDocument
declare const answers: FormData

export const errors = validateForm(form.root, answers)
```

On a server, check a submission with `prepareDocument`. It loads the stored form, refuses one the server cannot check in full, and validates every step of a multi-step form, which `validateForm` alone does not:

```ts
import { prepareDocument } from '@willowforms/core'
import type { FormErrors } from '@willowforms/core'

declare const stored: unknown // the form, from your database
declare const body: unknown // the answers, from the request
declare const role: string // from your session, never from the request

export function answersOf(): { errors: FormErrors } | { answers: Record<string, unknown> } {
  const prepared = prepareDocument(stored, { context: { user: { role } } })
  if (!prepared.ok) throw new Error('This server cannot check the form: ' + prepared.refusal.reason)

  const result = prepared.submit(body)
  return result.ok ? { answers: result.data } : { errors: result.errors }
}
```

## What is in here

- `FormDocument` and `ComponentNode`, the recursive tree that is the source of truth
- Immutable tree operations (`insertNode`, `moveNode`, `removeNode`, `updateNode`), each returning a
  new tree that shares structure with the old one
- `renameNode` and `setNodeDataKey`, which change a component's key or answer name and move what reads the answer
- `validateForm` and `validateField`, plus the rule set, and `prepareDocument` for a server
- The `Kit` metadata contract that palettes and property panels are built from, and `withKitNames`, which gives a kit's names in another language

## Three behaviours worth knowing

**Only `required` fails on an empty value.** Every other rule passes when the value is empty, so a field
declaring only `url` stays valid while blank.

**A missing evaluator degrades permissively.** `custom` rules and `computed` guards need a JS sandbox, which core does not provide. With none injected, a rule with a `computed` guard is skipped and `custom` rules pass; `prepareDocument` refuses such a form instead. An evaluator is synchronous, so a Worker or an iframe cannot back one: [the action contract](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/09-actions.md#a-sandbox-that-fits) names what can. Code execution is the host's privilege boundary to own, not a convenience for this package to hand out.

**An exported JSON Schema needs a linear-time pattern engine.** `toJsonSchema` carries the author's patterns, which the form checks with RE2. A validator that runs them with JavaScript's `RegExp` can take exponential time, so give it an RE2 engine: Ajv takes one as its `code.regExp` option.

MIT.
