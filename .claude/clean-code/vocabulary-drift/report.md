**Decisions from the last run (2026-11-25), checked at the pinned commit:** `settled.jsonl` does not exist, so all 25 items of the last decision list have no settled record. Each is still open or was settled without a record; the owner says which. Neither of the two drafted lint entries (`faults`, `*Pane*`) is in `eslint.config.js`. The items carry forward below, numbered as before; item 25 is new and the old item 25 is now 26.

```
Vocabulary audit: willowforms  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/vocabulary-drift/   Work folder: session scratch folder outside the repo (path withheld, public repo)
Since last run: 66 reused, 27 rejudged, 1 added, 0 removed
Coverage: 14 surface/extension groups, 0 failed, 0 problems   PASS
Sites: 12187 (code 5000, doc 5010, route 6, schema 289, type 903, ui 979)   Terms: 3475   Tokens: 83369 kept, 31694 stopped, 10226 short
Contexts: top-level app/package folders   Seeds: 2 files, 557 of 557 lines
Concepts: 94   Mapped: 1570 of 1570 required terms   PASS
Candidates: 88 judged of 88 (37 judged this run, 51 saved claims reused with every cite resolved)
Verdicts: 24 synonym, 29 distinct, 20 homonym, 15 generic; 62 structural
Calibration: SYNONYM, DISTINCT, HOMONYM, GENERIC (first pair split on one HOMONYM; brief clarified, second pair agreed with each other and the settled answers)
Spend: $13.82, no cap (approved without one; estimated from subagent tokens at Opus 5.5 list price, coordinator share estimated)
Canaries: 3 of 3 behaved as planted   PASS
Drifting concepts: 24 (last run: 25)
```

**How to read this.** Same inventory method as the last run (the persisted form document is the `schema` surface; tests, sample forms, agent skills and audit output are excluded), with one second-count fix: the UI property pattern takes its value on the property's line or the next one, and a ternary branch, which starts its line with the colon (`label\n : 'next'`), is no longer read as a property. Since the last run 306 real terms became required and were mapped; one concept was added (C0097 translator). A concept is rejudged when its names or the surface/context cells they occupy changed; `docs/srs/` and `CHANGELOG.md` added cells to most of the 27. Reused claims keep the last run's verdict. Candidate 16 was judged twice after review; the second verdict stands. Reference counts are by search over non-test source, counting every identifier holding the word, so treat them as ceilings. Drifting counts concepts judged SYNONYM.

## Decision list

