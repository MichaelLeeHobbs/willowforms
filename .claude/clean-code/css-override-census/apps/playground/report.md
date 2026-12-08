# CSS override census: apps/playground

**Decisions the last run settled, with no record (R12).** At this commit the last run of this entry is the whole-repo run (scope `.`, commit 5d2d6dd, report .claude/clean-code/css-override-census/report.md). It settled five decisions on 2026-11-25, and no `settled.jsonl` exists at this commit for any of them, so all five are still settled without a record, for the owner to confirm. 1 (isolate the designer's stacking) is in force: `isolation: isolate` at packages/designer/src/designer.css:42. 2 (keep a host's token overrides under explicit Dark) is in force: `.fs-shell:where([data-fs-theme='dark'])` at packages/designer/src/designer.css:83. 3 (z tokens), 4 (library cascade layer) and 5 (hot-spot rewrites) were declined, with no reason line. None has a guard rule or lint entry. The open designer-scope run (PR #363, its decision 3) already drafts the five `settled.jsonl` lines; see decision 1.

```
CSS override census: apps/playground  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/css-override-census/apps/playground/   Work folder: session scratchpad, outside the repo
Coverage: 1.0000 over 5 files (0 unparsed)   PASS
Rules: 65 (0 bad selectors)   Skipped: none   Unexpanded: 0 @extend, 0 @include
!important: 0 in 0 rules  by cause: a11y-print 0, inline-style 0, library 0, own-code 0, unknown 0, utility 0  (0 BLOCKED)
Library internals: 0 rules use 0 internal classes; 0 dead now
Deep chains: 0 rules with 4+ compounds   ID selectors: 0   Max specificity: 0,3,0
z-index: 0 distinct values in 0 uses; 0 layers needed; 0 named
Canaries: 6 of 6 behaved as planted, their causes classified by the agent that planted them   PASS
Since last run: first run at this scope; the whole-repo run (5d2d6dd, pass) is not comparable, though its `pg-` head of 64 rules is 65 here and its playground hot spot (palettes.css:24 at 0,3,0) is unchanged
Independence: one context ran every step. Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Spend about 120k tokens, estimated
```

Result: the playground's CSS fights nothing. Its 65 rules are all in two plain stylesheets, apps/playground/src/playground.css (chrome) and palettes.css (the Desert palette), with no `!important`, no `z-index`, no ID selector, no chain of four compounds and no Material UI class. Its two modal dialogs open with `showModal()` (ExampleGallery.tsx:35, ResetExample.tsx:14), so the browser's top layer stacks them and no z value is needed. Material UI is customized only through public API: theme `components` with `styleOverrides` (apps/playground/src/character-theme.ts:20-29) and `CssBaseline` (App.tsx:181). The one rule that crosses a package boundary, palettes.css:24, sets `--fs-*` tokens on `.fs-shell`, the documented theming surface (docs/spec/11-theming.md:51).

## Decision list

1. Record the whole-repo run's five settled decisions through PR #363 (its decision 3), not again here. Default: yes. None of the five touches this app's own rules; decision 2's `:where()` change is what makes this run's decision 2 possible.
2. Lower palettes.css:24 `.pg-app[data-pg-palette='desert'] .fs-shell` (0,3,0, the app's highest) to `:where(.pg-app[data-pg-palette='desert']) .fs-shell` (0,1,0). The whole-repo run listed this rewrite as possible "only after decision 2"; decision 2 is now in force, so a one-class host rule loading after the designer's stylesheet applies in every mode (docs/spec/11-theming.md:161), and App.tsx:13-16 imports designer styles before palettes.css. Default: no. Nothing loses to the rule today, and the last run's decision 5 (no hot-spot rewrites) stands. Taking it would make the playground, the reference host, show the spec's documented form.

## Dead overrides

None. No selector names a library class, so there was no token to search for.

## Library internals by component

None. `census` printed two `head` records, `pg-` (65 rules, this app's own classes) and `fs-` (1 rule, palettes.css:24, the designer workspace package's documented theming class). Neither matches a class an installed UI dependency generates (`@mui/material` 9.6.0, `@emotion/react`, `@emotion/styled`), so no prefix was needed; the appendix says so.

## The z ladder

`census` printed no `z` or `zname` record, and `verify --check layers` reports 0 values, 0 layers, 0 problems. No tokens to draft. The dialogs use the top layer, and the designer's own ladder (guide 1, selection 4000, drag 5000) belongs to packages/designer.

## Cascade layers

Nothing to layer: 0 `library`-cause `!important`. The stated browser support allows `@layer` (docs/COMPATIBILITY.md:11). If it is ever needed, MUI injects its styles at runtime and the installed version places them in a layer through `enableCssLayer` on `StyledEngineProvider` (`@mui/styled-engine/StyledEngineProvider/StyledEngineProvider.d.ts:4`); the playground does not set it.

## Hot spots and files

| Rank | Rule | Spec | Rewrite, and what it stops needing to beat |
|---|---|---|---|
| 1 | palettes.css:24 `.pg-app[data-pg-palette='desert'] .fs-shell` | 0,3,0 | `:where(.pg-app[data-pg-palette='desert']) .fs-shell`; beats designer.css:1, :57 and :83, all 0,1,0 since decision 2, so order alone would win (decision 2) |
| 2 | palettes.css:17 `.pg-app[data-pg-palette='desert'][data-pg-theme='dark']` | 0,3,0 | keep: it has to beat palettes.css:1 (0,2,0), which would otherwise give the light accent under explicit Dark |
| 3 | palettes.css:9 `.pg-app[data-pg-palette='desert']:not([data-pg-theme='light'])` | 0,3,0 | keep: the same, for system Dark |
| 4 | playground.css:150 the four buttons' `:hover` | 0,2,1 | keep: has to beat playground.css:121 (0,1,1) |
| 5 | playground.css:158 the buttons' and gallery controls' `:focus-visible` | 0,2,1 | keep: the same, and the focus ring must win over every base rule |
| 6 | playground.css:216 `.pg-gallery__header p:last-child` | 0,2,1 | `.pg-gallery__header p`: the header holds one paragraph (ExampleGallery.tsx:49), so `:last-child` narrows nothing; it beats no other rule either way |
| 7 | playground.css:222 `.pg-gallery .pg-gallery__close` | 0,2,0 | keep: has to beat `.pg-gallery button` at playground.css:121 (0,1,1); a single class would lose |
| 8 | palettes.css:1 `.pg-app[data-pg-palette='desert']` | 0,2,0 | keep: has to beat `.pg-app` at playground.css:2 (0,1,0) |
| 9 | playground.css:21 `.pg-app:not([data-pg-theme='light'])` | 0,2,0 | keep: system Dark over the light tokens at playground.css:2 |
| 10 | playground.css:33 `.pg-app[data-pg-theme='dark']` | 0,2,0 | keep: explicit Dark over the same |

Ranks 2, 3 and 8 to 10 are one deliberate ladder: base tokens (0,1,0), then a theme or a palette (0,2,0), then palette with theme (0,3,0). Nothing outside the app overrides `--pg-*`, so the host concern behind the whole-repo decision 2 does not apply to it.

No file holds a flagged rule (`filestat` printed none), so the file table is empty.

## What this run did not see

- Out of scope: 3 unit test files (`*.test.ts`); the walk found no CSS-in-JS marker in any.
- The walk counted three example files by the `styled` marker (examples/character-layout.ts, character-play.ts, character-sheet.ts). Their 12 `styled()` calls are a local helper (character-layout.ts:17) that appends to a document node's `css`, so they are document data, scoped by packages/core/src/css.ts, not CSS-in-JS. They are file records with no rules. The extractor now treats `styled`, `css` and the like as CSS-in-JS only when imported from a CSS-in-JS library, and lists the rest. A text search of the examples' document CSS found no `!important` or `z-index`.
- Theme `styleOverrides` (character-theme.ts:21-28) are outside the skill's object-style list; read by hand, they set `textTransform` and a conditional `display`, with no selector key, `z-index` or `!important`.
- index.html has no `<style>` block. No TSX file in the app has a `style` or `sx` attribute.
- The census tool (census.mjs) is the one the other scope runs built; it passed all 30 fixtures again. The extractor is theirs plus the import check above.
