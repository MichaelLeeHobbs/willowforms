# Changelog

Every published version of the `@willowforms/*` packages is listed here. The five packages are versioned together. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/) with the pre-1.0 rules in [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md).

## [0.1.0-beta.0]

The first version, not yet published. It is a beta: public contracts may still change before `1.0.0`, and each change is listed here. Install it with the `beta` dist-tag, for example `npm install @willowforms/designer@beta`.

### Packages

- `@willowforms/core`: document model, kit contract, immutable tree operations, validation and JSON Schema export. No UI dependency; runs in Node 24 and later.
- `@willowforms/renderer`: form renderer for a form document, without the designer.
- `@willowforms/designer`: the visual designer. It depends on no component library; its chrome is plain CSS driven by custom properties.
- `@willowforms/kit-mui`: Material UI kit, the reference implementation of the kit contract.
- `@willowforms/kit-html`: dependency-free HTML kit with its own stylesheet.

### Added

- Visual authoring: drag from the palette onto the canvas, move and reparent components on the canvas, in the structure tree, or from one to the other, and undo or redo the last 100 changes. Renaming a component's key, or changing its answer name, updates the structured references to its answer. The tree can be operated entirely from the keyboard, including moving components.
- Property panels built from kit metadata. A property can be a fixed value, a computed expression, a translation key or a conditional binding. Appearance controls come before raw CSS, and a Reset button returns a set property to the kit's default.
- Under 960 pixels of its own width, the designer gives Preview one row of controls: Back to editing, the step switcher and More, which opens a drawer with the toolbar and the rest. On a phone the form gets the height the toolbar took.
- Removing a rule, an action, a condition, a choice, a language or a code action in the designer moves focus to the next one, and Reset, Remove image and Clear value move it to the field they emptied. Undo, Redo and the buttons that add and move an action keep focus when they have nothing left to do.
- Validation with fourteen rule types, edited in a Rules tab. The same `validateForm` runs in the browser and in Node, so a server enforces the form's own rules. Only the `required` rule fails on an empty value.
- Repeaters, multi-page forms with controlled step navigation, and conditional visibility. Preview's Validate button goes to the first page with an error.
- `prepareDocument` in core is a server's whole gate in one call: it loads a document, refuses one the server cannot check in full, and validates a submission across every step.
- `focusFirstError` in the renderer moves focus to the first question with an error after a failed check, whatever kit draws it.
- Autofill on Text fields, Text areas, Date pickers and Selects: an author picks which of the respondent's own details a question asks for, and both kits state it as `autocomplete`. The Material UI kit's Select states it on a hidden input, not on the control a person focuses. A kit of your own can offer the same lists from `AUTOFILL_PURPOSES` and draw them with `autofillProps`.
- The Material UI kit draws a resting field's outline, an off Switch's track and a warning Alert's icon at 3:1 or more with Material UI's default themes. A host theme's own colours for them win.
- The designer's own interface can be shown in another language: `Designer` takes `wording`, a language tag and a table of words, and `ENGLISH_WORDS` is the table to translate. A word left out shows in English, and is marked as English except in the accessible name of an element with other content.
- A kit's names can be shown in another language too: `withKitNames` in core takes any kit, a language tag and a table of names, and `kitNames` reads the table to translate from the kit. A name left out stays in English, and is marked as English. The table also holds the text a new component starts with, such as Label. Forms already saved draw as before.
- Localization: languages, a default language, writing direction per language, and translations edited beside the property they belong to.
- Actions: buttons raise events for the host through `FormRenderer.onEffects`. Built-in actions need no code evaluator; core ships none, and a host that wants author-written code supplies and sandboxes its own.
- JSON interchange: edit the document as JSON with parse and structural errors reported, import a file of up to 10 MiB, copy or download it, and export a lossy JSON Schema of the submitted data. `loadDocument` is the one boundary for stored or network documents.
- `rawEditing={false}` on `Designer` turns off editing raw CSS, expressions and JSON for hosts whose authors do not write code. What a document already holds is kept, and its expressions, JSON and code are shown read-only. It is on by default and is not a permission control: import still accepts such values.
- Theming: light and dark designer palettes, documented tokens for the designer and the HTML kit, and type and spacing scales. Host token overrides survive a theme change.
- Custom and community components through the kit interface. Attachments belong to such host-supplied components; the standard kits contain no file input.

