# CSS override census: packages/kit-html

**Decisions the last run settled, with no record (R12).** The last run of this entry on main (scope `.`, commit 5d2d6dd, report .claude/clean-code/css-override-census/report.md) settled five decisions on 2026-11-25, and no `settled.jsonl` exists at the pinned commit. All five are still settled without a record, for the owner to confirm. Two of them touch this package:

- 2, keep a host's token overrides under explicit Dark: in force here (`.fsh-screen:where(:not([data-fsh-theme='light']))`, packages/kit-html/src/kit-html.css:53, and `.fsh-screen:where([data-fsh-theme='dark'])`, kit-html.css:69), held by test/contrast.test.ts:187 and e2e/html-theme.spec.ts:20. No guard rule or lint entry.
- 5, no hot-spot rewrites: declined; it covered the switch thumb rules, now at kit-html.css:477 and :634. No reason line.
- 1 (designer stacking), 3 (z tokens) and 4 (library cascade layer) concern nothing in this package.

The designer-scope run (PR 363, open, not merged) drafts these five `settled.jsonl` lines in its decision 3; nothing of it is at the pinned commit.

```
CSS override census: packages/kit-html  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/css-override-census/packages/kit-html/   Work folder: session scratchpad, outside the repo
Coverage: 1.0000 over 2 files (0 unparsed)   PASS
Rules: 105 (0 bad selectors)   Skipped: 2 rules inside @keyframes   Unexpanded: 0 @extend, 0 @include
!important: 0 in 0 rules  by cause: a11y-print 0, inline-style 0, library 0, own-code 0, unknown 0, utility 0  (0 BLOCKED)
Library internals: 0 rules use 0 internal classes; 0 dead now
Deep chains: 0 rules with 4+ compounds   ID selectors: 0   Max specificity: 0,3,1
z-index: 0 distinct values in 0 uses; 0 layers needed; 0 named
Canaries: 6 of 6 behaved as planted   PASS
Since last run: first run at this scope; the whole-repo run (5d2d6dd, pass) is not comparable. Since it, kit-html.css changed selectors only in the explicit dark block (#219, now `:where()`) and four new `.fsh-heading:where(hN)` rules (#266), both (0,1,0)
Independence: one context ran every step. Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend about 150k tokens, estimated
```

Result: the HTML kit's stylesheet fights nothing. It has no `!important`, no `z-index`, no ID selector, no chain of four compounds and no library class, because the package depends on no UI library (packages/kit-html/package.json: `@willowforms/core` and `@willowforms/renderer`, with React as a peer). The census covers kit-html.css and the inline `style` objects in renderers.tsx. The highest specificity is the switch's checked thumb at (0,3,1), which the last run already declined to rewrite.

## Decision list

