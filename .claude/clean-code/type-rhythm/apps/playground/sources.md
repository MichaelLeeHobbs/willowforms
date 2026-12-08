# Where the scale, markers and role map came from

Read at commit 56c96fc for scope `apps/playground`.

## Scale

Sizes only, as `scale.jsonl`: the union of the two size sets the repo declares, viewport 0, no roles (neither set names a role).

- `packages/designer/src/designer.css:27` to `:30`: `--fs-font-size-xs` 11px, `-sm` 12px, `--fs-font-size` 14px, `-lg` 16px. The designer chrome and the playground header use these.
- `packages/kit-html/src/kit-html.css:26` to `:33`: `--fsh-font-size-2xs` 12px, `-xs` 13px, `-sm` 14px, `--fsh-font-size` 16px, `-lg` 18px, `-xl` 20px, `-2xl` 24px, `-3xl` 32px. The Plain HTML kit uses these.
- Both are px, so no rem had to be resolved and the root font size was not measured.
- No weight, line-height or spacing token exists in either file or in `apps/playground/src/playground.css` and `palettes.css`, so `scale.jsonl` has no weight, line or space records.
- `apps/playground/src/App.tsx:97` and `apps/playground/src/character-theme.ts:3` call `createTheme` without `typography` or `spacing`: Material UI's defaults are the library's scale, not this repo's.
- Fluid type: `apps/playground/src/playground.css:211` (`clamp(24px, 3vw, 30px)`, the example gallery dialog's title).

## Markers

The playground has no sign-in and no not-found page, so none of these is a real marker:

- `auth`: `.pg-app` (`apps/playground/src/App.tsx:182`). Present on every page, signed in or not; this is why `logged-out` fails.
- `login`: `input[type="password"]`. No source file renders one.
- `notfound`: `[data-not-found]`. No source file renders it; a wrong path is caught by the path test (`wrong_page`), with route `^/$`.

## Screens

- Routes: one page file (`apps/playground/index.html`); `?example=` (`apps/playground/src/App.tsx:63`) selects one of the 10 ids in `apps/playground/src/examples/index.ts`.
- Second count: the 10 example links in `apps/playground/EXAMPLES.md` plus the page file: 11.
- No route matched the side-effect list; none excluded.
- Variants: `base` is the Material UI kit (the default); `html` is the Plain HTML kit, chosen through the app's saved-choice key (`apps/playground/src/App.tsx:26`) set before the page loads. Light colour scheme, Willow palette (defaults).
- Viewports 390 and 1440.

## Role map seeds

Written from the key alone, never from sizes: each rule reads the element's own (last) identity part, and for a select's value span its anchor. Only keys `unmatched` listed were mapped.

| Own part | Role | From |
| --- | --- | --- |
| `.MuiTypography-h1` to `-h6` | heading | Material UI variant class |
| `.MuiTypography-body1`, `-body2`, `.MuiAlert-message`, `.MuiSelect-select`, and `span.notranslate` under a `.MuiSelect-select` anchor | body | Material UI variant class; a select value uses body type |
| `.MuiTypography-caption`, `.MuiFormHelperText-root` | caption | Material UI variant class |
| `.MuiInputLabel-root`, `.MuiFormLabel-root` | label | Material UI class |
| `strong.pg-brand` | heading | `apps/playground/src/App.tsx:184`, the product name |
| `span.pg-beta`, `span.pg-kit-switch__note` | caption | `apps/playground/src/App.tsx:194` and `:230`, a badge and a status note |

`span.notranslate` holds a zero-width placeholder, which the collector counts as text; it carries the size the select's value would have. Keys holding a React-generated id (`_r_1u_`) change when a screen's field order changes, so expect the pilot to run again on a re-run.

## Unassigned after the pilot

One key, 2 elements on 2 captures: `div[data-testid=willowforms-designer].fs-shell span`, no context.
