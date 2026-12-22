# Component catalogue

**Status: built.** 26 of the 26 below are built in both kits, including repeated scope and controlled step navigation. Attachments use host-configured custom components; the standard kits contain no file input.

This file opened **Built** over those two lists. `README.md` calls that the direction that has been wrong
most often, and it was wrong here on the file that is also the roadmap -- so a reader planning against it
saw a catalogue finished and read the rest as finished too. `test/docs.test.ts` now holds each file's
opening status against the index, in both directions.

The two numbers are digits rather than words on purpose: `test/docs.test.ts` reads them and compares
them against the table below and against both kits' `definitions.ts`, so a component added to a kit and
not to this page fails the build.

This list records the built-in catalogue. File inputs belong to host-configured community or custom components as described below. A kit is free to offer a different catalogue; matching component types and value contracts make documents portable between compatible kits.

Catalogue growth requires a concrete task for a form author or respondent. Existing components remain supported until an explicit removal lands; their presence does not commit WillowForms to matching a general UI library. Application navigation and surrounding page layout belong to the host.

## How components are specified

A component is a `ComponentDef` (metadata, in core) plus a renderer (React, in the renderer's half). The
metadata is what the designer sees; it never imports the renderer. See
[02-kit-contract.md](02-kit-contract.md).

```ts
interface ComponentDef {
  type: string // kit-scoped id, matches ComponentNode.type
  label: string // palette display name
  group: PaletteGroup
  icon?: IconName // from the vocabulary core declares, not a free string
  container?: boolean // accepts children
  root?: boolean // the document root; exactly one per kit, never in the palette
  defaultRenderWhen?: (key: string) => PropValue // a visibility rule a new instance starts with
  dataBound?: boolean // appears in submitted data
  dataType?: FieldSchema['type']
  multiline?: boolean | string // its answer can hold line breaks: always, or while the named property is on
  defaultProps: Record<string, JsonValue>
  initialProps?: Record<string, JsonValue>
  props: PropSchema[]
  events: EventName[]
}
```

`defaultProps` supplies runtime fallbacks and seeds new controls. Optional `initialProps` overrides those values only during `instantiate`; it does not change a renderer's fallback for an omitted property in a saved node. [`withKitNames`](02-kit-contract.md#a-kits-names-from-a-table) puts a new component's text in another language there. This additive metadata field lets newly created controls adopt improved defaults while preserving old documents. Kits without it keep their existing behavior. A kit sets `multiline` on a component whose answer can hold line breaks, whatever it calls the type: `true` for one that always does, or the name of the boolean property that decides, as Text field does. Set field value then offers a box of several lines for it, and does so too while that property is computed, since its result is unknown. `test/docs.test.ts` compares this block with `ComponentDef` in core.

### Property count is a design decision

The rule this catalogue follows: **a property earns its place by being something a form author changes,
not by existing in the underlying component's API.**

Forwarding a component library's whole prop list into the panel is the easy path and the wrong one: a
date picker built that way offers upwards of thirty properties, and a form author hunting for `label`
reads past all of them. A WillowForms date picker is specified with five. A kit that wants the rest can add
them without changing anything here.

Convergence with other builders on the properties that _are_ included is expected. A field has a label, a
placeholder, a disabled state and helper text; a container has a direction and a gap. Those are the
domain, not anyone's invention.

### Shared property traits

Three are defined once per kit and reused, so the same concept has the same name and editor everywhere.

| Trait        | Editor    | Localizable | Notes                               |
| ------------ | --------- | ----------- | ----------------------------------- |
| `label`      | `string`  | yes         | The field's visible name            |
| `helperText` | `string`  | yes         | Shown beneath, replaced by an error |
| `disabled`   | `boolean` | no          | `advanced` section                  |

`placeholder` and `gap` are written out at each use instead. They belong here on the same argument and
have simply not been moved. Nothing enforces that a repeated property keeps the same editor across
components, which is the reason to move them rather than a reason not to.

## Palette groups

`PaletteGroup` is `inputs | selection | layout | display | feedback | navigation | custom`. All six
groups below hold components. `custom` is reserved for host-defined components and this catalogue never
uses it.

## The catalogue

26 components. **Built** means both kits implement it and the contract test passes.

### Layout

| Component  | Status | Container | Properties                                                                                                    |
| ---------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------- |
| `Screen`   | Built  | yes       | `maxWidth`, `gap`                                                                                             |
| `Step`     | Built  | yes       | `gap`, `backText`, `nextText`, `positionText`; ships with a `renderWhen` on `context.step`                    |
| `Stack`    | Built  | yes       | `direction`, `gap`                                                                                            |
| `Grid`     | Built  | yes       | `columns`, `gap`, `minColumnWidth`, `fillWidth`                                                               |
| `Box`      | Built  | yes       | `padding`, `background`, `radius`                                                                             |
| `Card`     | Built  | yes       | `title`, `subtitle`, `variant`                                                                                |
| `Repeater` | Built  | yes       | `label`, `helperText`, `addText`, `removeText`, `removeName`, `rowName`, `gap`; its value is the list of rows |

`Screen` is the root and is never in the palette. `Grid` is specified as intrinsic columns rather than a
twelve-column system: a form author thinks "two side by side", not "six of twelve".

The words the kits draw around a repeater and a step are properties like any other text, so a translator can translate them: `addText` (default `Add {label}`), `removeText` (`Remove`), `removeName`, the accessible name of each Remove button (`Remove {label} item {number}`), `rowName`, the accessible name of each row (`{label} {number}`), `backText` (`Back`), `nextText` (`Next`) and `positionText` (`Step {number}`). `{label}` is replaced by the repeater's label, or its data key when the label is empty, and `{number}` by the one-based position; a placeholder with no value stays as written. A document that sets none of them gets those defaults.

All seven layout components expose `backgroundImage`, `backgroundFit`, `backgroundPosition`, and `backgroundOverlay` on Style. The [image controls](06-inspector.md#image-sources-and-decorative-backgrounds) define their source and rendering policy.

All seven layout components also expose `density` on the Style tab: `inherit`, `comfortable`, or `compact`. The Settings tab offers the root's choice as **Form density** when the kit supports it. The nearest explicit choice applies to descendants, including repeated rows; a nested group can override it. Missing, inherit, or unsupported values preserve the inherited choice, and a form with no choice preserves host defaults. Each renderer instance starts its own density context. Compact mode reduces control sizes and uses 12px fallback gaps; explicit authored gaps retain their pixel values. It does not hide labels, helper text, errors, or focus indicators. This is an additive version-1 node property, not a new document setting or migration.

With `fillWidth: true`, Grid fills its parent, treats `columns` as a maximum count, and wraps when columns would be narrower than `minColumnWidth`. A parent narrower than that minimum still fits one column. Both kits use the same geometry. New palette grids default to this mode; existing documents with `fillWidth` missing or false retain the previous width limit, `columns * (minColumnWidth + gap)`. This additive compatibility choice does not migrate saved layouts. In fill mode, column count is rounded down and bounded to at least one, minimum width to at least 1px, and gap to at least zero; non-finite inputs use the normal defaults.

`Repeater` is the one structurally interesting component here, and it is built. It renders its children
once per item in an array value, which makes it the array-valued repeated-scope container, and it is how a form
expresses "add another address".

**Rows never mint keys.** The authored subtree exists once in the document; a row exists in the DOM, in
`FormData` and in `FormErrors`, and never in the tree. That prohibition is what left every tree operation
untouched: each way duplicate keys break them needs the same key at three places in the tree, and it
never is. `dataKey` was never going to express "index 2 of this array", and it does not have to, because
no index is ever authored. See [Repeated scope](#repeated-scope).

### Display

| Component | Status | Data-bound | Properties                                           |
| --------- | ------ | ---------- | ---------------------------------------------------- |
| `Heading` | Built  | no         | `text`, `level`                                      |
| `Text`    | Built  | no         | `text`, `variant`, `align`                           |
| `Divider` | Built  | no         | `orientation`                                        |
| `Image`   | Built  | no         | `src`, `alt`, `decorative`, `fit`, `width`, `height` |

`Text.align` is `start`, `center` or `end` of the line in the form's writing direction, so a right-to-left form aligns `start` to the right.

Image width and height are pixels. Zero width means full width; zero height keeps intrinsic proportions. An explicit height makes Cover, Contain, and Fill useful. Sources allow http/https, relative paths, and bounded embedded raster images; linked SVGs render in an image context.

**`Link` refuses an address it does not recognise.** `href` comes from a document, and a form author is
not always the person deploying the form, so `javascript:` in an `href` is the same code-execution
boundary core refuses to cross anywhere else. `safeHref` allows http, https, mailto, tel and relative
addresses, and strips nothing: an address that fails renders as plain text rather than as a link that
does nothing.

`Image` requires `alt`. A decorative image says so with its Decorative switch, which is a different statement from having forgotten: the inspector flags an Image whose alt text is empty while Decorative is off. The switch changes nothing the form renders. Alt text, when there is any, is the image's accessible name, and empty alt text renders an empty `alt`, so the form never announces an image as unlabelled.

### Inputs

| Component     | Status | Data type | Properties                                                                    |
| ------------- | ------ | --------- | ----------------------------------------------------------------------------- |
| `TextField`   | Built  | `string`  | `label`, `placeholder`, `helperText`, `autocomplete`, `multiline`, `disabled` |
| `TextArea`    | Built  | `string`  | `label`, `placeholder`, `helperText`, `autocomplete`, `rows`, `disabled`      |
| `NumberField` | Built  | `number`  | `inlineLabel`, `inputWidth`, `label`, `helperText`, `disabled`                |
| `DatePicker`  | Built  | `date`    | `label`, `helperText`, `autocomplete`, `min`, `max`, `disabled`               |
| `Button`      | Built  | no        | `text`, `variant`, `disabled`                                                 |
| `ButtonGroup` | Built  | no        | `orientation`                                                                 |

Both reference kits offer the same Button variants, `solid`, `outline` and `plain`: filled, outlined and text-only. Both also draw Material UI's names for them, `contained`, `outlined` and `text`, which kit-mui once offered. Unknown variants fall back to filled.

`TextArea` exists separately rather than as `TextField` with `multiline`, because the two have different
properties (`rows` versus nothing) and a palette entry that changes shape based on a checkbox is harder
to find than two entries. `TextField.multiline` stays for documents that already use it.

`autocomplete` names which of the respondent's own details a field asks for, such as their email address, so that a browser can offer to fill it in and a program can recognise it (WCAG 2.2 success criterion 1.3.5). It is a choice from a fixed list, offered by plain name in the Properties panel as **Autofill** and stored as the HTML autofill name. `AUTOFILL_PURPOSES` in `@willowforms/core` holds the lists: a Text field and a Select offer every one-line purpose, a Text area offers a whole street address, which HTML allows only where there are several lines, and a Date picker offers a birthday. A kit writes nothing for an unset purpose or one that is not on a list. Passwords, payment cards and a payment's amount and currency are left out: no standard component masks what is typed, and a form should not invite a browser to fill them in. The two halves of a local phone number are left out as well. A Number field offers none, since only the payment amount is a quantity. A Material UI Select states its purpose on the native input behind it, which is what a browser fills in.

A number or date field can hold an answer of another type, from an import or from before its question changed type. A browser blanks a number or date input whose value it cannot read, so the kits draw a plain text box with the answer in it instead. The person sees what the form holds and can correct it: the field becomes a number or date input again once its text is empty, a number or a date. Until then it holds the text as typed, which validation refuses. A list or an object has no text form, so the field stays empty.

### Attachments

**Status: built.** File inputs are outside the standard catalogue. Legacy `FileUpload` nodes remain loadable and display the missing-component fallback until the host supplies a replacement renderer. Documents and answers are not silently rewritten. The [compatibility notes](../COMPATIBILITY.md#pre-beta-corrections) describe the replacement path.

A host that needs attachments installs or provides a custom component through the [existing kit interface](02-kit-contract.md#community-component-packages). A component can present a picker, progress, retry, removal, and an existing-attachment view using a service supplied by the host. Those behaviors belong to that extension, not to a required WillowForms upload subsystem.

A typical integration sends selected bytes to the host's service and reports a durable attachment ID as its JSON answer after success. When the form is reopened, the component uses that ID to ask the host for authorized metadata, download, or preview access. A filename alone is not proof of an uploaded file, and a browser `File` object is not a persisted form answer.

The host decides where and how bytes are stored, how access is authorized, which file types and sizes are accepted, and how incomplete uploads and deletions are handled. WillowForms defines no storage provider, upload endpoint, binary encoding, attachment database schema, or file-viewing service. Custom attachment components still satisfy the kit's accessibility and value-reporting obligations.

### Selection

| Component    | Status | Data type | Properties                                                                                               |
| ------------ | ------ | --------- | -------------------------------------------------------------------------------------------------------- |
| `Select`     | Built  | `string`  | `inlineLabel`, `inputWidth`, `label`, `options`, `placeholder`, `helperText`, `autocomplete`, `disabled` |
| `Checkbox`   | Built  | `boolean` | `label`, `helperText`, `disabled`                                                                        |
| `RadioGroup` | Built  | `string`  | `label`, `options`, `direction`, `helperText`, `disabled`                                                |
| `RadioItem`  | Built  | no        | `label`, `value`, `disabled`                                                                             |
| `Switch`     | Built  | `boolean` | `label`, `helperText`, `disabled`                                                                        |

`options` uses the `options` editor and takes `{ label, value }[]`. Option values keep their type: a
numeric value stays a number, and choosing that option submits the number. An earlier version replaced
any non-string value with its array index, so selecting the first option submitted `"0"` whatever it said.
An object or array value has no text a control can carry, so a kit renders it by its position, as it does an
option with no value, and choosing it submits the object or array as declared. Two more values render by position. `null` and blank text would both be spelled as empty text, which is what an unanswered control holds, so an option meaning "none" would show as chosen before anyone chose it. A value spelled like an earlier option's of another type, as `"1"` is after `1`, would submit the earlier option's value (issue 621). The control shows the option
whose value equals the answer. A group's `RadioItem`s count as declared values when positions are given
out, so an option rendered by position never takes an item's value: an item valued `1` submits `"1"` and
shows as the only one checked, even beside a second option with no value. An item whose value spells an
option's declared value submits that declared value, so the two answer alike. The group reads its items
from the document, not from what they render, so only a static item value is counted: a computed or
translated one can still share an option's position. The options editor numbers positions the same way, so
an edit does not write an item's value onto an option. An answer saved before this rule, `"1"` for such an
option or an object for such an item, now shows as the item or the option it names.

The `string` data type above is where a new `Select` or `RadioGroup` starts. The data type follows the
choices whenever an author edits the options in the Inspector, or adds, removes, moves or changes the
value of one of a group's `RadioItem`s, in the same undo step, so a chosen number passes the
[type check](08-validation.md#field-schemas-enforce-value-types) and the exported JSON Schema.
The choices are the options and, for a `RadioGroup`, its `RadioItem`s, each read as the value it
submits; empty values do not count. A group's `RadioItem`s are those at any depth below it, a `Box` between
them included, except those inside a nested `RadioGroup`, which belong to that group: both kits hand an item
its group the same way. Another component carrying a `value`, such as a `Progress`, is not a choice. Resetting the options removes them, which the kits render as no
options, so it counts as an options edit and leaves the items as the only choices.

- Every choice of one type, text, number or yes/no: the data type becomes that type.
- No choices: the data type becomes `string`, the type a `RadioItem` added later submits.
- Choices of mixed types: the data type is left as it is, since no data type accepts them all.
- A data type other than `string`, `number` or `boolean`, chosen on the Rules tab: left as it is.

A `string`, `number` or `boolean` chosen on the Rules tab is replaced at the next options edit when the
choices share another type, because no choice could pass it. Any component whose property uses the
`options` editor gets the same treatment when that property is edited, including one from a custom kit.
A child's edit re-reads only a property named `options`, because the designer's store has no kit to ask
which property holds the choices.

A choice the data type refuses fails the [type check](08-validation.md#field-schemas-enforce-value-types)
when somebody picks it, so the Rules tab names such choices under the data type (beyond five, the first four
and a count of the rest), and says when the choices mix types. The values are not converted to fit: a value
keeps the type its author gave it. The Rules tab reads the same choices as a child's edit: the `options`
property and the group's `RadioItem`s. It says nothing on a repeater, whose rows are not
choices.

`RadioGroup` takes `options` and also accepts `RadioItem` children, for the case where an option needs
its own layout. Both kits render the simple case from `options`. A `RadioItem` outside a `RadioGroup` is
disabled and never checked: alone it has no question to answer.

A required `Checkbox` or `Switch` must be checked. A required `Select` or `RadioGroup` whose choices
are Yes and No accepts No. See [08-validation.md](08-validation.md#the-rule-catalogue).

### Feedback

| Component  | Status | Properties                                  |
| ---------- | ------ | ------------------------------------------- |
| `Alert`    | Built  | `text`, `severity`, `title`, `severityText` |
| `Progress` | Built  | `variant`, `value`, `label`                 |

Both are display-only and never data-bound.

An `Alert` names its severity to a screen reader in visually hidden text before its title, because its icon is decorative and its role tells only an error from the rest. The word is `severityText`, a translatable property like any other text a kit draws. Left empty, it reads Information, Success, Warning or Error by the severity, so changing the severity leaves no stale default word. A word the author sets, translated or not, is one word for every severity: changing the severity, or computing it, leaves that word as written, just as it leaves the title. The word is always read, so a title that also names the severity is heard twice.

`Progress` covers linear and circular through `variant` rather than being two components, because they are one idea with two shapes.

### Navigation

| Component     | Status | Properties               |
| ------------- | ------ | ------------------------ |
| `Link`        | Built  | `text`, `href`, `target` |
| `Breadcrumbs` | Built  | `items`, `label`         |

Both kits draw every crumb in `items`. A trail is never collapsed behind a button, because a component library names that button in its own language rather than the form's.

## Events

Each component declares the events authors can bind in the inspector. The renderer dispatches those bindings to the host action executor; see [09-actions.md](09-actions.md). Both shipped kits declare the lists below, and `test/docs.test.ts` checks that the table matches their metadata. Focus and blur support is intentionally limited to the listed components; lifecycle events belong to `Screen`.

| Event                   | Raised by                                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `onChange`              | `TextField`, `NumberField`, `TextArea`, `Checkbox`, `Switch`, `Select`, `RadioGroup`, `DatePicker` |
| `onClick`               | `Button`, `Link`                                                                                   |
| `onBlur`                | `TextField`, `TextArea`, `NumberField`, `DatePicker`                                               |
| `onFocus`               | `TextField`, `TextArea`                                                                            |
| `onMount` / `onUnmount` | `Screen`                                                                                           |

## What is deliberately absent

- **Tooltip as a component or shared trait.** There is no tooltip commitment. Visible Help text is the ordinary way to explain a question; a tooltip needs a concrete accessible use case before it becomes a requirement. See [ideas](../ideas.md#tooltip-for-supplementary-information).
- **Modal and Dialog layout.** A form builder composes a form; where that form appears is the host's
  layout problem.
- **A Wizard component.** There is no wizard type, and the two questions it was waiting on are answered
  below. The answer turned out to be that a wizard is not a component: a step is a container with a
  condition on it, and both kits ship `Step` as exactly that. See [Steps](#steps).
- **Embedded form and Slot.** These are form composition, which is a feature that needs its own design
  rather than arriving by analogy. See [01-document-model.md](01-document-model.md#one-form-per-document).
- **Typography as a raw wrapper.** `Heading` and `Text` cover what a form needs. A component whose whole
  purpose is to set a `variant` is a styling escape hatch, and that is what the Style tab is for.

## Adding one

1. Add the `ComponentDef` to both kits' metadata.
2. Add a renderer to both kits, spreading `nodeProps`.
3. Run `test/kit-contract.test.tsx`. It checks the obligations in `02-kit-contract.md`'s table against
   every kit, one per row of the
   table in [02-kit-contract.md](02-kit-contract.md), and `docs.test.ts` fails when the two counts
   disagree. Most hold for the kit as a whole; the `nodeProps` rule runs once per component.
4. Add a row above and mark it Built.

## Repeated scope

**Status: built.** A `Repeater` draws its children once per row of an array value. Its row addresses parse only because the key grammar leaves `.`, `[` and `]` free, which `docs/decisions.md` records under "Identity and data".

### Rows never mint keys

The authored subtree exists once in the document. A row exists in the DOM, in `FormData` and in
`FormErrors`, and never in the tree. Everything else follows from that prohibition, including the reason
no tree operation changed: each way duplicate keys break `findNode`, `updateNode`, `removeNode` and
`moveNode` needs the same key at three places in the tree, and it never is.

Core recognises a repeater from its shape — a data-bound container holding a list — rather than from a
type string, because component types are kit-scoped and core must not learn the word.

### No address is ever authored

An address is formed at the boundary and consumed at the boundary: an error key, a `data-fs-row`
attribute, a read into data. `addresses[1].postcode` is a runtime coordinate, not something in a
document, so there is no path grammar for a later feature to overload. It parses unambiguously only
because the key grammar excludes `.`, `[` and `]`, which is the return on holding them back.

`data-fs-row` is a separate attribute from `data-fs-key` because the two are wanted in opposite
directions: per-component CSS is authored once and has to reach every row, while a click has to land on
exactly one.

### A condition says which scope it means

`Operand.ref` carries `scope`. Absent means the form, which is what every `ref` written before repeaters
meant, so no document migrates. `row` reads the enclosing row — and reads _only_ it. There is
deliberately no fallback to the form when the row has no such field: once a name can mean either, no
caller can tell which one it got, and the fix is always another flavour of path.

A repeater's own data key is an answer in the scope that holds the repeater: the form for a top-level repeater, the outer row for a nested one. It is not an answer in its own rows. A component inside a top-level `items` repeater reads the list as a form answer, and `scope: 'row'` finds `items` only if the row holds a component with that data key. The condition editor and `validateDocument` use the same names for each scope.

That default carries the one real risk, so its mitigation shipped with it. A condition authored inside a
row and left at form scope reads nothing, hides its component, and takes it out of validation — the quiet
failure this project is organised against. `validateDocument` reports it, because unlike a missing
context it is decidable from the tree alone.

No scope reaches an outer row. Inside a nested repeater `row` is the innermost row and `form` is the top level, so an answer that only an outer row holds cannot be read from there. The nested repeater's own list is one of those answers. `validateDocument` reports the ref at either scope, in a condition and in a `matches` or `after` rule, and the message does not suggest the other scope because neither one reads the answer. A name the ref's scope does hold is accepted even when an outer row holds it too.

### What a host writes

`onChange` reports an address. Outside a repeater it is the data key, byte for byte, so a host that never
adds one sees no change. `applyChange` is the writer, and it ships in core so no host implements array
descent and `__proto__` is not handled two different ways in two places.

Rows are keyed by index. After a deletion React reuses each following component instance for the row
that moved into its index, so browser-owned transient state such as a file selection or IME composition
can follow the index rather than the answer. A stable generated id would instead put a non-answer inside
`data`, which [12-api.md](12-api.md#state-that-is-not-an-answer) refuses by design.

### Editing rows

Both kits draw a repeater's `label` above its rows and name the group by it, with the required mark every other question has, and draw a box round each row, so each Remove button sits with the answers it removes. An empty label draws nothing, and the group is then named by its answer name. Each row is a group too, named by `rowName`, so a screen reader says which row a question belongs to: the same question reads the same in every row. That name is not drawn, because the box and the order already show it.

Both kits provide Add and Remove controls and report the complete list through the repeater's ordinary
`onChange` address. `minItems` and `maxItems` rules disable controls at authored bounds and validate the
same bounds in core. As with every non-required rule, `minItems` passes on an empty list unless the field
also carries `required`. Nested repeaters use composed row addresses and are covered in core and renderer
tests.

A Remove button leaves with its row, or is disabled when the list reaches its minimum, and the browser then drops focus to the page. The kits move it instead, once the host has taken the row away: to the Remove button of the row that took its place, to Add when none did or that button is disabled, or to the list itself while it still has too many rows for Add. Focus that has gone elsewhere since stays there. `useRowFocus` in `@willowforms/renderer` does this for a kit that keys its rows by index, as both do: its `list` ref goes on the group round the rows and its `addButton` ref on Add.

The controls use every currently applicable bound, including guards reading form answers, host context, or an enclosing row. If more than one bound applies, the strictest determines the limit. `FormRenderer` supplies these resolved counts through `NodeRendererProps.itemLimits`; kits do not evaluate guards themselves.

## Steps

**Status: built.** The core of it is built. This section used to say a Step component was absent
because it needed a design, and named two open questions: where the current step lives given the renderer
holds no state, and what a step means to `validateForm`. Both are answered, and the answer is smaller
than the question: there is no Step type in core, because a step is a container with a condition on it.

### A wizard already runs

A step is a container with a condition on it. That is not a workaround discovered while looking for one;
it is what the pieces already do, and it was checked rather than assumed. A three-`Box` document, each
gated on the current step, run against core:

|                                                        | Result                                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------------- |
| `validateForm(root, data, { context: { step: 2 } })`   | exactly step 2's fields                                                   |
| A condition on step 3 reading a step 1 answer          | works; `FormData` is flat                                                 |
| `toJsonSchema` over the whole document                 | omits rules beneath conditional steps, and `unexportableRules` names them |
| Undo, tree operations, drag and drop, the kit contract | untouched; a step is a container                                          |

`validateForm` takes a `ComponentNode`, not a document, so **per-step validation is
`validateForm(stepNode, data)`** and costs nothing. That was one of the two open questions and it was
already answered by a parameter that has been there the whole time.

### Validation and submission across steps

Validating only the current step cannot validate answers from completed steps. Hosts use the same explicit context scopes for validation and submission so earlier answers are checked and retained:

```ts
validateAcross(root, data, scopes: EvalOptions[]): FormErrors
submittedAcross(root, data, scopes: EvalOptions[]): FormData
contextValues(root, path): JsonValue[]
```

`validateAcross` runs the existing walk once per environment and merges. Steps partition the tree, so a
key appears under at most one of them and the merge has nothing to resolve. `submittedAcross` walks the form once and keeps an answer that any of the scopes asks for, so a row whose fields are split between steps is submitted whole.

`contextValues` is how the flow is read **out of the document**. A step is a container shown when
`context.step` equals its own name, so the steps are the names the document compares that path against.
The server enumerates from there and never from the request: a `validateForm` that took a step would let
a client name step one and have the rest go unchecked, and unlike a blocked submit that failure is
invisible and ships bad data.

`apps/demo-server` does exactly this, checked against the running server rather than asserted. A
three-step form submitted with an answer missing from step two returns 422 naming that field, even
though the submit arrives from step three.

One consequence found by running it: the `missingContext` check a host runs when it takes a document
into use has to run against the contexts the server will actually evaluate in, not against the bare session context. `step` is a path the
server fills in itself, once per scope, so checked against the base context every wizard is refused for a
path that was never missing.

### Where the current step lives

The current step is host-supplied context, separate from submitted answers. A host may keep it in local state, its existing router, or another application state owner. URL state is an option for deep links and browser navigation, not a library requirement. WillowForms reports navigation intent and does not provide a router. See [12-api.md](12-api.md#state-that-is-not-an-answer).

### Branching needs no new vocabulary

The flow is the steps whose `renderWhen` passes, in tree order. A step skipped because `country` is not
`GB` is skipped identically on the server, because that is an ordinary condition over ordinary data. An
edge list or a `nextWhen` target would say the same thing while taking flow order out of the tree, and
the tree being the source of truth is the thing the whole document model rests on.

Two consequences fall out rather than being designed:

- Going back and changing the answer that opened a branch hides that branch again, and
  `submittedData` already drops its answers from the payload while leaving them in `data`, so changing
  the answer back restores them. No `clearOnHide`, which would make hiding destructive against a model
  that has no runtime undo.
- **Progress must be truthful.** The built-in controls report position without a total. A host may display a known total for a fixed linear form; a flow whose length depends on later answers must not present an uncertain total as fixed.

Conditional steps reuse the existing tree order, structured conditions, and validation. They do not commit the library to a branching workflow engine, graph editor, or application routing system.

### What was blocking this, and it was not steps

An author could not see a conditional component on the canvas at all — a shipped defect affecting every
`renderWhen` in the project, of which steps were the largest case. Fixed: edit mode draws what a
condition hides and preview does not. See
[05-canvas.md](05-canvas.md#a-conditional-component-on-the-canvas).

### Steps add no addressing

Paging partitions a form along an axis the data model does not have, while repetition adds a coordinate to every path beneath it. Across six form libraries, four needed a breaking change to their row addressing after shipping and none needed one to add pages. Steps here name, address and store no value, so they give rows nothing to inherit. Steps, the key grammar ([12-api.md](12-api.md#keys)) and repeated scope were built in that order, so row addresses were layered on a key grammar that already existed.

### Long field labels

Both kits show the whole of a field's label, however narrow the field, and break a word that is wider than it. The HTML kit draws the label above the field, where it wraps. The Material UI kit floats it inside, as Material UI does, where it can only be one line, so a label too long for that is drawn above the field and wraps. It floats again once the field is wide enough. A form rendered on a server starts with every label floating, because only a browser can measure it.

### Inline field labels

NumberField and Select offer **Inline label** and **Input width** on the Style tab. Inline labels sit beside their controls; the input uses the configured pixel width while the label uses the remaining space and may wrap. Width defaults to 80px for numbers and 120px for selects, with a 40px minimum. Helper text and errors occupy a separate row beneath the field. Labels remain visible and programmatically associated, and errors retain their accessible descriptions and announcement behavior. The default remains the kit's existing label layout. These properties travel with the form document and work in both kits.

### Controlled navigation

Advancing a step is navigation, so the host still owns the current value in `context` and receives each destination through `FormRenderer.navigation.onNavigate`. When that controlled prop is supplied, both kits draw Back and Next controls. The renderer discovers step nodes from their own context conditions, evaluates each candidate against current data to skip inactive branches, skips a step whose enclosing component is hidden for that candidate, as `validateForm` skips that whole subtree (a component inside a repeater row is not judged, because navigation has no row to read), and reports a one-based position without claiming a total that can change as answers change. Nodes sharing the same destination value belong to one page: conditional introductory text and other shared content do not add positions or make Back/Next return to the current page. All navigation controls on that page receive the same position and adjacent destinations.

A kit draws Back and Next inside the step, so the pressed control leaves with it and the browser drops focus to the page. The renderer then moves focus to the `Step` that opened, or to the first component that opened where the page holds no `Step`. It does so once the host has moved, however long that takes, and only while nothing else has taken focus: a host or a person that has put it elsewhere keeps it there. A step the host changes by itself moves no focus, and an answer given before the host moves withdraws the press, so a refused Next does not move focus later. Both kits make a `Step` with navigation a group named by its position text, which a screen reader reads as focus arrives.

The `Step` palette entry is built. Both kits ship one, and it is the first use of `defaultRenderWhen` on
`ComponentDef` — a visibility rule a freshly dropped instance starts with, generated from the node's own
key, so two steps cannot silently share a condition and show at once. A starting value rather than a
constraint: the Properties tab's Show when row edits it afterwards like any other `renderWhen`, deletion included.
A `defaultRenderWhen` that throws makes `instantiate` throw, so the designer adds nothing: a Step built
without its condition would show on every step. The designer says so in the shell
([04-shell.md](04-shell.md#a-component-that-could-not-be-added)).

The canvas supplies `context.step` and offers both its authoring switcher and the runtime controls, so
preview shows one reachable step at a time while editing shows all of them.
See [05-canvas.md](05-canvas.md#the-step-switcher).