1. Record the last run's five settled decisions in .claude/clean-code/css-override-census/settled.jsonl. Default: yes, through PR 363's decision 3, which drafts the reasons (2: held by test/contrast.test.ts:187 and e2e/html-theme.spec.ts:20, no guard or lint rule can express a cascade outcome; 5: declined, nothing to enforce). That file is outside this package-scope catalog, so this run writes none of it.
2. Apply hot-spot rewrites at ranks 3 to 8 and 10 below, which no earlier decision covered (ranks 1 and 2 fall under the last run's decision 5). Default: no. Nothing loses to them today, and ranks 4 to 8 and 10 would drop to one class, where a host's one-class rule loaded after the stylesheet would beat a state the kit must show (compact sizing, the checked or disabled switch). The kit's documented override surface is tokens on `.fsh-screen` (docs/spec/11-theming.md:101), not class rules. Rank 3 is the one rewrite that keeps two classes' weight; if any is taken, take that one.

## Dead overrides

None. No selector uses a library's internal class, so there was no token to search for.

## Library internals by component

None. The package has no UI-library dependency; its class heads are its own `fsh-` and `is-` (appendix). String author values reach the inline styles only through `safeStyleValue` (packages/core/src/css.ts:76), whose pattern at css.ts:67 refuses `!`, except a background image, which goes in as a quoted `url()` (packages/core/src/background.ts:76); so a document cannot put an `!important` into them.

## The z ladder

No z-index value anywhere in the package, so `verify --check layers` ran on an empty ladder: 0 values, 0 layers, 0 problems. No tokens are drafted.

## Cascade layers

Nothing to layer: 0 `library`-cause `!important`, and the package loads no library CSS.

## Hot spots and files

| Rank | Rule | Spec | Rewrite, and what it stops needing to beat |
|---|---|---|---|
| 1 | kit-html.css:477 `.fsh-switch__input:checked + .fsh-switch__track::after` | 0,3,1 | `:where(.fsh-switch__input:checked) + .fsh-switch__track::after` (0,1,1); it sets `translate`, which no other rule sets (:461 only names it in `transition`). Under the last run's decision 5 |
| 2 | kit-html.css:634, the same selector under `@media (forced-colors: active)` | 0,3,1 | the same `:where()` form; still wins over `.fsh-switch__track::after` (:630, 0,1,1) by order. Under the last run's decision 5 |
| 3 | kit-html.css:200 `.fsh-field.is-invalid .fsh-input` | 0,3,0 | `.fsh-input[aria-invalid='true']` (0,2,0), one compound: the five elements given `fsh-input` (renderers.tsx:256, :315, :396, :589, :790) each set `aria-invalid` from the same `error` that adds `is-invalid` to the field (renderers.tsx:218). Beats `.fsh-input` (:185) by specificity, as now |
| 4 | kit-html.css:239 `.fsh-field[data-fs-density='compact'] > .fsh-input` | 0,3,0 | `:where(.fsh-field[data-fs-density='compact']) > .fsh-input` (0,1,0); wins over `.fsh-input` (:185) by order |
| 5 | kit-html.css:245 `.fsh-field[data-fs-density='compact'] > .fsh-field__label` | 0,3,0 | the same form (0,1,0); wins over `.fsh-field__label` (:180) by order. `.fsh-field--label-inline > .fsh-field__label` (:222, 0,2,0) would then win, and sets the same `--fsh-font-size-xs` |
| 6 | kit-html.css:249 `.fsh-field[data-fs-density='compact'] > .fsh-field__message` | 0,3,0 | the same form (0,1,0); wins over `.fsh-field__message` (:205) by order |
| 7 | kit-html.css:257 `.fsh-field[data-fs-density='compact'] > .fsh-checkbox` | 0,3,0 | the same form, moved below `.fsh-checkbox` (:269), whose 18px `width` and `height` would otherwise win |
| 8 | kit-html.css:473 `.fsh-switch__input:checked + .fsh-switch__track` | 0,3,0 | `:where(.fsh-switch__input:checked) + .fsh-switch__track` (0,1,0); wins over `.fsh-switch__track` (:451) by order. Under forced colours `.fsh-switch__track` (:619) would then win, as :626 already restates the checked colour after it |
| 9 | kit-html.css:481 `.fsh-switch__input:focus-visible + .fsh-switch__track` | 0,3,0 | keep: under forced colours `.fsh-switch__track` (:619, 0,1,0) sets `outline` (:622) later in the file, so a one-class focus rule would lose the focus ring there |
| 10 | kit-html.css:486 `.fsh-switch__input:disabled + .fsh-switch__track` | 0,3,0 | `:where(.fsh-switch__input:disabled) + .fsh-switch__track` (0,1,0); no other rule sets the track's `opacity` |

No file holds a flagged rule (`filestat` printed none), so the file table is empty.

## What this run did not see

- Out of scope: 1 unit test file (packages/kit-html/src/renderers.test.tsx). definitions.ts and index.ts hold no marker and no style source.
- 7 inline styles are not expanded because they come from function calls: `backgroundImageStyle` (renderers.tsx:80, :508, and spread at :35, :52, :136, :458) and `boxBackground` (spread at :493). `backgroundImageStyle` (packages/core/src/background.ts:64) returns only `background*` properties, and `boxBackground` (renderers.tsx:475) adds one `background` or `backgroundColor` through `safeStyleValue`; neither can hold a z value or an `!important`.
- The coverage walk's marker list has `style={{` and not a conditional `style={...}` (software-factory #67). It did not bite here: the two conditional styles (renderers.tsx:220, :844) are in a file the walk counts by `style={{`.
- Document CSS is data, not counted, as the whole-repo run recorded.
