# Kit contract

**Status: partial.** Both kits and the existing contract suites are built. The ordinary-property accessibility requirements below need a complete cross-kit audit before this contract can claim full coverage. The existing enforcement tables distinguish current checks from that remaining work.

A kit is what makes WillowForms render as Material UI, as plain HTML, or as your own design system. It is
the one seam that cannot be retrofitted, so it is specified before anything that depends on it.

## Two halves, two packages

```
metadata half  ->  Kit          from @willowforms/core      pure data, no React
rendering half ->  RendererKit  from @willowforms/renderer   React components
```

The names are the same everywhere: a prop or variable called `kit` holds the metadata half, and `rendererKit` the rendering half. `Designer` takes both; `FormRenderer` takes only `rendererKit`. A kit package exports both. `@willowforms/kit-mui` exports `muiKit` and `muiRendererKit`;
`@willowforms/kit-html` exports `htmlKit` and `htmlRendererKit`.

The split is the whole design. **The designer imports no kit.** The host passes it both halves: it
builds the palette from `ComponentDef[]` and the properties panel from `PropSchema[]`, and its canvas
draws the form with the `RendererKit`. A lint rule fails CI if anyone imports a `@willowforms/kit-*`
package or one of the named component libraries into it.

Three things follow:

- **Adding a kit is a new package.** No change to core, the renderer, or the designer. That is the
  claim, and the commit adding `@willowforms/kit-html` holds it: nothing under those three packages
  changed. It did change build configuration, the playground that demonstrates switching kits, and one
  bug in `@willowforms/kit-mui` that the new contract test exposed.
- **Core runs in Node.** No React anywhere in `@willowforms/core`, so the same validation runs on a server.
- **The form renderer ships without the designer.** Most consumers embed a form and never embed the designer.

## The language of a kit's names

