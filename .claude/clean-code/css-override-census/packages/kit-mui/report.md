# CSS override census: packages/kit-mui

**Decisions the last run settled, with no record (R12).** At this commit the last run of this entry is the whole-repo run (scope `.`, commit 5d2d6dd, report .claude/clean-code/css-override-census/report.md). It settled five decisions on 2026-11-25, and no `settled.jsonl` exists at this commit for any of them, so all five are still settled without a record, for the owner to confirm. 1 (isolate the designer's stacking) is in force: `isolation: isolate` at packages/designer/src/designer.css:42. 2 (keep a host's token overrides under explicit Dark) is in force: `.fs-shell:where([data-fs-theme='dark'])` at packages/designer/src/designer.css:83. 3 (z tokens), 4 (library cascade layer) and 5 (hot-spot rewrites) were declined, with no reason line. None has a guard rule or lint entry. The open designer-scope run (PR #363, decision 3) already drafts the five `settled.jsonl` lines; see decision 1.

```
CSS override census: packages/kit-mui  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/css-override-census/packages/kit-mui/   Work folder: session scratchpad, outside the repo
Coverage: 1.0000 over 1 file (0 unparsed)   PASS
Rules: 18 (0 bad selectors)   Skipped: none   Unexpanded: 0 @extend, 0 @include
!important: 0 in 0 rules  by cause: a11y-print 0, inline-style 0, library 0, own-code 0, unknown 0, utility 0  (0 BLOCKED)
Library internals: 0 rules use 0 internal classes; 0 dead now
Deep chains: 0 rules with 4+ compounds   ID selectors: 0   Max specificity: 0,0,0
z-index: 0 distinct values in 0 uses; 0 layers needed; 0 named
Canaries: 6 of 6 behaved as planted   PASS
Since last run: first run at this scope; the whole-repo run (5d2d6dd, pass) is not comparable
Independence: one context ran every step. Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend about 150k tokens, estimated
```

Result: the Material UI kit fights nothing. Its only CSS source is `sx` objects in packages/kit-mui/src/renderers.tsx: 18 rules, all element-level (`*`) but one nested `& > *`, with no `!important`, no `z-index`, no ID selector and no Material UI class name. It changes MUI only through public API: `sx`, `slotProps`, theme `components` (`defaultProps` and `styleOverrides`, packages/kit-mui/src/DensityTheme.tsx:29-69) and an emotion `CacheProvider` (packages/kit-mui/src/FormDirection.tsx:75). The one finding is about cascade layers, not about an override in the code (decision 2).

## Decision list

1. Record the whole-repo run's five settled decisions through PR #363 (its decision 3), not again here. Default: yes. One of them touches this package: decision 4 ("Put library CSS in a lower cascade layer", declined) is about Material UI, this kit's library, and this run's decision 2 is new evidence on it. Decision 4 was declined because there was no library-cause `!important` to remove, which is still true here; decision 2 is about a host that layers MUI itself, so it does not reopen decision 4.
2. A right-to-left form escapes a host's MUI cascade layer. The installed MUI 9.6.0 layers its styles through `StyledEngineProvider enableCssLayer` (`@mui/styled-engine/StyledEngineProvider/StyledEngineProvider.d.ts:4`), which wraps its own cache's `insert` to put every rule in `@layer mui` (`StyledEngineProvider.js:98-106`). For a right-to-left form under a left-to-right theme, `rtlCache` (packages/kit-mui/src/FormDirection.tsx:15-25) builds a new cache that copies the host cache's nonce, container, insertion point and `prepend`, but not that wrapper. With plain `enableCssLayer`, that form's MUI rules are written unlayered and beat every layered rule a host has, Tailwind's `@layer utilities` among them. With `theme.modularCssLayers`, @mui/system wraps styles before the cache sees them (`@mui/system/createStyled/createStyled.js:30-32`, `styleFunctionSx/styleFunctionSx.js:105-107`, `GlobalStyles/GlobalStyles.js:16-18`), so the rules land in top-level `@layer global`, `components`, `theme`, `custom` and `sx` instead of under `mui`: they merge with Tailwind v4's `theme` and `components` layers, and `sx`, `global` and `custom` sort after `utilities`. Either way they leave `mui`. docs/spec/12-api.md:70 documents only that the host's stylis plugins are not carried over; this wrapper is not a stylis plugin. Read from source only, not seen in a browser: no host in this repo sets `enableCssLayer` (`git grep` at this commit finds none). Default: a card with a browser test (#373), the fix being to wrap the right-to-left cache's `insert` the way MUI does, and the same for the left-to-right cache that issue #330 plans. Document it in the spec only if the owner declines the fix: writing it there now would record a probable defect as behaviour (CLAUDE.md invariant 7).

## Dead overrides

None. No selector names a library class, so there was no token to search for.

## Library internals by component

None. `census` printed no `head` record: every rule is an element-level `sx` object, which MUI turns into one generated class. The installed UI dependencies (`@mui/material` 9.6.0, `@emotion/react`, `@emotion/cache`, `@mui/stylis-plugin-rtl`, `stylis`) therefore needed no prefix; the appendix says so.

## The z ladder

`census` printed no `z` or `zname` record, and `verify --check layers` reports 0 values, 0 layers, 0 problems. No tokens to draft. The kit leaves stacking to MUI's own `theme.zIndex`.

## Cascade layers

Nothing to layer: 0 `library`-cause `!important`. The stated browser support, current evergreen Chromium, Firefox and Safari (docs/COMPATIBILITY.md:11), allows `@layer`. MUI injects its styles at runtime; the installed version places them in a layer through `enableCssLayer` on `StyledEngineProvider`, as decision 2 describes, and the kit's right-to-left cache does not follow it (with `theme.modularCssLayers` the rules still land outside `mui`).

## Hot spots and files

All 18 rules have census specificity 0,0,0. Emitted by emotion, a root object is one generated class (0,1,0) and the nested key is that class plus `> *`. None needs a rewrite.

| Rank | Rule | Spec | Depth | What it is, and the rewrite |
|---|---|---|---|---|
| 1 | renderers.tsx:450 `* > *` | 0,0,0 | 2 | Grid's `'& > *': fill ? { minWidth: 0 } : undefined`, letting a filled grid's cells shrink. Keep: a child combinator on the generated class, nothing to beat |
| 2 | renderers.tsx:113 `*` | 0,0,0 | 1 | Screen's Box `sx` (max width, margin, padding, colours). Keep |
| 3 | renderers.tsx:121 `*` | 0,0,0 | 1 | Screen's Stack gap. Keep |
| 4 | renderers.tsx:133 `*` | 0,0,0 | 1 | Stack's gap. Keep |
| 5 | renderers.tsx:162 `*` | 0,0,0 | 1 | Repeater's outer Stack gap. Keep |
| 6 | renderers.tsx:168 `*` | 0,0,0 | 1 | Repeater's row group gap. Keep |
| 7 | renderers.tsx:172 `*` | 0,0,0 | 1 | One Repeater row's gap. Keep |
| 8 | renderers.tsx:178 `*` | 0,0,0 | 1 | Repeater's remove Button `alignSelf`. Keep |
| 9 | renderers.tsx:213 `*` | 0,0,0 | 1 | Step's Stack gap. Keep |
| 10 | renderers.tsx:219 `*` | 0,0,0 | 1 | Step's navigation row. Keep |

No file holds a flagged rule (`filestat` printed none), so the file table is empty.

## What this run did not see

- Out of scope: 2 unit test files (`*.test.tsx`); the walk found no CSS-in-JS marker in either.
- 4 script files hold no marker the walk looks for (DensityTheme.tsx, FormDirection.tsx, definitions.ts, index.ts). DensityTheme.tsx sets theme `styleOverrides`, which are outside the skill's object-style list; read by hand, they set only `fontSize`, margins and `lineHeight`, with no selector key, `z-index` or `!important`.
- 7 inline `style` values come from a function call, `backgroundImageStyle(props)` (renderers.tsx:112, :131, :160, :211, :442, :464, :483), and are not expanded. The function (packages/core/src/background.ts:64) returns only `background*` properties.
- Three `sx` objects are handed over as an object property, not a JSX attribute (renderers.tsx:71, :83, :90). The parser counts them as `sx` objects; the walk counts their file through `sx=` and `sx:` alike.
- The extractor (inventory.mjs) changed in two ways since the designer-scope run, both within INVENTORY.md: it reads `sx` and `style` handed over as object properties, and it records a nested selector key whose value is a conditional in each object branch (`objectBranches`). The second is the only reason renderers.tsx:450 is a rule. The census tool (census.mjs) is unchanged and passed all 30 fixtures again.
- The walk's missing conditional `style={...}` marker (software-factory #67) does not bite here: the one file with style objects is counted by `sx=`.
- Material UI class names occur in e2e tests (for example e2e/writing-direction.spec.ts:97, `.MuiOutlinedInput-root`) as locators. They are outside this package and not CSS.
