# WillowForms — MIT visual form designer for React

WillowForms is an open-source drag-and-drop form designer. The designer and renderer are both MIT.

## Read first

- `docs/srs/README.md` is the requirements contract. An Accepted row wins over `docs/spec` where they disagree.
- `docs/spec/README.md` holds the product contracts, their shapes and their reasoning, and governs whatever no Accepted row covers. Read the relevant contract before changing behaviour.
- `docs/ARCHITECTURE.md` defines package boundaries and the document model.
- `docs/accessibility.md` defines accessibility requirements and verification.
- `SECURITY.md` and `docs/THREAT_MODEL.md` define security reporting and trust boundaries.
- `docs/decisions.md` records the small set of current architectural decisions.
- `docs/glossary.md` gives each concept one name: its code name for identifiers, its prose name for docs and interface text.

## Layout

```
packages/core       document model, tree operations, validation; no React
packages/renderer   form renderer
packages/designer   visual designer; no UI-library dependency
packages/kit-mui    Material UI reference kit
packages/kit-html   dependency-free HTML kit
apps/playground     Vite demonstration app, port 5180
apps/demo-server    demonstration server, port 5181
```

## Invariants

1. `@willowforms/core` imports no React or component library.
2. `@willowforms/designer` imports no component library.
3. Designer CSS styles only designer markup and never reaches into kit components.
4. Tree operations are immutable and preserve structural sharing.
5. Only the `required` rule fails on an empty value.
6. Core provides no default evaluator for author-controlled code.
7. The specification is not weakened to fit an implementation. Ambiguity is resolved in the specification first.
8. Imported documents cross one validation and normalization boundary before normal runtime use.

The first three invariants have automated lint or CSS guards. Security controls and trust assumptions are
documented in `docs/THREAT_MODEL.md`.

## Commands

```bash
pnpm dev
pnpm test
pnpm lint
pnpm format:check
pnpm typecheck
pnpm build
pnpm e2e
node scripts/check-dist.mjs
```

CI runs formatting, linting, typechecking, unit and integration tests, package builds, browser tests, and
published-artifact checks. Positional browser behaviour belongs in Playwright because jsdom has no layout
engine. `pnpm typecheck` checks package output separately from tests and repository configuration.

`aliases.ts` maps workspace package imports to source during development. Published packages resolve
through package exports and are verified independently.

## Conventions

- Develop on Node 24.15 or a later 24.x and pnpm 10. Published package engine requirements live in each package manifest.
- TypeScript uses `strict`, `exactOptionalPropertyTypes`, and `noUncheckedIndexedAccess`.
- Unit tests live beside source. Cross-package contract tests live in `test/`; browser tests live in
  `e2e/`.
