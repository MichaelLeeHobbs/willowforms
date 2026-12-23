# WillowForms Software Requirements Specification

## Purpose

WillowForms lets an application offer its own users a visual form designer, and lets other users complete the forms they make. It serves form authors, respondents, translators, and the developers who embed it. This SRS is the contract agents and people build toward: a requirement here is the definition of done for the work that meets it. It is allowed to change, and the product's developer decides what gets in.

Where an Accepted row disagrees with the contracts in [docs/spec](../spec/README.md), the row wins. `docs/spec` holds the shapes and the reasoning, and governs whatever no Accepted row covers.

## Scope

Accepted 2026-12-07.

- Build a form by dragging, or by keyboard, from a palette of components onto a canvas and a structure tree.
- Configure components: properties, choices, conditions, styling and answer names.
- Complete a form in a host application, with one set of validation rules enforced in the browser and on a server.
- Translate a form into several languages, left to right and right to left.
- Repeat groups of fields as rows, and split a form into steps.
- Raise events and effects for the host to act on.
- Preview a form before it is used.
- Load, import, export and migrate form documents, and project a JSON Schema from one.
- Draw the same document with interchangeable component kits, including kits other people write.
- Meet the project's accessibility target in the designer and in rendered forms.

The host application supplies storage, accounts, permissions, networking, submission processing and any code evaluator. WillowForms talks to no other system.

## Out of scope

Accepted 2026-12-07. Each line names the document it was drawn from.

- Storing forms or answers, accounts, sessions, permissions, publishing, and submission endpoints: the host owns the application (`docs/spec/00-product.md`).
- File inputs, uploads, and attachment storage or viewing in the standard kits: host-configured components own them (`docs/COMPATIBILITY.md`, `docs/spec/03-components.md`).
- A bundled evaluator for author-controlled code: the host owns code execution (`docs/spec/00-product.md`, `docs/THREAT_MODEL.md`).
- Richer expression tooling, such as completion, syntax services, debugging and in-panel evaluation (`docs/spec/07-bindings.md`).
- A generic HTML, `data-*` or ARIA attribute editor: ordinary properties carry accessibility intent (`docs/spec/02-kit-contract.md`).
- Keyboard selection of rendered components on the canvas: the tree and panels are the keyboard authoring path (`docs/spec/05-canvas.md`).
- JSON Schema import, forms generated from a schema, and form archives (`docs/spec/10-interchange.md`).
- Several forms in one document (`docs/spec/01-document-model.md`).
- A router or a branching workflow engine: step state belongs to the host (`docs/spec/03-components.md`).
- Modal and dialog layout, application navigation, and a Wizard component type (`docs/spec/03-components.md`).
- A plugin marketplace, runtime package installer, or plugin sandbox (`docs/spec/02-kit-contract.md`).
- A proprietary designer, enterprise tier, or paid package (`docs/spec/00-product.md`).
- Making a malicious host or component kit safe (`docs/THREAT_MODEL.md`).
- A configurable designer pane arrangement (`docs/spec/11-theming.md`).
- Tooltip, embedded form and slot components, and a raw typography wrapper (`docs/spec/03-components.md`).

## User classes

| Class      | Who they are                                                        | What they need most                                                                            |
| ---------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Author     | Creates and edits forms inside a host application; not a programmer | Understandable controls for questions, choices, conditions and validation, without JSON        |
| Respondent | Completes a form someone else made                                  | Clear labels and errors, keyboard and screen reader access, answers that are not lost          |
| Translator | Supplies localized labels, instructions and messages                | Translation beside the property it belongs to, without JSON                                    |
| Embedder   | Developer integrating the designer, the renderer, or both           | Stable documented boundaries, a renderer without the designer, the same validation on a server |
| Kit author | Developer writing a component kit or a single custom component      | An interface that fits their design system, and obligations they can check                     |

## Conventions

These rules govern every file in this folder. Skills and agents that read or write the SRS follow them.

**Files.** `README.md` (this file), one `<area>.md` per area with nested headings for sub-areas, `interfaces/<name>.md` for contracts other code builds against (each with its own semver in its header), and `trace.md`, which only the verifier writes.

**Requirement rows.** Every requirement is one row of a table with exactly these columns:

| ID  | Requirement | Pri | Verify | Status |
| --- | ----------- | --- | ------ | ------ |

- **ID** `AREA-SUB-NN`: capitals, then a sub-area, then two or more digits. Never reused. A changed requirement gets a new ID; the old row's Status becomes `Superseded by <new ID>`.
- **Pri** `P1` required for the end state, `P2` expected, `P3` nice to have.
- **Verify** how proof is obtained (ISO/IEC/IEEE 29148): `Test` (an automated test asserts it), `Demonstration` (steps run and observed), `Inspection` (a file and line show it), `Analysis` (reasoning written out).
- **Status** `Proposed`, `Accepted`, `Deferred`, `Rejected`, or `Superseded by <ID>`. Anyone may add a Proposed row. Only the developer moves a row to Accepted, Deferred or Rejected, in their own words, and each such decision gets a dated line in the change log naming every ID it moved, with the word Accepted before the IDs it accepts.

**Wording.** `shall` is mandatory, `should` is expected, `may` is permitted. Each requirement is necessary, singular (one behaviour per row), unambiguous, verifiable, and says what the product does, not how it is built. Interface specs are the exception: there the exact shape is the requirement.

**Source notes.** A Proposed row discovered during a build or drafted from existing material carries its source in a note under the table: `AUTH-USR-07: source: discovered while building the login screen, PR 214`.

**Tests.** A test that proves a requirement carries its ID in its name, for example `AUTH-USR-03: locks the account after 5 failed logins`. Where a language forbids hyphens in names, use underscores (`test_auth_usr_03_locks_account`).

**Verdicts.** `trace.md` records, per Accepted requirement, one of `Met`, `Partial`, `Not met`, `Regressed`, or `Cannot verify` (with the reason), and the evidence. Whoever built the work never marks it Met.

## Areas

