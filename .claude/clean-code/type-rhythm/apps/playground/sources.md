# Where the scale, exceptions, markers and role map came from

Read at commit 56c96fc for scope `apps/playground`.

## Scale

From `docs/spec/11-theming.md` "Type and spacing scales" (`:114` to `:140`), which `test/style-scale.test.ts` enforces on `packages/designer/src/designer.css` and `packages/kit-html/src/kit-html.css`. Roles come from each table row's wording; steps of the same value merge into one record (the tool takes one record per kind, value and viewport), and a base step serves every role.

| Step | Roles | Spec rows |
| --- | --- | --- |
| 11px | label, caption | `:122` designer `--fs-font-size-xs`: small label, tag, palette and style hint |
| 12px | label, caption, code | `:123` designer `--fs-font-size-sm`: caption, note, code, dense control; `:124` kit `--fsh-font-size-2xs`: compact help text |
| 13px | label, caption | `:125` kit `--fsh-font-size-xs`: help text, caption, compact or inline label |
| 14px | any | `:127` designer base `--fs-font-size`; `:126` kit `--fsh-font-size-sm`: label, card subtitle, small text, compact control |
| 16px | any | `:127` kit base `--fsh-font-size`; `:128` designer `--fs-font-size-lg`: panel heading, empty-canvas title |
| 18px | heading | `:129` kit `--fsh-font-size-lg`: heading level 4 and card title |
| 20px | heading | `:130` kit `--fsh-font-size-xl`: heading level 3 |
| 24px | heading | `:131` kit `--fsh-font-size-2xl`: heading level 2 |
| 32px | heading | `:132` kit `--fsh-font-size-3xl`: heading level 1 |

- Weights 400 and 600: `:138`. The same line says text that declares no weight keeps the browser's bold (kit card titles, designer `<strong>`).
- Spacing 2, 4, 6, 8, 10, 12, 16, 20, 24px for margin, padding and gap: `:140`. A negative margin of a step is allowed; the tool grades every negative margin `negative`. A listed padding one border short of a step is graded `compensated` by the tool.
- No line-height scale is declared, so line heights are not graded.
- Coverage: the scales cover the two published stylesheets only; Material UI keeps its library sizes and an example document's authored styles are its author's (`:118`). `apps/playground/src/playground.css` is not a published stylesheet.
- Fluid type: `apps/playground/src/playground.css:211` (`clamp(24px, 3vw, 30px)`, the example gallery dialog's title).

## Exceptions

Applied (`exceptions.jsonl`): the values `test/style-scale.test.ts` lists as deliberate that render in this run, matched on the element's own identity part.

| Own part | Sites | Listed at |
| --- | --- | --- |
| `h1.fs-toolbar__title` | 1 | `:62` (font size 17px) |
| `div.fs-canvas__surface` | 1 | `:81` (padding 40px) |
| `button#<id>.fs-tabs__tab` | 71 | `:82` (padding 9px); one key per React id |
| `div.fsh-alert` | 1 | `:100` (padding 14px) |

Proposed, not applied, each needing the owner's yes (report decisions 1 to 3, 5 to 7 and 9): the sites behind Material UI's library values, the example documents' authored styles (character sheet headings, gaps 18 and 28px), `apps/playground/src/playground.css` (`.pg-brand`, `.pg-beta`, `.pg-kit-switch`, `.pg-examples-button span`), and one-sided auto margins (`packages/designer/src/designer.css:361`, `.pg-kit-switch__note`).

## Markers

The playground has no sign-in and no not-found page, so none of these is a real marker:

- `auth`: `.pg-app` (`apps/playground/src/App.tsx:182`). Present on every page, signed in or not; this is why `logged-out` fails.
- `login`: `input[type="password"]`. No source file renders one.
- `notfound`: `[data-not-found]`. No source file renders it; a wrong path is caught by the path test (`wrong_page`), with route `^/$`.

## Screens

- Routes: one page file (`apps/playground/index.html`); `?example=` (`apps/playground/src/App.tsx:63`) selects one of the 10 ids in `apps/playground/src/examples/index.ts`.
- Second count: the 10 example links in `apps/playground/EXAMPLES.md` plus the page file: 11. No route matched the side-effect list.
- Variants: `base` is the Material UI kit (the default); `html` is the Plain HTML kit, chosen through the app's saved-choice key (`apps/playground/src/App.tsx:26`) set before the page loads. Light colour scheme, Willow palette. Viewports 390 and 1440.

## Canaries

`m` = 11.5px (first size pair further apart than twice the tolerance plus 2 hundredths: 11 and 12px). `s` = 3px (first space pair: 2 and 4px). `c2` is an `h2` at 24px, weight 600.

## Role map seeds

Written from the key alone, never from sizes: each rule reads the element's own (last) identity part, and for a select's value span its anchor.

| Own part | Role | From | Keys |
| --- | --- | --- | --- |
| `.MuiTypography-h1` to `-h6` | heading | Material UI variant class | unassigned keys |
| `.MuiTypography-body1`, `-body2`, `.MuiAlert-message`, `.MuiSelect-select`, `span.notranslate` under a `.MuiSelect-select` anchor | body | Material UI variant class | unassigned keys |
| `.MuiTypography-caption` | caption | Material UI variant class | unassigned keys |
| `.MuiInputLabel-root`, `.MuiFormLabel-root` | label | Material UI class | unassigned keys |
| `.MuiFormHelperText-root` | caption | Material UI variant class | every key |
| `.fsh-field__message` | caption | `packages/kit-html/src/kit-html.css:205`, sized from the spec's help-text step | every key |
| `.fsh-text--caption` | caption | the kit's caption text variant | every key |
| `strong.pg-brand` | heading | `apps/playground/src/App.tsx:184`, the product name | unassigned keys |
| `span.pg-beta`, `span.pg-kit-switch__note` | caption | `apps/playground/src/App.tsx:194` and `:230`, a badge and a status note | unassigned keys |

`span.notranslate` holds a zero-width placeholder, which the collector counts as text. Keys holding a React-generated id (`_r_1u_`) change when a screen's field order changes, so expect the pilot to run again on a re-run.

## Unassigned after the pilot

One key, 2 elements on 2 captures: `div[data-testid=willowforms-designer].fs-shell span`, no context.
