# CSS override census: apps/playground, appendix

## Every !important with its cause

None. `verify --check causes` over the app's declarations: 0 important, 0 classified, 0 problems.

## Heads with no prefix

| Head | Rules | Reason |
|---|---|---|
| `pg-` | 65 | This app's own classes, defined in apps/playground/src/playground.css and palettes.css. |
| `fs-` | 1 | palettes.css:24 `.fs-shell`, the designer's documented theming class (docs/spec/11-theming.md:51). `@willowforms/designer` is a workspace package, not an outside dependency. |

No head matches `Mui`, `css-` or any other class an installed UI dependency generates. The app's UI dependencies, from apps/playground/package.json: `@mui/material` (9.6.0 installed), `@emotion/react` and `@emotion/styled`. `prefixes.jsonl` is empty for that reason.

## File table

No file holds an `!important`, an internal class, a deep chain or an ID selector, so `filestat` printed nothing.

| File | Rules | Note |
|---|---|---|
| apps/playground/src/playground.css | 61 | playground chrome |
| apps/playground/src/palettes.css | 4 | the Desert palette, light, system dark, explicit dark, and its `--fs-*` tokens |
| apps/playground/src/examples/character-layout.ts | 0 | counted by the `styled` marker; a document-data helper |
| apps/playground/src/examples/character-play.ts | 0 | the same |
| apps/playground/src/examples/character-sheet.ts | 0 | the same |

## Coverage problems

None. `verify --check coverage`: 5 counted, 5 parsed, 0 missing, 0 extra.

## Unparsed files

None.
