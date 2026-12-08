# Where the scale, exceptions, markers and role map came from

Read at commit 56c96fc for scope `packages/kit-mui`.

## Scale

The spec's type and spacing scales do not cover this package: "The scales cover the two published stylesheets only: a kit built on a component library keeps that library's sizes" (`docs/spec/11-theming.md:118`). `@willowforms/kit-mui` has no tokens of its own because MUI's `ThemeProvider` owns them (`:21` to `:23`), and the kit holds no `createTheme`. `DensityTheme` (`packages/kit-mui/src/DensityTheme.tsx`) nests the host's theme and overrides component styles, not the theme's typography or spacing: font sizes on `MuiInputBase` (`:43`), `MuiFormControlLabel`'s label (`:56`) and `MuiFormHelperText` (`:66`), and margins on `MuiFormControlLabel` (`:52`) and `MuiFormHelperText` (`:66`). So the scale is the host's MUI theme: the playground's `createTheme({ colorSchemes: { dark: true } })` (`apps/playground/src/App.tsx:97`) and, for the character sheet, `characterTheme` (`apps/playground/src/character-theme.ts:3`), which sets palette and two component overrides and no typography or spacing. Both resolve to the `createTheme()` defaults of the installed `@mui/material` 9.6.0, read by calling `createTheme` from the checkout's installed package. `test/style-scale.test.ts` reads no kit-mui source.

| Step | Roles | Theme variants |
| --- | --- | --- |
| 12px | caption | `caption` and `overline` (0.75rem); `overline` names no role |
| 14px | any | `subtitle2`, `body2`, `button` (0.875rem); `typography.fontSize` 14 is the theme's base |
| 16px | any | `subtitle1`, `body1` (1rem); `body1` is Typography's default variant and the size MUI's InputBase, InputLabel, FormControlLabel and MenuItem take |
| 20px | heading | `h6` (1.25rem) |
| 24px | heading | `h5` (1.5rem) |
| 34px | heading | `h4` (2.125rem) |
| 48px | heading | `h3` (3rem) |
| 60px | heading | `h2` (3.75rem) |
| 96px | heading | `h1` (6rem) |

- Weights 300, 400, 500, 700: the theme's `fontWeightLight`, `fontWeightRegular`, `fontWeightMedium`, `fontWeightBold`.
- Spacing: none. The theme declares a function, `theme.spacing(n)` with an 8px unit, not a list of steps, so no space step is written and no spacing is graded (R6: never infer a scale and grade against it). The report's first decision proposes a list.
- Line heights: the theme declares them as ratios per variant (1.167 to 2.66); the tool grades pixel steps independent of size, so line heights are not graded.
- Root font size measured at 16px (`htmlFontSize` 16), so rem converts at 16px.
- Fluid type: no `clamp(` or viewport-unit font size in `packages/kit-mui/src`.

## Exceptions

`test/style-scale.test.ts` lists no kit-mui value. `exceptions.jsonl` holds 457 site keys:

- 456 Material UI component sites, under `docs/spec/11-theming.md:118` ("keeps that library's sizes"): every site whose own identity part carries a `Mui` class other than `MuiBox-root`, `MuiStack-root` and `MuiTypography-*` (inputs, labels, helper text, buttons, checkboxes, radios, selects, alerts, cards, papers). An exception covers every property of its site, so this also covers what the kit sets through those components: `DensityTheme`'s sizes and margins and the inline label's 13px (`packages/kit-mui/src/renderers.tsx:93`). The token-drift run on this package (branch `origin/claude/upkeep-token-drift-kit-mui`) reads 13px as one of MUI's sizes (its small controls use `pxToRem(13)`) and the `DensityTheme` margins as MUI-relative by design. Most keys hold a React id, one key per field.
- 1 host site, `div.fs-canvas__surface`, the designer's canvas surface (`packages/designer/src/panels/Canvas.tsx:554`): an ancestor of the kit's form, so a collector `exclude` selector cannot drop it without dropping the form. Its padding is the designer's, listed for the designer at `test/style-scale.test.ts:81`.

Graded, not excepted: `MuiBox-root` and `MuiStack-root` (the kit's own layout, whose spacing is not graded here) and `MuiTypography-*` text (the kit's Heading and Text nodes, sized by variant or by a document's authored `css`).

## Scope inside the page

The kit renders only in the playground's designer canvas (and in Preview, which has no URL): the form is the child of `div.fs-canvas__frame` (`packages/designer/src/panels/Canvas.tsx:578`). Six collector `exclude` selectors, recorded on the `variant` record in `plan.jsonl`, keep only that form: `.pg-app > :not(.pg-designer)` (playground chrome), `.fs-shell > :not(.fs-body)` (toolbar, dialogs), `.fs-body > :not(.fs-canvas)` (panels and handles), `.fs-canvas__inner > :not(.fs-canvas__surface)` (canvas bar, notices, data), `.fs-canvas__surface > :not(.fs-canvas__frame)` (selection layer, drop marker) and `.fs-canvas__frame > .fs-canvas__page-guide`. A browser check of all 22 planned captures found no designer or playground class inside the form. Text inside the form that an example document styles (authored `css`) renders through the kit's components, so it is graded with them.

## Markers

The playground has no sign-in and no not-found page, so none of these is a real marker:

- `auth`: `.pg-app` (`apps/playground/src/App.tsx:182`). Present on every page, signed in or not.
- `login`: `input[type="password"]`. No source file renders one.
- `notfound`: `[data-not-found]`. No source file renders it; a wrong path is caught by the path test (`wrong_page`), with route `^/$`.

## Screens

- Routes: one page file (`apps/playground/index.html`); `?example=` (`apps/playground/src/App.tsx:63`) selects one of the 10 ids in `apps/playground/src/examples/index.ts`.
- Second count: the 10 example links in `apps/playground/EXAMPLES.md` plus the page file: 11. No route matched the side-effect list.
- Variant: `base` only, the Material UI kit (the playground's default), chosen through the saved-choice key (`apps/playground/src/App.tsx:26`) set before the page loads. The Plain HTML kit renders `packages/kit-html`, another package. Light colour scheme, Willow palette. Viewports 390 and 1440.

## Role map

270 entries, written from the key alone, never from sizes: each rule reads the element's own (last) identity part, and for a select's value span its anchor. Seeded with Material UI's classes.

| Own part | Role | Why |
| --- | --- | --- |
| `.MuiInputLabel-root`, `.MuiFormLabel-root` | label | MUI's field label |
| `.MuiFormHelperText-root` | caption | MUI's helper text, sized with its `caption` variant |
| `.MuiTypography-caption` | caption | MUI's caption variant |
| `.MuiAlert-message` | body | the alert's message text |
| `span.notranslate` under a `.MuiSelect-select` anchor | body | the select's value |

Body 40, caption 18, label 212. Keys holding a React-generated id (`_r_1v_`) change when a screen's field order changes, so the map is regenerated by the same rules on a re-run.

## Unassigned after the pilot

None. The pilot (5 screens at 1440) left 61 of 362 text elements unassigned before the map and 0 after it; the full run's `unmatched` listed one more class (`.MuiAlert-message`), added to the map, then 0.
