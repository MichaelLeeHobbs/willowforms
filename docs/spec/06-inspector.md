# Inspector

**Status: built.** Properties, Style, Actions, Rules, and the property editors are built. Generic HTML attribute passthrough is outside the product scope. Accessibility is expressed through ordinary component properties and implemented by each kit; the complete accessibility audit remains Partial in [02-kit-contract.md](02-kit-contract.md#accessibility-from-ordinary-properties).

The right-hand pane edits whatever is selected. It is built entirely from kit metadata — the designer
never knows what a `TextField` is, only that something declared a `label` property with a `string`
editor.

## Tabs

| Tab        | Status | Edits                                         |
| ---------- | ------ | --------------------------------------------- |
| Properties | Built  | The selected component's `props`              |
| Style      | Built  | The selected component's `css`, per device    |
| Actions    | Built  | The selected component's `events`             |
| Rules      | Built  | The selected component's `schema.validations` |

At the pane's default 288px the four tabs share one line in Segoe UI; a wider fallback font may wrap them. At its 240px minimum they do not fit on one line, so the strip wraps onto a second, as every tab strip does when it runs out of room. A strip that overflowed would scroll the pane sideways, cutting off a tab or, once Rules is chosen, the start of every label.

A third tab used to hold form settings. It has moved to the left pane, because it belongs to the document
rather than the selection. See [04-shell.md](04-shell.md#tabbed-left-pane).

### It is a real tablist

**Status: built.** `role="tablist"`, roving tabindex, arrow keys, Home and End, and `aria-selected` on
every tab rather than only the selected one.

Only the selected panel is rendered, so only the selected tab carries `aria-controls`. Every tab used to
carry it, which left two of the three naming an id that was not in the document. axe does not flag an
unresolved `aria-controls` on an unselected tab, so the accessibility suite passed over it for as long as
it existed.

The whole pattern costs about fifteen lines, and tests hold it. It lives in `panels/Tabs.tsx` and both
panes use it: the left pane needed the same thing, and two copies would have been two places to get the
roving tabindex subtly wrong.

## Properties

Renaming a component key also updates structured references when its answer name follows that key and no other component in the same scope still writes the old answer. Visibility, property conditions, rule guards, and cross-field validation stay aligned; form references and each repeater's row references remain separate. An explicit `dataKey` remains stable. Changing the answer name itself moves the references by the same rule. Expressions and action parameters are author-written source or arbitrary JSON and must be reviewed manually after either change.

**Status: built.**

One row per `PropSchema` the component's `ComponentDef` declares, in declaration order. Above them, the
component's key.

### Sections

**Status: built.** `PropSchema.section` is `'main' | 'style' | 'advanced'` and defaults to `'main'`.

`main` stays visible. `style` moves to the Style tab, beside the CSS it competes with. `advanced`
collapses behind a disclosure, because giving `disabled` the same weight as `label` is what made the
panel a flat list where nothing stood out.

### The key field

**Status: built.** Commits on blur or Enter, not on every keystroke.

Renaming per character made every intermediate prefix a real document key with its own undo entry, and
made the field impossible to clear: the store refuses an empty key, so a controlled input snapped
straight back and you could never backspace far enough to retype.

A refused rename says why — `email is already used by another component` — and leaves the selection
where it was. It previously moved the selection to whichever component already held the name, so the
panel silently began editing a different node.

### Property editors

`PropEditor` declares eleven. All eleven exist.

| Editor      | Status | Control                                                                   |
| ----------- | ------ | ------------------------------------------------------------------------- |
| `string`    | Built  | Single-line text                                                          |
| `multiline` | Built  | Textarea                                                                  |
| `number`    | Built  | Number input; clearing it clears the property                             |
| `boolean`   | Built  | Checkbox                                                                  |
| `select`    | Built  | Picker; options come from the schema                                      |
| `image`     | Built  | Linked or embedded image with preview, removal, and load errors           |
| `options`   | Built  | Label/value rows with add, remove, manual moves, and alphabetical sorting |
| `json`      | Built  | Textarea, committed on blur when it parses                                |
| `color`     | Built  | Swatch plus a text field, so a token name is typeable                     |
| `icon`      | Built  | Picker over the shared icon vocabulary                                    |
| `code`      | Built  | Monospace editor with a line count; no language service                   |

An editor with no branch of its own still falls back to a single-line text input rather than failing.
Nothing reaches that fallback now, but it is worth knowing it is there: `multiline` sat behind it from
the first commit until `Text` wanted one, and nothing failed, because a silently wrong control looks
exactly like a right one.

Three notes on the three newest. **The colour editor keeps the text as the value and the swatch as a
convenience**, because `<input type="color">` holds only `#rrggbb` and the useful things to write are
`var(--brand)`, `transparent` and `rgb(0 0 0 / 40%)`; a swatch that owned the value would rewrite every
one of them on first touch. **The icon editor is a select**, not a grid: there are thirty names, the pane
is 288px, and a name is what gets stored, so the preview is there only so nobody has to know what
`paragraph` looks like. **The code editor has no syntax highlighting and no language service**, on
purpose, because a half-working editor that lies about what it understands is worse than a plain one.

Every row also carries its binding mode picker when the property offers more than one. See
[07-bindings.md](07-bindings.md).

**The picker sits above the control, not beside it.** A property row is `96px minmax(0, 1fr)`:
the label, then the control. The picker shares the control's cell. Reset sits under the label, so setting a value neither moves nor narrows the control: it is as wide before a value is set as after. A row with no picker is shorter than a label with Reset under it, so it grows when a value is set.

Inline was tried and does not fit. At the pane's 288px, a label, a readable picker and a usable text box
cannot share one line, and the first attempt gave the picker the flexible column and the control its
natural width, which collapsed the picker to about 38px and clipped "Value" to nothing. A working
control that reads as an empty box is worse than one that is obviously absent.

**The label column is as wide as the labels need and no wider**, because every pixel it takes comes out of the control. At the designer's 13px label size in Segoe UI, 96px holds most property labels either kit ships on one line, set or not, where a set label turns bold and gains its dot. Min column width and Readability overlay wrap between words, as do Image position and Landmark name once set, and their row grows. Other fonts differ by a few pixels. At the pane's 240px minimum, a row that is not inside a rule's or a bound property's box keeps its control wider than its label column.

Booleans use the same vertical arrangement, so every row reads the same way.

A property bound to an expression, a translation or a condition takes the whole width, with its label and Reset on the line above, because those editors need more room than the control's column gives, and a group of conditions indents. Show when, and a rule's Apply when, do the same while their editor is open, and a rule's Message is drawn as a property row: Value or Translation, the built-in message as the placeholder while it is unset, and Reset back to it. Reset comes before the editor in the markup too, so Tab reaches it in the order it is drawn; an options or image row does the same. A condition inside a group has its Remove button beside the last line of its head rather than beside everything it holds, so each level of a group narrows the fields below it by its indent alone, and Remove is reached before the conditions it would remove with it. Each such Remove is named by what the condition guards and its place in the outline, such as Remove Required condition 1.2, so no two in one panel share a name and a group's Remove is told apart from its first condition's; a `not` takes no number, and what it holds numbers under it. Two levels deep at the narrowest pane, every comparison and source select is still as wide as its longest option. The reason a Key, Data key, Pattern or Advanced CSS value was refused takes a line of its own under the row, so it cannot narrow the field it is about.

### Choice options

Select and Radio group use the options editor for static label/value arrays. Authors can add and remove rows, move them up or down, or sort labels alphabetically in either direction. Sorting writes the saved array order; subsequent edits return to fixed/manual mode. Values keep their JSON types, including numbers and booleans, and the field's data type follows them ([03-components.md](03-components.md#selection)). Unrelated option fields are preserved. Computed bindings retain their expression editor. All edits participate in undo.

### With raw editing off

**Status: built.** A host can turn off editing raw CSS, expressions and JSON with the designer's `rawEditing` prop ([12-api.md](12-api.md#embedding-the-designer)). Where this document describes an expression, a JSON value, code action source or the Advanced CSS section, it describes the panel with raw editing on. With it off, a stored expression, JSON value or code action source is shown read-only beside the reason, stored CSS stays in force, and a property edited only as JSON that holds nothing is left out of the panel.

### The JSON editor is controlled

**Status: built**, and the reason is a bug worth remembering. It was uncontrolled, reading its value once
at mount, and rows were keyed by property name alone. Two components of the same type therefore shared
one instance: selecting the second showed the first's JSON, and blurring wrote it onto the second. Rows
are keyed by component and property now.

### Modified markers

A property with a value set shows a dot and, for a screen reader, the words `(modified)` inside the
label, or inside the caption that names the group where the control is one, as the options editor is. The dot was previously a bare `<span aria-label="Modified">`, and ARIA prohibits `aria-label` on
an element with no role, so it announced nothing at all while looking handled. axe found it.

Reset leaves with the override it clears, so focus moves to the property's editor.

An unset property displays its effective value from the component definition's `defaultProps`. It has no modified marker or Reset button because the document stores no override. The shipped kits apply these defaults when a resolved property is absent, so Reset restores the same value in the inspector and rendered form. Explicit values, including empty strings and `null`, override the default. Custom kits must keep their declared defaults and runtime behavior aligned.

### A property required unless a switch waives it

**Status: built.** A `PropSchema` with `requiredUnless` names a boolean property of the same component. While the property's value is empty or blank, and that switch is off, the row says `<label> is empty. Fill it in, or turn on <switch label>.` and marks a text box invalid. A translated value is read in the form's default language. A computed or conditional value is not flagged, nor is a switch bound to anything but a static value: what either resolves to is unknown while editing. Both shipped kits use it for an Image's alt text, waived by Decorative. It is a prompt to the author, not a validation rule: nothing stops the document from being saved or rendered.

## Style

**Status: built.** The three questions this section used to leave open are answered below, and the answers
are what was built.

Writes `node.css`, which is `Partial<Record<Device, string>>`: raw CSS text per device. Editing
writes the base layer, `any`, which the tab opens on, or one device, and a device is edited only while
the canvas simulates it ([`any` is the base layer](#any-is-the-base-layer)), so **viewport simulation has
to come first**.
Authoring a tablet rule with no way to see a tablet is writing blind. See
[04-shell.md](04-shell.md#the-canvas-and-the-wasted-space).

### Common appearance controls and advanced CSS

The Style tab leads with plain controls for text alignment (Left, Center, Right), Bold, Italic, Underline, Strikethrough, font family, text size, text color, and component width. Font families are familiar local font stacks with fallbacks; the selector loads no remote fonts. Existing custom stacks remain visible and editable through Advanced CSS. Text size offers a number and unit, including relative units. Underline and strikethrough can be toggled independently. Spacing offers separate Top, Right, Bottom, and Left sizes for inside and outside spacing. Background and border controls provide a color picker, thickness, appearance, and corner rounding. Sizes use numeric inputs with explicit units; authors do not need to learn CSS shorthand. Text alignment positions content within a component; whole-component placement uses the parent layout's alignment properties.

Raw declarations and shorthand inputs live in a collapsed **Advanced CSS** section for experienced authors and AI-assisted editing. Both interfaces edit the same `node.css` string. Friendly controls read shorthand declarations and device overrides, preserve unrelated declarations and text decorations, and leave unsupported values visible as custom values rather than silently replacing them. That covers an alignment or a format the buttons cannot say exactly, such as `text-align: start` or a weight of 600; a shorthand holding `var()` or `env()`, which CSS cannot split into the sides and parts the controls show; and a logical property such as `padding-inline`, shown whole on each side it can set. The form's language decides which side a line starts on, so where the two ends differ a side names both, such as `4px or padding-inline-end: 12px`. Entering a border thickness leaves an appearance the control cannot read as it is. Individual spacing edits affect only the chosen side. Border appearance controls apply to all four sides, and show a border or corner rounding that differs by side as a custom value naming each side. Clearing a size removes that explicit longhand override, revealing any shorthand or inherited base value. Clearing the border thickness also removes the appearance set beside it when no shorthand or base thickness is left, since a border with an appearance and no thickness is drawn at the browser's own.

A control that holds one value is judged on that value alone, so it takes no `;` or `!`, and a declaration already refused elsewhere in the layer does not stop it. While the layer holds one, none of the layer is applied, and the note under the raw box names the properties at fault. A quote or bracket left open would take in whatever is written after it, so until it is closed a size or color typed here is refused, and stays in its box with the reason.

The kit's own properties whose `PropSchema.section` is `style` appear first. A Stack's gap and alignment are available without writing CSS. All per-node appearance changes participate in undo and retain the existing CSS safety boundary.

### It applies to the component's own element only

Not to descendants. The rest of the designer treats a kit's internals as off-limits, and invariant 3 has
a test enforcing that for the designer's own stylesheet; a Style tab that let an author write
`input { padding: 0 }` would hand every user the ability to make the same mistake the invariant exists to
prevent, one form at a time.

The text is **declarations only**, applied scoped to the element carrying `data-fs-key`. `{`, `}`, `<`,
`@`, `\` and the CSS comment delimiters `/*` and `*/` are refused, as is a block whose quotes or brackets are not all
closed, in order, that has a line break inside quotes, that calls `url()`, `src()`, `image()`, `image-set()`, `element()`, `cross-fade()` or `filter()`, or that sets `view-transition-name`, which draws the component above the page while the host runs a view transition. The first four characters are
how a component's styling would end its own block and reach the page, leave CSS through `</style>`, or
open an `@import`; the backslash is how it would spell one of them anyway, since `\3c` is `<` to a CSS
parser; and a comment delimiter is how it would swallow the rules after it -- these blocks share one
sheet, so an unbalanced `/*` takes other components' styling with it. Every string and bracket has to close within its own block for the same reason. The fetching functions were refused
for this panel in particular: `background: url(https://…)` on a page collecting answers makes the form
call out to whoever wrote the document.

Stated in full because this panel reports the refusal to the author, and a list that omitted some of
them left somebody reading "refused" with nothing here to explain which character offended. Refused rather than escaped, because escaping invites an
argument about which escape is sufficient, and refused rather than cleaned, because silently rewriting
what an author typed is how a rule ends up meaning something nobody asked for. The panel says the text
was refused; the renderer leaves it out.

Keys are author-controlled too, and they are escaped rather than refused, because unlike the
declarations they are not something an author is writing here and refusing one would break a document
that already renders over a character in a name. Every character that could end the quoted key, close its selector, or open a block or an at-rule is escaped: quotes, brackets, braces, `@`, `;`, `/`, `\` and control characters. `<` is escaped along with them: a key holding
`</style>` never has to be valid CSS to be a problem, since it closes the element the stylesheet sits in.

Rules are confined to one rendered form as well as to one component. A key is unique inside a document
and nowhere else, so two forms on a page both have a `root`, and without a scope the first one's styling
reaches into the second. The renderer stamps a per-instance `data-fs-scope` on every node and compounds
it into every selector. The scope is React's `useId` followed by the first 128 bits of the SHA-256 of the
form's stylesheet: `useId` alone repeats across React roots, so two forms a server renders separately, or
two copies of React on one page, would share it. Two forms can share a scope only when their stylesheets
are the same text, so each brings the other only rules it already has; the digest is cryptographic so a
hostile document cannot choose a stylesheet that matches another form's. The value is the same on the
server and the client, so hydration keeps it, and it changes when the form's styling changes.

A styled form also stays inside its own box. The renderer draws every form in a `data-fs-form` element with one plain element inside it, and
when the document has any `css` its stylesheet gives the inner element `contain: paint` and `overflow: auto`:
nothing the form draws, a fixed position, a negative margin or a shadow included, appears outside it, and
content wider than the form scrolls there. Neither element carries a key, so no authored rule reaches them. They have the form's writing direction, so wide content scrolls the way the form reads. The outer element does not scroll, because a box that does can shrink to nothing in a host's flex column: the form keeps its content's height in one too short for it, narrows in a flex row, and fills a taller one. Elsewhere the engines differ. In a flex row too short for the form, Firefox scrolls it inside itself. In a grid row too short for it, WebKit does, and so does Firefox when the row's height is fixed or `minmax(0, …)`. Chromium keeps the form's height in all of these.

Two effects follow. `position: fixed` and `position: sticky` are relative to the form, not the window, and a focus
ring needs room inside the form, which both kits' Screen padding gives unless an author removes it.

What an author can still do is style that one element, which is the blast radius they can reason about.

A host styles the outer element with its own rules on `[data-fs-form]`, which win over the renderer's, except that a rule in a cascade layer needs `!important`. To limit the form's height, set `min-height: 0` with it, or Chromium and WebKit keep the full height. Keep the element's `display: flex` and `flex-direction: column` too: with another `display`, a form taller than the limit is drawn over what follows. Padding or rounded corners there lie outside the box that clips the form.

### `any` is the base layer

`Device` is `any | mobile | tablet | desktop`. `any` is not a fourth screen size. It is the base, applied
at every width, and the three device entries override it at theirs. A component with only `any` looks the
same everywhere, which is what an author who never opens the viewport switcher should get.

Cascade order is `any`, then the device matching the simulated viewport. Two device entries never apply
at once, so there is no ordering question between them.

**On the canvas the device is named; in a page it is a media query.** The designer simulates a device by
sizing a frame, so a media query there would answer about the browser window and ignore the frame
entirely. `FormRenderer` takes an optional `device` for that case and emits only those rules, flat.
Without it every device becomes its query and the viewport decides, which is what a host wants. Both
paths come from one table in core.

Choosing a device in the Style tab moves the canvas to it, choosing `any` leaves the canvas where it is,
and choosing a viewport in the toolbar moves what the Style tab edits. For a device they are one choice made in two places, because a rule for a width you cannot
see is written blind.

## Actions

**Status: built.** See [09-actions.md](09-actions.md) for the runtime contract and sandbox boundary.

Two halves:

- **Per component:** which of its declared `EventName`s fire which actions, in order.
- **Per document:** the named `CodeAction`s themselves, each a body and default parameters, in the left
  pane's Settings tab.

Both surfaces state that code actions require a host-injected sandbox evaluator. Built-ins remain
available without one.

Each action is a group named by what it does and the event it answers, such as "Set field value on onClick", and Move up, Move down and Remove carry the same name. Actions that would read alike are numbered in order, as rules are. A code action in Settings is a group named by the action, and each language's Default, Right to left and Remove name the language, with its tag where two share a name.

## Rules

**Status: built.** See [08-validation.md](08-validation.md) for semantics.

The field's data type and its validate-while-typing flag sit above a list of rules. That flag writes
`FieldSchema.autoValidate`, which is a hint to whoever owns the form's data, since WillowForms never does.
The canvas preview reads it: a field that asked for it shows its error once the user has touched it,
rather than waiting for Validate. It was written by this checkbox and read by nothing at all until
recently, which made it a setting that did nothing. Each rule gets the
parameter its type demands, a message that falls back to the built-in default, and a remove button. A
rule already applied drops out of the add menu, except `custom`, where more than one is meaningful.
Rules written for another data type, such as Minimum on a text answer, sit apart at the foot of the menu under "For other data types": they stay reachable, but an author looking for a text limit meets Maximum length first. Matches field and After field leave out the field's own answer, since a comparison with itself always passes or always fails; a stored one is still shown. With no other field to compare with, or only the list the field repeats in, the menu lists both but neither can be chosen, and each says it needs another field. A data type the panel does not list is shown as "Other", so choosing any listed type is a change.
Rules that would read alike are numbered in document order, such as Custom expression 1 and Custom expression 2, in the rule's name, its Remove and its guard's nested Removes, so no two Removes in the panel share a name. A pasted document can hold two of any kind, and they are numbered the same way. Each rule is a group named by that name, so a screen reader announces which rule its Value, Message or Apply when belongs to.

Three things the panel says out loud, because each is otherwise invisible:

- as soon as a field has rules but no `required`, that it stays valid while empty
- on a `custom` rule, that it passes rather than fails when no evaluator is injected
- under the data type, each choice that type refuses and, when the choices mix types, that no data type
  accepts them all ([03-components.md](03-components.md#selection))

A component that holds no form data says so instead of showing an empty rule list.

A pattern the bounded matcher accepts but the JSON Schema export cannot carry, because it uses syntax only RE2 reads ([10-interchange.md](10-interchange.md#what-it-cannot-carry)), gets a hint under its field naming the loss and the rewrite: `\p{L}` for `\pL`, `[Aa]` for `(?i)a`, `$` for `\z`. It is a hint, not an error: the form validates with the pattern as written. It speaks to syntax only: a guarded pattern, or one on a field that is not text, is left out for that reason and listed in the JSON dialog. Core's `schemaPattern` makes the same decision the export does.

A hand-edited or host document can hold a rule the panel cannot draw: an unknown key, an entry that is not an object, a pattern whose value is not text, or a length, item-count, Minimum or Maximum rule whose value is not a finite number. Core fails answers under each (`applyRule` in `packages/core/src/validation.ts`; [08-validation.md](08-validation.md) covers the unknown key), so the panel shows each as a row with a remove button and a note saying which answers fail, counts it, and writes it back in place when the author edits the other rules. An unknown rule or a non-object entry is named "Unrecognised rule" and fails every answer while it applies, so while one is present the panel does not say the field accepts any value or stays valid while empty. A pattern or numeric rule it cannot read keeps its name and stays out of the add menu; it passes an empty answer like any known rule but `required`. Core does not coerce a numeric value written as text, so `{ key: 'minLength', value: '5' }` fails every answer that is not empty.

Each rule has an **Apply when** editor for always, never, structured conditions, or a host-evaluated
expression. Structured conditions use the same closed editor as component visibility. It reads a guard
as Show when reads `renderWhen`: a static falsy reads as Never, and a static truthy or a translation
key, which the rule always applies under, is named "Always (unrecognised guard)" so choosing Always
clears it.

## Naming a component

**Status: built.** A new component's key comes from its type, so a form fills with `textField2` and `textField3`. Wherever the designer lists components or answers, it shows the component's own words beside the key: its label, text or title, in the form's default language, cut to 60 characters.

- A Show when or Apply when condition, Compare with, and an action's Target field read `Full name — textField`. Where fields share an answer name but show different words, only the name is shown.
- A tree row reads the key, then `Full name · Text field`, on further lines when the pane is too narrow for one. Component to focus reads `Full name — textField · Text field`.

A component is called what the palette calls it, `ComponentDef.label`, in the tree and on the canvas selection frame too. Its type is shown only when the kit doesn't declare it.

The words never become the key. A key changes only when the author edits the Key field, because expressions, action parameters and code actions can hold it and would not follow.

## Additional properties

**Status: built.** Visibility is authored here. Accessibility uses the component's ordinary properties and the [kit contract](02-kit-contract.md#accessibility-from-ordinary-properties).

- **`renderWhen`.** **Built.** A Show when row offering Always, Never, a condition, or an expression. A condition tests a field, a value or a website value, which is what the designer calls a value the host supplies as context.
  `renderWhen` is a `PropValue`, so a document can hold any of its kinds: a static falsy reads as
  Never, and a static truthy or a translation key renders as Always, which is what `isVisible` does with
  them. The select names such a value "Always (unrecognised rule)", apart from Always, so choosing
  Always clears it. Reading anything truthy as a condition left the select saying so while rendering no editor,
  which made a hand-edited document unfixable from the panel. A
  component cannot test its own field: hiding a component when its own value is empty hides the only
  control that could fill it. The field list comes from the document, so a condition cannot name a key
  that does not exist, and a hand-edited one that does is shown rather than silently reassigned.
  A new condition starts as "is on" for a yes or no answer and "is not empty" for any other. Picking
  another answer moves the old answer's starting test to the new answer's, and leaves any other test
  alone. Core counts an
  unticked box as answered, so "is not empty" would be true either way there. The `all of`, `any of` and
  `not` groups sit apart from the tests in the list. A group a host's document holds with no conditions
  is drawn empty, so one can be added.
  See [01-document-model.md](01-document-model.md#conditions).
- **Accessibility properties.** Authors use Label, Help text, validation messages, image alternative text, and the relevant action or region name. Kits handle generated IDs, label associations, descriptions, and required/invalid state. Where a supported variant needs a name that visible text cannot supply, it gets a specific name property. This is not a general attribute bag, and the [remaining cross-kit acceptance checks](02-kit-contract.md#accessibility-from-ordinary-properties) must be completed before claiming full coverage.

## Editing granularity

**Status: built.** Consecutive edits to the same property coalesce into one undo entry. Typing a
thirteen-character label used to spend thirteen of the hundred history slots and push the real edits out
of reach.

A run breaks on a different property, a different component, a structural edit, or an undo. Deliberately
not on a timer: coalescing by wall clock makes the behaviour depend on how fast someone types and the
tests depend on how fast the machine runs them.

A field that commits when it is left, rather than as it is typed into, writes nothing when nothing in it changed, and Escape puts the stored value back. A refused value stays in its box with the reason, except where the box returns to the stored value at once, as Key and Data key do.

### Image sources and decorative backgrounds

Image sources have a URL field and preview, a local file picker that embeds PNG, JPEG, WebP, or GIF up to 2 MiB per image, and Remove image. Invalid sources and failed previews show an actionable error. Embedded data stays inside the document; WillowForms does not upload assets or manage storage. SVG is supported through linked image URLs, never injected markup or embedded SVG. Embedded data must start with the bytes of one of the four formats, whatever type it declares: a browser draws whatever format the bytes are, so a BMP or AVIF file labelled PNG is refused, and a JPEG labelled PNG is accepted (SEC-DOCS-05). Hosts supply accessible asset URLs and an appropriate image CSP.

Layout containers, including the root Screen, expose Background image, Image fit (Cover, Contain, Tile), Image position, and Readability overlay (None, Light, Dark) in a Background image disclosure in Style. These are ordinary version-1 properties and support the normal property binding modes and undo; they apply across devices. Backgrounds are decorative and affect only the container's own element. Meaningful artwork uses an Image component with alternative text. Dedicated image properties permit image fetching through a shared image-source allowlist; raw CSS continues to reject URL functions.
