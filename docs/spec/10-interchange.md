# Import, export, and persistence

**Status: built.** Versioned WillowForms JSON import/export, the document-loading boundary, and the host save contract are implemented. An existing JSON Schema projection remains a limited developer utility. The document format is currently version `1`; migrations are added only when an actual version change needs one.

## Simple import and export

The supported interchange format is one WillowForms JSON document. It contains the component tree, settings, actions, languages, and translations. An author can export it as a file and import it later; importing validates the document before replacing the current form. The host continues to own storage and distribution.

The document's `version` and the core `loadDocument` boundary handle format compatibility. Package versions follow the [compatibility policy](../COMPATIBILITY.md). There is no separate archive format, conversion framework, or synchronization protocol.

## WillowForms does not persist

**Status: built**, and it is a decision, not a gap.

The designer holds a document and emits every version of it. Where that goes is the host's problem,
because a designer that assumed `localStorage`, or an API shape, or a file, would be wrong for most of the
people embedding it.

```tsx
<Designer initialDocument={formDocument} kit={kit} rendererKit={rendererKit} onChange={save} />
```

`onChange` emits the document once at mount and then after each change, independently of undo-history coalescing. The optional `onSave` callback supports explicit saving.

A host that wants a Save button rather than continuous saving passes `onSave`, and the toolbar shows
one; without it there is no button, because a Save the designer cannot honour is worse than none. See
[04-shell.md](04-shell.md#toolbar) and [12-api.md](12-api.md).

`apps/demo-server` exists to demonstrate the other half — that `validateForm` is the same function on a
server — and not to suggest WillowForms needs a backend.

## The JSON dialog

**Status: built.** A native `<dialog>` opened with `showModal()`, so focus trapping, Escape, the inert
background and the backdrop come from the browser rather than from code someone has to maintain.

Two views:

| View        | Editable | Holds                              |
| ----------- | -------- | ---------------------------------- |
| Document    | yes      | The form definition                |
| JSON Schema | no       | A projection of the submitted data |

Actions: Apply, Copy, Download, Import file, Revert.

With the designer's `rawEditing` prop `false` the document text is read-only and the actions stay, so an author can still import a file and apply it, or export one ([12-api.md](12-api.md#embedding-the-designer)).

An imported file is loaded **into the editor**, not applied. A bad file is then visible and fixable
rather than having already replaced the form.

The file picker accepts JSON files up to 10 MiB and explains the limit before selection. Embedded image data counts toward the total; linked images keep larger forms smaller. This is an editor file-read limit, not a document-version rule or a host storage policy. A newer selection, manual edit, Revert, Apply, or closing the dialog supersedes an in-flight read; late results and errors cannot overwrite the user's subsequent work.

## Pasted JSON is untrusted input

**Status: built.** This is the one place a user hands the designer arbitrary data, so it gets the same
treatment any untrusted input would.

Apply first parses JSON, then passes the result through the same normalization and validation boundary as `loadDocument`, which gives the designer each problem as data to say in the interface's language. Syntax failures are reported separately. Loading checks the version, normalizes supported optional fields, and validates the structure, including duplicate keys, invalid references, and language metadata. The form is replaced only when loading succeeds; loading diagnostics remain visible beside the editable draft.

### validateDocument never throws

**Status: built.** It is total: it judges anything and reports malformed structure as an error rather
than an exception.

It used to assume its argument really was a `FormDocument`, which meant a pasted `"children": 5` took the
designer down, and the same request body reached `apps/demo-server` as an unhandled 500. The function
whose entire job is to judge untrusted documents was the one that could be crashed by one.

## JSON Schema export

**Status: built.** A one-way projection. JSON Schema is an export format, never storage: it cannot
express layout or nesting, and layout is half of what a visual builder produces.

`toJsonSchema(document)` walks the tree and keeps every component carrying a `schema`. That is the
predicate, and it is not quite the same as `ComponentDef.dataBound`: a hand-edited document can carry a
schema on a component the kit does not consider data-bound, and the export takes it at its word.

**Flat except for repetition.** Layout does not reach the payload, so a `Stack` contributes its children
at the same level a bare field would. Repetition does: a repeater is the one structural thing JSON Schema
expresses natively, so it exports as an `array` whose `items` describes the object its own children make,
and its rows' `required` lands inside `items` rather than on the document. Projecting a repeater's fields
flat would name answers the payload does not hold, and a server validating a real submission against the
export would then reject every one of them. [ARCHITECTURE.md](../ARCHITECTURE.md) states the same rule.

`FieldSchema['type']` also permits `array` and `object`. `Repeater` produces an `array` in both kits;
nothing produces an `object` yet.

| Model                                                      | Schema                                                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `string` / `number` / `boolean`                            | the matching type                                                                    |
| `date`                                                     | `string` with `format: date`                                                         |
| `file`                                                     | `string`; no inferred binary encoding                                                |
| `minLength` / `maxLength` on text                          | `minLength` / `maxLength`                                                            |
| `minLength` / `maxLength` on a list                        | `minItems` / `maxItems`                                                              |
| `min` / `max`                                              | `minimum` / `maximum`                                                                |
| `pattern`                                                  | `pattern`, with `maxLength: 4096` or the field's own lower limit                     |
| A second and later `pattern` on one field                  | `allOf` of `{ pattern }`                                                             |
| Two bounds of one kind on one field                        | the stricter                                                                         |
| `email`                                                    | the form's own check, as a `pattern`                                                 |
| `uuid`                                                     | the form's own check, as a `pattern`                                                 |
| A length or item bound that is negative or not whole       | the whole count the form enforces                                                    |
| A repeater's list                                          | `maxItems`: 5000, or the author's bound if lower                                     |
| A data type core does not know                             | `string`, reported by `unexportableRules`                                            |
| `required`, unguarded, on a component that is always shown | the parent object's `required` array, and a keyword refusing its type's empty answer |
| A static `label`, or `text`                                | `title`                                                                              |
| Any of the above on a question that may be left empty      | `anyOf` of an empty answer and it                                                    |

**An empty answer passes on a question that may be left empty.** Validation passes every rule but `required`, and the type check, on an empty answer of any type ([08-validation.md](08-validation.md)): `null`, blank text, an empty list or an object with no fields. A repeater is the exception: its answer must be `null` or a list, and anything else fails as `NOT_A_LIST`. `submittedData` keeps a visible field's empty answer, and a kit writes one when the respondent clears a field (kit-html's number input writes `null`). So unless some always-shown component writing that answer has an unguarded `required`, the property is `{ title, anyOf: [...<empty>, <typed>] }`, where `<typed>` is everything the table above writes but the title. `<empty>` is `{ type: 'null' }`, `{ type: 'string', pattern: <blank> }`, `{ type: 'array', maxItems: 0 }` and `{ type: 'object', maxProperties: 0 }`, one type per branch because a strict validator such as Ajv refuses a union `type`; for a repeater, including one at the document's root, it is `{ type: 'null' }` alone, since `<typed>` already accepts no rows. `<blank>` matches text made only of the whitespace `trim` removes, which is ECMA-262's `\s`, written out as a class so that a validator whose `\s` means something else reads it the same. Written as the typed property alone, the schema refused an optional field the respondent left blank (issue 551) or cleared to `null` (issue 556).

