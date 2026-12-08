# Asset garden appendix

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434, 2026-12-08. Every row comes from the bookkeeping tool output of this run; canaries are excluded.

## Assets and verdicts

| Asset | refs status | Duplicate tier | Size flags | Verdict |
|---|---|---|---|---|
| `apps/playground/public/images/community-banner.svg` | referenced | none | none | no finding (referenced from `apps/playground/src/examples/everyday.ts`) |

## Dangling references (41, from the `refs` summary)

None names an asset the repo should carry. Grouped by where the string sits:

### browser test: mocked route URL, route glob, assertion pattern, upload name or screenshot output path (17)

- `e2e/action-fields.spec.ts`: `tmp/action-fields.png` (no_asset)
- `e2e/friendly-style.spec.ts`: `tmp/friendly-style-html.png` (no_asset)
- `e2e/friendly-style.spec.ts`: `tmp/friendly-style-mui.png` (no_asset)
- `e2e/image-backgrounds.spec.ts`: `**/background-test.png` (no_asset)
- `e2e/image-backgrounds.spec.ts`: `**/background-test.svg` (no_asset)
- `e2e/image-backgrounds.spec.ts`: `/background-test.png` (no_asset)
- `e2e/image-backgrounds.spec.ts`: `/background-test.svg` (no_asset)
- `e2e/image-backgrounds.spec.ts`: `background-test.png` (no_asset)
- `e2e/image-backgrounds.spec.ts`: `background-test.svg` (no_asset)
- `e2e/images.spec.ts`: `**/missing-image.png` (no_asset)
- `e2e/images.spec.ts`: `**/visual-test.svg` (no_asset)
- `e2e/images.spec.ts`: `.*visual-test.svg` (no_asset)
- `e2e/images.spec.ts`: `/missing-image.png` (no_asset)
- `e2e/images.spec.ts`: `/visual-test.svg` (no_asset)
- `e2e/images.spec.ts`: `huge.png` (no_asset)
- `e2e/images.spec.ts`: `pixel.png` (no_asset)
- `e2e/images.spec.ts`: `visual-test.svg` (no_asset)

### documentation example inside a CSS snippet (1)

- `docs/spec/01-document-model.md`: `/logo.png` (no_asset)

### input placeholder text (1)

- `packages/designer/src/panels/ImageSource.tsx`: `/images/logo.svg` (no_asset)

### unit test input string (9)

- `packages/core/src/image.test.ts`: `/images/logo.svg` (no_asset)
- `packages/core/src/image.test.ts`: `example.com/a.png` (no_asset)
- `packages/core/src/image.test.ts`: `image.png` (no_asset)
- `packages/designer/src/panels/ImageSource.test.tsx`: `/logo.png` (no_asset)
- `packages/designer/src/panels/ImageSource.test.tsx`: `/missing.png` (no_asset)
- `test/attachment-compatibility.test.tsx`: `previous-name.pdf` (no_asset)
- `test/eslint.config.test.ts`: `logo.png` (no_asset)
- `test/kit-contract.test.tsx`: `/picture.png` (no_asset)
- `test/kit-css-injection.test.tsx`: `/picture.png` (no_asset)

### upkeep catalog text: a path to a render sheet that was never committed, or a quoted test string (13)

- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0001.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0005.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0007.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0008.p1.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0008.p2.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0011.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0013.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0014.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0016.p1.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0016.p3.png` (no_asset)
- `.claude/clean-code/find-component-reinvention/report.md`: `sheets/G0016.p3.r1.png` (no_asset)
- `.claude/clean-code/find-reinvention/appendix.md`: `a.png` (no_asset)
- `.claude/clean-code/find-reinvention/judgments.jsonl`: `a.png` (no_asset)

## Extraction decisions

- Page-relative URL strings in playground example documents (`apps/playground/src/examples/`) resolve against the playground page at `/`, so the extraction wrote them root-relative: `everyday.ts` `images/community-banner.svg` became `/images/community-banner.svg` (1 site).
- `e2e/friendly-style.spec.ts` builds `tmp/friendly-style-${kit}.png` from the literal list `['html', 'mui']`, so it was written as two refs, not a pattern. These are screenshot output paths.
- `.gitattributes` was not read for references: its asset globs are Git attribute rules. Every other tracked text file was read (433 files in the `refcov` summary).
- Served root: `apps/playground/public` at `/` (Vite default). Aliases: the two string aliases in `aliases.ts` (the designer and kit-html `styles.css` entry points). The five anchored regex aliases map one exact module name each to a source file, so they cannot reach an asset and were not declared as prefix aliases.
- `refs` patterns: none in the real tree (the only string-built asset path resolved to a finite list).

## Icon labels and sample check

Family `designer-icon`: the hand-drawn `GLYPHS` registry in `packages/designer/src/Icon.tsx`. Use sites are the files that name a glyph: literal `<Icon name="...">` sites, plus the files whose literal lists feed computed sites (`Designer.tsx` viewports, `presets.ts`, both kits' `definitions.ts`). `Properties.tsx` IconEditor previews whichever glyph an author picks from all names: counted as 1 uncounted site. Labelled from names and usage context only (no images viewed), by a smaller model, from the frozen seed vocabulary. Sample check: all labels checked against their context, 0 wrong.

| Icon | Meanings | Sites |
|---|---|---|
| `designer-icon:alert` | alert | 2 |
| `designer-icon:box` | other | 2 |
| `designer-icon:button` | other | 2 |
| `designer-icon:card` | other | 2 |
| `designer-icon:checkbox` | other | 2 |
| `designer-icon:chevron` | expand, collapse | 2 |
| `designer-icon:copy` | copy | 1 |
| `designer-icon:date` | calendar | 2 |
| `designer-icon:divider` | other | 2 |
| `designer-icon:file` | file | 1 |
| `designer-icon:grid` | other | 3 |
| `designer-icon:heading` | other | 3 |
| `designer-icon:image` | image | 2 |
| `designer-icon:link` | link | 2 |
| `designer-icon:mobile` | phone | 1 |
| `designer-icon:number` | other | 2 |
| `designer-icon:paragraph` | other | 2 |
| `designer-icon:plus` | add | 1 |
| `designer-icon:progress` | other | 2 |
| `designer-icon:radio` | other | 2 |
| `designer-icon:repeat` | other | 3 |
| `designer-icon:screen` | other | 3 |
| `designer-icon:select` | other | 2 |
| `designer-icon:stack` | other | 2 |
| `designer-icon:switch` | other | 2 |
| `designer-icon:tablet` | other | 1 |
| `designer-icon:tabs` | other | 2 |
| `designer-icon:text` | other | 2 |
| `designer-icon:textarea` | other | 2 |
| `designer-icon:trash` | delete | 2 |
