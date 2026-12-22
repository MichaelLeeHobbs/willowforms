# Form documents

Getting a form definition in and out: loading, migrating, importing, exporting, and handing edits to the host. Area code `DOC`.

The exact shape of a document is an interface, not an area. Hostile documents belong to `SEC`.

## Loading and migration (LOAD)

| ID          | Requirement                                                                                                                            | Pri | Verify | Status                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- | --- | ------ | ------------------------- |
| DOC-LOAD-01 | The system shall answer a request to load any value with either a usable document or the reasons it is not one.                        | P1  | Test   | Accepted                  |
| DOC-LOAD-02 | The system shall not change the value it was given to load.                                                                            | P1  | Test   | Accepted                  |
| DOC-LOAD-03 | The system shall load a document of an earlier published version as a document of the current version.                                 | P1  | Test   | Deferred                  |
| DOC-LOAD-04 | The system shall reject a document whose version it cannot bring to the current version.                                               | P1  | Test   | Accepted                  |
| DOC-LOAD-05 | The system shall load a current-version document that omits its settings or actions.                                                   | P1  | Test   | Accepted                  |
| DOC-LOAD-06 | The system shall report every structural problem it finds in a document, not only the first.                                           | P1  | Test   | Accepted                  |
| DOC-LOAD-07 | The system shall reject a document in which two components have the same key.                                                          | P1  | Test   | Accepted                  |
| DOC-LOAD-08 | The system shall accept a document in which two components share an answer name.                                                       | P1  | Test   | Accepted                  |
| DOC-LOAD-09 | The system shall reject a component key or answer name that is not a letter or underscore followed by letters, digits and underscores. | P1  | Test   | Accepted                  |
| DOC-LOAD-10 | The system shall reject a component key or answer name longer than 128 characters.                                                     | P1  | Test   | Accepted                  |
| DOC-LOAD-11 | The system shall reject a component key or answer name that is a reserved built-in object name.                                        | P1  | Test   | Accepted                  |
| DOC-LOAD-12 | The system shall reject a condition or comparison that reads an answer its scope cannot reach.                                         | P1  | Test   | Accepted                  |
| DOC-LOAD-13 | The system shall reject a reference to a code action the document does not define.                                                     | P1  | Test   | Accepted                  |
| DOC-LOAD-14 | The system shall load, unchanged, a component whose type no kit offers.                                                                | P1  | Test   | Accepted                  |
| DOC-LOAD-15 | The system shall reject a document of more than 1,000,000 values with a reason that names the limit.                                   | P2  | Test   | Accepted                  |
| DOC-LOAD-16 | The system shall reject a document nested more than 500 components deep.                                                               | P2  | Test   | Superseded by DOC-LOAD-19 |
| DOC-LOAD-17 | The system shall reject a document whose root component has no list of children.                                                       | P1  | Test   | Accepted                  |
| DOC-LOAD-18 | The system shall tell a document it rejects for using a feature this version does not define apart from a broken one.                  | P1  | Test   | Accepted                  |
| DOC-LOAD-19 | The system shall reject a document nested more than 16 components deep.                                                                | P2  | Test   | Accepted                  |

