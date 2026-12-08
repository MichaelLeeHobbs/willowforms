# Where the scale, exceptions, markers and role map came from

Read at commit 56c96fc for scope `packages/designer`.

## Scale

From `docs/spec/11-theming.md` "Type and spacing scales" (`:114` to `:140`), the Designer column only: the spec gives the designer and the HTML kit separate type scales (`:118`). `test/style-scale.test.ts` enforces it on `packages/designer/src/designer.css`, whose tokens sit at `:27` to `:30`. Roles come from each row's wording; the base serves every role.

| Step | Roles | Spec row |
| --- | --- | --- |
| 11px | label, caption | `:122` `--fs-font-size-xs`: small label, tag, palette and style hint |
| 12px | label, caption, code | `:123` `--fs-font-size-sm`: caption, note, code, dense control |
| 14px | any | `:127` `--fs-font-size`: base, text with no size of its own |
| 16px | heading | `:128` `--fs-font-size-lg`: panel heading, empty-canvas title |

- Weights 400 and 600: `:138`. The same line says the designer's `<strong>` keeps the browser's bold; none rendered in a state a URL reaches.
- Spacing 2, 4, 6, 8, 10, 12, 16, 20, 24px for margin, padding and gap: `:140`. The tool grades every negative margin `negative`, and a padding one border short of a step `compensated`.
- No line-height scale is declared, so line heights are not graded.
- Root font size measured at 16px; every designer size is declared in px, so no rem conversion was needed.
- Fluid type: no `clamp(` or viewport-unit font size in `packages/designer/src`.

## Exceptions

Applied (`exceptions.jsonl`): the designer values `test/style-scale.test.ts` lists that render in this run, matched on the element's own identity part.

| Own part | Sites | Listed at |
| --- | --- | --- |
| `h1.fs-toolbar__title` | 1 | `:62` (font size 17px) |
| `div.fs-canvas__surface` | 1 | `:81` (padding 40px) |
| `button#<id>.fs-tabs__tab` | 71 | `:82` (padding 9px); one key per React id |

Not applied: `:71` `.fs-visually-hidden` -1px margin renders at load (`packages/designer/src/Designer.tsx:357`) but is skipped as hidden, so it yields no record to grade. The rest do not render at a URL: `:63` notice 13px, `:65` dialog close 18px, `:66` binding default 10px, `:67` rules count 10px, `:68` property-row label 13px, `:72` panel heading 14px padding, `:78` dialog buttons 5px, `:79` palette preset `small` 3px, `:83` action event 18px, `:84` drag label 3px, `:85` selection toolbar 3px, `:86` selection label 1px. The 7px button and input paddings (`:74`, `:75`) render and are graded `compensated`. Proposed, not applied: the one-sided auto margin at `packages/designer/src/designer.css:361` (report decision 5).

## Scope inside the page

The playground hosts the designer in `div.pg-designer` (`apps/playground/src/App.tsx:241`), inside `div.pg-app` (`:182`). Collector `exclude` selectors, recorded as the `exclude` field of each `variant` record in `plan.jsonl` so they enter its hash, keep the grading to designer markup:

- `.pg-app > :not(.pg-designer)`: the playground's kit switch, brand, gallery and save error.
- `.fs-canvas__frame > :not(.fs-canvas__page-guide)`: the form the kit renders inside the designer's frame (`packages/designer/src/panels/Canvas.tsx:578`).

## Markers

The playground has no sign-in and no not-found page, so none of these is a real marker:

- `auth`: `.pg-app` (`apps/playground/src/App.tsx:182`). Present on every page, signed in or not.
- `login`: `input[type="password"]`. No source file renders one.
- `notfound`: `[data-not-found]`. No source file renders it; a wrong path is caught by the path test (`wrong_page`), with route `^/$`.

## Screens

- Routes: one page file (`apps/playground/index.html`); `?example=` (`apps/playground/src/App.tsx:63`) selects one of the 10 ids in `apps/playground/src/examples/index.ts`.
- Second count: the 10 example links in `apps/playground/EXAMPLES.md` plus the page file: 11. No route matched the side-effect list.
- Variants: `base` is the Material UI kit (the default); `html` is the Plain HTML kit, chosen through the app's saved-choice key (`apps/playground/src/App.tsx:26`) set before the page loads. Light colour scheme, Willow palette. Viewports 390 and 1440. At 390 the designer's panels are closed drawers, so only the toolbar, the mobile panel buttons and the canvas chrome render.
- At load the left panel shows Components and the right panel Properties with nothing selected; other tabs, selection, dialogs and Preview have no URL.

## Role map

Empty. The pilot (5 screens at 1440, Material UI) left no unassigned text: every text element took its role from its tag, its `role` attribute or a `button` context. The designer uses no component library, so there are no variant classes to seed. The final `unmatched` over all 44 captures also lists no group.
