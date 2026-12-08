# Dead CSS audit

R12 check of the last run's decisions: the last run (scope `.`, 2026-11-25) had an empty delete list, no decision list and no `settled.jsonl`, so nothing is open or settled without a record.

```
Dead CSS audit: WillowForms playground (apps/playground)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08   Mode: crawl
Catalog: .claude/clean-code/find-dead-css/apps/playground/   Work folder: session scratchpad dc2/, outside the repo
Inventory: 391 rules, 452 selector members in 4 sheets (2 out of scope: 2 keyframe rules)
Crawl: 143 of 143 cells reached over 11 routes (0 blocked)   PASS
Verdicts: DEAD 0  KEEP 16  SEEN 423  UNDECIDABLE 13  UNPROVEN 0
Delete list: 0 rules, 0 trims, 0 whole files   Proof: CONFIRMED (0 removals expected)
Outside use: unknown, sheets marked foreign (designer.css and kit-html.css ship in published packages; no outside consumer searched)
Canaries: 3 of 3 as planted, guard aborted   PASS
Exact-only files: 0 approved; 4 proposed (.claude/skills/write-tests/SKILL.md, docs/ARCHITECTURE.md, docs/COMPATIBILITY.md, packages/designer/src/designer.css.test.ts)
Prefix probes: 16 of 137 none; 193 of 232 class tokens have a prefix the app may build   PASS
Hosts reached: localhost:5180 only   Spend: about $10 (estimated from tokens); no cap set by the coordinator (R8 asks for one)
Last run: 2026-11-25 DEAD 0, delete list 0 rules (scope ".", catalog .claude/clean-code/find-dead-css/)
```

DEAD means "never appeared in the reached cells of this crawl, and unreferenced". It holds for the crawled browser (Chromium), role (visitor), seeds and locale, not for every user.