- DOC-LOAD-01, DOC-LOAD-02, DOC-LOAD-03, DOC-LOAD-04, DOC-LOAD-05: source: docs/spec/01-document-model.md "Versioning and migration". DOC-LOAD-03 cannot be shown until a second version exists.
- DOC-LOAD-06: source: e2e/document.spec.ts "every missing field is named at once, not one at a time"; docs/spec/10-interchange.md "Pasted JSON is untrusted input".
- DOC-LOAD-07: source: docs/spec/01-document-model.md "key".
- DOC-LOAD-08: source: docs/spec/01-document-model.md "dataKey".
- DOC-LOAD-09, DOC-LOAD-10, DOC-LOAD-11: source: docs/spec/12-api.md "Keys".
- DOC-LOAD-12: source: docs/spec/12-api.md "A row's own scope"; docs/spec/08-validation.md "Cross-field rules".
- DOC-LOAD-13: source: docs/spec/09-actions.md "Model".
- DOC-LOAD-14: source: docs/COMPATIBILITY.md "Pre-beta corrections"; test/attachment-compatibility.test.tsx.
- DOC-LOAD-15: source: docs/spec/01-document-model.md "Versioning and migration".
- DOC-LOAD-16: source: packages/core/src/nodes.ts (`MAX_TREE_DEPTH`) and packages/core/src/tree.ts (`validateDocument`, which refuses a deeper document); docs/spec/08-validation.md "The API" states the limit for validation.
- DOC-LOAD-17: source: discovered while fixing issue 337, where a root without a `children` array loaded and the designer could add nothing to it; docs/spec/01-document-model.md "FormDocument" ("always a container").
- DOC-LOAD-18: source: issue 674; docs/spec/01-document-model.md "Versioning and migration". The feature may be a rule, condition operator, event, action, setting or other closed-list member, or a later document version.
- DOC-LOAD-19: source: docs/spec/08-validation.md "The API"; e2e/deep-form.spec.ts. The levels are counted below the root, so a chain of 17 components, the root included, still loads. Replaces DOC-LOAD-16: browsers, the designer and server rendering cannot draw 500 levels.

## Import and export (JSON)

| ID          | Requirement                                                                                                                                                  | Pri | Verify        | Status                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | ------------- | ------------------------- |
| DOC-JSON-01 | The system shall let an author save the whole form as one file.                                                                                              | P1  | Demonstration | Accepted                  |
| DOC-JSON-02 | The system shall include the form's languages, translations, actions and document version in that file.                                                      | P1  | Test          | Accepted                  |
| DOC-JSON-03 | The system shall reproduce an equal document when an exported file is imported.                                                                              | P1  | Test          | Accepted                  |
| DOC-JSON-04 | The system shall place an imported file in an editable draft without changing the form.                                                                      | P1  | Test          | Superseded by DOC-JSON-14 |
| DOC-JSON-05 | The system shall replace the form only with a draft that loads.                                                                                              | P1  | Test          | Accepted                  |
| DOC-JSON-06 | The system shall show why a draft was refused beside the still-editable draft.                                                                               | P1  | Test          | Accepted                  |
| DOC-JSON-07 | The system shall report malformed JSON separately from a document that does not load.                                                                        | P2  | Test          | Accepted                  |
| DOC-JSON-08 | The system shall refuse an import file larger than 10 MiB.                                                                                                   | P2  | Test          | Accepted                  |
| DOC-JSON-09 | The system shall state the import size limit before a file is chosen.                                                                                        | P2  | Test          | Accepted                  |
| DOC-JSON-10 | The system shall discard a file read that finishes after a newer file selection, edit, revert, apply or close.                                               | P2  | Test          | Accepted                  |
| DOC-JSON-11 | The system shall let an author undo the replacement of a form by an applied draft.                                                                           | P1  | Test          | Accepted                  |
| DOC-JSON-12 | The system shall let an author return the draft to the current form.                                                                                         | P2  | Test          | Accepted                  |
| DOC-JSON-13 | The system should let an author copy the document text.                                                                                                      | P3  | Demonstration | Accepted                  |
| DOC-JSON-14 | The system shall place an imported file in a draft without changing the form, and let the author edit that draft unless the host has turned raw editing off. | P1  | Test          | Accepted                  |

- DOC-JSON-01, DOC-JSON-02, DOC-JSON-03: source: docs/spec/10-interchange.md "Simple import and export". Equality after a round trip is implied there, not stated.
- DOC-JSON-04, DOC-JSON-08, DOC-JSON-09, DOC-JSON-10, DOC-JSON-12, DOC-JSON-13: source: docs/spec/10-interchange.md "The JSON dialog".
- DOC-JSON-05, DOC-JSON-06, DOC-JSON-07: source: docs/spec/10-interchange.md "Pasted JSON is untrusted input".
- DOC-JSON-11: source: docs/spec/12-api.md "Undo".
- DOC-JSON-14: source: independent review of PR 273 on 2026-12-07. Replaces DOC-JSON-04, which contradicts HOST-DSGN-17.

