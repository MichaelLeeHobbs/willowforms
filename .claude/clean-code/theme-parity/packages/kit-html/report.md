# Theme parity: packages/kit-html

**No measured row fails, but the event banner's invitation is unreadable in light (1.04:1 by pixel check, counted UNDECIDED).** See the Result section and decision 1, and issue #426.

**Decisions the last run settled.** This is the entry's first run on `packages/kit-html`: there is no earlier report, decision list or `settled.jsonl` for this scope, so nothing is open from a previous run of it. One item from the playground run of 2026-12-08 (PR #355, `apps/playground` report, decision 4) concerns this package and is still open at 56c96fc: `packages/kit-html/src/kit-html.css` has no `::placeholder` rule.

```
Theme parity: kit-html (packages/kit-html)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  instance http://127.0.0.1:5306
Catalog: .claude/clean-code/theme-parity/packages/kit-html/   Work folder: session scratchpad, outside the repo
Browser: Chromium 159.0.8154.6 (headless)  viewport 1280 by 900  Windows 10   Rendered: yes
Threshold: WCAG 2.2 AA   Themes: dark, light
Coverage: 90 of 90 renders, 0 blocked, 0 skipped  1.0000  PASS
Switch: 0 screens did not switch   PASS
Nodes: 2316 pass, 0 fail, 14 undecided, 1092 skipped, 18 exempt
Decided: undecided 0.0060 (gradient 12, overlap 2), unparsed colours 0.0000   PASS
Clusters: 0; top 3 hold n/a of failing nodes (n/a under 30)
Fixed colours: 0 failing, 0 in all; unmatched keys 0
Fixes: 0 PROVEN, 0 PARTIAL, 0 REFUTED, 0 BLOCKED
Canaries: 13 of 13 behaved; proof canary PROVEN   PASS
Ground truth: 0 of 20 off by more than 2   PASS
Spend: about 12 min of machine time; the owner set no cap (R8's default would be 1.25 x the estimate); about $6 of model spend (estimated from tokens)
Independence: rendering, measurement, attribution and the report ran in one context, so the steps were not independent
```

Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. The owner set no per-run cap, so none was enforced. Model spend is my own estimate from tokens at list price (about 4 million input tokens, mostly cache reads, and 70 thousand output tokens); the run could not read its real spend.

The tool was reused from the playground run's work folder and passed all 51 fixtures again before use. The instance was the playground served from an export of 56c96fc, not from the checkout.

## Scope

A library package renders only inside a host, so this run measured the kit's own markup inside the playground: every text node under the kit's root `.fsh-screen`, and nothing of the designer's or the playground's chrome around it. The rule "a screen is in scope when its render holds a `.fsh-screen`" was applied to all 104 screens of the playground catalog's `screens.jsonl`: exactly the 45 with kit `html` hold one each and the 59 with kit `mui` hold none, so all 45 were rendered and none was dropped. That no designer element sits inside `.fsh-screen` was checked on 3 screens only (`edit/contact-request/html`, `preview/contact-request/html`, `shell/inspector-select-properties`), not on all 45. Backgrounds were still walked to the page root, so a kit text is measured on what is really behind it. The kit's system-dark route (`kit-html.css:47`, `prefers-color-scheme: dark` without `data-fsh-theme`) was not rendered: the playground always sets `data-fsh-theme`, so both themes came from the attribute.

## Result

No measured row fails, but the event banner's invitation is unreadable in light (1.04:1 by pixel check, counted UNDECIDED). Every measured text sits on a `--fsh-` token surface, or on the D&D sheet's own panel style, and each of the 1158 joined keys changes with the theme: there is no fixed colour. The lowest measured pair in light is `--fsh-muted` on `--fsh-surface` at 6.54, and in dark `--fsh-accent` on `--fsh-surface` at 7.67.

