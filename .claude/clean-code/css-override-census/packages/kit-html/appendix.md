# CSS override census: packages/kit-html appendix

## Every !important with its cause

None in the package's stylesheet or inline style objects.

## Heads with no prefix

| Head | Rules | Reason |
|---|---|---|
| `fsh-` | 95 | This package's own classes, defined in packages/kit-html/src/kit-html.css. |
| `is-` | 3 | This package's own state classes (`is-invalid`, `is-error`, `is-inert`), defined in kit-html.css. |

No head matches a class an installed UI dependency generates: the package's manifest names none (packages/kit-html/package.json).

## File table

No file holds an `!important`, an internal class, a deep chain or an ID selector.

## Unparsed files

None.