1. Form document (C0001). Names: document (534 sites), doc (767; 34 code). SYNONYM, now structural (DocumentDialog.tsx:29:13, App.tsx:122:6, types.ts:125:18: `doc` is typed `FormDocument` and passed as `document`). Default: code name `document`; rename `doc` (34 code sites, up to 165 references by search). Persisted `FormDocument` and the 5 `/api/forms` routes are aliases. Changed: the saved form entry (C0002) is no longer a synonym (GENERIC); form is a HOMONYM: the stored entry in `apps/demo-server/` (8 sites) and `apps/playground/src/examples/index.ts` (2), the document elsewhere (746). UI label: "Form"; keep.
2. Validation rule (C0044). rule and validation, SYNONYM, structural (types.ts:75:3, tree.ts:424:17, Rules.tsx:638:3); validation is also a HOMONYM: rules in `packages/core/src/` (5 sites), the act of checking elsewhere (184). Choose: `validation` to `rule` (up to 106 references; persisted `validations` stays an alias) or `rule` to `validation` (up to 505).
3. Validation message (C0047). error and message, SYNONYM, usage, reused: unconfirmed. error is a HOMONYM (structural fault in `tree.ts` and `document.ts`, 4 sites; failed answer elsewhere, 247). New: message is a HOMONYM, translation text only at `messages` in Canvas.tsx:129 (and, unsampled, demo-server index.ts:332); every other site is failure or error text. Sense rules are per path, so the tool's Canvas.tsx sense (3 sites) also holds two failure-text sites. No rename default.
4. Row (HOMONYM, reused). Tree panel line in `designer/src/panels/Tree.tsx` (13 sites), repeater entry elsewhere (462). Default unchanged: `treeRow` in that file.
5. Action reference (reused). ref and reference SYNONYM, structural; action HOMONYM (`Actions.tsx` 14, elsewhere 313); ref HOMONYM (operand in `core/src/rows.ts` 8 and 03-components 2, elsewhere 40). Defaults unchanged.
6. Data key called name (HOMONYM, rejudged, now usage: unconfirmed). Data keys in `core/src/rows.ts` (8 sites), every other name (457). Default: `dataKey` for that sense in `rows.ts` (8 sites); persisted `name` untouched.
7. Visibility condition (reused). visibility and when, SYNONYM, usage: unconfirmed. when HOMONYM: guard in `Rules.tsx` (6) and `types.ts` (14), visibility elsewhere (449).
8. Rule guard (reused). guard and when, SYNONYM, structural. Choose direction as before: `guard` to `when` or `when` to `guard` (14 persisted sites as aliases).
9. Translation (C0089). bundle and translation, SYNONYM, structural (renderer index.tsx:776:11, 773:9, 148:3). Changed: bundle code sites went from 10 to 11 and references by search from 48 to 60, and `bundleFor`/`textFor` are now a shared helper named in CLAUDE.md:86 and eslint.config.js:66. Choose: keep `bundle` for one language's set of translations and record the split in the glossary (default, matching the repo's recent choice), or retire it (60 references, plus CLAUDE.md and the lint list).
10. Image source (reused). src and source, SYNONYM, structural; source HOMONYM (`drag.ts` 7, elsewhere 765). Choices unchanged.
11. Choice option (reused). option and choice, SYNONYM, structural. Default: code name `option`; rename `choice` (up to 57 references, up from 27; `withChoiceType`, `carriesChoice`, `choiceSchema` are new). UI label: decide "choices" or "options".
12. Link address (reused). href and address, SYNONYM, structural; address HOMONYM (one site in each kit, answer address elsewhere 116). No code rename.
13. Schema (HOMONYM, reused). JSON Schema export (14 sites), property schema (10), field data type (102). Default unchanged: qualify new identifiers.
14. Component node and definition (reused). node and component SYNONYM, structural; component and definition SYNONYM, usage, unconfirmed; component HOMONYM (`kit.ts` 8, `Palette.tsx` 4, elsewhere 772). Defaults unchanged.
15. Document problem (C0011). error and fault, SYNONYM, structural (document.ts:13:55, demo-server index.ts:108:10). Default: rename the function `storageFaults` to `storageErrors` (1 declared site, 3 references by search; `faults` is gone since the last run).
16. Form renderer (C0019). renderer and runtime, SYNONYM, usage: unconfirmed (README.md:18:1, packages/renderer/README.md:3:1, CHANGELOG.md:12:1: the docs call the renderer package the runtime). In code `runtime` is the render context the renderer gives each node (index.tsx:288:3), not a listed concept, so it is no HOMONYM. Public names untouched; default: keep, say "form renderer" in docs. renderer HOMONYM, reused: component renderer in both kits, the designer and the playground (17 sites), the form renderer elsewhere (233).
17. Component tree panel (reused). tree and structure, SYNONYM, usage: unconfirmed. UI: "Form structure" beside a "Tree" tab; decide one.
18. Designer pane (C0073). pane and panel, SYNONYM, structural (PanelResize.tsx:62:3, 32:17). Default: code name `panel`; rename `pane`, `LeftPane`, `LeftPaneProps`, `PaneHandle` (2 code and 1 type site, 16 references by search).
19. Property mode (C0032). kind and mode, SYNONYM, structural (Binding.tsx:67:9, 46:18). Default: code name `kind`; rename the binding-mode locals only (up to 104 references by search for mode, `themeMode` and `StrictMode` excluded). Persisted `kind` untouched.
20. Device (reused). device and breakpoint, SYNONYM, structural. Default: replace `breakpoint` in docs (12 sites) and UI (2); 5 code references.
21. Answer (HOMONYM, reused). The whole record in `examples/usage.tsx`, `Canvas.tsx`, the demo server (7 sites); one answer elsewhere (341). Unconfirmed; keep.
22. Index (HOMONYM, reused). Repeater position in `rows.ts`, the renderer and both kits (9 sites); child position elsewhere (76). Default: `rowIndex`.
23. Rule parameter words (HOMONYMS). limit, max and parameter reused as before. literal, rejudged (usage): an operand kind in `packages/` (3) and `docs/srs/configuring.md` (3), the static property mode elsewhere (10); unconfirmed.
24. Usage synonyms, no rename, each unconfirmed: min and minimum (reused), designer and builder (README.md:71:1, docs only), cap, limit and max (08-validation.md:214:1), selected and selection (reused, structural; keep both), submission and submit (demo-server index.ts:309:10). Changed: host and application dropped (GENERIC: host alone names the embedding program).
25. Node styling (C0084), new. css and styling, SYNONYM, structural (types.ts:118:3, 02-kit-contract.md:52:1); styling is docs-only (46 doc sites). Default: code name `css` (persisted); keep "styling" as the prose word. Glossary line only.
26. Kept apart, no action: 29 DISTINCT (three marked unsettled, as before: form name vs title, property schema vs trait, persistence vs storage vs store) and 15 GENERIC claims, all in `claims.jsonl`.