The 14 undecided rows are the run's real lead. 12 are the event registration banner's two texts (`gradient`: a background image under core's dark overlay), and the banner's invitation text is dark on dark in the light theme. The kit's `.fsh-text` rule (`packages/kit-html/src/kit-html.css:367`) sets `color: var(--fsh-text)`, so the Text inside the banner does not inherit the `color: #fff` the document gives the banner Box (`apps/playground/src/examples/everyday.ts:47`), while the banner's Heading, whose `.fsh-heading` rule sets no colour, does. A pixel check outside the run's counts (appendix) measured the invitation at 1.04 against 4.5 in light (`#16181d` on `#091f28`) and 14.86 in dark; the heading passes at 16.95 in both. In dark the invitation passes only because it renders `--fsh-text` (`#eef0f4`), not the author's `#fff`: the inheritance is broken in both themes. Under the entry's rules these rows stay UNDECIDED, not FAIL, and no fix was proven (decision 1).

The run covers only what the examples render: 22 of the stylesheet's 54 `.fsh-` classes appear on no screen, among them breadcrumbs, links, card subtitles, alert titles and switch labels, and no field shows a value or a placeholder, so `--fsh-text` on `--fsh-field` is never measured. Static predictions for those pairs all pass, UNPROVEN; the closest is the breadcrumb separator, `--fsh-border` drawn as text, at 4.56 in dark (decision 3).

## Fix lines

None: no cluster and no failing fixed colour.

## Decision list

1. The banner's invitation text, issue #426. It is UNDECIDED by the entry's rules; by the pixel check it is unreadable in light (1.04), and in dark it shows `--fsh-text` instead of the author's `#fff`. The cause is in the kit: `.fsh-text` (and `.fsh-radio`, `.fsh-switch` at lines 428 and 436) restates `color: var(--fsh-text)`, which `.fsh-screen` already sets and every descendant inherits, so an author's colour on an enclosing Box stops at them. Default: drop the colour from those three rules so they inherit like `.fsh-heading`, with a browser test, then re-run this entry. A card, not proven here.
2. The overlap row on `validated/dnd-character-sheet/html` (one heading, both themes): its text centre falls on the 900px viewport's last pixel row (y 899.8), where the hit test finds no element. The playground run recorded the same row. Default: treat it as a collector artefact and have the next run's collector scroll a centre within a pixel of the viewport edge into view before the hit test.
3. Kit markup no screen renders. Default: add one playground example that renders every kit component, with a filled field and a placeholder, so the next run measures breadcrumbs, links, card subtitles, alert titles, switch labels and field values (issue #427). The breadcrumb separator is a `::before` with string content, which COLLECT.md makes a text row, so it needs 4.5; `test/contrast.test.ts:228` holds `--fsh-border` on `--fsh-surface` only to 3:1, too weak for text, while the separator predicts 4.56 in dark (noted on issue #420).
4. Carried from the playground run (PR #355), now issue #427: `.fsh-input` has no `::placeholder` rule, so a placeholder takes the browser's colour in both themes. Default: add `.fsh-input::placeholder { color: var(--fsh-muted); opacity: 1 }` with the example of decision 3 using it.

## Undecided

```
6 pairs on 3 screens  dark   gradient  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
6 pairs on 3 screens  light  gradient  --fsh-surface@.fsh-screen
1 pairs on 1 screens  dark   overlap   --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
1 pairs on 1 screens  light  overlap   --fsh-surface@.fsh-screen
```

The `gradient` rows are the banner heading and invitation on `edit/`, `preview/` and `validated/event-registration/html`; the pixel check in the appendix stands in for the check by eye (decision 1). The `overlap` rows need decision 2.

## How this run differs from the skill's letter

- **Scope.** The entry's unit is a web app; this package is a library, so it was measured through the playground and scoped to `.fsh-screen`, as the Scope section says.
- **Theme recipe.** The kit has two themes, light (base) and dark (`data-fsh-theme='dark'`, or the system dark scheme without `data-fsh-theme='light'`). The playground's Screen bridge (`apps/playground/src/html-theme.tsx`) sets `data-fsh-theme` from the toolbar's Designer theme choice; the emulated system scheme was set to the opposite so only the choice decides. The palette was fixed to Willow: palettes do not reach kit tokens. A fresh browser context per render.
- **Viewport.** 1280 by 900. The app fills the viewport and scrolls inside its panels, so the document has no taller height; a text clipped by a scrolling panel was scrolled into view and judged there.
- **Sentinel.** The switch check hashes custom properties on `.pg-app`, `.fs-shell` and `.fsh-screen` as well as the root element.
- **Hit test.** The text's own element is made hittable for its own query. Text whose colour is fully transparent is skipped as `hidden`.
- **Not collected.** A closed `<select>` draws its chosen option itself, with no text node; COLLECT.md does not list it, so the 110 selects' values are not rows. Their `<option>` elements are the 1092 `hidden` rows.
- **Outside the counts.** The banner pixel check and the static predictions are tool `measure` runs on rows built from pixels or token values; they enter no header number.

## Prevention drafts

- **Lint.** The repo lints TypeScript only and has no stylesheet linter, and the kit's stylesheet holds no colour literal for text. No lint rule is drafted.
- **Test**, for `e2e/html-theme.spec.ts` (browser behaviour belongs in Playwright): in the light theme, Text inside a Box whose author style sets `color: #fff` renders white, like the Heading beside it.

```ts
test('kit text inherits the colour an author sets on its box', async ({ page }) => {
  await page.goto('/?example=event-registration')
  await page.getByLabel('Designer theme').selectOption('light')
  await page.getByLabel('Kit', { exact: true }).selectOption('html')
  const banner = page.locator('[data-fs-key="conferenceBanner"]')
  await expect(banner.locator('.fsh-heading')).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(banner.locator('.fsh-text')).toHaveCSS('color', 'rgb(255, 255, 255)')
})
```

- **Agent context line**, for `CLAUDE.md`, unchanged from the playground run and not yet added: "Colour tokens live in `designer.css` (`--fs-`), `kit-html.css` (`--fsh-`), `playground.css` and `palettes.css` (`--pg-`). Never set a colour token in one theme scope without the others, and give a browser-coloured part such as `::placeholder` a token." For this package add: "A kit rule below `.fsh-screen` sets no text colour unless the part is coloured on purpose (muted, accent, danger): it inherits, so an author's colour on an enclosing box reaches it."

The measured source pairs, undecided groups, banner pixel check, ground-truth samples, unrendered classes and static predictions are in [appendix.md](appendix.md).
