# Appendix: reinvention audit of packages/kit-html

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434, 2026-12-08. Every path, line and hash is at that commit.

## Judged groups

None. Grouping found no job or name stem shared by two of the package's own functions, so `judged.jsonl` holds no real group and `judgments.jsonl` holds no verdict or table line.

## Union lines for .gitattributes

None needed: `init` reported `union: present`.

## Closed groups

None: there is no `accepted.jsonl` for this scope.

## Unmatched accepted.jsonl lines

None.

## Draft accepted.jsonl lines

None: no open group.

## Per-key unique hits

No confirmed group, so no key found anything unique on this run (first run).

## Domain mapping

Version: 3 domains (`domains.jsonl` is append-only, so its length is its version). `nojob.jsonl` is empty.

| ID | Name | Definition |
|---|---|---|
| D0001 | style settings | Configuration values describing the visual appearance of an element, such as background properties. |
| D0002 | option value | A single candidate value among a set of selectable choices. |
| D0003 | heading spec | A description of a document heading, including its level, tag name, or text content. |

| `domain_in` | Domain | Row |
|---|---|---|
| box background settings | D0001 | `renderers.tsx:475:boxBackground` (record) |
| candidate option value | D0002 | `renderers.tsx:26:oneOf` (text) |
| heading level and text | D0003 | `renderers.tsx:177:Heading` (markup) |
| heading tag name | D0003 | `renderers.tsx:173:isLevel` (boolean) |

`Heading` and `isLevel` share D0003 but not `domain_out`, so they get different job keys.

## Calibration set

Five pairs in `calibration.jsonl`, passed twice on sonnet: `isLevel` against an extracted copy of kit-mui's inline level check (SAME); `boxBackground` against kit-mui's BoxNode background, written as a function (VARIANT); `oneOf` against a copy that fixes the list and the `h2` fallback (VARIANT, superset `oneOf`); `isLevel` against `Heading` and `boxBackground` against core's `safeStyleValue` (DIFFERENT).