### Changed before this first publication

These affect anyone who built from the repository before this release.

- The packages moved from their working scope to `@willowforms/*`. Browser storage keys, demo environment variables and test identifiers use `willowforms`. Development drafts and preferences are not migrated.
- `FormRenderer`'s `kit` prop is now `rendererKit`, as on `Designer`.
- `@willowforms/core` exports only what hosts, servers and kits use, and `@willowforms/renderer` no longer exports `RenderNode` and `resolveProp`. [What is public](docs/spec/12-api.md#what-is-public) lists every name; what the packages share among themselves is in `@willowforms/core/internal`, without a compatibility promise.
- Every optional prop of `FormRenderer` and `Designer` accepts `undefined`, so a host compiled with `exactOptionalPropertyTypes` can pass its own optional state. Both now return an element, so they compile in JSX on TypeScript before 5.1 and `@types/react` before 18.2.8.
- The built-in `FileUpload` component was removed. Saved `FileUpload` nodes still load and show the missing-component fallback until the host registers a renderer under that type. [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md#pre-beta-corrections) describes the replacement.
- Both kits apply their declared `defaultProps` to omitted properties, so saved forms that omit a property may now show the kit's starter text or default presentation. Headings default to H2.
- The designer no longer passes its own `color-scheme` to the form on the canvas and in Preview. Both kits set it on their Screen instead, so a date picker's icon or a select's list follows the form's theme.
- JSON Schema export no longer adds `contentEncoding: base64` to `file` fields.
- `loadDocument` and `validateDocument` report a rule, condition operator, event, action, setting or other name this version does not define, or a later document `version`, under the new `unsupported` code instead of `malformed`, so a host can tell a document from a newer WillowForms from a broken one.
- Clicking a component in the palette adds it directly after the selected component, where it went to the end of that component's container. With a container or nothing selected it still goes to the end, but ahead of a last part that only submits the form.
- The Rules tab lets an author add a Matches field or After field rule only when there is another field to compare with. On a form's only field it added a rule that named no field, which refused every answer but an empty one.
- A size or color typed in the Style tab over styling with an unclosed quote or bracket stays in its box with the reason it was refused. The size vanished, and the color looked saved.
- Clicking a checkbox, switch or radio button on the editing canvas no longer ticks it.
- The structure tree and the pickers for conditions, rules and actions show a component's label beside its key. The tree and the canvas selection frame name a component as the palette does, `Text field` where they said `TextField`, and the Data type list reads Text, Number, Yes / No, Date, List, Group and File.
- `ComponentDef` has an optional `multiline`, for a component whose answer can hold line breaks. It is `true`, or the name of the boolean property that turns it on. Set field value offered a box of several lines only for a type named `TextArea`, so not for a Text field with Multiline on.
- The designer calls a value the website supplies as context a website value. The Update context action is Set website value, its Context path is Website value name, and a condition's Context source is Website value. Preview's note on an action it does not apply uses the same names, where it said `setContext`. Documents are unchanged.
- Nothing in the designer needs a drag. Buttons below the structure tree and on the canvas toolbar move the selected component, and Narrower and Wider buttons change a side pane's width. The divider beside each pane draws a grip, where it was two faint lines. A side pane is as wide as its token says on a page without a `box-sizing` reset, where it was 25px wider.
- The designer marks its own text with the language it is in, and the form's own words in the toolbar, the tree and the fields they are written in as the form's language. On a page in another language a screen reader read the interface with that language's pronunciation.
- `Kit` has an optional `language`, the language tag of the names and hints its definitions give the designer, for a kit that is not in English. Under an interface in another language, the canvas selection frame marks a name of a kit that states none as English, as the palette and tree do.
- Preview names each code action it did not run. A button with only a code action did nothing there and said nothing.
- Preview opens on the form's first step each time, or on the one picked in the step switcher while editing. It reopened on the step it last showed.
- In a designer laid out right to left, the left arrow key goes to the next tab and the right arrow to the previous one.
- A kit that declares a component type twice is described by the later declaration in the palette and Inspector, in the first one's place, as the form already drew it.
- A form nests at most 16 components deep, down from 500. Both kits, the designer and React's server rendering draw 16 whole. `loadDocument` and `validateForm` refuse a deeper one, and `insertNode`, `moveNode` and `duplicateNode` refuse to make one. The designer says why when it refuses an add or a move for this.
- A condition that compares two values still matching 200 levels deep hides its component whichever operator it uses, where `ne` and `notIn` showed it.
- A component whose type is an `Object.prototype` member name, such as `toString`, gets the missing-component notice instead of failing to render.
- `loadDocument` refuses a language with an empty `code` or a `dialect` that is not text, which the designer never listed. It gives a code action saved without `params` an empty object, so the action runs, and it loads an in-memory document that holds one object in two places, as an edited document does.
- `loadDocument` and code-action effects refuse a `Map`, `Date`, typed array or other object that is not a plain one, because its data would be lost as JSON.
- `decodeAddress` and `applyChange` refuse an address that starts with a dot, such as `.email`.
- A form rendered on a server under React 18 is styled before the page hydrates, where every rule used to be lost to escaping.
- A container whose type the kit does not have draws the questions inside it below the missing-component notice, instead of dropping them.
- A code action raised by a field's `onChange` gets the answers with that change in them, not the ones from before it.
- The designer's shortcuts work when the host shows it inside its own open `<dialog>`.
- JSON Schema export writes a question that may be left empty as `anyOf` its empty answers (`null`, blank text, an empty list or object; `null` alone for a repeater) and its typed property, with the title beside them, so a server validating against it accepts a field the respondent cleared. Such a property no longer has a top-level `type`.
- JSON Schema export writes an `email` rule as the form's own check, a `pattern`, instead of `format: email`, and no longer writes `format: uri` for a `url` rule, which it reports as a loss instead: those formats refused addresses and URLs the form accepts.
- JSON Schema export refuses blank text, an empty list and an object with no fields for a required question, as the form does, where `required` alone accepted any answer that was present.
- JSON Schema export writes the patterns it generates (blank text, a required text question, an `email` rule, and the tokens it rewrites in an author's pattern) with the characters themselves instead of `\u` escapes, so RE2-based validators such as Go's `regexp` compile them, and writes a class holding `\S` over ASCII characters alone, so ECMA-262 reads it as the same characters with or without the `u` flag.
- JSON Schema export writes a `uuid` rule as the form's own check, a `pattern`, instead of `format: uuid`, which accepted a `urn:uuid:` prefix the form refuses; gives every repeater's list the form's limit of 5000 rows as `maxItems`; and writes a length or item bound that is negative or not whole as the whole count the form enforces, where it made the schema invalid. `unexportableRules` reports a data type core does not know.
- `validateAcross` and `submittedAcross` throw a `RangeError` when given no scopes, where they reported a form nobody had checked as valid. A form with no steps passes one scope, `[{ context }]`.
- Embedded image data must start with the bytes of a PNG, JPEG, WebP or GIF file, not only declare one of those types.
- Validation accepts a `date` answer only as a calendar date written `YYYY-MM-DD`, what a date input writes; other text fails with `INVALID_TYPE`.
- `validateForm`, `validateField`, `validateAcross` and `applyRule` report an error as `{ code, message, limit?, field? }` instead of its message alone, so a host can translate or reword one by its `code`. `limit` is the bound the answer missed, and `field` is the label of the question a `matches` or `after` rule compared it with. `FormRenderer`'s `errors` takes that result, plain text, or both.
- Default messages for length, item and number rules name the limit, and `{limit}` in an author's message is replaced by it.
- Default messages for Matches field and After field name the other field by its label, and `{field}` in an author's message is replaced by it.
- A rule's message of only spaces counts as no message, so its default shows, and the Rules tab does not store one. It showed as a blank error.
- `submittedAcross` keeps every answer of a repeater's row when its fields are split between steps. It kept only those of the first step that showed the repeater.
- `submittedData` keeps the answers of every component that shares an answer name with a repeater: two repeaters add their fields to the same rows, and a field that asks for the whole list keeps it. The last one used to replace the others.
- Validation refuses a `date` answer outside the field's `min` and `max` properties, which limited only the browser's calendar. JSON Schema export reports each as a loss.
- An option whose value is `null` or blank text, or is spelled like an earlier option's of another type (`"1"` after `1`), renders by its position. The first showed as chosen on an unanswered question, and the second submitted the earlier option's value.
- The 4096-character limit on an answer under a `pattern` rule, and the 1024-character limit on the pattern, count Unicode code points, not UTF-16 code units.
- JSON Schema export writes the form's 4096-character limit as `maxLength` beside an author's `pattern`, or the field's own lower limit.
- `safeDeclarations` and `safeStyleValue` refuse a line break inside quotes, a bracket that is not closed in order, and a call to `src()`, `image()` or `filter()`, so the Style tab reports such styling as not applied.
- `FormRenderer` draws every form in one `<div data-fs-form>`, with one plain `<div>` between it and the form's root component. A form with authored styling stays inside that box: nothing it draws covers the page around it, content wider than the form scrolls there, and `position: fixed` and `sticky` are relative to the form instead of the window. It keeps its content's height in a flex column too short for it. A host that sized the form's root as its own direct child sizes `[data-fs-form]` instead, with `min-height: 0` for a height less than the form's. Styling that sets `view-transition-name` is refused.
- `fillText` is exported by `@willowforms/core`; `@willowforms/renderer` still exports it.
- With `revealHidden`, `data-fs-hidden` marks every component under a hidden container, not only the container, so `[data-fs-hidden]` selects everything a person filling in the form would not be shown.
- Both kits draw an asterisk after the label of a required question. It is hidden from assistive technology, which reads `aria-required` as before. A test that finds a required field by its exact label text has to allow for the asterisk.
- The Material UI kit separates the children of a Card by 16px, or 12px when compact. They had no space between them. Each child is now on its own line and as wide as the Card, so two Buttons that sat side by side stack: put them in a Button group or a row Stack to keep the row.
- The Material UI kit draws a Switch's thumb and track, and a Progress bar's fill and edge, in system colours when a person's system forces its own, and a disabled Switch in the system's disabled colour. The Progress bar was invisible, and on Material UI 7.0 so was the Switch, which is also now announced there as a switch instead of a checkbox.
- The Material UI kit offers a Button's emphasis as Solid, Outline or Plain (`solid`, `outline`, `plain`), the HTML kit's words, so the Inspector shows the choice whichever kit the form was made with. A Button that stores `contained`, `outlined` or `text` draws as before, but the Inspector shows "(default)" for it until a new choice is made.
- Both kits draw a Repeater's label above its rows, and the Material UI kit draws a box round each row, as the HTML kit does. The HTML kit now also leaves the list's gap above its Add button. The label was only an accessible name, so a form that repeats it in a Heading or a Card title above the list now shows it twice: remove one.
- The Material UI kit draws a field's label above the field, on as many lines as it needs, when it is too long to float inside, where it was cut with an ellipsis. Both kits break a word that is wider than its field. In the designer, rows of the structure tree and the form's name in the toolbar wrap too.
- After Back or Next, `FormRenderer` moves focus to the step that opens, unless something else has taken it. Focus was lost to the page. Both kits make a Step with navigation a group named by its position. A third-party kit gets the focus move if its step component's type is `Step`, and otherwise the first component of the new page gets focus. It needs to name its own Step.
- Removing a Repeater row keeps keyboard focus in the list, in both kits. It was lost to the page. A kit of your own can do the same with `useRowFocus` from `@willowforms/renderer`.
- Both focus moves also work for a form drawn in a shadow root or, after Back and Next, in a frame.
- Both kits make each row of a Repeater a group with an accessible name, such as "Guest 2", so a screen reader tells the same question in two rows apart. Nothing new is drawn. The Repeater's new Item name property (`rowName`) changes or translates it. A test that finds the list with `getByRole('group')` alone now also finds its rows.
- A Number field or Date picker that holds an answer of another type, such as `true` or `20260304`, shows it in a text box the person can correct. It drew an empty box while the form kept, and submitted, the old answer. A kit of your own can do the same with `inputType` and `numberAnswer` from `@willowforms/renderer`.
- A host forces the light or dark palette of an HTML kit form by setting `data-fsh-theme` on an element around it. The attribute worked only on the form's own root element, which the kit draws.
- `@willowforms/kit-mui` supports Material UI 7 and 9 and no longer declares Material UI 6.
- `@willowforms/kit-mui` lists `@emotion/styled` as a peer dependency, `^11.11.0`. Material UI already needed it.
- The Material UI kit sizes a compact form's text from the host theme's `typography.body1`, where it was always 13px and 14px, and a host's own style override wins over it. A comfortable form keeps the host's text sizes, which it used to replace.
- The Material UI kit stops an indeterminate Progress, and the pulse on a focused control, when the system asks for reduced motion.
- In Firefox, the designer keeps a structure tree row clear of the move buttons when the arrow keys or Tab bring focus to it, and draws its own focus ring on the canvas, which Firefox makes a Tab stop. In WebKit, Safari's engine, a drag no longer selects the text it passes over.
- The packages require Node 24 or later.
- `@willowforms/core` exports `rulesOf` in place of `validationsOf` and `optionItemsOf` in place of `choiceItemsOf`, and the designer API's `setChoices` is `setOptions`, to match [docs/glossary.md](docs/glossary.md). The tree's accessible name in the designer is Structure tree, not Form structure.
- `ParsedAddress`, which `decodeAddress` returns, names an address's last segment `key`, not `name`: it is a data key in an answer address and a node key in an error address ([docs/glossary.md](docs/glossary.md)).

### Supported platforms

- React 18 and 19. CI runs the unit and integration suites on both.
- Material UI 7 and 9 for `@willowforms/kit-mui`.
- Node 24 and later.
- Pull requests are tested in Chromium only. Firefox and WebKit, Safari's engine, are tested on `main` and before a release. Safari itself is a compatibility target that no automated test covers.

### Known limits

- Neither the designer nor a form drawn by the standard kits conforms to WCAG 2.2 AA yet. [docs/accessibility-conformance.md](docs/accessibility-conformance.md) gives the verdict for each criterion.
- No screen reader has been used with the designer. Its accessibility is verified from the DOM and with axe-core; [docs/accessibility.md](docs/accessibility.md#known-gaps) lists the gaps.
- Desktop authoring is the verified workflow. Mobile and tablet controls preview the runtime form; they are not a phone-sized authoring workspace.
- `initialDocument` is read once at mount; there is no controlled document prop.
- No translation of the designer's interface ships. A host supplies its own through `wording`, and a kit's names through `withKitNames`.
- Renaming a component's key or answer name does not update expressions or action parameters that read it.
- JSON Schema export is one-way and lossy: it cannot carry conditional rules, rules that compare fields, or custom code. `validateForm` is the authority on whether an answer is valid.
- WillowForms runs no author-written code itself. Without an evaluator from the host, a computed value is empty, a custom rule passes, a rule whose condition is an expression is skipped and a code action does not run. A component shown by an expression stays hidden, and validation leaves out its answers and those of everything inside it. The designer and its preview run none of it.

[0.1.0-beta.0]: https://github.com/MichaelLeeHobbs/willowforms/releases/tag/v0.1.0-beta.0
