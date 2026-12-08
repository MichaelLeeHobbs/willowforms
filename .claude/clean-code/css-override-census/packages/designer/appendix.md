# CSS override census: packages/designer, appendix

## Every !important with its cause

None. `verify --check causes` over the package's declarations: 0 important, 0 classified, 0 problems.

## Heads with no prefix

`census` printed two heads. Neither matches an installed UI dependency: the package depends only on `@willowforms/core` and `@willowforms/renderer` (workspace packages) and peers on `react` and `react-dom`.

| Head | Rules | Reason |
|---|---|---|
| `fs-` | 231 | This package's own classes, defined in packages/designer/src/designer.css. designer.css.test.ts refuses any selector that names no `fs-` class. |
| `is-` | 17 | This package's own state classes, set by its components and styled in designer.css. |

## File table

No file holds an `!important`, an internal class, a deep chain or an ID selector, so `filestat` printed nothing.

## Coverage problems

| Path | Kind | Why |
|---|---|---|
| packages/designer/src/ResponsivePanel.tsx | extra | Its only style is `style={width === undefined ? undefined : { width, flexBasis: width }}` (line 64). The parser records it as one `*` rule; the walk's `style={{` marker does not match it. |

## Unparsed files

None.
