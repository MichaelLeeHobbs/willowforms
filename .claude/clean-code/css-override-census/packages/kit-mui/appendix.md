# CSS override census: packages/kit-mui, appendix

## Every !important with its cause

None. `verify --check causes` over the package's declarations: 0 important, 0 classified, 0 problems.

## Heads with no prefix

`census` printed no `head` record, so no head matches an installed UI dependency and none needed a prefix. Every rule's selector is `*` or `* > *` (element-level `sx` objects), which holds no class name. The package's UI dependencies, from packages/kit-mui/package.json: `@mui/material` (9.6.0 installed), `@emotion/react`, `@emotion/cache`, `@mui/stylis-plugin-rtl` and `stylis`. `prefixes.jsonl` is empty for that reason.

## File table

No file holds an `!important`, an internal class, a deep chain or an ID selector, so `filestat` printed nothing.

## Rules

| Rule | What it styles |
|---|---|
| renderers.tsx:72 | `fieldLayout`'s inline-label grid (`sx` property, key at :71) |
| renderers.tsx:83 | the inline-label helper text (`slotProps.formHelperText.sx`) |
| renderers.tsx:90 | the inline label (`slotProps.inputLabel.sx`) |
| renderers.tsx:113, :121 | Screen's Box and Stack |
| renderers.tsx:133 | Stack |
| renderers.tsx:162, :168, :172, :178 | Repeater's outer Stack, row group, one row, remove Button |
| renderers.tsx:213, :219 | Step's Stack and navigation row |
| renderers.tsx:443, :450 | Grid, and its `& > *` key |
| renderers.tsx:465 | Box |
| renderers.tsx:508 | Text |
| renderers.tsx:535 | Image |
| renderers.tsx:586 | ButtonGroup |

## Coverage problems

None. `verify --check coverage`: 1 counted, 1 parsed, 0 missing, 0 extra.

## Unparsed files

None.