| Area                                 | File                                 | What it covers                                                                                                                             |
| ------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Completing a form (`FILL`)           | [filling.md](filling.md)             | Answers (`ANS`), errors shown (`ERR`), what is submitted (`SUB`), components that fail (`RES`)                                             |
| Validation (`VAL`)                   | [validation.md](validation.md)       | Rules (`RULE`), when rules apply (`WHEN`), messages (`MSG`), server parity (`SRV`)                                                         |
| Form documents (`DOC`)               | [documents.md](documents.md)         | Loading and migration (`LOAD`), import and export (`JSON`), schema export (`SCH`), handing over (`SAVE`)                                   |
| Security (`SEC`)                     | [security.md](security.md)           | Untrusted documents (`DOCS`), author code (`CODE`), submitted data (`DATA`), limits (`LIM`)                                                |
| Building a form (`BUILD`)            | [building.md](building.md)           | Palette (`PAL`), selection and its toolbar (`SEL`), drag and drop (`DND`), tree (`TREE`), undo (`UNDO`), the canvas while editing (`CANV`) |
| Configuring components (`CONF`)      | [configuring.md](configuring.md)     | Properties (`PROP`), choices (`OPT`), conditions (`COND`), styling (`STYLE`), names (`KEY`), authoring rules (`RULE`)                      |
| Component catalogue (`CAT`)          | [catalogue.md](catalogue.md)         | Layout (`LAY`), display and feedback (`DISP`), inputs (`INP`), selection (`CHO`), navigation (`NAV`)                                       |
| Repeated groups and steps (`FLOW`)   | [flow.md](flow.md)                   | Repeaters (`REP`), steps (`STEP`)                                                                                                          |
| Localization (`LOC`)                 | [localization.md](localization.md)   | Languages (`LANG`), translations (`TRN`), writing direction (`DIR`)                                                                        |
| Actions (`ACT`)                      | [actions.md](actions.md)             | Events (`EVT`), effects (`EFF`), code actions (`CODE`), authoring them (`AUTH`)                                                            |
| Preview (`PREV`)                     | [preview.md](preview.md)             | Using the form (`RUN`), simulated sizes (`VIEW`), answer output (`DATA`)                                                                   |
| Designer workspace (`WORK`)          | [workspace.md](workspace.md)         | Panes (`PANE`), toolbar (`BAR`), narrow layouts (`NARR`), designer-wide behaviour (`SHELL`)                                                |
| Accessibility (`A11Y`)               | [accessibility.md](accessibility.md) | Keyboard (`KBD`), screen readers (`SR`), vision and motion (`VIS`), rendered forms (`FORM`), target and verification (`TGT`)               |
| Embedding and compatibility (`HOST`) | [embedding.md](embedding.md)         | Designer (`DSGN`), renderer (`REND`), theming (`THM`), platforms (`PLAT`), packages (`PKG`)                                                |
| Kits (`KIT`)                         | [kits.md](kits.md)                   | Obligations (`OBL`), switching kits (`SWAP`), custom components (`CUST`)                                                                   |

Interfaces: none proposed yet. The document format, the kit interface and the public API are candidates.

## Completeness summary

Written by the coverage script. Do not edit between the markers.

<!-- srs-summary:start -->

Generated by srs-coverage on 2026-12-23. Do not edit by hand.

| Area             | Accepted | Met | Partial | Not met or regressed | Cannot verify | Not yet verified | Test-verified with a test | Proposed |
| ---------------- | -------- | --- | ------- | -------------------- | ------------- | ---------------- | ------------------------- | -------- |
| accessibility.md | 96       | 22  | 0       | 0                    | 0             | 74               | 30/86                     | 0        |
| actions.md       | 68       | 26  | 0       | 0                    | 0             | 42               | 18/68                     | 0        |
| building.md      | 103      | 34  | 0       | 0                    | 0             | 69               | 38/101                    | 0        |
| catalogue.md     | 68       | 36  | 0       | 0                    | 0             | 32               | 33/68                     | 0        |
| configuring.md   | 109      | 26  | 0       | 0                    | 0             | 83               | 35/107                    | 0        |
| documents.md     | 51       | 10  | 0       | 0                    | 0             | 41               | 22/48                     | 0        |
| embedding.md     | 65       | 9   | 0       | 0                    | 1             | 55               | 20/53                     | 0        |
| filling.md       | 32       | 4   | 0       | 0                    | 0             | 28               | 7/31                      | 0        |
| flow.md          | 56       | 9   | 0       | 0                    | 0             | 47               | 6/56                      | 0        |
| kits.md          | 53       | 15  | 0       | 0                    | 0             | 38               | 14/49                     | 0        |
| localization.md  | 48       | 13  | 0       | 0                    | 0             | 35               | 15/48                     | 0        |
| preview.md       | 59       | 23  | 0       | 0                    | 0             | 36               | 24/59                     | 0        |
| security.md      | 35       | 7   | 0       | 0                    | 0             | 28               | 8/31                      | 0        |
| validation.md    | 55       | 7   | 0       | 0                    | 0             | 48               | 13/55                     | 0        |
| workspace.md     | 64       | 23  | 0       | 0                    | 0             | 41               | 27/63                     | 0        |
| **Total**        | 962      | 264 | 0       | 0                    | 1             | 697              | 310/923                   | 0        |

<!-- srs-summary:end -->

## Change log

Newest first. One line per decision: the date, what moved, and the developer's words.