- Read `.claude/skills/write-tests/SKILL.md` before writing or changing tests.
- Wherever the upkeep skill reads or appends `ledger.jsonl`, use the folder `.claude/clean-code/ledger/` instead: GitHub's merge ignores `merge=union`, so one shared file made audit PRs conflict. Each run record is its own file, `<at without - and :>-<skill>.jsonl`, adding `-<scope with / as ->` after the skill unless the scope is `.`, holding one line that ends in a newline. `cat .claude/clean-code/ledger/*.jsonl` is the ledger, oldest first, and a record's line number is its position there.
- Keep one find-reinvention pull request open per scope. Before a run, look for an open one that changes the same scope's files (the root scope's sit directly in `.claude/clean-code/find-reinvention/`, a package's in the subfolder named by its path), and if there is one, wait until it merges or closes. A run rewrites that scope's `report.md` and appends to its `history.jsonl`, so two such pull requests conflict (#323).
- Prefer focused changes with one product outcome. Update implementation, specification status, tests, and
  public examples together.
- Comments explain a current contract, invariant, or non-obvious constraint. Review history, prior
  failures, and security payloads belong in Git history, tests, or the threat model.
- This is a public MIT repository. Do not include proprietary material, credentials, or private customer
  data.

## Shared helpers

Core has two entries. `src/index.ts` is public: `docs/spec/12-api.md` "What is public" lists every name, and `test/public-api.test.ts` fails on one that is missing there. `src/internal.ts` (`@willowforms/core/internal`) is for the renderer and the designer only; a kit or an app never imports it. When in doubt, export from `internal`.

Search for an existing helper by what it does before writing one. These each had private copies. `eslint.config.js` refuses a function or variable declared under one of these names outside its home (at module scope only for the kit helpers, which are refused in a kit, and for `ordinals` and `numbered`). It cannot see a copy under another name, and `docs/reinvention-ledger.md` records how every copy was resolved.

- `isRecord` (`@willowforms/core`, `src/guards.ts`): true for non-null, non-array objects. Lint also refuses the check written inline in core, the renderer, the designer, the kits and the apps.
- `jsonToString` (`@willowforms/core`): display text of a JSON value; `''` for null, undefined, objects and arrays.
- `prepareDocument` (`@willowforms/core`, `src/prepare.ts`): the server-side gate; a server composes nothing itself.
- `expressionData` (`@willowforms/core/internal`, `src/rows.ts`): the answers a computed expression reads, with the enclosing row's over the form's.
- `isReadableRule` (`@willowforms/core/internal`, `src/validation.ts`): false for a `validations` entry validation answers with `UNREADABLE_RULE` (not an object, or a key core does not know).
- `childNodesOf` (`@willowforms/core/internal`, `src/nodes.ts`): a node's children that are objects, never arrays. The renderer narrows it to keyed children rather than copying it.
- `str`, `num`, `bool`, `changed`, `requiredProps`, `autofillProps` (`@willowforms/renderer`): kit prop readers.
- `numberInputValue` (`@willowforms/renderer`): the `value` for a number input; a number stays a number, because React rewrites a string-valued one mid-typing.
- `inputType`, `numberAnswer` (`@willowforms/renderer`): a number or date input's `type`, which is `text` for an answer the browser would blank, and the answer in a number field's text.
- `headingLevel` (`@willowforms/renderer`, `src/heading-level.ts`): a Heading's `level` as `h1` to `h6`, `h2` for anything else, so a document cannot draw a `script` or `iframe` tag.
- `useRowFocus` (`@willowforms/renderer`, `src/row-focus.ts`): where focus goes when a Repeater row is removed, for a kit's Remove and Add buttons.
- `fillText` (`@willowforms/core`, `src/fill-text.ts`; the renderer re-exports it for kits): replaces `{name}` placeholders in a document's text; unknown ones stay as written.
- `problemsOf`, `problemText` (`@willowforms/core/internal`, `src/problems.ts`): a refusal as a name with its values, from a table of English sentences, and its English text. A new refusal is a new entry in a table, never a sentence written where it is refused. `countText` beside them writes a count, its digits grouped from 10,000 up.
- `Say`, `WordOption`, `useWording` (designer `src/words/Say.tsx`) and `word`, `wordOf` (designer `src/words/words.ts`), internal: every word of the designer's interface is an entry in `src/words/english.ts`, drawn by these, so that a host can replace it. The keys and the names in their sentences are public: `test/designer-words.txt` lists them.
- `paramsText` (designer `src/panels/text.ts`), `nameOf` (designer `src/language.ts`), `copyText` (designer `src/clipboard.ts`): designer-internal.
- `bundleFor`, `textFor` (designer `src/panels/translations.ts`): one language's bundle from a document's translations, and one key's text in it, both guarded against a malformed document.
- `DraftInput` (designer `src/panels/DraftInput.tsx`, internal): a text box or textarea edited as a draft, committed on blur or Enter and restored on Escape, with its refusal shown beneath it. Use it for a value that must be complete before it is written. `ColorInput`, `ImageSource` and `DocumentDialog` keep a draft of their own, and other boxes, such as a label, a translation, an expression or a code body, write as the author types.
- `ParamsInput` (designer `src/panels/ParamsInput.tsx`, internal): an action's parameters as JSON text in a `DraftInput`, committing only a JSON object, and read-only while raw editing is off.
- `ordinals(names)`, `numbered(name, ordinal)` (designer `src/panels/text.ts`, internal): the number each repeated name takes, `undefined` for one that is not repeated, and the name with its number after it, so no two rows read alike. `numberedWord` does the same for a name that can be a word of the interface.
- `spokenNames(languages)` (designer `src/language.ts`, internal): what each language's controls call it: its name, its tag when it has none, both when a name repeats, and a number when that still repeats.
- `ColorInput` (designer `src/panels/FriendlyStyle.tsx`, internal): a colour text box with a swatch, committing only a colour the browser and the style sanitizer accept.
- `GuardRow` (designer `src/panels/GuardRow.tsx`, internal): the Always / Never / condition / expression row behind Show when and a rule's Apply when.
- `guardMode` (designer `src/panels/ConditionEditor.tsx`, internal): how Show when and Apply when read a guard, matching core: any falsy static is Never.
