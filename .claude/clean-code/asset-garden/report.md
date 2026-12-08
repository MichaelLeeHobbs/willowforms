# Asset garden report

```
Asset garden: willow-forms  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/asset-garden/ (not ignored by version control)   Work folder: outside the repo, kept until the report bodies are copied
Passes: removal build no, recording no, near duplicates yes, size yes, icons yes
Inventory: 1 assets, 0 vendored units   PASS
References: refcov 1.0000 in each of 16 kinds (jsonl, md, ts, tsx carry mentions)   audit 0 gaps   pattern share 0.0000   PASS
Evidence: build not run (declined), network off n/a   recording not run   logs none
Decoder: ffmpeg 9.0.2 (gyan.dev full build), dHash 64-bit   Optimiser: none   Images viewed: no
Canaries: 11 of 11   PASS
Findings: unused 0 confirmed, 0 static only, 0 blocked | duplicates 0/0/0/0 | oversize 0 | mixed meanings 0
Since last run: first run
```

First run of this entry, so there is no previous decision list or `settled.jsonl` to check (R12).

## What the repo carries

One tracked asset: `apps/playground/public/images/community-banner.svg` (521 bytes, `svgnorm` parses it). `refs` marks it `referenced`: the playground's event-registration example (`apps/playground/src/examples/everyday.ts`) uses it as a page-relative background image, which the page at `/` resolves into the served root. No fonts, no rasters, no vendored icon set. Every icon is drawn inline in one hand-made registry, `GLYPHS` in `packages/designer/src/Icon.tsx`: 30 glyphs, all 30 in use, 59 use sites, 1 uncounted site (the icon picker preview in `Properties.tsx`, which can show any glyph).

## Actions

1. **Fix now:** nothing. `refs` printed 41 dangling references, no `escapes` and no `case_only`. None names a file the repo should carry: 17 are browser-test strings (mocked route URLs and globs, assertion patterns, upload names, screenshot output paths), 9 are unit-test inputs, 13 are in upkeep catalog text, 1 is a CSS example in `docs/spec/01-document-model.md`, and 1 is the `ImageSource.tsx` input placeholder. One group is worth a card: `.claude/clean-code/find-component-reinvention/report.md` links 11 render sheets (`sheets/G0001.png` and 10 more) that were never committed, so a reader of the tracked report cannot open them. Rows are in the appendix.
2. **Delete:** nothing. `refs` found 0 candidates (0 weak, 0 unreferenced).
3. **Supply evidence:** nothing is BLOCKED. The removal build was not run, but no candidate needed it.
4. **Retire served URLs:** none. The one served file is referenced.
5. **Merge duplicates:** none. `dupes`: 0 bytes, 0 strict and 0 loose groups, 0 near pairs, over 1 file.
6. **Shrink:** none. `size`: 0 flags; the SVG is far under the 20480-byte cap. No optimiser is installed, so no optimise trial ran.
7. **Icon families:** one family, `designer-icon` (59 sites, 11 meanings, 20 icons labelled `other`: they stand for form component types the vocabulary has no word for). `meanings` found 0 meanings drawn by more than one family. No package icon imports exist; CLAUDE.md invariant 2 (designer imports no component library) is already lint-guarded. Owned-file gzip bytes per family: not measured (the glyphs are inline JSX, not files); bundle cost: not measured.

## Decision list

1. Primary icon family. `designer-icon` (59 sites, 11 meanings) is the only family. Default: keep it, status quo; nothing to migrate.
2. Render sheets named by the component-reinvention report. 11 `sheets/*.png` links in a tracked report point at files that are not in the repo (filed as #400). Default: state in that report (and in the entry's catalog rules) that sheets are local-only, rather than committing PNGs.
3. Reading of the run record's `check` field. CATALOG.md makes a run `partial` when "any check line reads ... not run"; this report's Evidence line reads "build not run" because the removal build was declined by default, which `degraded: build` and `mode=degraded` already record. This run records `pass`, reading "check line" as the lines that end in PASS or FAIL. Default: confirm that reading, or say every run with the default removal-build answer is `partial`.

## Prevention

- Decision 1 needs no new rule: the designer's no-component-library invariant is already enforced by `eslint.config.js` (CLAUDE.md invariants 1 and 2; invariant 3 is guarded by a CSS test). Reason for no new rule: one family exists and the existing lint guard keeps it that way.
- Drafted, for the owner to apply: no bundler size budget (one 521-byte SVG gives nothing to set it from).
- Drafted line for `CLAUDE.md`: "Icons: draw a new glyph in `GLYPHS` (`packages/designer/src/Icon.tsx`) and add its name to `IconName` in core; never import an icon package. Playground images go in `apps/playground/public/images/`."

## Method notes

- Snapshot: the tracked files at the pinned commit, without `.npmrc`. Inventory compared `git ls-tree` at the commit with a filesystem walk of the snapshot.
- Extraction: one script read 433 tracked text files with a JavaScript lexer (strings, templates, regex literals, comments) for code and a token scan for other kinds. `.gitattributes` was not read (Git attribute globs). Page-relative URLs in playground example documents were written root-relative (1 site). Details in the appendix.
- Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Estimated about 350,000 tokens, most of it the coordinating model; icon labelling used a smaller model (about 95,000 tokens). Estimated, not measured.
- Steps ran in one context except icon labelling, which ran in a fresh context.