## Schema export (SCH)

| ID         | Requirement                                                                                                           | Pri | Verify | Status                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------- | --- | ------ | ------------------------ |
| DOC-SCH-01 | The system shall produce a JSON Schema of a form's submitted data.                                                    | P2  | Test   | Accepted                 |
| DOC-SCH-02 | The system shall leave layout out of the schema.                                                                      | P2  | Test   | Accepted                 |
| DOC-SCH-03 | The system shall describe a repeated group as a list of rows in the schema.                                           | P2  | Test   | Accepted                 |
| DOC-SCH-04 | The system shall name each rule the schema does not carry, and the question it was on.                                | P1  | Test   | Accepted                 |
| DOC-SCH-05 | The system shall not make a rule that applies only sometimes unconditional in the schema.                             | P1  | Test   | Accepted                 |
| DOC-SCH-06 | The system shall require a required yes/no question to be true in the schema, where the rule is unconditional.        | P2  | Test   | Superseded by DOC-SCH-10 |
| DOC-SCH-07 | The system shall not claim an encoding for a file answer in the schema.                                               | P2  | Test   | Accepted                 |
| DOC-SCH-08 | The system shall report each answer name that several components share.                                               | P2  | Test   | Accepted                 |
| DOC-SCH-09 | The system shall show an author the list of rules the schema does not carry.                                          | P2  | Test   | Accepted                 |
| DOC-SCH-10 | The system shall require a required yes/no box to be true in the schema, where the rule is unconditional.             | P2  | Test   | Accepted                 |
| DOC-SCH-11 | The system shall accept the answer No in the schema for a required yes/no question that offers choices.               | P2  | Test   | Accepted                 |
| DOC-SCH-12 | The system shall give each pattern in the schema the meaning it has in the form.                                      | P1  | Test   | Accepted                 |
| DOC-SCH-13 | The system shall carry into the schema every exportable rule a question repeats.                                      | P1  | Test   | Accepted                 |
| DOC-SCH-14 | The system shall accept in the schema blank text or an empty list for a question that may be left empty.              | P1  | Test   | Rejected                 |
| DOC-SCH-15 | The system shall accept in the schema an empty answer of any type for a question that may be left empty.              | P1  | Test   | Accepted                 |
| DOC-SCH-16 | The system shall accept in the schema every answer the form accepts under an email or URL rule.                       | P1  | Test   | Accepted                 |
| DOC-SCH-17 | The system shall refuse in the schema an empty answer to each question the schema lists as required.                  | P1  | Test   | Accepted                 |
| DOC-SCH-18 | The system shall write each pattern it generates for the schema in syntax both ECMA-262 and RE2 read alike.           | P2  | Test   | Accepted                 |
| DOC-SCH-19 | The system shall refuse in the schema an answer longer than 4096 Unicode code points under a pattern rule it exports. | P1  | Test   | Accepted                 |

