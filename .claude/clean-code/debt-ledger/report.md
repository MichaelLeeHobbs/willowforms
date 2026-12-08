# Debt ledger report

```
Debt ledger: willowforms  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08   spec 1
Ledger: .claude/clean-code/debt-ledger/ (committed: yes)   Work folder: outside the repo (session scratchpad)
Since last run: 9 reused, 0 re-dated, 3 added, 0 removed, 0 renamed
Trend: comparable
Coverage: items 1.0000 over 332 files; baselines none found (0 files)   PASS
Canaries: patterns 10 of 10 languages, baseline 8 of 8 planted changes   PASS
Ages: from blame committer date, lower bounds
```

## Headline

```
Markers      0  (+0)   none of TODO, FIXME, HACK, XXX
Inline      11  (+3)   rule-specific suppressions
Blanket      1  (+0)   suppressions naming no rule
```

The three added items are `no-restricted-syntax` disables on new canonical helper homes in packages/designer (`src/panels/translations.ts` lines 5 and 15, `src/panels/ConditionEditor.tsx` line 126). Each marks a shared helper's one definition, which is how the repo's `eslint.config.js` guard against helper copies is meant to work, and each is listed under Shared helpers in `CLAUDE.md`.

Baselines: none. No file BASELINES.md names, supported or unsupported, is tracked at this commit, so there are no entries, rule-offs or baseline changes to classify (`baseline` summary: 0 sources, 0 changes).

## Ages and owners

Ages in days (lower bounds): 0-29: 7, 30-89: 0, 90-364: 5, 365-729: 0, 730+: 0, unknown: 0. Re-derived 3 dates from the blamed commit's log entry; all agree.

Owners: packages/core 7, packages/designer 5. The repo has no code-owners file, so every owner is a package folder.

## Oldest 12 (all items)

```
packages/core/src/json.ts:126                         inline   no-control-regex                     104  packages/core
packages/core/src/css.ts:66                           inline   no-control-regex                     102  packages/core
packages/core/src/css.ts:89                           inline   no-control-regex                     102  packages/core
packages/core/src/json.test.ts:171                    inline   @typescript-eslint/unbound-method     99  packages/core
packages/core/src/json.test.ts:174                    blanket  *                                     99  packages/core
packages/core/src/guards.ts:1                         inline   no-restricted-syntax                  23  packages/core
packages/designer/src/language.ts:2                   inline   no-restricted-syntax                  23  packages/designer
packages/designer/src/panels/text.ts:5                inline   no-restricted-syntax                  23  packages/designer
packages/core/src/rows.ts:85                          inline   no-restricted-syntax                  14  packages/core
packages/designer/src/panels/ConditionEditor.tsx:126  inline   no-restricted-syntax                   1  packages/designer
packages/designer/src/panels/translations.ts:5        inline   no-restricted-syntax                   0  packages/designer
packages/designer/src/panels/translations.ts:15       inline   no-restricted-syntax                   0  packages/designer
```

Identical items in one file share their dates as a group: which of two identical lines is older is not known.

## Footer

- Patterns: languages css, hash, html, js, jsonc, markdown, ts, tsx, xml, yaml; pattern-set hash a6db23bdb0ace83e7c6897de9c8b4b41ef4f9e10d5c97343c152bf34564dd127, unchanged since the last run. No row added this run.
- Out of scope: clean-code folder 96, vendored 7. Tracked files at the commit: 435; searched: 332, of which 6 (the LICENSE files) have no comment syntax and got only the loose search. Vendored means the folders `.prettierignore` marks as vendored: `.claude/skills/codebase-design` and `.claude/skills/steelman`. No file is marked generated.
- Loose hits: 14. Excluded, by reason: directive named in prose (code span) 1, lockfile integrity hash (base64 text) 1. Unexplained: 0. Two further exclusion rules, string literal and part of a longer word, were written for the canary negatives and matched no hit in the repo.
- Renames since the last run's commit (rename detection unlimited, not skipped): 2, neither holding an item.
- Decisions the last run settled: the last report had no decision list and the folder has no `settled.jsonl`, so nothing is open.
- Before sharing this report outside the team, check that no path names a customer or a confidential project.
