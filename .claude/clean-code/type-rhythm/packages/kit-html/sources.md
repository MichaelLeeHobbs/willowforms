# Where the scale, exceptions, markers and role map came from

Read at commit 56c96fc for scope `packages/kit-html`.

## Scale

From `docs/spec/11-theming.md` "Type and spacing scales" (`:114` to `:140`), the HTML kit column only, because the designer and the HTML kit each have their own type scale (`:118`). `test/style-scale.test.ts` enforces it on `packages/kit-html/src/kit-html.css`. Roles come from each row's wording; the base step serves every role.

| Step | Roles | Spec row |
| --- | --- | --- |
| 12px | caption | `:124` `--fsh-font-size-2xs`: compact help text |
| 13px | label, caption | `:125` `--fsh-font-size-xs`: help text, caption, compact or inline label |
| 14px | body, label | `:126` `--fsh-font-size-sm`: label, card subtitle, small text, compact control |
| 16px | any | `:127` `--fsh-font-size`: base, text with no size of its own; levels 5 and 6 take it (`:134`) |
| 18px | heading | `:129` `--fsh-font-size-lg`: heading level 4 and card title |
| 20px | heading | `:130` `--fsh-font-size-xl`: heading level 3 |
| 24px | heading | `:131` `--fsh-font-size-2xl`: heading level 2 |
| 32px | heading | `:132` `--fsh-font-size-3xl`: heading level 1 |

- Weights 400 and 600: `:138`. The same line says text that declares no weight keeps the browser's own, so the kit's card titles are bold (700).
- Spacing 2, 4, 6, 8, 10, 12, 16, 20, 24px for margin, padding and gap: `:140`. A listed padding one border short of a step is graded `compensated` by the tool. The tool grades any padding that reaches a step with its border the same way, listed or not: here also the character sheet's `div.fsh-stack`, 14px plus a 2px border (`apps/playground/src/examples/character-play.ts:160`), which nothing lists (report decision 10).
- No line-height scale is declared, so line heights are not graded.
- Coverage: the scales cover the two published stylesheets; an example document's authored styles are its author's (`:118`).
- Fluid type: none in `packages/kit-html/src` (`max()` on the heading levels is not fluid).

## Exceptions

Applied (`exceptions.jsonl`), matched on the element's own identity part:

| Own part | Sites | Listed at |
| --- | --- | --- |
| `div.fsh-alert...` | 1 | `test/style-scale.test.ts:100` (padding 14px); open issue #365 disputes this entry |
| `div.fs-canvas__surface` | 1 | `test/style-scale.test.ts:81` (padding 40px), the designer's canvas surface that holds the kit's root |

`.fsh-button` 9px (`:99`) needs no exception: the tool grades it `compensated`.

## Scope inside the playground

The kit renders only inside a host. This run captured the playground with the Plain HTML kit and gave the collector one `exclude` selector, recorded on the `variant` record in `plan.jsonl` as `collector_exclude` (the tool ignores the field; it makes this plan's hash differ from the playground run's): `body *:not(:has(.fsh-screen)):not(.fsh-screen):not(.fsh-screen *)`, every element that neither holds the kit's root nor sits inside it. The root's ancestors are still walked; of them, only `div.fs-canvas__surface` sets spacing, and it is excepted above.

## Markers

The playground has no sign-in and no not-found page, so none of these is a real marker:

- `auth`: `.pg-app` (`apps/playground/src/App.tsx:182`), present for every visitor.
- `login`: `input[type="password"]`. No example renders one.
- `notfound`: `[data-not-found]`. No source renders it; a wrong path fails the path test (`wrong_page`), with route `^/$`.

## Screens

- Routes: one page file (`apps/playground/index.html`); `?example=` (`apps/playground/src/App.tsx:63`) selects one of the 10 ids in `apps/playground/src/examples/index.ts`. Second count: the 10 example links in `apps/playground/EXAMPLES.md` plus the page file: 11. No route matched the side-effect list.
- Variant `html`: the Plain HTML kit, chosen through the playground's saved-choice key (`apps/playground/src/App.tsx:26`) set before the page loads. Light colour scheme, Willow palette. Viewports 390 and 1440.

## Role map seeds

Written from the key and source alone, never from sizes; each rule reads the element's own (last) identity part.

| Own part | Role | From |
| --- | --- | --- |
| `.fsh-field__message` | caption | help text: `packages/kit-html/src/kit-html.css:205`, the spec's help-text rows `:124` and `:125` |
| `.fsh-text--caption` | caption | the Text component's caption variant, `packages/kit-html/src/kit-html.css:376` |

18 keys, because each help text's key holds a React id: 17 of them contain one (for example `p#_r_3a_-message.fsh-field__message`), so a re-run whose field order changes may miss them and must re-run the pilot.

## Unassigned after the pilot

None in the pilot. After the full capture, one key, 2 elements on 2 captures: a plain `span` with no context, the alert's message (`packages/kit-html/src/renderers.tsx:821`). Its key is shared with the switch and radio label spans, which take the label role from context, so no role map entry can name it alone.
