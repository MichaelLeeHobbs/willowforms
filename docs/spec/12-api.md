# Public API

**Status: built.** The public entry points, document-loading boundary, and pre-release compatibility policy are implemented and documented. [COMPATIBILITY.md](../COMPATIBILITY.md) defines supported platforms and change rules.

This is what a consumer imports. The other files in this specification describe behaviour behind these surfaces.

## Three packages, three audiences

| Package                 | Installed by                       | Brings                                  |
| ----------------------- | ---------------------------------- | --------------------------------------- |
| `@willowforms/core`     | anyone, including a server         | types, tree ops, validation             |
| `@willowforms/renderer` | anyone rendering a form            | `FormRenderer`, kit types, prop helpers |
| `@willowforms/designer` | only a host embedding the designer | `Designer`                              |

A kit package brings its own two halves, `Kit` and `RendererKit`, and depends on the first two. Most consumers never install the
designer, which is the point of the split.

Every name these packages export is listed under [What is public](#what-is-public). `DesignerProps` is the type of the props table below, for a TypeScript host writing a wrapper component.
`Designer` is the supported surface and the rest of this section is about it; the hook is what `Designer`
is built on, and it is exported so a host that wants its own chrome around the same document model can
have one. Two things follow from that and are worth saying rather than discovering: the hook's
`replaceDocument` applies a document with no gate, so a host calling it owns the `loadDocument` call
that `Designer` makes on its behalf, and the hook's shape is not covered by the stability this table
implies for `Designer`: `useDesigner`, `DesignerApi` and `RenameResult` carry no compatibility promise.

`validateDocument` alone is for a document the host already holds at the current version. A stored or
imported value goes through `loadDocument` first, which migrates it, fills its defaults and then calls
`validateDocument` (see [01-document-model.md](01-document-model.md#versioning-and-migration)).

The hook's `addPreset(id, kit, parentKey?)` inserts one of the built-in authoring compositions (`'section'`, `'statistics'`, or `'entry'`, exported as `PresetId`). It returns whether insertion succeeded and creates one history entry. The kit must support the composition; an unavailable preset or refused insertion leaves the document, selection, and history unchanged. Both `addPreset` and `addComponent` throw the error of a kit `defaultRenderWhen` that throws, with the document, selection, and history likewise unchanged ([03-components.md](03-components.md)).

## Embedding the designer

**Status: built.**

```tsx
import { Designer } from '@willowforms/designer'
import '@willowforms/designer/styles.css'
```

| Prop              | Type                               | Required | Meaning                                            |
| ----------------- | ---------------------------------- | -------- | -------------------------------------------------- |
| `initialDocument` | `FormDocument`                     | yes      | Starting document                                  |
| `kit`             | `Kit`                              | yes      | The kit's metadata half                            |
| `rendererKit`     | `RendererKit`                      | yes      | The same kit's rendering half, drawn on the canvas |
| `onChange`        | `(document: FormDocument) => void` | no       | Fires at mount, then on every change               |
| `onSave`          | `(document: FormDocument) => void` | no       | Shows a Save button when passed                    |
| `theme`           | `'system' \| 'light' \| 'dark'`    | no       | Controlled designer colour mode                    |
| `onThemeChange`   | `(theme: DesignerTheme) => void`   | no       | Reports a toolbar colour-mode selection            |
| `nonce`           | `string`                           | no       | CSP nonce for the canvas's `<style>`               |
| `rawEditing`      | `boolean`                          | no       | `false` turns off raw editing                      |
| `wording`         | `DesignerWording`                  | no       | The designer's own words in another language       |

`createDocument(name, id)` from `@willowforms/core` makes the empty document a new form starts from; `id` is the host's own identifier for the form. A stored document goes through `loadDocument`.

`onChange` is called once at mount with `initialDocument` itself, before any edit, and then on every change. React's StrictMode makes the call at mount twice in development. A host that saves or shows an unsaved state compares the document it receives with the one it last saved: it is the same object until an edit.

The designer's own interface is in English unless `wording` gives it another language ([The designer's own words](#the-designers-own-words)). Component names and property labels come from the kit's metadata: [`withKitNames`](02-kit-contract.md#a-kits-names-from-a-table) gives a kit those in another language, and a kit written in one says so in its [`language`](02-kit-contract.md#the-language-of-a-kits-names). The designer marks its interface with the language it is in, whatever language the page declares, and the form on the canvas and in Preview keeps its own. The interface follows the page's writing direction. The forms it makes are translated by their authors ([07-bindings.md](07-bindings.md)).

`initialDocument` is read at mount. Observe edits with `onChange`; to load a different form, remount `Designer` with a different React `key`. A controlled document prop is outside the initial beta API. `kit` and `rendererKit` may change together while the designer is mounted: the document, selection, undo history and preview answers stay.

The stylesheet is a separate import so a host theming by token override can load it once, in its own
order. See [11-theming.md](11-theming.md).

`theme` is controlled when supplied; without it the toolbar keeps its own view preference.
`onThemeChange` lets a host mirror that preference into the renderer kit's independently owned theme.
The playground uses the pair to keep MUI fields aligned with the designer in editing and preview modes.

`nonce` goes to the canvas's `FormRenderer`, in editing and in Preview, for the reason given under [Rendering a form](#rendering-a-form): without it a host whose `style-src` names a nonce sees every authored `css` missing from the canvas, with no error. It covers that one element and nothing else. The designer's own stylesheet is the separate import above, which `'self'` allows only when the bundler serves it as a file; a bundler that injects it as a `<style>` element needs the bundler's own nonce setting. A kit that injects its own styles needs the nonce through that kit's mechanism: kit-mui styles through emotion, so its host passes the nonce to an emotion cache (`createCache({ key: 'css', nonce })` in a `CacheProvider`). A form whose language reads the other way from the host theme's `direction` draws through a second cache of the kit's own, which takes that cache's nonce, container, insertion point and `prepend` but not its own stylis plugins, and rewrites each style the way the host's cache does, so a host that puts MUI in a cascade layer with `StyledEngineProvider enableCssLayer` finds the flipped form's styles in that layer too: keyed `muirtl` with MUI's right-to-left style plugin for a right-to-left form under a left-to-right theme, and keyed `muiltr` without it for a left-to-right form under a right-to-left theme. A host whose theme already reads the form's way is taken to have set up MUI's styles for that direction itself, and the kit adds nothing.

`rawEditing` is `true` unless the host passes `false`, which turns off the editors that ask an author to write code: the Advanced CSS section, an expression as a property's value, in Show when, in a rule's Apply when or as a new Custom expression rule, a property's JSON value, an action's parameters and values as JSON, a code action's source, and typing in the [JSON dialog](10-interchange.md#the-json-dialog). The document keeps everything it already holds. A stored expression, JSON value or source is shown read-only with the reason, and the controls that would clear or replace it (Reset, Clear, its mode or type, an action's target) are withheld, because the author could not type it again. Stored CSS stays in force, and the friendly controls still edit the properties they cover. Removing a component, rule or action removes what it holds, as always. A code action can still be added or removed; a new one has no source until someone with raw editing writes it. Import, Apply, Copy and Download still work. Two plain boxes are not raw editors and stay: the value a condition compares with, which reads a list or quoted text ([06-inspector.md](06-inspector.md)), and a colour property's.

The switch keeps authors away from code; it is not a permission control. An imported file can carry any of these values, so a host that must refuse them checks the document it is given ([00-product.md](00-product.md#ownership-boundaries)).

`onSave` is what makes the toolbar show a Save button, and its absence is why there is no button by
default: WillowForms does not persist, and one it cannot honour is worse than none. See
[04-shell.md](04-shell.md#toolbar).

## The designer's own words

**Status: built.** `test/designer-wording.test.tsx` draws every panel, dialog, message and announcement in a language that does not exist and finds no English left. No translation ships: a host supplies the words and keeps them right.

`wording` replaces the designer's own words with another language. Without it the designer is in English.

```tsx
<Designer
  initialDocument={document}
  kit={kit}
  rendererKit={rendererKit}
  wording={{
    language: 'de',
    words: {
      'toolbar.undo': 'Rückgängig',
      'component.movedUp': '{component} wurde nach oben verschoben.',
      'pane.pixels': { one: '{count} Pixel', other: '{count} Pixel' },
    },
  }}
/>
```

- `language` is the BCP 47 tag of the words. The designer's interface is marked with it. It also chooses the plural form. A tag the browser cannot read falls back to English plural forms and never throws.
- `words` maps keys to text. `ENGLISH_WORDS` is the whole English table, for a translator to start from. Its source, `src/words/english.ts` in the package, has a comment beside each text the English leaves open. A name in braces stands for a value and may move anywhere in the sentence, or be left out. A name the designer does not know stays as written.
- An entry that holds `{count}` takes either one string or an object of plural forms, of which `other` is required. A count of 10,000 or more has its digits grouped as the language groups them.
- A key that is missing or blank shows in English. In running text, a list choice, a palette tooltip or a control with no text of its own, that English is marked `lang="en"`. An accessible name that falls back on an element with other content is not, because the mark would cover the content too.
- `wording` may change while the designer is mounted. The document, selection and undo history stay, a refusal on screen is reworded, and the last announcement is cleared rather than read out again. Passing an equal table as a new object is not a change.
- Starter text, such as a starting layout's section title or the label of a new option, is written into the form in the interface language, once, when it is added. It belongs to the author from then on. The text a new component starts with comes from the kit, and [the same table](02-kit-contract.md#a-kits-names-from-a-table) that names the kit replaces it.
- The interface follows the page's writing direction, not the language of the words. In words of a right-to-left language, each value is isolated so that a component key does not reorder its sentence.

These stay as they are, whatever the words: the names a kit gives its components and properties, and their `defaultProps`; the author's own text; the validation messages core supplies for a form; event names, rule keys, CSS, JSON and expressions; errors a kit or a host's evaluator throws; and the renderer's own two notices, for a component whose code threw and for a form with no root, which are English and marked `lang="en"`. A kit names its own language, and a host replaces its names from [a table of their own](02-kit-contract.md#a-kits-names-from-a-table).

Compatibility: keys and the values in their sentences are kept, and adding one is not a breaking change. `DesignerWording` lets a table lack any key. A table typed as `DesignerWords` must have every one, so TypeScript names each key a new release adds: use it to learn of them, not for a build that must keep passing. A changed meaning gets a new key. The English sentences are not promised.

## Rendering a form

**Status: built.** This is the package most consumers install, and the only one on the page for a person
filling in a form.

```tsx
import { FormRenderer } from '@willowforms/renderer'
```

| Prop             | Type                                          | Required | Meaning                                                         |
| ---------------- | --------------------------------------------- | -------- | --------------------------------------------------------------- |
| `document`       | `FormDocument`                                | yes      | The form                                                        |
| `rendererKit`    | `RendererKit`                                 | yes      | The kit's rendering half                                        |
| `data`           | `FormData`                                    | yes      | Current values, keyed by data key; rows nest under the repeater |
| `onChange`       | `(address: string, value: JsonValue) => void` | yes      | One field changed, at an address                                |
| `errors`         | `ShownErrors`                                 | no       | What `validateForm` returned, or text, keyed by address         |
| `language`       | `string`                                      | no       | BCP 47 tag; defaults to the document                            |
| `evaluate`       | `Evaluator`                                   | no       | Sandbox for computed props                                      |
| `device`         | `Device`                                      | no       | Render `css` for one device, not by media query                 |
| `context`        | `FormContext`                                 | no       | What the host knows and does not submit                         |
| `navigation`     | `FormNavigation`                              | no       | Controlled Back/Next navigation for condition-defined steps     |
| `evaluateAction` | `ActionEvaluator`                             | no       | Host-owned sandbox boundary for code actions                    |
| `onEffects`      | `(Effect[], ActionDispatch) => void`          | no       | Receives one validated action-effect batch                      |
| `onActionError`  | `(string, ActionDispatch) => void`            | no       | Reports action failures without throwing through the form       |
| `revealHidden`   | `boolean`                                     | no       | Draw what `renderWhen` hides. Authoring surfaces only           |
| `onError`        | `(error: Error, key: string) => void`         | no       | A component threw while rendering; the rest of the form stays   |
| `nonce`          | `string`                                      | no       | CSP nonce for the per-component `<style>` element               |

**Several forms in React roots that do not share one id counter need their own `identifierPrefix`.** Kits build the ids that tie a label, a description and an error to their control with React's `useId`, which is unique only within the roots one copy of React numbers. Roots a server renders separately, with one `renderToString` (or `renderToPipeableStream`, or `renderToReadableStream`) call each and one `hydrateRoot` each, number their ids from the same start, and so do client roots created by two separate copies of React. Without a prefix the second form's label focuses the first form's input and its error is announced from the first form. Give each such root a different `identifierPrefix`, the same on the server render and on `hydrateRoot` for that root, or on `createRoot` for a client-only one. The renderer's stylesheet scope keeps the forms' styling apart either way; the prefix is what keeps the ids apart. Forms in one root, or in client-only roots of one copy of React, need nothing.

`nonce` is the one on that list a host cannot discover by its absence. The renderer emits one `<style>`
element for everything `node.css` authored, and a host serving `style-src 'self'` drops it with no error
of any kind: the element is in the DOM, the rules are in it, and none of them applies. Pass the same
nonce the page's policy names.

The renderer writes that element's text through `innerHTML`, because React 18 escapes a text child in server HTML. A page that enforces Trusted Types with `require-trusted-types-for 'script'` therefore needs a default policy that allows it.

The form is one `<div data-fs-form>`, holding one plain `<div>` that holds the root component. When the document carries `css`, the inner
one keeps the form's drawing inside its own box and scrolls content wider than it (see
[06-inspector.md](06-inspector.md#it-applies-to-the-components-own-element-only)).

`navigation` leaves state with the host. Its optional `path` defaults to `step`, and `onNavigate(value)`
receives the previous or next reachable context value. The renderer evaluates branches from the current
answers and the kits display position without a potentially false total. After Back or Next it also moves focus to the step the host opens ([03-components.md](03-components.md#controlled-navigation)).

The host may hold the current step in local state or its existing router. WillowForms provides neither routing nor a branching workflow engine. The built-in display remains position-only; a host may show a known total for a fixed linear form.

A component that threw is drawn again only once something it draws from changes: the document, the answers, `errors`, the language, `context`, its navigation step, the density it inherits, or `revealHidden`. These are compared by content, so a host may write them inline and set its own state in `onError`. Callbacks the renderer calls only on an event are not compared. What runs while drawing counts by identity: the kit's `renderers` object and its `fallback`, and `evaluate` for a component with a computed binding. Keep each of those the same across renders. If one is rebuilt every render and `onError` sets state, a component that always throws is retried without end.

`errors` takes what `validateForm` returns as it is. An entry may also be plain text, or any object with a `message`, so a host can show a server's own reply or its translation of an error's `code` ([08-validation.md](08-validation.md#messages)) without rebuilding the rest. A kit's renderer receives the text alone, as `error`.

### The host owns the data

`FormRenderer` is controlled and holds nothing. It reports one field at a time and never composes the
result, so the host decides what a value means, when validation runs, and what submit does:

```tsx
const [data, setData] = useState<FormData>({})
const [errors, setErrors] = useState<FormErrors>({})

<FormRenderer
  document={formDocument}
  rendererKit={rendererKit}
  data={data}
  errors={errors}
  onChange={(address, value) => setData((d) => applyChange(d, address, value))}
/>
```

`applyChange` returns new answers that share every part that did not change, and the renderer draws again only the components a change reaches. A list or object of answers changed in place is therefore not seen: replace it.

### Moving to the first error

**Status: built.** After a failed check, `focusFirstError(form, errors)` focuses the first question on the page that has an error, and the browser scrolls it into view. `form` is any element around the form, and `errors` is the object given to `FormRenderer`. It finds questions by `nodeProps`, so it works with every kit, and passes over a component with no control that can take focus. A list's own error leads to the first control inside the list. It answers `false` when it focused nothing.

```tsx
const found = validateForm(document.root, data, { context })
flushSync(() => setErrors(found)) // from react-dom: draws the errors before the next line
if (form.current) focusFirstError(form.current, found)
```

Call it once the errors are drawn, as here or in an effect, and only for something the respondent did to check the form. A check that runs on every change must not call it, or typing would lose its place. In a form with steps, move to the step with the error first: a question on another step is not on the page.

### What `onChange` reports is an address, not a key

Outside a repeater a change address is the bare data key. Inside one it carries the row
it came from, outermost first: `addresses[1].line1`.

Repeated-row coordinates use answer names. A change address ends in the field's **data key**, while an error address ends in its **component key**. A `street` component with `dataKey: 'line1'`, inside an `addressList` repeater with `dataKey: 'addresses'`, reports changes at `addresses[1].line1` and reads errors at `addresses[1].street`. Two components may share an answer and fail for different reasons. `validateForm` and `FormRenderer` use the same error-address convention.

Use `applyChange` from `@willowforms/core` to write one. Spreading the address into an object literal,
`{ ...d, [address]: value }`, is the mistake this shape invites: it creates a property whose name is
the literal text `addresses[1].line1` rather than updating the row, and the form then looks like it is
discarding every keystroke inside a repeater. `applyChange` also refuses a reserved name and returns
the input unchanged when the address cannot be placed, so a hostile index cannot mint a sparse array.

On submit, a host calls `setErrors(validateForm(formDocument.root, data, { context }))` and goes on only if the result is empty. In a form with steps that checks the step on the page; [03-components.md](03-components.md#validation-and-submission-across-steps) covers the rest. What it sends is [what the form asks for](#what-a-form-actually-submits), not `data` as it stands.

This check is for the respondent, and a server cannot rely on it. A server runs the same rules from core, but through [`prepareDocument`](#checking-a-submission-on-a-server), which also refuses a form it cannot check in full. `validateForm` alone passes a question hidden behind a condition the server cannot evaluate.

### What a form actually submits

**Status: built.** A value stays in `data` after the field that collected it is hidden. Tick "married",
give a spouse's name, untick it: `validateForm` correctly stops checking that field, and the answer is
still in the payload. The form submits an answer to a question it is no longer asking.

`submittedData(root, data, options?)` is the projection a host applies when it submits. The third
argument is the same `EvalOptions` bag `validateForm` takes, and it has to be the same one: this decides
which answers leave, using the same visibility rules, so handing it a different context than the
renderer had strips answers to questions the user was actually asked. It is not done
to the value as it is held, because the host owns `data` and hiding is often temporary — an accordion
closing must not destroy what someone typed. Visibility comes from the same `isVisible` the renderer and
`validateForm` use, so all three agree about what is on screen.

It builds its result on a null prototype and copies it into a plain object at the end. `out[key] = value`
for a key of `__proto__` sets the prototype instead of adding a property, so the answer would vanish from
the payload and the payload would inherit whatever it pointed at. The [grammar](#keys) refuses that name
now, and this still builds on a null prototype: the grammar is enforced by `validateDocument`, which `loadDocument` and `prepareDocument` run but `FormRenderer`, `validateForm` and `submittedData` do not, so a document a host passes straight to them may never have been checked.

`FieldSchema.autoValidate` is the per-field hint that a field wants validating while it is typed into.
The host decides whether to honour it, and `autoValidateKeys(root)` names the fields that asked.

### Checking a submission on a server

**Status: built.** `prepareDocument(value, options)` from `@willowforms/core` is the one call a server makes before it trusts an answer: it loads the document, refuses one the server cannot check in full, and its `submit(answers)` returns the errors of every step or the answers to store. [08-validation.md](08-validation.md#one-call) has the example and the refusals. The four functions below are what it is built from, for a host that needs to compose them differently.

### Four core functions a host has to call

**Status: built.** All are exported from `@willowforms/core`, and `prepareDocument` calls all four.

```ts
export declare function validateAcross(
  root: ComponentNode,
  data: FormData,
  scopes: EvalOptions[],
): FormErrors
export declare function submittedAcross(
  root: ComponentNode,
  data: FormData,
  scopes: EvalOptions[],
): FormData
export declare function contextValues(root: ComponentNode, path: string): JsonValue[]
export declare const MAX_CONTEXT_VALUES: number
export declare function evaluatorKeys(root: ComponentNode): string[]
```

The first two are what a wizard needs, and they come as a pair for a reason. A step is a container behind
a `renderWhen`, so validating the document in one environment checks the step the user is on and skips
every other — correct for a hidden field, wrong for a step already completed. `validateAcross` runs the
existing walk once per scope and merges. `submittedAcross` keeps every answer any of the scopes asks for, inside a row too, and a host that
takes only the first drops every answer given from step two onwards: the demo server validated across all
scopes and then projected under `scopes[0]`, which is a form that validates a required field and then
submits without it. Both throw a `RangeError` when `scopes` is empty, which would otherwise report an unchecked form as valid; a form with no steps passes one scope. See [03-components.md](03-components.md#steps).

`contextValues(root, path)` enumerates the distinct JSON comparison values authored for that context path in structured conditions. A host can use the declared `step` values to construct the explicit scopes passed to `validateAcross` and `submittedAcross`; this function does not read live context or repeated-row answers. A list or object of more than 10,000 values, or nested past the condition depth limit, is listed each time it appears. It returns at most `MAX_CONTEXT_VALUES` values, so a result that long may be missing some, and a host that validates per step refuses the document rather than leaving those steps unchecked.

`evaluatorKeys(root)` names every node that cannot be evaluated without a sandbox, and it is a question
about the document rather than about one evaluation. A `computed` binding with no evaluator makes `isVisible` answer
false, so the node and its subtree leave `validateForm` entirely. A host can inject an evaluator in the
browser and not on the server: the browser then shows a section, validates it and submits, and the server
validates nothing beneath it and answers that the form is fine. Nothing at evaluation time can notice,
which is why a host asks this when it takes a document into use (at startup for one it holds from boot,
at intake for one that arrives later) and refuses that document if the answer is not empty.

### State that is not an answer

**Status: built.** "Three addresses found." "Checking availability." "43 seconds until you can resend."
"Uploading, 40%." None of that belongs in `data`, because `data` is what the host submits and nobody
wants `__addressCandidates` in the payload. `renderWhen` could only read `data`, so there was nowhere for
it to live.

It turned out not to be one thing. Splitting it is the whole answer, and the line between the two halves
is not where it first looks.

#### The line: a condition must be answerable in Node

`renderWhen` gates validation. A hidden field is not validated, on the server as well as in the browser,
and that is deliberate: a required answer nobody can see must never block a submit. The consequence is
that **anything a condition can read has to be reproducible on the server**, or the two disagree about
what the form asked, silently, and in the permissive direction.

So the split is not "important" against "transient". It is: can a value be handed to Node?

|                         | Context  | Presentation                 |
| ----------------------- | -------- | ---------------------------- |
| Owner                   | the host | the kit component            |
| Type                    | JSON     | anything, including a `File` |
| Exists server-side      | yes      | no                           |
| A condition can read it | yes      | **never**                    |
| In the payload          | no       | no                           |

#### Context

`FormContext` is `Record<string, JsonValue>`, supplied through `FormRenderer`'s `context` prop and
`EvalOptions.context` in core. A condition reads it through a third operand kind:

```ts
{ kind: 'context', path: 'user.role' }
```

A dot path, because a host's context already is nested and making every host flatten `{ user: { role } }`
into `{ 'user.role': … }` is work WillowForms would be creating rather than doing. Every step is an
own-property read that must land on a plain object, so `constructor.prototype` reads as missing and a
path cannot walk into a string's `length`. A key containing a dot is unreachable, which is a stated limit
rather than an escape syntax, because an escape syntax is a parser and a parser is a thing with its own
bugs sitting in the middle of a security boundary.

Context and `data` are separate namespaces. Merging them would make which one a rule reads depend on what
the host happened to call a key, and the form author who wrote the rule cannot see the host's names.

That it is JSON is enforced by the type and nowhere else. A host in TypeScript cannot put a `Date` in it;
a host in JavaScript can, and the failure is the quiet kind again, because a `Date` compares as itself in
the browser and as a string once it has been through a request. `missingContext` reports absence, not
shape. Checking every leaf on every boot is a defensible thing to add and is deliberately not there yet.

The evaluator gets it too, as a third argument: `(expression, data, context)`. An evaluator written
before context existed ignores it and keeps working.

#### Presentation state stays in the component

A spinner's boolean, an upload's percentage, a `File`, an `AbortController`. These live in the kit
component's own React state, they always did, and the decision is that they stay there and no condition
can read them. There is nothing to build, which is the point: the renderer keeps holding no state, and
the value that could not survive a trip to Node is the value nothing authored depends on.

A host that wants "three addresses found" to drive a visibility rule publishes it to `context`. That is
one line in the host and it makes the rule work identically on the server. This is also what makes the
action vocabulary tractable: an effect writes to context, which the host already owns.

#### Why not a reserved namespace inside `data`

The cheapest option was `__` keys the host strips before submitting. Rejected for three reasons, and the
first alone is enough:

- It leaks. The strip is one line in one place in the host, and over the life of an application somebody
  will add a second submit path that does not have it. A design whose safety depends on nobody forgetting
  is a design that fails.
- It cannot hold a `File` or an `AbortController`, so it solves half the problem while looking like it
  solved all of it.
- Wrong cardinality. `data` is keyed by `dataKey` and repeats per row inside a `Repeater`, while
  "checking availability" is usually about the form.

#### The quiet failure, and where it is caught

A document that reads `user.role` and a host that never supplies it: the path reads as missing, the
condition is false, the component is hidden, and `validateForm` skips it. A required answer becomes
advisory, on the server.

Nothing at evaluation time can fix that. Core cannot tell an unwired host from a context that genuinely
has no such key, and the form still has to render for the person filling it in either way. But wiring is
known when the host takes a document into use (at startup for one it holds from boot, at intake for one
that arrives later), so it gets its answer there:

```ts
const missing = missingContext(document.root, context)
if (missing.length) throw new Error('context missing: ' + missing.join(', '))
```

`contextKeys(root)` names every path a document reads, across visibility rules, condition-bound
properties, and the `when` guard on a validation rule. Expressions are not covered and cannot be: what a
string of JavaScript reads is the evaluator's business, and core does not parse it. A path holding
`false` or `0` is supplied, not missing, or a host would learn to ignore the report.

#### A row's own scope

**Status: built.** A condition inside a repeater says which scope it means: `scope: 'row'` reads the enclosing row, and the absence of it reads the form, which is what every document written before rows existed already meant. `validateDocument` reports the four mismatches when a host takes the document in, under the `row-scope` code, rather than letting a condition read nothing and quietly hide a component:

- a form-scoped ref to an answer the enclosing row holds and the form does not;
- a row-scoped ref outside every repeater;
- a row-scoped ref to an answer the form holds and the enclosing row does not;
- a ref at either scope, in a nested repeater, to an answer that only an outer row holds.

The check itself is `rowScopeProblems`, which is internal on purpose: a host has one gate to
call and `validateDocument` runs this inside it.

Reading "the row above" or an index as a value is still not addressable, and is deliberately left alone.
See [03-components.md](03-components.md#repeated-scope).

### A type the kit does not have

**Status: built.** A document can name a component its kit does not implement, and switching kits at
runtime makes that ordinary rather than exceptional, because matching type strings between kits is
explicitly optional. See [02-kit-contract.md](02-kit-contract.md#writing-your-own-kit).

`RendererKit.fallback` is drawn in its place. Without one, a built-in stands in: a dashed box with
`role="alert"` naming the missing type and the node's key. It spreads `nodeProps` like any other
renderer, so an unrenderable node can still be selected and deleted in the designer instead of becoming a
node nobody can reach.

Its children are drawn below the box, outside the alert. `validateForm` still checks them, so a required question left out would block the submit with nothing on the page to answer. A kit's own `fallback` receives `children` like any other renderer and has to draw them for the same reason.

## Keys

**Status: built.** A node's `key` is its identity, and a `dataKey` is what the payload calls an answer.
Between them they are the property name in exported JSON Schema, the key in `FormData` and `FormErrors`,
the value of `data-fs-key`, part of a CSS selector, and a name an expression can mention. Uniqueness used
to be the only rule enforced, so a key holding a space, a quote or a newline made a legal document and an
awkward everything-else.

```
KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/
MAX_KEY_LENGTH = 128
RESERVED_KEYS = [
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
  '__proto__',
  'constructor',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'prototype',
  'toLocaleString',
  'toString',
  'valueOf',
]
```

All three are exported, and this block is compared against them by
`test/docs.test.ts`, because a consumer generating documents checks its names against this list.

It judges the key **as stored**, not a trimmed reading of it. Trimming is an input convenience in the
panel, which stores what it trimmed, so a key that reaches a document still wearing spaces was never
typed through the panel — and it is not the same string as its trimmed twin anywhere it is used, while a
rename of the same field would produce the trimmed one. Two components could otherwise hold what
everything downstream treats as one name, with the duplicate check unable to see it.

`keyProblem(key)` returns the reason or nothing. Four callers hand it to somebody: `renameNode` and `setNodeDataKey` return it as their reason, and the hook's `renameKey` and `setDataKey` pass that on, the Settings tab shows it against a new code action's name, and `validateDocument` reports `invalid-key`
or `invalid-data-key` against a pasted document. One rule decides all four, so a rename, a data key, an
action name and a paste are judged the same way.

Four more call it and answer with nothing, which is worth knowing rather than discovering. The
renderer's step navigation skips a context path holding a refused segment.
`generateKey` falls back to `field` when the name it derived fails, and `decodeRow` and `decodeAddress`
return nothing -- the second is why `applyChange` drops a write whose address holds a refused name,
though `applyChange` never calls `keyProblem` itself. A host that sends an edit addressed to a reserved
key gets no error and no change.

**The grammar is the JavaScript identifier subset, and the reason is the evaluator rather than
tidiness.** A hyphen is the tempting addition, because real forms are full of `first-name`, and it is
exactly the one that breaks: `computed` bindings are host-evaluated JavaScript, so `first-name` in an
expression is a subtraction, silently, with no error anywhere. A key namespace expressions can name has
to be an identifier namespace.

**`.`, `[` and `]` are left free deliberately.** Row addresses (`decodeRow`, `decodeAddress`) use them as separators and parse unambiguously only because no key can hold one, so widening the grammar to any of them breaks row addressing. `docs/decisions.md` records this under "Identity and data".

`__proto__` passes the pattern and is refused by name. Assigning it does not add a property, it sets the
prototype, so an answer under that key vanishes from the payload and the payload inherits whatever it
pointed at. `submittedData` builds on a null prototype to survive that; refusing the name is the other
half, and the cheaper one.

The rest of `Object.prototype` is the same hazard one notch quieter, and it has bitten once: a required
field keyed `toString` had its error merged with `merged[key] ??= message`, compared against
`Object.prototype.toString`, found not nullish, and dropped — a form with a missing required answer
submitting clean. `toString`, `valueOf`, `hasOwnProperty`, `constructor` and `isPrototypeOf` all satisfy
`KEY_PATTERN`, so nothing has to be bypassed to author one.

**The list is the second lock, never the first.** Nothing on the render or validate path calls
`validateDocument`, so a document carrying one of these keys reaches the code that has to survive it
anyway. The fix is always a null prototype at the accumulator; refusing the names only stops an author
creating such a document by hand.

The length bound is the same kind of rule. The grammar bounds characters, not length, so without it a megabyte-long `dataKey` in an imported document would appear in `data-fs-key`, in a CSS selector, in `FormData` and as a property name in exported JSON
Schema.

This is a breaking change for a document holding a key outside the grammar. It was deliberate, and it
landed before the first published version.

### Renaming a component or its answer

**Status: built.** Two functions in `@willowforms/core`, so a migration script or a server renames as the designer does:

```ts
export type RenameNodeResult = { ok: true; root: ComponentNode } | { ok: false; reason: string }

export declare function renameNode(
  root: ComponentNode,
  key: string,
  nextKey: string,
): RenameNodeResult
export declare function setNodeDataKey(
  root: ComponentNode,
  key: string,
  dataKey: string,
): RenameNodeResult
```

`renameNode` changes a component's key. While the component answers under its key, its answer name changes with it. `setNodeDataKey` changes the answer name alone; giving it the component's own key removes the `dataKey`.

When the answer name changes, both move the conditions, rule guards and `matches`/`after` comparisons that read it, in the scope that holds it. They move nothing while another component in that scope still writes the old name, because every reference to it still resolves; from then on those references read that other component, so a later rename of this one does not move them. Expressions and action parameters are never rewritten. Neither trims its argument.

`pruneActionRefs(root, actions)` removes every event reference to a code action that `actions` does not hold, for a host that removes an action.

## Undo

**Status: built.** `MAX_HISTORY` is 100 and is exported. The store keeps the last hundred documents to go
back through, plus the one on screen, and
consecutive edits to one property coalesce into a single entry, so a typed label costs one slot rather
than thirteen. See [06-inspector.md](06-inspector.md#editing-granularity).

`replaceDocument` takes an entry like any other edit, so applying pasted JSON is undoable. No edit that leaves the content the same takes an entry, so applying the JSON unedited keeps redo and the selection.

`batch(run)` records every edit `run` makes as one entry, for one author action that takes several writes, such as changing a translation key. The edit after it starts a new entry even when it would otherwise fold into the batch's last write. `run` makes its edits synchronously, and a nested `batch` joins the outer one.

## Platform baseline

**Status: built**, in the sense that the code already assumes all of it. None of it had been written
down.

| Requirement                 | Because                                                                                                                                              |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| React 18 or 19              | The peer range on every package except core, which has no React                                                                                      |
| Node 24+                    | `engines` on every published package                                                                                                                 |
| Any `@types/react` 18 or 19 | `FormRenderer`, `Designer` and `Icon` return an element, not `ReactNode`, which TypeScript before 5.1 and `@types/react` before 18.2.8 refuse in JSX |
| `URL.canParse`              | The `url` validation rule, in core                                                                                                                   |
| `<dialog>.showModal()`      | The JSON and form-data dialogs and the narrow-layout drawers                                                                                         |
| `CSS.escape`                | Selecting a node by key                                                                                                                              |
| `ResizeObserver`            | The selection frame, pane resizing and the narrow-layout switch; the Material UI kit's long field labels, which stay floating without it             |

`URL.canParse` sets the browser floor: Chrome 120, Safari 17. The other browser APIs listed are older, and every supported Node has `URL.canParse`. In practice the baseline is the browsers shipping at the end of 2023, and a consumer who needs to go further back needs a polyfill for one function.

## What is public

**Status: built.** These are all the names the packages export. `test/public-api.test.ts` compares the tables with the entry files, so a new export needs a row and a decision.

### `@willowforms/core`

| For                    | Names                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Documents              | `FormDocument`, `ComponentNode`, `FieldSchema`, `FormSettings`, `Device`, `PropValue`, `JsonValue`, `createDocument`, `emptyRoot`, `instantiate`, `prop`, `loadDocument`, `DocumentLoadResult`, `validateDocument`, `StructuralError`, `CURRENT_DOCUMENT_VERSION`, `MAX_TREE_DEPTH`                                                                                                      |
| A server's gate        | `prepareDocument`, `PrepareOptions`, `PreparedDocument`, `DocumentRefusal`, `SubmitResult`                                                                                                                                                                                                                                                                                               |
| Validating answers     | `FormData`, `FormErrors`, `FormError`, `FormErrorCode`, `EvalOptions`, `Evaluator`, `validateForm`, `validateAcross`, `validateField`, `applyRule`, `submittedData`, `submittedAcross`, `autoValidateKeys`, `isVisible`, `isRequired`, `itemLimits`, `isEmpty`                                                                                                                           |
| Rules and their limits | `ValidationRule`, `ValidationKey`, `DEFAULT_MESSAGES`, `INVALID_TYPE`, `NOT_A_LIST`, `TOO_DEEP`, `TOO_MANY_ROWS`, `UNREADABLE_RULE`, `MAX_ROWS`, `matchesFieldType`, `patternProblem`, `rulesOf`                                                                                                                                                                                         |
| Context and conditions | `FormContext`, `Condition`, `Operand`, `contextKeys`, `contextValues`, `missingContext`, `evaluatorKeys`, `evaluateCondition`, `same`, `MAX_CONTEXT_VALUES`, `MAX_CONDITION_DEPTH`                                                                                                                                                                                                       |
| Answers and addresses  | `applyChange`, `decodeAddress`, `decodeRow`, `innermost`, `valueOf`, `ParsedAddress`, `RowContext`, `RowFrame`, `RowPath`                                                                                                                                                                                                                                                                |
| Editing the tree       | `insertNode`, `moveNode`, `removeNode`, `updateNode`, `duplicateNode`, `renameNode`, `RenameNodeResult`, `setNodeDataKey`, `pruneActionRefs`, `findNode`, `flatten`, `FlatNode`, `walk`                                                                                                                                                                                                  |
| Keys                   | `dataKeyOf`, `generateKey`, `keyProblem`, `KEY_PATTERN`, `MAX_KEY_LENGTH`, `RESERVED_KEYS`                                                                                                                                                                                                                                                                                               |
| Actions                | `ActionRef`, `CodeAction`, `Effect`, `EventName`, `ActionEvaluator`, `ActionInvocation`                                                                                                                                                                                                                                                                                                  |
| A kit's names          | `kitNames`, `withKitNames`, `KitNaming`                                                                                                                                                                                                                                                                                                                                                  |
| Languages              | `Language`, `findLanguage`, `languageTag`, `languagesOf`                                                                                                                                                                                                                                                                                                                                 |
| JSON Schema            | `JsonSchema`, `JsonSchemaProperty`, `toJsonSchema`, `schemaPattern`, `unexportableRules`                                                                                                                                                                                                                                                                                                 |
| Writing a kit          | `Kit`, `ComponentDef`, `PropSchema`, `PropEditor`, `PropOption`, `PaletteGroup`, `IconName`, `indexKit`, `safeHref`, `safeImageSource`, `safeDeclarations`, `safeStyleValue`, `fillText`, `jsonToString`, `isRecord`, `optionEntry`, `optionValue`, `selectedOption`, `optionsWithItems`, `backgroundImageProps`, `backgroundImageDefaults`, `backgroundImageStyle`, `AUTOFILL_PURPOSES` |

`@willowforms/core/internal` holds what the renderer and the designer share with core. It is published because they import it, it carries no compatibility promise, and a host, server or kit never needs it.

### `@willowforms/renderer`

| For              | Names                                                                                                                                                                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rendering a form | `FormRenderer`, `FormRendererProps`, `FormNavigation`, `ActionDispatch`, `ShownErrors`, `focusFirstError`                                                                                                                                                                                                             |
| Writing a kit    | `RendererKit`, `NodeRenderer`, `NodeRendererProps`, `NodeAttributes`, `NodeEventHandlers`, `NodeNavigation`, `FormDensity`, `HeadingLevel`, `RowFocus`, `autofillProps`, `bool`, `changed`, `fillText`, `headingLevel`, `inputType`, `num`, `numberAnswer`, `numberInputValue`, `requiredProps`, `str`, `useRowFocus` |

### `@willowforms/designer`

| For                                            | Names                                                                                        |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Embedding the designer                         | `Designer`, `DesignerProps`, `DesignerTheme`, `MAX_HISTORY`, `PresetId`, `Icon`, `IconProps` |
| The designer in another language               | `DesignerWording`, `DesignerWords`, `CountedWords`, `ENGLISH_WORDS`                          |
| Your own chrome, outside the stability promise | `useDesigner`, `DesignerApi`, `RenameResult`                                                 |

### The kits

| For                     | Names                        |
| ----------------------- | ---------------------------- |
| `@willowforms/kit-mui`  | `muiKit`, `muiRendererKit`   |
| `@willowforms/kit-html` | `htmlKit`, `htmlRendererKit` |

## Stability

**Status: built.** The [compatibility policy](../COMPATIBILITY.md) applies to the beta line. Additive optional fields are compatible; removing or renaming public contracts requires a migration path and release note. Deprecated APIs remain for at least one minor release after their replacement ships. Document migrations belong to `loadDocument` and are required when a new document version is introduced.

Pre-release status permits deliberate breaking changes, not undocumented ones. Kit contract changes must land with cross-kit coverage, because a new required field in `ComponentDef` or `PropSchema` affects every kit consumer.