**Prevention drafts.** Still to apply, for the existing `no-restricted-syntax` lists in `eslint.config.js`: `{ selector: ":matches(FunctionDeclaration, VariableDeclarator)[id.name=/^storageFaults$/]", message: "Use error: a document problem is an error." }` and `{ selector: ":matches(FunctionDeclaration, VariableDeclarator, TSInterfaceDeclaration)[id.name=/Pane(Handle|Props)?$/]", message: "Use Panel for a designer side area." }`. Cause: CLAUDE.md:86 describes `bundleFor` with bundle; it is the cause only if decision 9 retires bundle. 06-inspector.md and 04-shell.md still call a `Device` a breakpoint.

## Glossary (draft, not valid until the decision list is settled; definitions come from the concept list, only the verdicts above are checked)

```
JSON Schema export  The projection of a form document into a JSON Schema of its answers.
JSON dialog  The designer dialog and view that show and edit the document as JSON text.
action  A named operation a form runs in response to an event: built-in, or code.
action parameter  Values passed to an action when it is run by a reference.
action reference  The stored link on a node's event that names an action and its parameters.
announcement  A message sent to the live region for assistive technology.
answer  One value a person gives in a field.
answer address  The computed full place of one answer or node in the answers, including row path and data key.
answers record  The whole set of answers for a form, keyed by data key.
author  The person who builds a form in the designer.
canvas  The designer area where the form is shown for editing by select and drag.
canvas size  The width and height at which the canvas is shown: viewport, or fixed page or screen size, such as paper.
child index  The position of a node among its parent's children.
choice option  One selectable entry of a select, radio or similar field, with label and value. Code name: option. Not: choice, in code.
code action  An author-written action, held as code and run by the evaluator.
comparison and operand  A single comparison in a condition: its operator and the two sides, each a field, literal, context value or similar.
component definition  What a kit registers for one component type: its name, schema, defaults, palette group, icon and renderer.
component event  A thing that happens to a component (click, change, blur) and runs actions.
component node  One component instance in the form tree, with key, type, props and children. Code name: node. Not: component, in code.
component property  A named setting (prop) on a component node, declared by its definition's schema.
component renderer  The function or React component a kit supplies to draw one component type.
component tree panel  The designer panel showing the document's nodes as an outline.
component type  The name that says which component definition a node uses.
condition  An authored logical test over answers or context: comparisons joined by and, or and not.
container  A component whose definition accepts children, or a node of such a type.
data key  The name under which a field's answer is stored in its scope.
data scope  The set of names in which data keys are resolved: the whole form, or one repeater row.
density  How compactly form components are spaced and sized.
designer  The authoring app component: the whole visual builder that edits a form document.
designer pane  A collapsible, resizable side area of the designer with one or more tabs or panels. Code name: panel. Not: pane (retired).
designer shell  The outer frame of the designer that lays out its panes, toolbar and shortcuts.
designer tab  A tab that switches what a designer pane or inspector shows.
designer theme  The light, dark or system appearance of the designer chrome.
device  A screen size class (mobile, tablet, desktop) with its breakpoint, for styles and preview width. Code name: device. Not: breakpoint (retired).
document limit  A fixed maximum the product sets on documents or their use, such as depth, count, length, rows or body size.
document problem  One finding about a malformed or inconsistent document: a structural error, diagnostic, duplicate key or warning with a path or severity. Code name: error. Not: fault (retired).
document store  The persistence a host supplies: where documents are kept, listed, loaded and removed (memory, file, browser storage, demo server).
draft  Work in progress not yet confirmed: the unsaved design kept for later, or a field editor's uncommitted text.
drag  A pointer drag in the designer, with its source: a palette entry or a node.
drop target  The place a drag would land: parent, index, slot or zone, and how it is found from a pointer.
effect  The instruction an action returns for the renderer or host to apply, such as set a value or navigate.
evaluator  The function a host supplies to run author-controlled code; core has no default.
event payload  The data that goes with an event the form emits to the host.
expression  Author-controlled code or formula text that computes a value or test.
field  A component that collects an answer, with a data key, label and rules.
field data type  The type an answer must have, such as string, number, array or boolean.
form document  The whole authored form as data: metadata, languages, settings and the component tree that the designer edits and the renderer runs. Code name: document. Not: doc, in code (decision 1).
form name  The human name of a form or document shown in lists and headers, which the author can change.
form renderer  The runtime that displays a form document, holds answers, and runs its conditions, rules and actions. Docs also call it the runtime; in code `runtime` is the render context it gives each node (decision 16).
form settings  Options on the whole form document, such as name, density and languages.
form step  One page of a multi-step form or wizard, and the moving between them.
format version and migration  The number in a document that says which shape of the format it follows, and converting an older shape at load.
host  The application that embeds the designer or renderer and owns storage, network and evaluator.
host context  Read-only values the host passes in for expressions and bindings, alongside answers.
image source  Where an image component's picture comes from, or a background image and its embedded data.
import boundary  Checking and normalizing an untrusted document, pasted or loaded, before normal use.
inspector  The designer panel that edits the selected node's properties, styles, rules and events.
interchange  Moving a document in or out as JSON: import, export, download, paste and copy.
kit  A package or set of component definitions and renderers for one UI library, given to designer and renderer.
label text  The visible name of a component and its help, hint, description or helper text.
language  A locale the form can be shown in, with tag, name and direction.
link address  The address a link or navigation goes to, and whether it is safe to follow. Code name: href. Not: address, in code.
node key  The unique id of a component node in a document's tree.
node styling  Authored style on a node: CSS text, declarations, spacing, borders, colours, per device. Code name: css. Docs say styling.
palette  The designer panel listing components and presets that can be added.
palette group  The category under which a component appears in the palette.
parent-child relation  The link between a node and its enclosing container node, and the list of children it holds.
preset  A ready-made set of nodes offered in the palette, with its recipe.
preview  The view of the form running as a respondent would see it from the designer.
property binding  A stored value that ties a property to data, a context value, a translation or a computation instead of a literal.
property editor  The control in the inspector that edits one property of a node.
property mode  How a property gets its value: static literal, localized, bound to data, or computed. Code name: kind. Not: mode (retired for bindings).
property schema  The declared type, constraints and traits of a component's properties in its definition.
repeater  A container component that shows its children once per entry of a list answer.
repeater row  One repeated entry of a repeater, with its own answers and scope.
respondent  The person who fills in a form.
row index  The position of one entry among a repeater's rows.
rule guard  The condition that decides whether a validation rule applies.
rule parameter  The limit or argument a rule carries, such as a minimum, pattern, or list of allowed values.
saved form entry  A form document as kept by a host's store: the stored unit with its own id, name or title, and dates, that lists of forms show.
selection  The currently selected node or nodes in the designer, and hover of a node.
starting layout  A ready-made whole form or layout offered to start from, or a demo example form.
submission  The act and data of sending a completed form's answers to the host.
surface  A designer area where nodes are drawn and drops resolved, such as canvas or tree panel, with its measured elements.
theme token  A named CSS variable that sets the look of designer or HTML kit.
translation  The text of one message id in one language, or the bundle of them for a language. One language's set is its bundle (decision 9).
translator  The person who supplies a form's texts in another language, working on translations rather than on the component tree.
tree edit operation  An immutable change to the component tree: add, insert, move, remove, duplicate, rename, replace, update.
tree panel row  One line in the designer's component tree listing, standing for a node at a depth.
undo history  The stack of earlier and later documents that undo and redo step through.
validation message  The text shown when an answer fails a rule.
validation rule  An authored constraint an answer must meet, with kind, parameters, message and guard.
validation run  Running rules over answers and collecting messages, with when they run (while typing, on blur, on submit).
visibility condition  The condition on a node (renderWhen) that says if it is shown, and the hidden state that follows.
```