**The patterns the export writes itself read the same in RE2 and ECMA-262.** A server validating against the schema may compile its patterns with an ECMA-262 engine, with or without the `u` flag (Ajv's `unicodeRegExp: false` drops it), or with an RE2 one such as Go's `regexp`, which refuses the `\u` escapes ECMA-262 writes a code point with. So `<blank>`, the pattern a required text question gets, an `email` rule's pattern and every token the export rewrites in an author's pattern (see "What it cannot carry") use no `\u` or `\x` escape: they hold the characters themselves, which a JSON file may still escape, and each class holding `\S` is written over ASCII characters alone, since no escape both dialects read reaches U+10FFFF and ECMA-262 without `u` reads a character above U+FFFF as two code units. Without `u`, ECMA-262 still counts such a character as two wherever a pattern counts characters; that is the engine's reading, not the pattern's. An author's own pattern is exported as written otherwise, so the rest of its syntax is the author's (issue 571).

The legacy `file` data type remains a string for stored-document compatibility. It does not guarantee base64, a completed upload, or a durable attachment reference. Custom attachment components define their JSON answer contract with their host.

### What it cannot carry

`unexportableRules()` names each dropped rule and the field it was on, and the dialog lists them rather
than leaving the loss unmentioned. Losses include:

- **`custom` rules.** Arbitrary JavaScript has no declarative equivalent.
- **Cross-field rules.** `matches` and `after` compare answers and cannot be represented by this projection.
- **Guarded rules.** A rule with a `when` guard applies only sometimes, and JSON Schema's `required` is
  unconditional. Exporting a guarded `required` as an unconditional one would reject payloads the form
  itself accepts.
- **Every rule on a component or beneath an ancestor carrying a `renderWhen`.** The same argument one level up: a component
  that is sometimes on screen collects an answer sometimes, so its `required` is conditional however
  unguarded the rule is. This one is easy to miss because it is invisible in the rule -- and every `Step`
  carries a `renderWhen`, so a wizard's required fields are dropped from the exported `required` array
  wholesale. `unexportableRules()` names them, and the dialog lists them; a host that exports a schema
  without reading that list gets one that accepts every submission.
- **A measuring rule on a type with no such keyword.** `minimum` and `maximum` are JSON Schema keywords
  for numbers, and `minLength`/`maxLength` need something with a length. `min` on a string or `minLength`
  on a boolean exports to a keyword every validator ignores, so it is dropped and reported rather than
  written down where it would look enforced. Asked on the exported type, not the declared one: `date` and
  `file` are declared as themselves and export as `string`. `pattern` and `format` apply only to strings,
  so `pattern`, `email`, `url` or `uuid` on any other exported type is dropped and reported the same way.
- **An unreadable rule.** A host can export a document that skipped `validateDocument`, so a `validations` entry may not be an object, or may carry a key core does not know. Validation fails every answer under one ([08-validation.md](08-validation.md)), and JSON Schema has no keyword for it. It is reported as `an unreadable rule` rather than exported as a property that accepts nothing: like every other loss here, the export is left more permissive than the form and the loss is named, and a schema that rejects every submission would describe a broken form rather than the form the author meant.
- **A data type core does not know.** Validation refuses every non-empty answer to such a field with `INVALID_TYPE`. Only a document that skipped `validateDocument` can hold one. The export writes `{ type: 'string' }` and reports `an unreadable data type` for the field, for the reason an unreadable rule is reported rather than exported (issue 619).
- **A known rule whose parameter validation cannot use.** Validation fails every non-empty answer under a `pattern` with no string `value` or one the bounded matcher refuses, and under a measuring rule (`minLength`, `maxLength`, `minItems`, `maxItems`, `min`, `max`) whose `value` is not a finite number. A document that skipped `validateDocument` can carry the wrong types, and any document can carry a refused pattern, since `validateDocument` checks only that a pattern is text and the designer keeps one while its author edits it. The export writes no keyword for such a rule and reports it under its own key, as with an unreadable rule: `pattern: undefined` disappears, `minLength: "3"` and `minimum: NaN` are not valid JSON Schema, and only the pattern subset the matcher accepts is exported ([08-validation.md](08-validation.md)).
- **A pattern only RE2 can read.** JSON Schema patterns are ECMA-262 regular expressions, and validators such as ajv compile them with the `u` flag. The matcher accepts RE2 syntax that does not compile there: inline flags such as `(?i)`, `(?P<name>…)` groups, POSIX classes such as `[[:alpha:]]`, `\z`, `\Q…\E` and `\pL`. Scoped modifiers such as `(?i:…)` count too: they are ES2025, so Node 22 and older browsers refuse them. Written into the schema, such a pattern would make a strict validator refuse the whole schema, so the export leaves it out and reports it under `pattern`. Written in syntax both read (`\p{L}` rather than `\pL`, `$` rather than `\z`, `(?<name>…)` rather than `(?P<name>…)`), it exports. Compiling in both is not meaning the same in both: RE2's `.` excludes only a line feed and its `\s` is `[\t\n\f\r ]`, where ECMA-262's `.` also excludes a carriage return and the Unicode line and paragraph separators and its `\s` is Unicode whitespace. So the export writes `.`, `\s` and `\S` out as the classes RE2 means (`.` as `[^\n]`, and a class holding `\S` as the complement of the RE2 whitespace the rest of it leaves out), and an octal escape such as `\10`, which ECMA-262 reads as a backreference, as the character it names, escaped with a backslash where it is regex syntax, so those tokens judge an answer in the schema as they do in the form. The form refuses an answer longer than 4096 characters under a `pattern` rule ([08-validation.md](08-validation.md)), so the export writes that as `maxLength` beside the pattern, or a lower one the field's own rule sets. An `email` or `uuid` rule has no such limit in the form and gets none.
- **The rules on a repeater that is the document's root.** The export writes only the schema of its rows,
  not the list's own rules, so each of those is reported.
- **`url` rules.** The form accepts what `URL.canParse` parses with an http, https, mailto or tel scheme, which includes internationalized hosts such as `https://例え.jp` and unencoded spaces. JSON Schema's `format: uri`, as a validator with the standard formats asserts it, refuses those, and no pattern matches exactly what the parser accepts, so the export writes nothing for a `url` rule and reports it (issue 560). `email` loses nothing: the export writes the form's own check as a `pattern`, with `\s` written out as the empty answer writes it, so the schema accepts exactly the addresses the form does, where `format: email` refused some, such as `a,b@example.com`. `uuid` loses nothing for the same reason: `format: uuid` as `ajv-formats` asserts it also accepts a `urn:uuid:` prefix, and a validator that treats `format` as an annotation accepts any text, so the export writes the form's own check as a `pattern` (issue 619). A `date` answer's type loses nothing either: the form accepts only a calendar date written `YYYY-MM-DD` ([08-validation.md](08-validation.md)), which is what `format: date` accepts.
- **A date field's earliest and latest dates.** The form refuses a date outside the field's `min` and `max` properties ([08-validation.md](08-validation.md)). JSON Schema's `minimum` and `maximum` apply only to numbers, and it has no such keyword for a date, so each bound is reported, as `an earliest date` and `a latest date`. A computed or translated bound is always reported, since what it reads as depends on the host's evaluator or the language; a fixed bound that is no calendar date is not, since the form ignores it (issue 601).
- **Repeated rules lose nothing.** Validation enforces each, so every pattern is exported (the first as `pattern`, the rest in `allOf`, an `email` or `uuid` rule's among them), and of two bounds of one kind the stricter, counting a length rule on a list with `minItems` and `maxItems`.
- **A length or item bound that is negative or not whole loses nothing.** JSON Schema requires those keywords to be non-negative integers, and a strict validator refuses the whole schema over one that is not. A length is a whole number, so the form enforces `minLength: 2.5` as at least 3 and `maxLength: 2.5` as at most 2, and the export writes those: a lower bound rounded up, an upper one rounded down, and neither below 0 (issue 618).
- **A repeater's row limit loses nothing.** The form refuses a list of more than `MAX_ROWS` (5000) rows ([08-validation.md](08-validation.md)), so every repeater's list exports with that `maxItems`, or a lower one its own rules set. The limit applies to a repeater that is sometimes hidden too, like its type: it is the form's bound on what it will check, not an authored rule (issue 619).
- **Two components sharing a `dataKey`.** Deliberate and documented -- two fields behind opposite guards
  writing one answer -- but a JSON Schema property is one property, so in each object the last node visited
  wins and every earlier one's type, format and constraints are discarded. A repeater's rows are an object
  of their own. Reported rather than resolved, for the same reason.

JSON Schema's `required` asks only that the key is present, and the form refuses an empty answer to a required question ([08-validation.md](08-validation.md)). So an unguarded required question also refuses the empty answers of its exported type: text, a date or a file with a `pattern` asking for one character `trim` keeps (over the class `<blank>` is made of, anchored at both ends so a validator that matches the whole text reads it as one that searches, and in `allOf` when the question already has a pattern, its own or its `email` rule's), a list or repeater with `minItems: 1` unless a rule asks for more, and an object with `minProperties: 1`. `null` already fails every typed property. A repeater at the document's root is the exception: its own rules are reported, never exported, `required` among them. With `required` alone, the schema accepted the blank text and empty list the form refuses (issue 562). The rule is per answer, like `required` itself: components sharing a data key write one answer, and it is refused empty if any of them requires it. An unguarded required boolean exports with `const: true` as well as membership in `required`, so an unchecked consent field is rejected. A boolean field that offers choices, such as a Radio group of Yes and No, is only in `required`, because No is an answer there ([08-validation.md](08-validation.md#the-rule-catalogue)). Rules guarded by `when` or by visibility on the component or any ancestor are omitted and reported as lossy; exporting them unconditionally would reject answers that runtime validation accepts.

## Format scope

JSON Schema import, schema-generated form scaffolds, and form archives are outside product scope. The existing lossy JSON Schema export is an optional developer projection, not the saved document format or a replacement for WillowForms validation. Its existence does not commit the library to an inverse importer or additional conversion formats.

Core already owns `loadDocument` and its version boundary. A new document format version requires the migration and compatibility treatment described in [01-document-model.md](01-document-model.md#versioning-and-migration). With only version `1`, the migration registry is empty; the library does not need a second version or extra migration machinery in anticipation of one.
