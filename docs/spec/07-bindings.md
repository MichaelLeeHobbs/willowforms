# Property bindings

**Status: built.** Static, translated, structured-condition, and computed bindings are supported. Computed bindings retain a plain text editor and a host-owned evaluator contract; richer expression tooling is outside the product scope.

Any property can be a fixed value, an expression computed at render time, a key into a translation
bundle, or -- where the schema opts in -- a structured condition. Which of them a property may be is
declared by its `PropSchema`, not chosen freely.

## The four modes

```ts
type PropValue =
  | { kind: 'static'; value: JsonValue }
  | { kind: 'computed'; expression: string }
  | { kind: 'i18n'; key: string }
  | { kind: 'condition'; condition: Condition }
```

| Mode        | Panel label | Resolves to                                                            |
| ----------- | ----------- | ---------------------------------------------------------------------- |
| `static`    | Value       | the value, unchanged                                                   |
| `computed`  | Expression  | whatever the injected evaluator returns, or `null` with no evaluator   |
| `i18n`      | Translation | the bundle entry for the active language, or the key itself if missing |
| `condition` | Condition   | a boolean, evaluated in core with no sandbox                           |

`condition` is offered only where a schema opts in with `conditional: true`, and it is what `renderWhen`
and a validation rule's `when` guard hold. It is listed here because it is a member of the same union,
so anything switching on `kind` has to handle it -- see
[08-validation.md](08-validation.md#guards) for what a guard of each kind needs.

Resolution happens once, in the renderer, for every kit. A kit renderer receives resolved plain JSON and
never sees a `PropValue` — see [02-kit-contract.md](02-kit-contract.md).

## Which modes a property offers

**Status: built.** Decided by `kindsFor(schema)`:

- `static` is always offered.
- `computed` unless the schema sets `computable: false`.
- `i18n` only when the schema sets `localizable: true`.
- `condition` only when the schema sets `conditional: true`.

`localizable` is opt-in because most properties are not user-facing copy. A gap, a colour, or a direction
has nothing to translate, and offering a translation key there is noise that makes the real cases harder
to find. Kits mark labels, placeholders, helper text, headings, body and alert text, button and link text, card titles and subtitles, image alt text, landmark names, step position text, and the words on repeater and step buttons.

A property with only one mode shows no picker at all.

A stored value whose mode the kit does not offer adds that mode to the picker, so the author sees what the document holds and can return to a value. The mode leaves the list once they do.

## Switching modes discards the value

**Status: built**, and deliberate.

Turning a static label into an expression does not seed the expression with the label text. An expression
is not a label; `Email address` as JavaScript is a syntax error that looks authored. The same applies in
reverse. Undo covers a mistake, and a visibly empty editor is better than a plausibly broken one.

A translation starts empty too, but text is what a translation holds, so retyping it would be wasted work. While the default language has no text, a button under its box offers the text the property showed before the switch, whether the author's or the kit's default, and one click uses it. The offer lasts while the property stays open in the panel and keeps the key the switch started.

## Computed

**Status: built.** Expressions are a specialized integration surface authored in a plain textarea. Completion, syntax services, debugging, and in-panel evaluation are not planned. Ordinary visibility and conditional validation use the structured condition editor without an evaluator.

The expression is a string. WillowForms does not evaluate it: the host injects an evaluator and owns the
sandbox. With none injected the property resolves to `null` and the component still renders. See
[09-actions.md](09-actions.md) for why that boundary exists and what a host must supply. The evaluator is
synchronous, which decides what kind of sandbox can back it: see [A sandbox that fits](09-actions.md#a-sandbox-that-fits).

Inside a repeater row, every expression receives the form's answers with the enclosing row's answers over them, so a row answer hides a form answer of the same name. This holds for a property, `renderWhen`, a rule's `when` guard, a `custom` rule and a computed message. In a nested repeater, only the innermost row is added.

The panel says so next to the editor, because a binding that silently produces nothing is otherwise indistinguishable from one that is wrong. The note is the editor's accessible description, so a screen reader user in the field hears it too, and it names what nothing means there: an empty property, a hidden component, a passing `custom` rule or a skipped rule.

Hosts that enable computed bindings own expression testing and evaluation. Retaining the runtime contract and source editor does not commit WillowForms to an expression development environment; removing richer tooling from scope does not remove stored expressions or change their evaluation semantics.

## Translations

**Status: built.**

A translation binding holds a key. Bundles live on the document, keyed by BCP 47 tag, then by key:

```ts
translations: Record<string, Record<string, string>> // 'en-US' -> 'email_label' -> 'Email address'
```

### Keys

Seeded as `componentKey_propName` — `email_label`, `submit_text` — by `translationKey()`. The author can
change it, which is what makes two components able to share one string. Changing a property's key copies
the old key's text to the new key in each of the form's languages where the new key has none, and leaves
the old key's text in place, because another property may still use it. A bundle left behind by a removed
language is not copied.

A seed counts on, `email_label_2` and so on, past every key the form binds anywhere else and every key
any language holds text for, so a new binding never shows or rewrites text another component still uses
or a removed one left behind. Switching a property back to a translation therefore starts a fresh key,
as every mode switch starts empty. Sharing a string on purpose is still done by typing its key.

Translation keys are stable text identities. Renaming a component does not rewrite them or their bundles:
the seeded `componentKey_propName` form is a convention for new bindings, not ownership. This preserves
shared keys and avoids a structural rename changing translated copy that another component still uses.

Changing a property's key, and the text that change carries to the new key in each language, is one undo step, and typing that follows it starts a step of its own.

### A missing translation renders its key

Not an empty string. A label reading `email_label` is obviously wrong and gets fixed; an empty label
looks like a design choice and ships. Clearing a translation removes the entry rather than storing an
empty string, so the fallback comes back.

### Labels inside a list

A list property, such as a `Select`'s or `RadioGroup`'s `options` or a `Breadcrumbs`' `items`, is one
static value, so it cannot be bound to a key as a whole. Each entry carries its own key instead:
`{ label: 'Red', value: 'red', labelKey: 'colour_options_1' }`. The renderer replaces an entry's `label`
with its key's text in the form's language before the kit sees the list, so every kit gets this without
reading `labelKey` itself.

An entry whose key has no text in that language keeps its own `label`, unlike a property: the author's
word among the choices is better than a raw key, and the gap still shows in the designer, where the field
for that language is empty.

In the inspector, a list whose entries have labels offers **Translate each label in …**. Switching it on
gives every entry a key seeded as `componentKey_propName_N`, numbered past the highest number the list uses
and past every key any bundle holds or the form binds elsewhere, so text left by a removed entry never
lands on another. It shows one
field per language other than the default under each entry: the label itself is the default language's
text. An entry whose key an earlier entry already holds, as a copied breadcrumb does, is treated as having
none and gets its own key when it is translated. Switching it off removes the keys from the entries and
keeps the text in the bundles, unlinked.

`labelKey` is therefore a reserved field in any list prop's entries, for every kit.

### Authoring

Each language gets a field beside the property, so translating does not mean navigating away from what is
being translated. The field carries the language's `dir`, so right-to-left copy is authored the right way
round.

Languages themselves are managed on the Settings tab in the left pane: add, remove, set the default, set
writing direction. It moved there when form settings stopped being a tab of the inspector, because they
belong to the document rather than to whatever is selected.
The last language cannot be removed, and removing the current default moves it — a document naming a
language it does not have renders every translation as a raw key.

Removing a language leaves its bundle in the document. Dropping the text with it would make an accidental
removal unrecoverable except through undo, and an orphaned bundle costs nothing.

### Validation messages

**Status: built.** Rule messages can use translation bindings and are authored with the same per-language
editor. See [08-validation.md](08-validation.md#messages).

A rule's message key is seeded as `componentKey_ruleKey_message`, such as `email_custom_message`. Two rules of one kind would share that seed and so one translated message, so the Rules tab adds the number the rule's name carries from 2 on, `email_custom_message_2` for Custom expression 2 while Custom expression 1 keeps `email_custom_message`, and counts on past any key the form already binds or any language holds text for, as a property's seed does. The author can still change it to share one string on purpose.

## The active language

**Status: built.** `FormRenderer` takes a `language` prop and falls back to
`document.defaultLanguage`. The toolbar draws a selector whenever the document has more than one
language, and the designer passes the choice to the canvas, so a form can be seen in any of its
languages while it is being built. See [04-shell.md](04-shell.md).

Removing the language the canvas is showing drops the selection back to the document's default rather
than leaving the canvas pointed at a language that is gone.

The renderer declares the language it shows. The root component's `nodeProps` carry `lang`, the
language's tag, and `dir`, its `bidi`, so a right-to-left form lays out right to left and a screen
reader reads it in its own language whatever the page around it declares. Only the root is marked:
everything inside inherits both. The canvas renders through `FormRenderer`, so it follows the language
it is showing in the same way. A `language` the document does not list declares nothing, because the
text then shown is not known to be in that language.

## Why a tagged union

The alternative, one bag of fields where the presence of `expression` means "this is computed", is what
FormEngine uses. A tagged union lets a consumer switch on `kind` exhaustively, so adding a fifth mode is a
compile error at each such switch rather than a silent fallthrough. Which consumers do, and which only ask
about one mode, is in [01-document-model.md](01-document-model.md#propvalue).

It also makes "which mode is this in" a question with an answer, which is what lets the panel show one
picker instead of inferring intent from which fields happen to be filled in.