- 2026-12-22: Accepted WORK-NARR-14, WORK-NARR-15, WORK-NARR-16, relayed by the manager session. Undo, Redo and Validate stay in the More drawer, and every width under 960 pixels gets the one row, tablets included. "A: keep in the drawer" "A: yes, tablets too"
- 2026-12-22: Accepted PREV-RUN-36, and superseded PREV-RUN-35 by it, relayed by the manager session. "A: accept it"
- 2026-12-22: Proposed WORK-NARR-14, WORK-NARR-15 and WORK-NARR-16, one row of controls and a drawer in a narrow layout's Preview (issue 816).
- 2026-12-22: Proposed PREV-RUN-36, to supersede PREV-RUN-35, whose words also cover a component whose change action checks the answers.
- 2026-12-22: Accepted HOST-DSGN-20, HOST-DSGN-21, HOST-DSGN-22, A11Y-SR-26, KIT-CUST-17, KIT-CUST-18, KIT-CUST-19, KIT-CUST-20, relayed by the manager session. "A: accept all eight"
- 2026-12-22: Accepted PREV-RUN-35, relayed by the manager session. "A: accept it"
- 2026-12-22: Accepted KIT-CUST-16, relayed by the manager session. "A: accept it"
- 2026-12-22: Kept CAT-INP-17 as it is. That the Material UI kit states a Select's purpose on a hidden input is listed as a gap in docs/accessibility-conformance.md, relayed by the manager session. "A: yes, document it"
- 2026-12-22: Proposed KIT-CUST-17, KIT-CUST-18, KIT-CUST-19 and KIT-CUST-20, a kit's names in another language, and reworded the proposed KIT-CUST-16, whose names were all in the one language the kit states.
- 2026-12-22: Proposed HOST-DSGN-20, HOST-DSGN-21 and HOST-DSGN-22, and reworded the proposed A11Y-SR-26, which said the interface is in English (issue 801).
- 2026-12-22: Accepted A11Y-KBD-17, A11Y-KBD-18, A11Y-KBD-19, A11Y-SR-25, A11Y-SR-27, A11Y-VIS-13, A11Y-VIS-14, A11Y-FORM-30, A11Y-FORM-31, A11Y-FORM-32, A11Y-FORM-33, ACT-CODE-14, ACT-AUTH-31, BUILD-SEL-23, BUILD-SEL-24, BUILD-TREE-17, BUILD-TREE-18, BUILD-TREE-19, CAT-INP-16, CAT-INP-17, CONF-COND-15, CONF-COND-16, CONF-COND-17, CONF-COND-18, CONF-RULE-23, CONF-RULE-24, CONF-RULE-26, DOC-LOAD-18, DOC-SCH-19, HOST-REND-09, HOST-REND-10, HOST-PKG-13, HOST-PKG-14, FILL-ERR-06, FILL-RES-09, FLOW-REP-31, LOC-DIR-08, SEC-DOCS-13, VAL-MSG-08, VAL-MSG-09, VAL-SRV-10, VAL-SRV-11, WORK-PANE-28, WORK-SHELL-13, WORK-SHELL-14, relayed by the manager session. DOC-SCH-19 was reworded to say Unicode code points before acceptance. Three rows of the batch stay Proposed: A11Y-SR-26, because the decision to make the designer's own interface translatable changes what it should say, and KIT-CUST-16 and PREV-RUN-35, reworded because they claimed more than the designer does. "A: accept all 48"
- 2026-12-22: Dropped the proposed Out of scope line that kept the designer's own interface in English only, relayed by the manager session. "B: make translatable"
- 2026-12-22: Accepted LOC-LANG-23, and superseded LOC-LANG-03 by it, relayed by the manager session. LOC-LANG-23 lets a language's name be empty; LOC-LANG-09 says what is shown then. "A: allow empty"
- 2026-12-22: Accepted CONF-PROP-27, relayed by the manager session. CONF-PROP-12 stays. "A: keep the button"
- 2026-12-22: Accepted WORK-SHELL-11, WORK-SHELL-12, and superseded WORK-SHELL-03 by WORK-SHELL-11, relayed by the manager session. WORK-SHELL-12 covers the drawers WORK-SHELL-03 took in. "A: yes"
- 2026-12-22: Accepted SEC-LIM-10, and superseded SEC-LIM-07 by it, relayed by the manager session. "A: count as one"
- 2026-12-22: Accepted DOC-LOAD-19, SEC-LIM-11, BUILD-TREE-16, WORK-SHELL-15, and superseded DOC-LOAD-16 by DOC-LOAD-19 and SEC-LIM-03 by SEC-LIM-11, relayed by the manager session. The first three were reworded from 24 to 16 before acceptance. "A: 16 levels"
- 2026-12-22: Accepted BUILD-PAL-14, and superseded BUILD-PAL-06 by it, relayed by the manager session. "A: right after it"
- 2026-12-22: Accepted BUILD-PAL-15, BUILD-PAL-16, and superseded BUILD-PAL-07 by BUILD-PAL-15 and BUILD-PAL-05 by BUILD-PAL-16, relayed by the manager session. "A: above Send"
- 2026-12-22: Accepted CONF-RULE-27, superseded CONF-RULE-04 by it, and rejected CONF-RULE-25, which it includes, relayed by the manager session. "A: allow both"
- 2026-12-22: Accepted ACT-EFF-13, and superseded ACT-EFF-05 by it, relayed by the manager session. "A: Set website value"
- 2026-12-21: Proposed A11Y-FORM-33 (issue 764) and BUILD-TREE-19 (issue 765).
- 2026-12-21: Proposed BUILD-SEL-24, BUILD-TREE-18 and WORK-PANE-28 (issue 751).
- 2026-12-21: Proposed HOST-REND-10 (issue 710).
- 2026-12-21: Proposed VAL-MSG-08 (issue 763) and VAL-MSG-09 (issue 773).
- 2026-12-21: Proposed VAL-SRV-10 and VAL-SRV-11 (issue 668), HOST-PKG-13 (issue 669) and HOST-PKG-14 (issue 675).
- 2026-12-21: Proposed A11Y-KBD-17, A11Y-KBD-18 and A11Y-KBD-19 (issue 761).
- 2026-12-21: Proposed ACT-EFF-13, to replace ACT-EFF-05, and CONF-COND-18 (issue 746).
- 2026-12-21: Proposed HOST-REND-09 (issue 611), FILL-RES-09 (issue 613), ACT-CODE-14 (issue 663), FILL-ERR-06 and PREV-RUN-35 (issue 731), and WORK-SHELL-14 (issue 743).
- 2026-12-21: Proposed BUILD-SEL-23, BUILD-TREE-17, CONF-COND-17, CONF-RULE-26 and ACT-AUTH-31 (issues 705 and 708), and LOC-DIR-08 (issue 655).
- 2026-12-21: Proposed A11Y-SR-26 and A11Y-SR-27 (issue 753), and KIT-CUST-16 (issue 757).
- 2026-12-21: Proposed SEC-DOCS-13.
- 2026-12-21: Proposed WORK-SHELL-15 (issue 747).
- 2026-12-21: Proposed DOC-LOAD-19 and SEC-LIM-11, and lowered the limit in Proposed BUILD-TREE-16 to 24 to match.
- 2026-12-21: Proposed DOC-SCH-19.
- 2026-12-21: Proposed translating the designer's own interface for Out of scope (issue 673).
- 2026-12-21: Proposed BUILD-PAL-14, BUILD-PAL-15 and BUILD-PAL-16, to replace BUILD-PAL-06, BUILD-PAL-07 and BUILD-PAL-05 (issue 707).
- 2026-12-21: Proposed WORK-SHELL-11 and WORK-SHELL-12 (issue 588), and WORK-SHELL-13 (issue 699).
- 2026-12-21: Proposed SEC-LIM-10 (issue 575).
- 2026-12-21: Proposed DOC-LOAD-18 (issue 674).
- 2026-12-21: Proposed BUILD-TREE-16 (issue 610).
- 2026-12-21: Proposed CONF-COND-15, CONF-COND-16, CONF-RULE-23 (issue 709) and CONF-RULE-24 (issue 631).
- 2026-12-21: Proposed A11Y-FORM-30 (issue 697) and FLOW-REP-31 (issue 704).
- 2026-12-21: Proposed CONF-PROP-27 (issue 706) and A11Y-SR-25 (issue 641).
- 2026-12-21: Proposed CONF-RULE-25 (issue 652).
- 2026-12-21: Proposed A11Y-FORM-32 (issue 779).
- 2026-12-21: Proposed A11Y-VIS-13 and A11Y-VIS-14 (issue 755), CAT-INP-16 and CAT-INP-17 (issue 752), and A11Y-FORM-31 (issue 762).
- 2026-12-10: Superseded A11Y-FORM-09 by A11Y-FORM-29, relayed by the manager session (issue 462). A11Y-FORM-29 names the condition A11Y-FORM-09 left out: forms in separate React roots stay apart only when the roots share one id counter or the host gives each its own identifier prefix (HOST-REND-08). "Yes, all as recommended"
- 2026-12-10: Accepted A11Y-SR-24, A11Y-VIS-10, A11Y-VIS-11, A11Y-VIS-12, A11Y-FORM-27, A11Y-FORM-28, A11Y-FORM-29, BUILD-DND-22, CONF-OPT-10, CONF-OPT-11, CONF-RULE-21, CONF-RULE-22, DOC-LOAD-17, DOC-SCH-11, DOC-SCH-12, DOC-SCH-13, DOC-SCH-15, DOC-SCH-16, DOC-SCH-17, DOC-SCH-18, FILL-ANS-09, HOST-REND-08, HOST-THM-17, LOC-TRN-19, VAL-RULE-22, WORK-SHELL-10, relayed by the manager session. CONF-RULE-22, DOC-SCH-17, FILL-ANS-09, VAL-RULE-22 and WORK-SHELL-10 were reworded before acceptance. "Yes, all as recommended"
- 2026-12-10: Rejected DOC-SCH-14 as a duplicate of DOC-SCH-15 and LOC-TRN-18 as a duplicate of LOC-TRN-19, relayed by the manager session. "Yes, all as recommended"
- 2026-12-10: Proposed DOC-SCH-18 (issue 571).
- 2026-12-09: Proposed DOC-SCH-17 (issue 562).
- 2026-12-09: Proposed DOC-SCH-16 (issue 560).
- 2026-12-09: Proposed DOC-SCH-15 (issue 556).
- 2026-12-08: Proposed A11Y-VIS-12, relayed by the manager session (issue 536). "Yes, take both picks"
- 2026-12-08: Superseded CONF-STYLE-03 by CONF-STYLE-18, relayed by the manager session (issue 412). CONF-STYLE-18 covers only device choices: the Style tab opens on styling for every width while the canvas shows desktop. "Yes, take both picks"
- 2026-12-08: Accepted CONF-STYLE-18, relayed by the manager session (issue 412). "Yes, take both picks"
- 2026-12-08: Proposed LOC-TRN-19 (issue 504).
- 2026-12-08: Proposed A11Y-SR-24 (issue 450).
- 2026-12-08: Proposed LOC-TRN-18 (issue 449).
- 2026-12-08: Proposed A11Y-VIS-11 (issue 521).
- 2026-12-08: Proposed A11Y-FORM-28 (issue 490).
- 2026-12-08: Proposed A11Y-VIS-10 (issue 396).
- 2026-12-08: Accepted CAT-CHO-02, CAT-CHO-04, deferred since 2026-11-25 until the choice data type was decided (issue 256, now decided by CONF-OPT-09). "Accept both"
- 2026-12-08: Accepted CONF-OPT-09, CONF-RULE-16, CONF-RULE-17, CONF-RULE-18, CONF-RULE-19, CONF-RULE-20. "Yes, go ahead with all three"
- 2026-12-08: Superseded DOC-SCH-06 by DOC-SCH-10, relayed by the manager session (issue 288). "Yes, accept both"
- 2026-12-08: Accepted DOC-SCH-10, VAL-RULE-21, relayed by the manager session (issue 288). "Yes, accept both"
- 2026-12-07: Superseded CONF-PROP-05 by CONF-PROP-25, CONF-PROP-09 by CONF-PROP-26, CONF-STYLE-08 by CONF-STYLE-17, CONF-COND-01 by CONF-COND-14, CONF-RULE-09 by CONF-RULE-15, ACT-AUTH-10 by ACT-AUTH-27, ACT-AUTH-18 by ACT-AUTH-28, ACT-AUTH-23 by ACT-AUTH-29, DOC-JSON-04 by DOC-JSON-14, HOST-DSGN-17 by HOST-DSGN-18, A11Y-SR-08 by A11Y-SR-22, A11Y-TGT-05 by A11Y-TGT-06, KIT-OBL-14 by KIT-OBL-27, KIT-CUST-05 by KIT-CUST-14, WORK-NARR-11 by WORK-NARR-12, relayed by the manager session. "Yes, accept them"
- 2026-12-07: Accepted A11Y-SR-22, A11Y-SR-23, A11Y-TGT-06, ACT-AUTH-27, ACT-AUTH-28, ACT-AUTH-29, ACT-AUTH-30, CONF-PROP-25, CONF-PROP-26, CONF-COND-14, CONF-STYLE-17, CONF-RULE-15, DOC-JSON-14, HOST-DSGN-18, HOST-DSGN-19, KIT-OBL-27, KIT-CUST-14, KIT-CUST-15, WORK-NARR-12, WORK-NARR-13, relayed by the manager session. "Yes, accept them"
- 2026-12-07: Accepted HOST-DSGN-15, HOST-DSGN-16, HOST-DSGN-17, KIT-CUST-13, relayed by the manager session. "Yes, both"
- 2026-12-07: Proposed HOST-DSGN-15, HOST-DSGN-16, HOST-DSGN-17 and KIT-CUST-13. Corrected docs/accessibility.md, docs/spec/04-shell.md, docs/spec/02-kit-contract.md and docs/BETA_REVIEW.md to match A11Y-VIS-09, A11Y-SR-10, A11Y-KBD-06, A11Y-KBD-13, KIT-OBL-14, KIT-OBL-15 and HOST-PLAT-01. "Yes, as you picked"
- 2026-12-07: Accepted the Scope and Out of scope sections as written. "Yes, as you picked"
- 2026-12-07: Deferred HOST-DSGN-14 and HOST-REND-07. "Yes, as you picked"
- 2026-12-07: Accepted A11Y-KBD-01, A11Y-KBD-02, A11Y-KBD-03, A11Y-KBD-04, A11Y-KBD-05, A11Y-KBD-06, A11Y-KBD-07, A11Y-KBD-08, A11Y-KBD-09, A11Y-KBD-10, A11Y-KBD-11, A11Y-KBD-12, A11Y-KBD-13, A11Y-KBD-14, A11Y-KBD-15, A11Y-KBD-16, A11Y-SR-01, A11Y-SR-02, A11Y-SR-03, A11Y-SR-04, A11Y-SR-05, A11Y-SR-06, A11Y-SR-07, A11Y-SR-08, A11Y-SR-09, A11Y-SR-10, A11Y-SR-11, A11Y-SR-12, A11Y-SR-13, A11Y-SR-14, A11Y-SR-15, A11Y-SR-16, A11Y-SR-17, A11Y-SR-18, A11Y-SR-19, A11Y-SR-20, A11Y-SR-21, A11Y-VIS-01, A11Y-VIS-02, A11Y-VIS-03, A11Y-VIS-04, A11Y-VIS-05, A11Y-VIS-06, A11Y-VIS-07, A11Y-VIS-08, A11Y-VIS-09, A11Y-FORM-01, A11Y-FORM-02, A11Y-FORM-03, A11Y-FORM-04, A11Y-FORM-05, A11Y-FORM-06, A11Y-FORM-07, A11Y-FORM-08, A11Y-FORM-09, A11Y-FORM-10, A11Y-FORM-11, A11Y-FORM-12, A11Y-FORM-13, A11Y-FORM-14, A11Y-FORM-15, A11Y-FORM-16, A11Y-FORM-17, A11Y-FORM-18, A11Y-FORM-19, A11Y-FORM-20, A11Y-FORM-21, A11Y-FORM-22, A11Y-FORM-23, A11Y-FORM-24, A11Y-FORM-25, A11Y-FORM-26, A11Y-TGT-01, A11Y-TGT-02, A11Y-TGT-03, A11Y-TGT-04, A11Y-TGT-05, HOST-DSGN-01, HOST-DSGN-02, HOST-DSGN-03, HOST-DSGN-04, HOST-DSGN-05, HOST-DSGN-06, HOST-DSGN-07, HOST-DSGN-08, HOST-DSGN-09, HOST-DSGN-10, HOST-DSGN-11, HOST-DSGN-12, HOST-DSGN-13, HOST-REND-01, HOST-REND-02, HOST-REND-03, HOST-REND-04, HOST-REND-05, HOST-REND-06, HOST-THM-01, HOST-THM-02, HOST-THM-03, HOST-THM-04, HOST-THM-05, HOST-THM-06, HOST-THM-07, HOST-THM-08, HOST-THM-09, HOST-THM-10, HOST-THM-11, HOST-THM-12, HOST-THM-13, HOST-THM-14, HOST-THM-15, HOST-THM-16, HOST-PLAT-01, HOST-PLAT-02, HOST-PLAT-03, HOST-PLAT-04, HOST-PLAT-05, HOST-PKG-01, HOST-PKG-02, HOST-PKG-03, HOST-PKG-04, HOST-PKG-05, HOST-PKG-06, HOST-PKG-07, HOST-PKG-08, HOST-PKG-09, HOST-PKG-10, HOST-PKG-11, HOST-PKG-12, KIT-OBL-01, KIT-OBL-02, KIT-OBL-03, KIT-OBL-04, KIT-OBL-05, KIT-OBL-06, KIT-OBL-07, KIT-OBL-08, KIT-OBL-09, KIT-OBL-10, KIT-OBL-11, KIT-OBL-12, KIT-OBL-13, KIT-OBL-14, KIT-OBL-15, KIT-OBL-16, KIT-OBL-17, KIT-OBL-18, KIT-OBL-19, KIT-OBL-20, KIT-OBL-21, KIT-OBL-22, KIT-OBL-23, KIT-OBL-24, KIT-OBL-25, KIT-OBL-26, KIT-SWAP-01, KIT-SWAP-02, KIT-SWAP-03, KIT-SWAP-04, KIT-SWAP-05, KIT-SWAP-06, KIT-SWAP-07, KIT-SWAP-08, KIT-CUST-01, KIT-CUST-02, KIT-CUST-03, KIT-CUST-04, KIT-CUST-05, KIT-CUST-06, KIT-CUST-07, KIT-CUST-08, KIT-CUST-09, KIT-CUST-10, KIT-CUST-11, KIT-CUST-12. "Yes, as you picked"
- 2026-11-25: Decided that below 960px the panes become drawers and full authoring is not required, by accepting the WORK-NARR rows. Corrected docs/spec/04-shell.md and docs/spec/09-actions.md to match WORK-BAR-06, PREV-VIEW-01 and ACT-AUTH-24. "Yes, as you picked"
- 2026-11-25: Rejected WORK-SHELL-04 as a duplicate of PREV-RUN-07. "Yes, as you picked"
- 2026-11-25: Accepted ACT-EVT-01, ACT-EVT-02, ACT-EVT-03, ACT-EVT-04, ACT-EVT-05, ACT-EVT-06, ACT-EVT-07, ACT-EVT-08, ACT-EVT-09, ACT-EVT-10, ACT-EVT-11, ACT-EVT-12, ACT-EVT-13, ACT-EVT-14, ACT-EFF-01, ACT-EFF-02, ACT-EFF-03, ACT-EFF-04, ACT-EFF-05, ACT-EFF-06, ACT-EFF-07, ACT-EFF-08, ACT-EFF-09, ACT-EFF-10, ACT-EFF-11, ACT-EFF-12, ACT-CODE-01, ACT-CODE-02, ACT-CODE-03, ACT-CODE-04, ACT-CODE-05, ACT-CODE-06, ACT-CODE-07, ACT-CODE-08, ACT-CODE-09, ACT-CODE-10, ACT-CODE-11, ACT-CODE-12, ACT-CODE-13, ACT-AUTH-01, ACT-AUTH-02, ACT-AUTH-03, ACT-AUTH-04, ACT-AUTH-05, ACT-AUTH-06, ACT-AUTH-07, ACT-AUTH-08, ACT-AUTH-09, ACT-AUTH-10, ACT-AUTH-11, ACT-AUTH-12, ACT-AUTH-13, ACT-AUTH-14, ACT-AUTH-15, ACT-AUTH-16, ACT-AUTH-17, ACT-AUTH-18, ACT-AUTH-19, ACT-AUTH-20, ACT-AUTH-21, ACT-AUTH-22, ACT-AUTH-23, ACT-AUTH-24, ACT-AUTH-25, ACT-AUTH-26, CONF-PROP-24, CONF-KEY-16, PREV-RUN-01, PREV-RUN-02, PREV-RUN-03, PREV-RUN-04, PREV-RUN-05, PREV-RUN-06, PREV-RUN-07, PREV-RUN-08, PREV-RUN-09, PREV-RUN-10, PREV-RUN-11, PREV-RUN-12, PREV-RUN-13, PREV-RUN-14, PREV-RUN-15, PREV-RUN-16, PREV-RUN-17, PREV-RUN-18, PREV-RUN-19, PREV-RUN-20, PREV-RUN-21, PREV-RUN-22, PREV-RUN-23, PREV-RUN-24, PREV-RUN-25, PREV-RUN-26, PREV-RUN-27, PREV-RUN-28, PREV-RUN-29, PREV-RUN-30, PREV-RUN-31, PREV-RUN-32, PREV-RUN-33, PREV-RUN-34, PREV-VIEW-01, PREV-VIEW-02, PREV-VIEW-03, PREV-VIEW-04, PREV-VIEW-05, PREV-VIEW-06, PREV-VIEW-07, PREV-VIEW-08, PREV-VIEW-09, PREV-VIEW-10, PREV-VIEW-11, PREV-VIEW-12, PREV-VIEW-13, PREV-DATA-01, PREV-DATA-02, PREV-DATA-03, PREV-DATA-04, PREV-DATA-05, PREV-DATA-06, PREV-DATA-07, PREV-DATA-08, PREV-DATA-09, PREV-DATA-10, PREV-DATA-11, VAL-RULE-19, VAL-RULE-20, WORK-PANE-01, WORK-PANE-02, WORK-PANE-03, WORK-PANE-04, WORK-PANE-05, WORK-PANE-06, WORK-PANE-07, WORK-PANE-08, WORK-PANE-09, WORK-PANE-10, WORK-PANE-11, WORK-PANE-12, WORK-PANE-13, WORK-PANE-14, WORK-PANE-15, WORK-PANE-16, WORK-PANE-17, WORK-PANE-18, WORK-PANE-19, WORK-PANE-20, WORK-PANE-21, WORK-PANE-22, WORK-PANE-23, WORK-PANE-24, WORK-PANE-25, WORK-PANE-26, WORK-PANE-27, WORK-BAR-01, WORK-BAR-02, WORK-BAR-03, WORK-BAR-04, WORK-BAR-05, WORK-BAR-06, WORK-BAR-07, WORK-BAR-08, WORK-NARR-01, WORK-NARR-02, WORK-NARR-03, WORK-NARR-04, WORK-NARR-05, WORK-NARR-06, WORK-NARR-07, WORK-NARR-08, WORK-NARR-09, WORK-NARR-10, WORK-NARR-11, WORK-SHELL-01, WORK-SHELL-02, WORK-SHELL-03, WORK-SHELL-05, WORK-SHELL-06, WORK-SHELL-07, WORK-SHELL-08, WORK-SHELL-09. "Yes, as you picked"
- 2026-11-25: Proposed VAL-RULE-19, VAL-RULE-20 and CONF-KEY-16, and added tooltip, embedded form, slot and raw typography to Out of scope. Corrected docs/spec/06-inspector.md and docs/accessibility.md to match CONF-COND-13 and BUILD-TREE-05. "Yes, as you picked"
- 2026-11-25: Deferred BUILD-DND-21 until a test drives touch, and CAT-CHO-02, CAT-CHO-04 until the spec decides the Select and Radio group data type. "Yes, as you picked"
- 2026-11-25: Accepted BUILD-PAL-01, BUILD-PAL-02, BUILD-PAL-03, BUILD-PAL-04, BUILD-PAL-05, BUILD-PAL-06, BUILD-PAL-07, BUILD-PAL-08, BUILD-PAL-09, BUILD-PAL-10, BUILD-PAL-11, BUILD-PAL-12, BUILD-PAL-13, BUILD-SEL-01, BUILD-SEL-02, BUILD-SEL-03, BUILD-SEL-04, BUILD-SEL-05, BUILD-SEL-06, BUILD-SEL-07, BUILD-SEL-08, BUILD-SEL-09, BUILD-SEL-10, BUILD-SEL-11, BUILD-SEL-12, BUILD-SEL-13, BUILD-SEL-14, BUILD-SEL-15, BUILD-SEL-16, BUILD-SEL-17, BUILD-SEL-18, BUILD-SEL-19, BUILD-SEL-20, BUILD-SEL-21, BUILD-SEL-22, BUILD-DND-01, BUILD-DND-02, BUILD-DND-03, BUILD-DND-04, BUILD-DND-05, BUILD-DND-06, BUILD-DND-07, BUILD-DND-08, BUILD-DND-09, BUILD-DND-10, BUILD-DND-11, BUILD-DND-12, BUILD-DND-13, BUILD-DND-14, BUILD-DND-15, BUILD-DND-16, BUILD-DND-17, BUILD-DND-18, BUILD-DND-19, BUILD-DND-20, BUILD-TREE-01, BUILD-TREE-02, BUILD-TREE-03, BUILD-TREE-04, BUILD-TREE-05, BUILD-TREE-06, BUILD-TREE-07, BUILD-TREE-08, BUILD-TREE-09, BUILD-TREE-10, BUILD-TREE-11, BUILD-TREE-12, BUILD-TREE-13, BUILD-TREE-14, BUILD-TREE-15, BUILD-UNDO-01, BUILD-UNDO-02, BUILD-UNDO-03, BUILD-UNDO-04, BUILD-UNDO-05, BUILD-UNDO-06, BUILD-UNDO-07, BUILD-UNDO-08, BUILD-UNDO-09, BUILD-UNDO-10, BUILD-UNDO-11, BUILD-UNDO-12, BUILD-UNDO-13, BUILD-UNDO-14, BUILD-UNDO-15, BUILD-CANV-01, BUILD-CANV-02, BUILD-CANV-03, BUILD-CANV-04, BUILD-CANV-05, BUILD-CANV-06, BUILD-CANV-07, BUILD-CANV-08, BUILD-CANV-09, BUILD-CANV-10, BUILD-CANV-11, CONF-PROP-01, CONF-PROP-02, CONF-PROP-03, CONF-PROP-04, CONF-PROP-05, CONF-PROP-06, CONF-PROP-07, CONF-PROP-08, CONF-PROP-09, CONF-PROP-10, CONF-PROP-11, CONF-PROP-12, CONF-PROP-13, CONF-PROP-14, CONF-PROP-15, CONF-PROP-16, CONF-PROP-17, CONF-PROP-18, CONF-PROP-19, CONF-PROP-20, CONF-PROP-21, CONF-PROP-22, CONF-PROP-23, CONF-OPT-01, CONF-OPT-02, CONF-OPT-03, CONF-OPT-04, CONF-OPT-05, CONF-OPT-06, CONF-OPT-07, CONF-OPT-08, CONF-COND-01, CONF-COND-02, CONF-COND-03, CONF-COND-04, CONF-COND-05, CONF-COND-06, CONF-COND-07, CONF-COND-08, CONF-COND-09, CONF-COND-10, CONF-COND-11, CONF-COND-12, CONF-COND-13, CONF-STYLE-01, CONF-STYLE-02, CONF-STYLE-03, CONF-STYLE-04, CONF-STYLE-05, CONF-STYLE-06, CONF-STYLE-07, CONF-STYLE-08, CONF-STYLE-09, CONF-STYLE-10, CONF-STYLE-11, CONF-STYLE-12, CONF-STYLE-13, CONF-STYLE-14, CONF-STYLE-15, CONF-STYLE-16, CONF-KEY-01, CONF-KEY-02, CONF-KEY-03, CONF-KEY-04, CONF-KEY-05, CONF-KEY-06, CONF-KEY-07, CONF-KEY-08, CONF-KEY-09, CONF-KEY-10, CONF-KEY-11, CONF-KEY-12, CONF-KEY-13, CONF-KEY-14, CONF-KEY-15, CONF-RULE-01, CONF-RULE-02, CONF-RULE-03, CONF-RULE-04, CONF-RULE-05, CONF-RULE-06, CONF-RULE-07, CONF-RULE-08, CONF-RULE-09, CONF-RULE-10, CONF-RULE-11, CONF-RULE-12, CONF-RULE-13, CONF-RULE-14, CAT-LAY-01, CAT-LAY-02, CAT-LAY-03, CAT-LAY-04, CAT-LAY-05, CAT-LAY-06, CAT-LAY-07, CAT-LAY-08, CAT-LAY-09, CAT-LAY-10, CAT-LAY-11, CAT-LAY-12, CAT-LAY-13, CAT-LAY-14, CAT-LAY-15, CAT-LAY-16, CAT-LAY-17, CAT-LAY-18, CAT-DISP-01, CAT-DISP-02, CAT-DISP-03, CAT-DISP-04, CAT-DISP-05, CAT-DISP-06, CAT-DISP-07, CAT-DISP-08, CAT-DISP-09, CAT-DISP-10, CAT-DISP-11, CAT-DISP-12, CAT-DISP-13, CAT-DISP-14, CAT-DISP-15, CAT-INP-01, CAT-INP-02, CAT-INP-03, CAT-INP-04, CAT-INP-05, CAT-INP-06, CAT-INP-07, CAT-INP-08, CAT-INP-09, CAT-INP-10, CAT-INP-11, CAT-INP-12, CAT-INP-13, CAT-INP-14, CAT-INP-15, CAT-CHO-01, CAT-CHO-03, CAT-CHO-05, CAT-CHO-06, CAT-CHO-07, CAT-CHO-08, CAT-CHO-09, CAT-CHO-10, CAT-CHO-11, CAT-CHO-12, CAT-NAV-01, CAT-NAV-02, CAT-NAV-03, CAT-NAV-04, CAT-NAV-05, CAT-NAV-06, FLOW-REP-01, FLOW-REP-02, FLOW-REP-03, FLOW-REP-04, FLOW-REP-05, FLOW-REP-06, FLOW-REP-07, FLOW-REP-08, FLOW-REP-09, FLOW-REP-10, FLOW-REP-11, FLOW-REP-12, FLOW-REP-13, FLOW-REP-14, FLOW-REP-15, FLOW-REP-16, FLOW-REP-17, FLOW-REP-18, FLOW-REP-19, FLOW-REP-20, FLOW-REP-21, FLOW-REP-22, FLOW-REP-23, FLOW-REP-24, FLOW-REP-25, FLOW-REP-26, FLOW-REP-27, FLOW-REP-28, FLOW-REP-29, FLOW-REP-30, FLOW-STEP-01, FLOW-STEP-02, FLOW-STEP-03, FLOW-STEP-04, FLOW-STEP-05, FLOW-STEP-06, FLOW-STEP-07, FLOW-STEP-08, FLOW-STEP-09, FLOW-STEP-10, FLOW-STEP-11, FLOW-STEP-12, FLOW-STEP-13, FLOW-STEP-14, FLOW-STEP-15, FLOW-STEP-16, FLOW-STEP-17, FLOW-STEP-18, FLOW-STEP-19, FLOW-STEP-20, FLOW-STEP-21, FLOW-STEP-22, FLOW-STEP-23, FLOW-STEP-24, FLOW-STEP-25, LOC-LANG-01, LOC-LANG-02, LOC-LANG-03, LOC-LANG-04, LOC-LANG-05, LOC-LANG-06, LOC-LANG-07, LOC-LANG-08, LOC-LANG-09, LOC-LANG-10, LOC-LANG-11, LOC-LANG-12, LOC-LANG-13, LOC-LANG-14, LOC-LANG-15, LOC-LANG-16, LOC-LANG-17, LOC-LANG-18, LOC-LANG-19, LOC-LANG-20, LOC-LANG-21, LOC-LANG-22, LOC-TRN-01, LOC-TRN-02, LOC-TRN-03, LOC-TRN-04, LOC-TRN-05, LOC-TRN-06, LOC-TRN-07, LOC-TRN-08, LOC-TRN-09, LOC-TRN-10, LOC-TRN-11, LOC-TRN-12, LOC-TRN-13, LOC-TRN-14, LOC-TRN-15, LOC-TRN-16, LOC-TRN-17, LOC-DIR-01, LOC-DIR-02, LOC-DIR-03, LOC-DIR-04, LOC-DIR-05, LOC-DIR-06, LOC-DIR-07. LOC-TRN-09 was reworded before acceptance. "Yes, as you picked"
- 2026-11-25: Deferred DOC-LOAD-03 until a second document version exists and SEC-CODE-06 until a document states the limit. "Yes, accept those"
- 2026-11-25: Accepted FILL-ANS-01, FILL-ANS-02, FILL-ANS-03, FILL-ANS-04, FILL-ANS-05, FILL-ANS-06, FILL-ANS-07, FILL-ANS-08, FILL-ERR-01, FILL-ERR-02, FILL-ERR-03, FILL-ERR-04, FILL-ERR-05, FILL-SUB-01, FILL-SUB-02, FILL-SUB-03, FILL-SUB-04, FILL-SUB-05, FILL-SUB-06, FILL-SUB-07, FILL-SUB-08, FILL-RES-01, FILL-RES-02, FILL-RES-03, FILL-RES-04, FILL-RES-05, FILL-RES-06, FILL-RES-07, FILL-RES-08, VAL-RULE-01, VAL-RULE-02, VAL-RULE-03, VAL-RULE-04, VAL-RULE-05, VAL-RULE-06, VAL-RULE-07, VAL-RULE-08, VAL-RULE-09, VAL-RULE-10, VAL-RULE-11, VAL-RULE-12, VAL-RULE-13, VAL-RULE-14, VAL-RULE-15, VAL-RULE-16, VAL-RULE-17, VAL-RULE-18, VAL-WHEN-01, VAL-WHEN-02, VAL-WHEN-03, VAL-WHEN-04, VAL-WHEN-05, VAL-WHEN-06, VAL-WHEN-07, VAL-WHEN-08, VAL-WHEN-09, VAL-WHEN-10, VAL-WHEN-11, VAL-WHEN-12, VAL-WHEN-13, VAL-MSG-01, VAL-MSG-02, VAL-MSG-03, VAL-MSG-04, VAL-MSG-05, VAL-MSG-06, VAL-MSG-07, VAL-SRV-01, VAL-SRV-02, VAL-SRV-03, VAL-SRV-04, VAL-SRV-05, VAL-SRV-06, VAL-SRV-07, VAL-SRV-08, VAL-SRV-09, DOC-LOAD-01, DOC-LOAD-02, DOC-LOAD-04, DOC-LOAD-05, DOC-LOAD-06, DOC-LOAD-07, DOC-LOAD-08, DOC-LOAD-09, DOC-LOAD-10, DOC-LOAD-11, DOC-LOAD-12, DOC-LOAD-13, DOC-LOAD-14, DOC-LOAD-15, DOC-LOAD-16, DOC-JSON-01, DOC-JSON-02, DOC-JSON-03, DOC-JSON-04, DOC-JSON-05, DOC-JSON-06, DOC-JSON-07, DOC-JSON-08, DOC-JSON-09, DOC-JSON-10, DOC-JSON-11, DOC-JSON-12, DOC-JSON-13, DOC-SCH-01, DOC-SCH-02, DOC-SCH-03, DOC-SCH-04, DOC-SCH-05, DOC-SCH-06, DOC-SCH-07, DOC-SCH-08, DOC-SCH-09, DOC-SAVE-01, DOC-SAVE-02, DOC-SAVE-03, DOC-SAVE-04, SEC-DOCS-01, SEC-DOCS-02, SEC-DOCS-03, SEC-DOCS-04, SEC-DOCS-05, SEC-DOCS-06, SEC-DOCS-07, SEC-DOCS-08, SEC-DOCS-09, SEC-DOCS-10, SEC-DOCS-11, SEC-DOCS-12, SEC-CODE-01, SEC-CODE-02, SEC-CODE-03, SEC-CODE-04, SEC-CODE-05, SEC-DATA-01, SEC-DATA-02, SEC-DATA-03, SEC-DATA-04, SEC-DATA-05, SEC-DATA-06, SEC-DATA-07, SEC-DATA-08, SEC-LIM-01, SEC-LIM-02, SEC-LIM-03, SEC-LIM-04, SEC-LIM-05, SEC-LIM-06, SEC-LIM-07, SEC-LIM-08, SEC-LIM-09. "Yes, accept those"
- 2026-11-25: Confirmed the list of 15 areas and asked for the first four to be drafted (FILL, VAL, DOC, SEC). "Yes, draft them"
- 2026-11-25: Decided that where an SRS row and `docs/spec` disagree, the SRS row decides. "SRS wins"
- 2026-11-25: Created. Scope, Out of scope and Areas were proposals.