The designer's interface is in English, or in the language a host's [`wording`](12-api.md#the-designers-own-words) gives it, and shows the names, hints and option labels a kit's definitions give it. The words of the interface never replace a kit's names. A kit that writes those in another language states it as a language tag:

```ts
const kit: Kit = { id: 'acme', label: 'Acme', language: 'fr', components }
```

The palette, the label that follows a drag from it, the structure tree, the Inspector and the canvas's selection label then mark those names with that language, so a screen reader pronounces them correctly. Omit it for a kit in English, as both shipped kits do. It covers the whole kit: one that adds components to another kit writes their names in the same language, or names each kit [from a table](#a-kits-names-from-a-table) first. A name inside one of the designer's own sentences, such as an announcement, is read as part of the sentence, in the interface's language. A component whose type the kit does not declare is shown by that type, which is not a name of the kit and is not marked. `language` has no effect on a form, which declares its own.

### A kit's names from a table

**Status: built.** `test/designer-wording.test.tsx` draws the designer with each shipped kit in a language that does not exist, and finds no English left and no entry of the table unused.

`withKitNames` gives a kit's names in another language without changing the kit's package. It takes any kit, shipped or your own, and answers a new one:

```ts
import { withKitNames } from '@willowforms/core'
import { htmlKit } from '@willowforms/kit-html'

const germanKit = withKitNames(htmlKit, {
  language: 'de',
  names: {
    'component.TextField': 'Textfeld',
    'property.label': 'Beschriftung',
    'hint.helperText': 'Steht unter dem Feld, solange es keinen Fehler gibt.',
    'option.direction.row': 'Zeile',
    'Breadcrumbs.property.label': 'Name der Navigation',
    'TextField.text.label': 'Beschriftung',
  },
})
```

`kitNames(kit)` answers the whole table of a kit as it stands, for a translator to start from: for a shipped kit, the English one. It is read from the definitions, so the two cannot differ.

| Key                     | Names                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `component.<type>`      | A component                                                                                      |
| `property.<name>`       | A property, in every component that has it                                                       |
| `hint.<name>`           | A property's hint                                                                                |
| `option.<name>.<value>` | A choice of a property. A value that is not text is written as JSON, and an empty one as nothing |
| `<type>.` before a key  | The same for one component, as in `Breadcrumbs.property.label`                                   |
| `<type>.text.<name>`    | The text a new component starts with in a property an author can translate, such as Label        |

- A component's own key wins over the shared one, whether or not `kitNames` lists it: `Progress.property.value` tells Progress's Value from a Radio item's.
- `kitNames` lists an own key where a component's text differs from the one most components have, the first of them where two are as common. A property without a hint counts as differing from one that has it.
- A name in braces, as in `Repeater.text.addText`, stands for a value the kit fills in. Keep it as it is, anywhere in the text. A hint that mentions one means it literally.
- A component type spelled `component`, `property`, `hint` or `option` makes keys that read as shared ones, and two choices of a property whose values are spelled alike, such as `1` and `'1'`, share a key. Avoid both in a kit of your own.
- A shared key is not used for a component whose own text differs, because it would say something else. That name stays as it was until its own key is in the table.
- A name that is missing or blank stays as the kit wrote it, and the designer marks it with the language the kit was in. The mark goes with the definition when a host moves it to another kit. A definition written anew has none, and is taken to be in its kit's `language`.
- To combine kits, name each from its own table, then add the components of one to the other: `{ ...germanKit, components: [...germanKit.components, ...own] }`. Naming the combined kit at once can change which text a shared key stands for.
- Starting text has only a component's own key, because components start one property with different words: a Heading's Text with Heading, a Button's with Submit. `withKitNames` puts it in `initialProps`, where a kit's own text for that property is read first. It is written into the form once, when the component is added, and belongs to the author from then on. One that is left out starts as the kit wrote it.
- `defaultProps` stay as they are, because a saved form falls back to them: a component that omits a property draws the kit's default, in the kit's language, and so does one whose property an author resets. Types, property names and the values of choices stay too, and so does the kit's own `label`, which the designer does not show.
- Each call answers a new kit, so call it once for each language, outside the component that draws the designer. The language can change while the designer is open: the form, the selection and the undo history stay.

Compatibility: the keys of the shipped kits are kept, and adding one is not a breaking change. The English is not promised. A key is made from identifiers, so a name whose meaning changes keeps its key, and the changelog says so. `test/kit-names.json` lists every key with its English.

## The one obligation

**Every renderer spreads `nodeProps` onto its outermost DOM element.**

```tsx
function TextFieldNode({ nodeProps, props, value, error, onChange }: NodeRendererProps): ReactNode {
  return (
    <input {...nodeProps} value={jsonToString(value)} onChange={(e) => onChange(e.target.value)} />
  )
}
```

That puts `data-fs-key`, `data-fs-type` and `data-fs-scope` in the output, which is the only thing tying
a rendered element back to a document node. The designer's canvas selection, hover, and drop targeting
are all built on `closest('[data-fs-key]')`; a kit that drops `nodeProps` still draws its components, but
they cannot be selected, moved, or dropped near, and the document's per-component CSS no longer reaches them.

`data-fs-scope` keeps the rendered forms on a page apart, and it is per render rather than per document
because the same document rendered twice has the same problem. It is not an identity: two forms in
separate React roots whose stylesheets are the same text can share one. A key is unique inside a document
and nowhere else, so two forms on one page both have a `root` and usually an `email`. Per-component CSS
is selected by key, so a kit that drops it lets the first form's styling reach into the second. How the
renderer keeps the scope apart across separate React roots is in
[06-inspector.md](06-inspector.md#it-applies-to-the-components-own-element-only).

A form with authored `css` draws nothing outside its own box, so a renderer whose list, menu or dialog must
reach past the form puts it in the browser's top layer or in a portal outside the form, as Material UI does.

The root's `nodeProps` also carry `lang` and `dir` for the language the form is shown in (see
[07-bindings.md](07-bindings.md#the-active-language)), so the same spread is what lays a right-to-left form
out right to left. No kit sets either itself.

The attributes ship at runtime too, not only in the designer, which gives anyone writing an end-to-end
test against a live form a stable selector for free.

**Rejected alternative:** having the renderer wrap every node in a `display: contents` span it controls,
which needs no cooperation from the kit. Such a span generates no box, so the overlay would have to infer
geometry from a `Range` over its contents instead of reading a real `getBoundingClientRect`. One line per
renderer buys exact frames.

## What a renderer receives

```ts
interface NodeRendererProps {
  density?: FormDensity | undefined // inherited comfortable or compact; undefined keeps host defaults
  node: ComponentNode
  props: Record<string, JsonValue> // bindings already resolved to plain JSON
  nodeProps: NodeAttributes // spread these
  value: JsonValue | undefined // data-bound components
  error: string | undefined
  required?: boolean // evaluated against the current answers, host context, and row
  itemLimits?: { min: number; max: number } // applicable repeater bounds; Infinity means no maximum
  onChange: (value: JsonValue) => void
  events?: NodeEventHandlers // by event; call one when it happens, but not onMount or onUnmount, which the renderer calls
  navigation?: NodeNavigation // on the current step, when the host supplies navigation
  children?: ReactNode
}
```

`props` arrives resolved. A renderer never sees a `PropValue`, never resolves a translation, and never
evaluates an expression — that happens once, in the renderer, for every kit. A renderer that reached for
`node.props` directly would be reimplementing that badly. That includes the labels inside a list: an
entry carrying `labelKey` arrives with its `label` already in the form's language (see
[Labels inside a list](07-bindings.md#labels-inside-a-list)), so a kit must not use `labelKey` for
anything else.

`required` is supplied by `FormRenderer` using the same guard evaluation as validation, including conditional rules in repeated rows. Kits apply it to the actual control or radiogroup. It is optional for compatibility with hosts that invoke kit components directly; without it, kits can only establish unconditional required rules from the node.

A component is drawn again only when something in this list changes, so a keystroke in one field of a long form does not redraw the others. `props` and `itemLimits` are compared by content and the rest by identity. `onChange` and the handlers in `events` stay the same functions from one render to the next, and always act on the latest answers. `navigation` stays the same object until the position or a neighbouring step changes. A component that reads anything else while it draws, such as the page or a variable of its own, has to subscribe to it, as React asks of any component.

## Rules every kit must satisfy

Every kit must pair compatible metadata and renderers, render the components it offers, preserve node identity and container structure, report answers correctly, and satisfy the accessibility requirements below. The kit implements the components and properties it declares; it need not reproduce this repository's full catalogue.

Icons are optional for third-party kits. A renderer used internally or by existing documents need not appear as a palette entry. If its nodes are editable, the host supplies compatible metadata for that authoring surface. Neither allowance weakens the node identity, data, validation-display, or accessibility obligations.

### Reference-kit verification

The two tables below record the checks in `test/kit-contract.test.tsx` for this repository's HTML and MUI kits. They include reference-kit choices, such as full catalogue correspondence and palette icons, as well as universal integration obligations. A third-party kit should adapt the applicable fixtures to its declared vocabulary; this suite is not a published generic kit-certification runner.

The Binds column says which is which. **Every kit** marks an obligation on any kit that has the component or property the rule names. **These two** marks what only the shipped kits answer to: a choice of presentation or catalogue, or a check that this suite drives what it claims to.

There are two tables. This one is the obligations checked inside the per-kit block; the one after it is
the rules that are driven per kit from outside that block, which for a long time were written down
nowhere -- so a third-party kit author budgeted against this table, added their kit as instructed, and
met a suite naming rules that did not exist on paper. Both counts are checked against the suite by
`test/docs.test.ts`.

| Rule                                                             | Why                                                                          | Binds     |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------- |
| Both halves declare the same `id`                                | A mismatched pairing is otherwise impossible to spot                         | Every kit |
| Every palette entry has a renderer                               | A component that cannot render should not be offered                         | Every kit |
| Every reference-kit renderer has matching metadata               | Keeps this repository's authoring and rendering catalogues aligned           | These two |
| At least one component is a container                            | Nothing can be composed otherwise                                            | Every kit |
| Component types are unique                                       | The type is the lookup key                                                   | Every kit |
| Every data-bound component declares a `dataType`                 | The Rules tab has nothing to validate against otherwise                      | Every kit |
| Every prop schema has a name and a label                         | An unlabelled row in the panel is unusable                                   | Every kit |
| Every `select` editor supplies options                           | An empty picker is a dead end                                                | Every kit |
| Every renderer puts `data-fs-key` in the DOM                     | The designer cannot select it otherwise                                      | Every kit |
| Every renderer puts `data-fs-scope` in the DOM                   | Two forms on one page otherwise share a key namespace, and each other's CSS  | Every kit |
| Containers render children inside themselves                     | Rendering them outside breaks drop targeting                                 | Every kit |
| Data-bound components survive an absent value                    | A freshly dropped field has no data yet                                      | Every kit |
| Every data-bound component displays its error                    | A failed submit that says nothing is the worst outcome                       | Every kit |
| The message carries `role="alert"` when it errors                | A silent failure is announced to nobody                                      | Every kit |
| Every control describes itself by an element that already exists | A description added with the error is announced late or not at all           | Every kit |
| Exactly one component is the root, and it is not in the palette  | The root exists already; a second one nests a screen in a screen             | Every kit |
| Every reference-kit palette entry declares an icon               | Keeps the shipped palette presentation consistent                            | These two |
| A RadioItem child can be selected in its group                   | A child that looks like an option and answers nothing is worse than no child | Every kit |
| The palette index has no colliding types                         | The type is how a node finds its renderer                                    | Every kit |
| A length-valued prop is CSS pixels                               | A number that means two things is a document that renders two ways           | Every kit |
| Two different lengths render differently                         | A kit hard-coding the tested value would satisfy the rule above              | Every kit |
| Every length-valued prop the kit declares is driven              | The rows were hand-written, so a prop escaped by not being listed            | These two |
| There are lengths to drive at all                                | A derived list that came back empty would report a clean sweep of nothing    | These two |
| A radio group carries `role="radiogroup"`                        | A `<fieldset>` maps to `group`, which has no invalid or required state       | Every kit |
| A required control is marked where a screen reader reads it      | A marking inside `aria-hidden` reaches nobody                                | Every kit |
| A progress value that is not a number is not reported            | `NaN` is a number, and `aria-valuenow="NaN"` is worse than none              | Every kit |
| A progress value that is one still is                            | A bar that reported nothing would satisfy the rule above                     | Every kit |

### And the rules driven per kit from outside that block

The same reference-kit suite drives these fixtures outside the per-kit block, some through tables of cases built from the kits and some in further blocks that run every case against each kit (editable repeaters, step navigation and action events). Component-specific cases apply when a kit implements the named component or equivalent behavior.

| Rule                                                                          | Why                                                                                       | Binds     |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------- |
| A failing control is marked invalid                                           | A control that looks wrong and does not say so is announced as fine                       | Every kit |
| A required control is marked required                                         | WCAG 3.3.2, and the first anybody heard of it was a rejected submit                       | Every kit |
| An unrequired control is left unmarked                                        | Marking everything required would satisfy the rule above                                  | Every kit |
| A required question carries a visible mark, and an optional one does not      | A sighted person learned which answers were needed from a rejected submit                 | Every kit |
| A control leaves the native `required` attribute off                          | The browser would block a submit with its own message, beside the form's                  | Every kit |
| A data-bound control hands back what the person entered                       | A kit that drew every control and dropped every keystroke passed everything else          | Every kit |
| Every data-bound control has a driver in the rule above                       | A control with no driver is one that rule skips in silence                                | These two |
| A `Text` variant adds no classes of its own                                   | A document's string interpolated into a class name is a document styling the app          | Every kit |
| Two declared variants still render differently                                | Narrowing to nothing would satisfy the rule above                                         | Every kit |
| An unrecognised `Alert` severity still carries a role                         | A typo in a severity drew the banner and announced nothing                                | Every kit |
| An `Alert` that really is an error still announces itself                     | A kit that announced nothing would satisfy the rule above                                 | Every kit |
| Each `Alert` severity draws its own glyph, the reference kits' signal         | Stripe colour alone told a warning from a notice; visible text would do too               | These two |
| An `Alert` names its severity in the text a screen reader reads               | Its icon is decorative and its role names only an error, so a warning read like a notice  | Every kit |
| An `Alert` names its severity in the words the document sets                  | A fixed English word on a translated form is one no translator can change                 | Every kit |
| A `Link` and a crumb link to every address a document may use                 | Refusing every address would satisfy the rule below                                       | Every kit |
| A `Link` or a crumb with any other address is drawn as text                   | `javascript:` in a document is a document that runs code                                  | Every kit |
| An `Image` src carries no arbitrary scheme                                    | `javascript:` in a document is a document that runs code                                  | Every kit |
| An image with an ordinary address still renders                               | Refusing every address would satisfy the rule above                                       | Every kit |
| An `Image` with no alt text is still hidden from assistive technology         | Announcing it as an unlabelled image reads out nothing a person can use                   | Every kit |
| `Image` declares Decorative, off, and alt text that it waives                 | Without the switch a forgotten description and a deliberate one are the same empty string | Every kit |
| A Button or Link cleared to empty text still draws a built-in name            | A control with no text has no name                                                        | Every kit |
| A component whose options a document got wrong still renders                  | An option list is a document's list, and a document is data                               | Every kit |
| Every icon the kit declares draws a glyph                                     | A palette entry with a blank square reads as a broken build                               | Every kit |
| A heading whose document names no rank renders at the same rank in both kits  | The rank is the outline a screen reader navigates by, not a size                          | These two |
| A control holding a value that is not a string still shows it                 | `String(value)` answered `''` for a number, so a stored answer rendered as blank          | Every kit |
| A select still shows an option it can read                                    | Dropping every entry would satisfy the rule above                                         | Every kit |
| A select holding a number shows the option the data names                     | `str` answers `''` for a number, so a stored answer rendered as nothing                   | Every kit |
| A select shows nothing when the data names no option                          | Showing the first option would satisfy the rule above                                     | Every kit |
| A number field keeps every digit of a decimal typed one key at a time         | A value handed back as text rewrote the box, so `1.05` became `15`                        | Every kit |
| An option holding `null` or blank text shows as chosen only once chosen       | It rendered as `''`, an unanswered control's value, so it looked answered                 | Every kit |
| Two options of different types spelled alike submit and show their own values | Choosing `"1"` beside `1` submitted the number                                            | Every kit |
| A choice whose value is an object or array submits and shows that choice      | Every such option rendered as `''`, so each submitted the first one's value               | Every kit |
| A select's placeholder submits nothing beside object or array options         | It resolved to the first object option, so a required select passed unanswered            | Every kit |
| A `RadioItem` spelled like an option's position is the only one checked       | The option at that position answered alike, so picking one checked both                   | Every kit |
| A `RadioItem` spelled like an object option's position submits its own value  | It submitted the object option at that position                                           | Every kit |
| A `RadioItem` spelled like an option's declared value submits that value      | Reserving every item spelling would turn the item's answer into text                      | Every kit |
| A text answer saved beside an option holding the number it spells is shown    | An item's spelling took a position nothing renders, so the group looked unanswered        | Every kit |
| A field puts the seam on one element, not on a wrapper around it              | Two DOM shapes in one kit is two shapes for anything keyed off `data-fs-key`              | Every kit |
| `Breadcrumbs` declares the landmark name its renderer reads                   | A property no kit declares has no editor and no translation                               | Every kit |
| A breadcrumb landmark is named from the document                              | The English word on a component whose every other string is translatable                  | Every kit |
| A breadcrumb landmark still falls back when the document says nothing         | Reading the property must not cost the default                                            | Every kit |
| A `RadioItem` outside a `RadioGroup` is disabled                              | Alone it has no question to answer, and a checked one submits nothing                     | Every kit |
| A `RadioItem` inside a `RadioGroup` stays enabled                             | Disabling every item would satisfy the rule above                                         | Every kit |
| A `RadioItem` inside a disabled `RadioGroup` is disabled                      | An item that sets its own state can drop the one its group passes down                    | Every kit |
| Its own Disabled switch, off, does not enable an item in a disabled group     | Turning the switch on and off again left one live choice in a disabled question           | Every kit |
| A `RadioGroup` option valued empty text is unchosen before an answer          | An unanswered group reads as empty text, so that option looked chosen and was stuck       | Every kit |
| A `Repeater` adds and removes rows without crossing its authored bounds       | A row past `maxItems` is an answer validation refuses after the person typed it           | Every kit |
| Removing a `Repeater` row leaves focus on or in the list                      | The pressed button leaves with its row, and the browser drops focus to the page           | Every kit |
| A `Repeater` takes focus itself while it has too many rows for Add            | Focusing a disabled Add button does nothing, and focus drops to the page                  | Every kit |
| Step navigation draws the position, Back and Next the renderer passes         | A kit that worked out its own position would count the branches the renderer skipped      | Every kit |
| A `Button` click dispatches its actions once, as one batch                    | The host acts on the batch; a second dispatch runs every effect twice                     | Every kit |
| A field event fires once, beside the ordinary data change                     | An event in place of the change loses the answer; one fired twice runs its effects twice  | Every kit |
| Every data-bound control raises one `onChange` for one answer                 | An author's action on that control silently does nothing, or runs twice                   | Every kit |
| A new answer from the host raises nothing                                     | An action that sets a value would raise the event that runs it again                      | Every kit |
| A `Button` or `Link` raises `onClick` for a click and for Enter               | A `Link` that only navigates drops the action the author put on it                        | Every kit |
| An event in a `Repeater` row names that row in its address                    | An action that writes back would change another person's row                              | Every kit |
| A control that declares `onFocus` or `onBlur` raises it                       | A declared event that never fires is an author's action that silently does nothing        | Every kit |
| A `Button` click reaches the host's action evaluator                          | A click that stops short leaves a code action the author wrote doing nothing              | Every kit |
| A `Repeater` draws its label once, above its rows, and names its group by it  | Without it a respondent sees an Add button and no word of what the list is for            | Every kit |
| A required `Repeater` is marked beside its label, outside the group's name    | The person is told the list is needed only once validation refuses the form               | Every kit |
| A `Repeater` with no label still names its group                              | An unnamed group is announced as nothing but a group                                      | Every kit |
| Each `Repeater` row is a group named by its position                          | The same question in two rows reads the same, so nobody can tell which row they are in    | Every kit |
| A `Step` with navigation is a group named by its position                     | The renderer moves focus to it, and the name is what a screen reader then says            | Every kit |

Two of those found real bugs the day they first ran. The error-display rule caught an MUI checkbox that
had never destructured `error`, so a required checkbox failed a submit while displaying nothing. The two
accessibility rules caught `@willowforms/kit-mui` failing both: no renderer in it set `role="alert"`, and
its checkbox built the message element only once there was an error. Those two obligations had been
written down here, as things a kit must do, for as long as this file has existed. Nothing ran them.

### What a length means

**A length-valued prop is a number of CSS pixels.** `gap`, `padding`, `radius`, `maxWidth` and `width`
all mean the same thing in every kit: `gap: 16` is sixteen pixels, wherever the document is rendered.

This had never been decided, and the contract's one obligation is that a document authored against one
kit renders against the other. `@willowforms/kit-html` read `gap` as pixels; `@willowforms/kit-mui` passed it
to MUI's `gap` prop, which is a multiple of `theme.spacing` and defaults to 8 -- so an authored `gap: 2`
was 16px in one kit and 2px in the other. `kit-mui`'s own `Grid` used pixels, so that kit disagreed with
itself as well. Neither kit was wrong, because nothing had said.

A kit built on a design system with its own spacing scale converts at its edge, the way `kit-mui` does
now. That is the kit's job precisely because the scale is the kit's, and the document belongs to nobody.

**What changed:** `@willowforms/kit-mui` reflows. A document that authored `gap: 2` against it rendered
16px and now renders 2px. An authored value moves onto the meaning `kit-html`, `Grid`, `padding`,
`radius`, `maxWidth` and `width` already had.

The defaults moved with it, and this paragraph used to claim they had not. It said "a form that never
set a gap looks identical", which was true of `renderers.tsx` -- its fallback is 16px -- and false of
the kit, because `definitions.ts` writes `defaultProps` into every node the designer creates. Those
still said `gap: 2`, so a new `Screen`, `Stack`, `Step` or `Repeater` carried an authored 2 and rendered
at 2px: eight times tighter than the same document on `kit-html`, which is the one thing this contract
exists to prevent. `Grid` in the same file already said 16, so the kit disagreed with itself as well.
All five now say 16, and `test/kit-contract.test.tsx` compares a shared prop's default across the two
kits rather than trusting either.

## Accessibility is the kit's job

### Accessibility from ordinary properties

**Status: partial.** Labels, help text, required and invalid state, and image alternative text already have authoring or rendering support. The complete acceptance checks below remain to be audited in both kits; existing tests are evidence for individual behaviors, not a claim that every combination is covered.

Form authors configure meaningful content and behavior. Kits generate the corresponding semantic markup and accessibility attributes on the actual input, group, button, image, or landmark. A generic `id`, `data-*`, or `aria-*` attribute editor is outside the product scope.

| Author intent                           | Required kit behavior                                                                                                                             | Acceptance check                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Label a field or group                  | Use the authored label as its accessible name; a placeholder is not a substitute                                                                  | Verify the control or group has the intended name and that label associations address the correct instance       |
| Explain a question                      | Expose Help text as a first-class property where the question needs instructions and connect it to the control's accessible description           | Verify the displayed help text is programmatically associated with the actual control                            |
| Require an answer and explain a failure | Derive required state from the applicable validation rules and mark it visibly; expose invalid state and associate and announce the current error | Verify conditional required state, error appearance, and recovery on the actual control                          |
| Describe an image                       | Expose alternative text as an ordinary property; a separate Decorative switch identifies a decorative image                                       | Verify informative text is preserved and decorative images add no redundant announcement                         |
| Name an action or navigation region     | Use authored button/link text or the region's label; if a supported variant has no visible name, provide a specific, localizable name property    | Verify the intended accessible name without requiring author-supplied ARIA or introducing new component variants |

Run these checks for both kits, translated content, repeated rows, and multiple rendered forms where applicable. Generated IDs and references must remain local to the intended instance. Forms in React roots that do not share one id counter rely on the host giving each root its own `identifierPrefix`, as [12-api.md](12-api.md#rendering-a-form) asks: no kit can tell such roots apart on its own. Verify native keyboard operation and visible focus in a browser; use real screen-reader checks to assess reading order and error announcements. Record gaps in [accessibility.md](../accessibility.md) and fix concrete failures before claiming the contract complete.

### Existing markup obligations

The renderer knows nothing about the markup a kit produces, so it cannot supply labels or error wiring.
A kit must:

| Obligation                                                                    | Attribute          | Enforced |
| ----------------------------------------------------------------------------- | ------------------ | -------- |
| Associate each authored label with its control or group as an accessible name | —                  | no       |
| Set `aria-invalid` on a control whose `error` is set                          | `aria-invalid`     | yes      |
| Mark a control the document requires, so it says so before a submit fails     | `aria-required`    | yes      |
| Point the description at a message element **that always exists**             | `aria-describedby` | yes      |
| Put `role="alert"` on that message when it holds an error                     | `role="alert"`     | yes      |
| Leave a visible focus indicator on everything interactive                     | —                  | no       |

The description has to point at an element that is always in the DOM, so an error appearing later is
picked up rather than referring to a node that was not there when the description was read.

`@willowforms/kit-html` is the reference implementation of all six and is deliberately dependency-free, so
it can be read and copied without also reading a component library.

**The Enforced column is checked.** `test/docs.test.ts` reads this table and asserts that every attribute
marked `yes` is asserted in `test/kit-contract.test.tsx`, and that every one marked `no` is not -- so the
column cannot drift in either direction. It said four bullets and enforcement of two, and both halves
were wrong: `aria-invalid` is checked against every kit and this said it was not, and `aria-required` is
checked and was not listed at all. Understating what is enforced is the dangerous direction, because a
kit author budgets against this table and meets a red build.

The two rows with no attribute are still obligations, but this suite does not fail a kit that misses
them: a label pointing at its control and a focus indicator surviving both need a browser. For the two
shipped kits, `e2e/runtime-accessibility.spec.ts` loads the playground's `?example=catalogue` (each component type but the root) in both themes, finds a
few controls by their accessible names and runs axe over the form, which fails a control with no
accessible name but cannot tell whether that name is the authored label. The same spec tabs through each
catalogue and fails a control whose focus turns too little of the screen round it to 3:1 against the unfocused
form, so a shipped kit control whose focus indicator is missing or faint fails. A third-party kit's indicators
are not checked.

## Writing your own kit

Copy `packages/kit-html`. It is semantic elements and a stylesheet, about 2,000 lines across renderers,
definitions and CSS, with no dependencies beyond React.

1. Export a `Kit` from `@willowforms/core` and a `RendererKit` from `@willowforms/renderer`, sharing an `id`.
2. Spread `nodeProps` in every renderer.
3. Give the root component the type `Screen`. `createDocument` and `emptyRoot` always make a `Screen` node, so a kit whose root has another name draws every new form as its `fallback` or, without one, as a "No renderer" notice above the form's fields.
4. Pass every address a document supplies through `safeHref` before it reaches an `href`, and every image address through `safeImageSource` before it reaches a `src`. Both are exported by `@willowforms/core` and return `undefined` for an address they refuse. The renderer hands a kit its props unfiltered, and a form author is not always the person deploying the form, so a kit that skips this can let a document run a `javascript:` address in the host's page. See the [threat model](../THREAT_MODEL.md).
5. Verify the universal integration and accessibility obligations using fixtures for your kit's components. Reuse the relevant cases from `test/kit-contract.test.tsx`; the ones the Binds column marks **These two** are specific to the shipped kits.

`@willowforms/renderer` exports the prop readers both shipped kits use: `str` (display text with a fallback), `num` (a finite number with a fallback), `bool` (only `true` is on), `numberInputValue` (the `value` for a number input: a finite number as a number, anything else as text), `inputType` (the `type` for a number or date input: `text` for an answer the browser would blank), `numberAnswer` (the answer in a number field's text), `requiredProps` (`aria-required` for a required field), `autofillProps` (a field's `autocomplete` property as the control's attribute, and nothing for a purpose no standard kit offers), `changed` (report a value to `onChange`, then to the node's `onChange` event), `fillText` (core's: replace `{name}` placeholders in a document's text, leaving unknown ones as written) `headingLevel` (a Heading's `level` as `h1` to `h6`, and `h2` for anything else) and `useRowFocus` (keeps focus in a list when a row is removed). Using them gives a third kit the same answer for a malformed prop as the shipped ones.

`@willowforms/core` exports the rest of what both shipped kits share:

| Helper                                            | What a kit uses it for                                                                                                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `optionEntry(option, index, options)`             | One entry of an `options` list as `{ label, value }` text for a control. An option that declares no usable value, or repeats an earlier one, gets its position as its value, so every entry can be chosen.          |
| `optionValue(options, submitted)`                 | The answer for the value a control reported, with its declared type: an option of the number `1` answers `1`, not `'1'`. Give it the same list `optionEntry` read. Text that matches no option comes back as it is. |
| `selectedOption(options, answer)`                 | The other way: which rendered value shows a stored answer. `''` when none does.                                                                                                                                     |
| `optionsWithItems(node, options)`                 | A group's options with its Radio items' values added, for a group that draws both.                                                                                                                                  |
| `isRequired(node, data?, options?)`               | Whether a component is required. A renderer is handed `required` already; use this only where a kit component is drawn without `FormRenderer`. Without `data`, only unconditional rules count.                      |
| `backgroundImageProps`, `backgroundImageDefaults` | The Style properties of a container that takes a background image, for its `PropSchema[]`, and their `defaultProps`.                                                                                                |
| `backgroundImageStyle(props)`                     | Those properties as a React inline style, or `{}` for an address `safeImageSource` refuses. Never write its text into a stylesheet.                                                                                 |

Palette icons and property editors are fixed lists: `ComponentDef.icon` takes an `IconName` and `PropSchema.editor` a `PropEditor`, both from `@willowforms/core`. A kit cannot add its own to either. A component without an `icon` shows its label alone in the palette.

Matching another kit's component `type` strings is optional. This repository does it so a document
authored against one kit renders against the other, and the playground can switch between them at
runtime on the same document. Nothing in the contract requires it; a kit with entirely its own component
vocabulary is legitimate, it just will not be a drop-in replacement. The root's `Screen` is the one exception.

## What a kit does not do

- **Persistence.** The host owns it. See [10-interchange.md](10-interchange.md).
- **Expression evaluation.** The host injects an evaluator and owns the sandbox. See
  [09-actions.md](09-actions.md).
- **Validation.** Core owns the rules so the same ones run on a server. A kit displays the result.

## Community component packages

The existing kit interface supports community extensions as ordinary application dependencies. A package can export one or more `ComponentDef` entries and matching `NodeRenderer` components. The host combines the metadata with `Kit.components` and the React components with `RendererKit.renderers`, using unique component type names and matching kit IDs. A type declared twice takes its later declaration in the palette, the Inspector and the form, so a host replaces a standard component by adding its own after it. The same component set must be available in the designer and wherever those forms are rendered.

Service-dependent components receive their integration through a host wrapper or React context. Their compiled React code is part of the application's trusted code, separate from author-controlled expressions. The host installs and configures the package; a form document contains component types and JSON properties, never instructions to download or execute a package.

The package owns its component's user interface, ordinary properties, accessible markup, and compatible value contract. The host owns service credentials, permissions, persistence, and deployment. Extensions use the existing JSON-compatible answer types and built-in validation where applicable; application-specific checks remain the host's responsibility.

This supports an open-source component ecosystem without a new plugin API, runtime package installer, marketplace, discovery service, or plugin sandbox. Authors see only the components their application provides. A form imported into a host without a required component uses the existing missing-component fallback; it does not install that component automatically.
