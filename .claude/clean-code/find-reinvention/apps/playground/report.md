Settled decisions (R12): there is no `settled.jsonl` for find-reinvention. Items 4 (playground layout builders, two sets) and 5 (third argument of the playground field builders) of the whole-repo report's decision list (`.claude/clean-code/find-reinvention/report.md`, commit ad265c3) concern this package and have no `settled.jsonl` line: still open or settled without a record, for the owner to say which.

```
Reinvention audit: apps/playground  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-reinvention/apps/playground/   Work folder: a scratchpad folder outside the repo
Since last run: 0 files unchanged, 0 changed, 15 new (first package-scope run)
Coverage: 1.0000 over 15 files (0 adjusted)   PASS
Rows: 43 (37 utility, 5 component, 1 framework-bound; 9 private)   Excluded: 53 (46 callback, 6 test, 1 object-property)
Files described: 6 done, 0 blocked
Groups: 6 judged on sonnet, 6 residual; unjudged: none
Spend: 273,309 of 540,336 model-weighted tokens (estimate 176,842)
Canaries: 4 of 4 behaved as planted   PASS
Executed: 7 of 7 top groups   Network off: yes
Jobs implemented 2+ times: 7 (last run: first package-scope run; the whole-repo run counted 48 repo-wide, not comparable)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; caps were set per stage at three times each plan's estimate. Real spend from `finish`: describe 66,816 (two passes, caps 113,418 and 9,810: the first pass stopped at its cap with one row's retry left), map 9,378 (cap 69,120), group 0, judge 197,115 including calibration (cap 347,988). The 540,336 is the sum of those caps; the estimate is the sum of the three first plans.

Side-by-side runs: bare Node 24 with `--permission --allow-fs-read=*` (network and child processes refused, probed), members copied from the pinned commit into the work folder, run in America/New_York and UTC (the zone probe gave different times, so the switch took effect), locale en-US. No member reads the clock or the locale; every cell was identical in both zones. All 21 planned pairs were run and CONFIRMED.

This run re-finds the whole-repo report's item 4 (its G0041 family) as G0003, G0006, G0006.R and G0006.R.R below. Its item 5 is not a counted job here: this run's judge rated `text`, `notes`, `check` and `date` DIFFERENT (each builds another component). The G0001 run still shows the mismatch: `text('k','L','H')` and `date('k','L','H')` throw "rules.map is not a function", both `notes` take 'H' as help text, `check` and `email` ignore it, and `notes('k','L',[rule])` stores the rule array as helperText.

The appendix (every judged group and its predicted table, draft accepted.jsonl lines, per-key hits, the domain mapping) is [appendix.md](appendix.md).

## Decision list

Cells marked run come from the side-by-side runs. Of the 7 counted jobs, 5 are a function and its own wrapper (item 3; found by reading each member's body for this report, not a tool count), so two need a choice.

1. Grid spacing (G0003). `builders.ts:65` `grid` (1 importer) vs `character-layout.ts:26` `grid` (2 importers). Run, all six inputs: gap 20 vs 12 and default minimum column width 200 vs 160; columns and a passed minimum go through unchanged in both; `fillWidth` is true in both (the kit Grid's default), so the sheet copy's explicit `fillWidth: true` changes nothing.
   Default: `apps/playground/src/examples/builders.ts` `grid` (the shared example module character-layout already imports), given a gap argument; the sheet's `grid` calls it, as its `step`, `repeat` and `notes` already call theirs.
2. Section shape (G0006.R.R). `builders.ts:71` `section`, an outlined Card with title and subtitle over a Stack gap 20 (1 importer), vs `character-layout.ts:39` `section`, a Stack gap 12 under a serif h3 with `min-width:0` (2 importers). Run: empty children give a Card over an empty Stack vs a Stack holding only the heading; null children give a Card over an empty Stack vs "TypeError: children is not iterable"; a fourth argument 'S' becomes the subtitle vs is ignored. The sheet copy's doc comment (`character-layout.ts:35-38`) says it replaces the shared Card on purpose.
   Default: `builders.ts` `section` stays canonical, and the sheet's `section` is accepted as its documented variant (draft line G0006.R.R in the appendix, bucket `accepted`).
3. A function and its own wrapper counted as a job (G0001, G0001.R, G0002, G0006, G0006.R). `email` calls `text` with fixed rules (`builders.ts:49-50`); the sheet's `notes` calls `notes` and sets rows 2 (`character-layout.ts:64-68`); `field` calls `node` and sets validations (`builders.ts:34-37`); the sheet's `step` calls `step` and sets gap 18 and a serif heading (`character-layout.ts:73-81`), and `folioStep` calls that `step` (`:83-95`); the sheet's `repeat` calls `repeat`, sets gap 12 and wraps it in a section (`:52-62`). Their run differences are the wrapper's job.
   Default: accept each with its draft line from the appendix, bucket `accepted`, reason "<wrapper> calls <function>".

## Top groups

All seven counted jobs, in the `runs` stage's priority order. Counts leave out canary rows; "real" is the anchor plus its SAME and VARIANT members. Every run row gave identical cells in America/New_York and UTC.

```
G0001      field builders (field label -> record)  6 members: 1 VARIANT, 4 DIFFERENT (2 real)
  apps/playground/src/examples/builders.ts:42 text  exported, 3 importers [canonical] | builders.ts:49 email  exported, 1 (calls text) | +4 DIFFERENT (notes x2, check, date)
  ('k'), label omitted: TextField label undefined, validations [] | TextField label "Email", [required, email]   (run)
  ('k','L','H'): throws TypeError: rules.map is not a function | [required, email], 'H' ignored   (run)
  if merged: nothing to merge; email is text with fixed rules.
