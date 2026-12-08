R12 check of the decisions the last run settled: the 2026-11-25 run's one applied item, the Link at `pnpm-workspace.yaml:5` (filed as #223, comment edited on the owner's yes), has no `settled.jsonl` line, because `.claude/clean-code/triage-todos/settled.jsonl` does not exist. #223 is now closed as completed (2026-12-08) and the comment is gone at this commit, so it reads as settled without a record. No rule can express it (it was one comment pointing at one issue); the owner can confirm by adding a `settled.jsonl` line with that reason, or say it stays open.

# TODO triage: .

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434 (dirty: no). Run 2026-12-08. Trackers: GitHub issues on MichaelLeeHobbs/willowforms (#n).
Version control: yes. Tracker access: yes. Unmarked pass: on.
Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Spend: about 250k tokens (estimated), about 100k of them for the verifier subagent.

## Headline

Markers: 0 (tagged 0, unmarked 0). Skipped paths: 104 (clean-code folder 96, vendored 7, changelog 1).
Stale: 0 (Delete 0, Rewrite 0). Link: 0. Keep: 0. Conflict: 0. Unproven: 0.
Unmarked hits rejected: 9 (no condition 8, describes a value 1, string literal 0).

Zero is what the entry's listed tags and phrases find. Since the last run (8e92d4c, 70 commits ago) the count stayed at zero, and the unmarked hits fell from 10 to 9: the `packages/kit-html/src/kit-html.css` hit went with aec8961, which cut comments the code already says.

## Delete

None.

## Rewrite

None.

## Link

None.

## Conflict

None.

## Unproven

None.

## Keep

None.

## Comments the last run read outside the listed phrases (not counted)

The last report listed six comments that make a promise in other words. They are not markers under `MARKERS.md` and change no number above. Re-read at this commit, tracker read 2026-12-08:

- `pnpm-workspace.yaml:5`: gone. Its issue #223 is closed as completed (2026-12-08).
- `eslint.config.js:1`: rewritten; it now explains which plugins stand in for the ones whose peer ranges stop at ESLint 9 and cites #281, closed as completed. It records why and promises no change.
- `packages/core/src/document.ts:21`: the "add migrations here" line is gone; `MIGRATIONS` (line 22) is still empty.
- `packages/core/src/tree.test.ts:1665` (was 1686): reworded to "re-read the tests below rather than deleting them"; it explains the assertion it sits on.
- `.github/dependabot.yml:18` (was 15): unchanged in meaning; "Raise this major together with the engines floor" is a lasting rule.
- `playwright.config.ts:23`: "See #190 before raising this." #190 is open; `workers: 2` at line 24.

## Rejected unmarked hits

| Path:line | Phrase | Reason |
|---|---|---|
| apps/demo-server/src/index.ts:76 | Temporary | describes a value: a temporary file before an atomic rename |
| e2e/harness.ts:163 | Until | no condition: a loop at run time |
| packages/core/src/validation.ts:470 | temporary | no condition: a field's hidden state at run time |
| packages/designer/src/Icon.tsx:9 | until | no condition: a lasting compile-time guard |
| packages/designer/src/designer.css.test.ts:109 | until | no condition: how the allowlist works |
| packages/designer/src/dnd.test.ts:356 | until | no condition: loop behaviour |
| packages/designer/src/drag.test.ts:635 | until | no condition: a listener's lifetime |
| packages/renderer/src/index.tsx:368 | until | no condition: state between renders |
| test/clipboard.ts:4 | until | no condition: a stub's lifetime |

## Canaries

Markers: 28 tagged planted, 28 found, 9 of 9 references and 4 of 4 continuation texts carried; 8 unmarked phrase hits planted, 8 found, 2 without a condition rejected (describes a value 1, no condition 1); 14 negatives (string, regex, template, JSX text, attribute, quoted YAML, JSON string, page text, SVG text, Markdown prose and code span, fence with no language) none counted. Canary files: ts, tsx, mjs, css, yaml, jsonc, html, svg, markdown, ignore file, ini file. Verdicts: 7 of 7 on their planted verdict, and a separate verifier landed the same 7.

The first canary pass reported 2 failures, both from wrong line numbers in the expected file. After that pass the expected file was edited twice: the Markdown canary's unmarked comment moved from `GUIDE.md:15` to `GUIDE.md:16`, and the "fence with no language" negative moved from `GUIDE.md:12` to `GUIDE.md:13`. The scanner was unchanged, and the corrected expectations passed.

Forms added because `MARKERS.md` lists no such language: jsonc (`//` and `/* */`), ignore files (`#` at line start), ini files (`#` and `;` at line start, as separate forms), inline `<script>` and `<style>` in HTML, and code fences in Markdown by the fence's language (a fence with no language has no comment syntax).

## Check

- Marker count matches search: PASS (0 = 9 hits - 9 rejected; 435 tracked paths = 331 searched + 104 skipped; 1646 comments)
- Every Delete and Rewrite has a dated issue state or a commit: PASS (no Delete or Rewrite rows)
- Verifier: no Delete, Rewrite or Keep row to re-decide. A separate verifier, not told these judgments, re-judged all 9 rejected hits and the 7 verdict canaries: 0 disagreements
- Raw search cross-check: PASS. `git grep -w` for TODO, FIXME, HACK and XXX, case-sensitive and case-insensitive, finds none in any tracked file outside `clean-code/`
- debt-ledger cross-check: PASS (its item list, at 5d2d6dd, holds 0 markers, so none is missing)
- Run record appended: PASS

Recommendation: no counted marker sits on an open issue, so no line for the repo's agent context file is suggested.