- DOC-SCH-01, DOC-SCH-02, DOC-SCH-03, DOC-SCH-07: source: docs/spec/10-interchange.md "JSON Schema export".
- DOC-SCH-04, DOC-SCH-05, DOC-SCH-06, DOC-SCH-08, DOC-SCH-09: source: docs/spec/10-interchange.md "What it cannot carry".
- DOC-SCH-10: source: discovered while fixing issue 288, where a required Yes/No choice exported with `const: true` refused the answer No; docs/spec/10-interchange.md "What it cannot carry". Supersedes DOC-SCH-06, which required every required yes/no question to be true.
- DOC-SCH-11: source: the review of the issue 288 fix, which found that DOC-SCH-10 alone does not require a choice field's export to accept No; docs/spec/10-interchange.md "What it cannot carry". With DOC-SCH-10 it makes the export agree with VAL-RULE-04 and VAL-RULE-21.
- DOC-SCH-12: source: issue 526, found in the review of the issue 480 fix, where a pattern using `.` or `\s` exported unchanged and judged some answers differently in the schema; docs/spec/10-interchange.md "What it cannot carry".
- DOC-SCH-13: source: issue 527, found in the review of the issue 480 fix, where a field's second `pattern`, `minLength`, `maxLength`, `min` or `max` rule overwrote the first in the export while validation enforced both; docs/spec/10-interchange.md "What it cannot carry".
- DOC-SCH-14: source: issue 551, found in the review of the issue 527 fix, where an optional field's `pattern`, `minLength` or `minItems` refused in the schema a blank answer the form accepted; docs/spec/10-interchange.md "JSON Schema export". It makes the export agree with VAL-RULE-05. A question that may be left empty is one without an unguarded `required` on a component that is always shown.
- DOC-SCH-15: source: issue 556, found while fixing issue 551, where an optional number field cleared to `null` passed the form and `submittedData` kept it, but the schema's `type: number` refused it; docs/spec/10-interchange.md "JSON Schema export". It makes the export agree with VAL-RULE-02, VAL-RULE-05 and VAL-RULE-06, under which an empty answer of any type passes a question with no `required`.
- DOC-SCH-16: source: issue 560, found in the review of the issue 551 fix, where the export wrote `format: email` and `format: uri`, which a validator with the standard formats asserts, and so refused `a,b@example.com` and `https://例え.jp`, which the form accepts; docs/spec/10-interchange.md "What it cannot carry". It makes the export agree with VAL-RULE-10 and VAL-RULE-11. The date half of the issue is VAL-RULE-20.
- DOC-SCH-17: source: issue 562, found in the review of the issue 556 fix, where a required text question exported as `{ type: 'string' }` in the `required` array accepted blank text, and a required list or repeater accepted an empty list, both of which the form refuses; docs/spec/10-interchange.md "What it cannot carry". It makes the export agree with VAL-RULE-01 and VAL-RULE-02. A required question is one with an unguarded `required` on a component that is always shown, other than a repeater at the document's root, whose own rules are reported under DOC-SCH-04 rather than exported.
- DOC-SCH-18: source: issue 571, found in the review of the issue 562 fix, where the blank-text, required and `email` patterns wrote whitespace as `\u` escapes and a class holding `\S` ended at `\u{10FFFF}`, which Go's `regexp` cannot compile and ECMA-262 without the `u` flag reads as other characters; docs/spec/10-interchange.md "JSON Schema export". A pattern it generates is one the export writes itself or a token it rewrites in an author's pattern; the rest of an author's pattern is exported as written.
- DOC-SCH-19: source: docs/spec/10-interchange.md "What it cannot carry". It makes the export agree with SEC-LIM-10, whose code points are what JSON Schema counts.

## Handing over (SAVE)

| ID          | Requirement                                                              | Pri | Verify     | Status   |
| ----------- | ------------------------------------------------------------------------ | --- | ---------- | -------- |
| DOC-SAVE-01 | The system shall give the host the new document after each edit.         | P1  | Test       | Accepted |
| DOC-SAVE-02 | The system shall not store a form document itself.                       | P1  | Inspection | Accepted |
| DOC-SAVE-03 | The system shall offer a Save control only when the host handles saving. | P1  | Test       | Accepted |
| DOC-SAVE-04 | The system shall keep an author's view preferences out of the document.  | P1  | Test       | Accepted |

- DOC-SAVE-01, DOC-SAVE-02, DOC-SAVE-03: source: docs/spec/10-interchange.md "WillowForms does not persist".
- DOC-SAVE-04: source: docs/spec/04-shell.md "Toolbar", "Resizable panes" and "Collapsible panes".