G0006      step (section content -> record)  7 members: 2 VARIANT, 4 DIFFERENT (3 real)
  apps/playground/src/examples/builders.ts:104 step  exported, 2 [canonical] | character-layout.ts:73 step  exported, 2 (calls step) | character-layout.ts:83 folioStep  exported, 1 (calls that step) | +4 DIFFERENT
  ('k','T',[c]): Step gap 24 > h2 "T", c | Step gap 18 > h2 "T" + serif 22px CSS, c | as the sheet step, c inside a Grid of 2 columns, min 480, gap 28   (run)
  null children: TypeError: children is not iterable | TypeError | Step > heading, empty Grid   (run)
  if merged onto builders.step: character-play.ts and character-sheet.ts get gap 24 for 18 and lose the serif heading.
G0001.R    notes (field label -> record)  4 members: 1 VARIANT, 2 DIFFERENT (2 real)
  apps/playground/src/examples/builders.ts:44 notes  exported, 2 [canonical] | character-layout.ts:64 notes  exported, 2 (calls notes) | +2 DIFFERENT (check, date)
  all six inputs: TextArea rows 3 | TextArea rows 2;  ('k','L','H'): helperText "H" | helperText "H"   (run)
  if merged: nothing to merge; the sheet's notes is notes with rows 2.
G0006.R    repeat (section content -> record)  4 members: 1 VARIANT, 2 DIFFERENT (2 real)
  apps/playground/src/examples/builders.ts:81 repeat  exported, 2 [canonical] | character-layout.ts:52 repeat  exported, 2 (calls repeat) | +2 DIFFERENT (section x2)
  ('k','T',[c]): Repeater gap 20, row Card "T details" > Stack gap 20 | Stack > serif h3 "T", Repeater gap 12, row Stack gap 12   (run)
  key 'classes': row Card "T details" | heading "Classes and Hit Dice";  null children: both build an empty row   (run)
  if merged: nothing to merge; the sheet's repeat restyles repeat's output.
G0002      node from a component type (component specification -> record)  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  apps/playground/src/examples/builders.ts:5 node  exported, 4 [canonical] | builders.ts:27 field  exported, 1 (calls node) | +1 DIFFERENT (character-play.ts:15 inline)
  type 'Heading': Heading node | throws Error: Not a field: Heading;  rules [maxItems 30]: become children | validations [maxItems 30]   (run)
  if merged: nothing to merge; field is node plus the field check and rules.
G0003      grid (component children -> record)  2 members: 1 VARIANT (2 real)
  apps/playground/src/examples/builders.ts:65 grid  exported, 1 [canonical] | character-layout.ts:26 grid  exported, 2
  all six inputs: gap 20 | gap 12;  defaults: minColumnWidth 200 | 160;  fillWidth true | true   (run)
  if merged onto builders.grid: character-play.ts and character-sheet.ts get gap 20 and a 200 px default minimum; the adapter needs a gap argument builders.grid lacks.
G0006.R.R  section (section content -> record)  2 members: 1 VARIANT (2 real)
  apps/playground/src/examples/builders.ts:71 section  exported, 1 [canonical] | character-layout.ts:39 section  exported, 2 [judge's anchor]
  ('k','T',[]): Card > empty Stack | Stack > heading only;  null children: Card > empty Stack | TypeError: children is not iterable   (run)
  ('k','T',[c],'S'): Card subtitle "S" | 'S' ignored   (run)
  if merged onto builders.section: character-play.ts and character-sheet.ts get an outlined Card for the serif-headed Stack, and null children stop throwing.
```

## Groups 11 to 30

None: the package has 7 counted jobs, all above.

## Prevention

Ready to run on the owner's yes. The names are generic: each rule refuses a later function of that name outside its home unless `--allow` lists the path, so keep the `--allow` only while the sheet keeps its own copy.

```
# 1
node ~/.claude/swf/bin/swf-guard.mjs add --name grid --path apps/playground/src/examples/builders.ts --signature "grid(key: string, children: ComponentNode[], columns = 2, minColumnWidth = 200): ComponentNode" --behaviour "Grid of children, gap 20, 2 columns of at least 200 px by default" --allow apps/playground/src/examples/character-layout.ts
# 2
node ~/.claude/swf/bin/swf-guard.mjs add --name section --path apps/playground/src/examples/builders.ts --signature "section(key: string, title: string, children: ComponentNode[], subtitle = ''): ComponentNode" --behaviour "outlined Card titled title and subtitle around a column Stack, gap 20" --allow apps/playground/src/examples/character-layout.ts
```

No rule for item 3: the wrappers call the canonical already, so a rule would refuse the wrappers themselves. No lint entry for items 1 and 2: the shared-helper name rule in `eslint.config.js` refuses a name in every file but its home, and `grid` and `section` keep a second, deliberate home in `character-layout.ts`.

Draft catalog line for CLAUDE.md "Shared helpers", valid only once the decision list is settled:

- `node`, `field`, `section`, `step`, `grid`, `repeat` (`apps/playground/src/examples/builders.ts`): the example builders; a themed example calls these and restyles the result, as the character sheet's `step`, `repeat` and `notes` do.

The cause: none found. CLAUDE.md says the opposite of keeping helpers local: "Search for an existing helper by what it does before writing one."