The zero was fixed before the crawl, as last time. `refs` over all 242 required tokens of the inventory found 229 exact, 13 fragment and 0 none, both without exact-only files (the run's corpus) and with the 4 proposed ones; DEAD needs a token with no reference. The crawl moved members from KEEP and UNPROVEN fragment to SEEN, and `classify` gave the same verdicts either way. No file is exact-only in this run, because the owner has not approved any. That leaves the probes weak: prose in `.claude/skills/write-tests/SKILL.md:211` (`fs-`) and `docs/COMPATIBILITY.md:32` (`fsh-`) counts as a fragment of 193 of the 232 class tokens, made-up ones included, so an unused name with one of those prefixes would come out UNPROVEN, never DEAD. With the 4 proposed files exact-only, the probes give 127 of 137 none and 21 of 232 tokens.

The corpus still counts tests and docs for exact names. Three tokens, in five KEEP members, rest on a test alone: `is-drop-before`, `is-drop-after` and `is-drop-inside` (`packages/designer/src/designer.css:985`, `:986`, `:994`, `:998`, `:1002`) are named in full only in `e2e/tree-drag.spec.ts`. With only product source and the built JavaScript, `refs` over the 14 unseen tokens gives 11 exact and 3 fragment (`is-drop-`, built by `packages/designer/src/panels/Tree.tsx` as `' is-drop-' + drop`), 0 none.

## How this run relates to the last

The last run had scope `.` at `5d2d6dd`; this one has scope `apps/playground` at `56c96fc`. They measured the same thing: the four tracked stylesheets (`packages/designer/src/designer.css`, `packages/kit-html/src/kit-html.css`, `apps/playground/src/playground.css`, `apps/playground/src/palettes.css`) are bundled only by the playground build, so the whole-repo run already inventoried exactly this build. The run records are not strictly comparable: this one adds `exact=` to `comparable`, marks the two published sheets foreign where the last run had the user's answer "none", and was written to the package-scoped catalog.

What changed: the stylesheets grew from 377 to 391 rules and 436 to 452 members (15 commits since `5d2d6dd` touched them). KEEP rose from 13 to 16 (new: `.fs-image-source__preview` and its `img`, and `.fsh-link.is-inert`), SEEN from 411 to 423, UNDECIDABLE from 12 to 13. DEAD stays 0 and UNPROVEN stays 0.

## Delete list

Empty. The proof rebuilt the playground from a fresh work-folder copy of the four stylesheets at the pinned commit, with nothing removed, and compared 452 members before and after: 438 keys, 0 removed, 0 problems. With nothing to remove, that shows only that the rebuild is reproducible. There is no spot-check sample for the same reason.

## Unused in the known consumers

`@willowforms/designer` and `@willowforms/kit-html` are published packages, so for their stylesheets this list, not a delete list, is the deliverable. Consumers searched: none outside this repo (the playground crawl and this repo's tracked files only).

Empty: no member of `designer.css` or `kit-html.css` has an unreferenced token.

## Blocked cells

None. The three cells blocked last run were reached: `inspect-options-add` now clicks "+ Add option" (the button's real name; this one plan change is not yet approved, see Decisions), and `steps-html` and `steps-mui` reached step navigation with a `steps` seed whose two Steps carry a `renderWhen` step condition.

## UNPROVEN

None.

## Counts only

- KEEP 16: never appeared in the crawl, but referenced by exact name.
  - Drag and drop, 9 members, `packages/designer/src/designer.css` lines 952 to 1005: `.fs-drop`, `.fs-drop--bar`, `.fs-drop--empty`, `.fs-drag-label`, and `.fs-tree__row.is-drop-before`, `-after`, `-inside` (5 members). The plan's step list has no drag.
  - `icon` and `code` property editors, 4 members, lines 1410 to 1449: `.fs-icon-picker`, `.fs-icon-picker select`, `.fs-icon-picker__preview`, `.fs-code__count`. Neither shipped kit declares a property with those editors.
  - Image source preview, 2 members, lines 1660 to 1674: `.fs-image-source__preview` and its `img`. `packages/designer/src/panels/ImageSource.tsx:88` draws it when an image property has a source; no cell selects an Image in the inspector. A cell that does would move it to SEEN.
  - Refused link, 1 member, `packages/kit-html/src/kit-html.css` lines 585 to 588: `.fsh-link.is-inert`, drawn by `packages/kit-html/src/renderers.tsx:856` when a Link's address is refused. No seed has a refused address.
- SEEN 423.
- UNDECIDABLE 13: `packages/designer/src/designer.css` lines 267 to 310 (10 members) and 1033 to 1045 (3 members), all `:where(...)` plus element names, which the token test does not read.

## Prefixes the app may build

From the last probe run (no exact-only files), grouped by the place that matched first in path order, with the class tokens that start with a matching prefix:

| Matched as | Tokens | Place |
| --- | --- | --- |
| `fs-` | 135 | `.claude/skills/write-tests/SKILL.md:211`, prose (proposed exact-only) |
| `fsh-` | 54 | `docs/COMPATIBILITY.md:32`, prose (proposed exact-only) |
| `is-drop-` | 3 | built JavaScript, from `packages/designer/src/panels/Tree.tsx` |
| `fsh-alert--` | 4 | built JavaScript (`packages/kit-html`) |
| `fsh-button--` | 3 | built JavaScript (`packages/kit-html`) |
| `fsh-card--` | 2 | built JavaScript (`packages/kit-html`) |
| `fsh-radios--` | 2 | built JavaScript (`packages/kit-html`) |
| `fsh-text--` | 2 | built JavaScript (`packages/kit-html`) |
| `pg-example-` | 1 | `apps/playground/src/ExampleGallery.tsx:91` |

Groups overlap, so the counts sum to more than 193. Only the two prose rows are not product code; the rest build modifier names from a prop value. With the proposed files exact-only, `docs/ARCHITECTURE.md:114` and `packages/designer/src/designer.css.test.ts:165` surface next, and after them only the product rows remain (plus `fs-panel--` and `fs-pane-handle--`, 2 tokens each, in the built JavaScript).

## Out of scope

| What | Count |
| --- | --- |
| `@keyframes` | 1, holding 2 keyframe rules |
| `@media` and `@container` conditions | 8 and 1, ignored by the token test; the rules inside are inventoried |
| Runtime CSS | Material UI's Emotion styles (present in all 143 cells) and the renderer's per-form styles; not counted, because neither is in a built stylesheet |
| Cross-origin frames | 0 |
| Closed declarative shadow roots | 0 |
| Vendor sheets | 0 |

## Decisions for the owner

1. Approve or strike the 4 proposed exact-only files: `.claude/skills/write-tests/SKILL.md`, `docs/ARCHITECTURE.md`, `docs/COMPATIBILITY.md`, `packages/designer/src/designer.css.test.ts`. Each holds prose or a test that names a class prefix (`fs-`, `fsh-`) and is read by no app, site or build step. They are not used in this run, and no verdict depends on them; approving them lets the next run find a dead `fs-*` or `fsh-*` name.
2. Approve the plan change: `inspect-options-add` clicks "+ Add option" instead of "Add option" (PLAN.md "On a re-run": fix the step and re-approve). The crawl ran with the changed step, and the plan hash in the run record's `comparable` and in `history.jsonl` is of the plan holding this unapproved step.
3. Outside use. `@willowforms/designer` and `@willowforms/kit-html` publish their stylesheets, so their rules were passed as foreign and can never be DEAD here; with no unreferenced token, no verdict changed. Say whether outside consumers exist to search, or whether the last run's answer "none" still holds.
4. Set a spend cap for the next run (R8).

## How this run was set up

- The bookkeeping tool was built from the entry's algorithm and passed all 28 fixtures.
- Driver self-test: the second run matched exactly on the 9 logged tokens, the stylesheet and the 5 blocked requests (POST and beacon by the method rule, `example.invalid` by the host rule, the WebSocket refused, the service worker blocked). The first run differed because of the self-test page itself, not the driver: the page was served without a charset, so the no-break-space class was misread, and it treated Playwright's blocked registration, which resolves with no registration, as a success. The page was fixed and the driver left unchanged.
- Build: Vite production build with source maps and no minification, output in the work folder. Vite writes no source map for CSS, so source lines come from matching each built rule to the four source files by at-rule chain, selector and declarations: 391 of 391 matched.
- Crawl host: the playground's Vite dev server on `localhost:5180`, where each source stylesheet is its own `<style>`; sheets are keyed by source path, and every reached cell loaded all four. Four browser contexts in parallel, 53 seconds.
- Corpus: every tracked file at the pinned commit plus the built JavaScript, except the 4 stylesheets, `pnpm-lock.yaml` and the 96 files under `.claude/clean-code/`, whose catalogs quote class names. No stylesheet line uses `@extend`, `composes` or `@apply`.
- Seeds, synthetic documents put in local storage by each cell's `seed`: `sample` (the app's own), `empty`, `all` (25 of the 26 component types, all but `Step`, with variants and required fields), `bindings` (i18n, computed and condition bindings, 6 rule kinds, a code action and a built-in action, two languages, an unknown type), `steps` (two Steps with step conditions), `broken` (unreadable JSON). The catalog does not hold them. A first full crawl blocked the 24 `bind-*` cells because the `bindings` seed referenced an undefined action and did not load; the seed was fixed and the whole crawl run again.
- Guard: the canary POST was aborted by the method rule and the third-party GET by the host rule (twice, because the pre-page script also runs on `about:blank`). The dev server's hot-reload WebSocket was refused 286 times; no cell needed it. No other request was aborted, and no request left `localhost:5180`.
- Canaries: the three canary rows were first planted on `designer.css`. Once that sheet was passed as foreign, the dead canary read `UNPROVEN:foreign`, as the tool should, so the rows were moved to `apps/playground/src/playground.css`, which every cell loads and nothing outside uses; the final `classify` passed 3 of 3.
- Every document was in standards mode, so `classify` ran with `--fold-case no`.
- Plan: 11 routes, 143 cells, 353 steps, one `allow` ("Reset example" opens its confirmation), 0 problems. SHA-256 of `plan.jsonl`: `fe0380c39a47952deede59528ef404b6986cd0cdf98c1b7f854430451123f10e`; of the empty `exact-only.txt`: `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
- After review: a first version of this report used the 4 proposed files as exact-only under the coordinator's brief. That is not the owner's approval, so `refs` and `classify` were run again over the corpus without them: the same 14 exact, 1 fragment (canary) and 1 none (canary) for the unseen tokens, and identical `classify` output.
- What this test cannot find: a selector whose names all exist but never meet on the elements it needs, attribute values, element names, pseudo-class states, and names inside `:where`, `:is`, `:not` and `:has`.
- Steps were not independent: one agent ran every step in one context.
