**This run failed its check: Canaries.** The planted VARIANT copy of `slugify` was described with the input "title" where its source reads "document name", the map step put the two in different domains, so grouping never put them together and the judge never compared them. Run beside its source, the planted difference showed. This is the same grouping gap the whole-repo run hit: a renamed copy whose input is worded differently is missed.

Open from the last run (R12): no `settled.jsonl` exists, so the whole-repo report's decision items 2 and 3, both about this package's `commit` closures, are still open or settled without a record. The owner says which. Item 1 below carries them forward.

```
Reinvention audit: packages/designer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-reinvention/packages/designer/   Work folder: a scratchpad folder outside the repo, not kept
Since last run: 0 files unchanged, 0 changed, 41 new (first run of this package scope)
Coverage: 1.0000 over 41 files (0 adjusted)   PASS
Rows: 279 (198 utility, 62 component, 12 handler, 7 framework-bound; 97 private)   Excluded: 719 (484 callback, 227 test, 8 object-property)
Files described: 35 done, 0 blocked
Groups: 50 judged on sonnet, 62 residual; unjudged: none
Spend: 1,561,043 of 2,194,188 model-weighted tokens (estimate 731,396)
Canaries: 3 of 4 behaved as planted   FAIL
Executed: 5 of 9 top groups   Network off: yes
Jobs implemented 2+ times: 20 (last run: first run of this package scope; the whole-repo run's 48 covered every package and is not comparable)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; caps were set per stage at three times each plan's estimate (describe 620,877, map 100,044, judge 1,473,267; group made no model call). Spent: describe 376,139, map 22,761, group 0, judge 1,162,143. The judge tier is the repo's recorded `sonnet`; this package's calibration set passed on it.

Side-by-side runs used bare Node with type stripping and `--permission` (network refused: `ERR_ACCESS_DENIED`), locale en-US, in America/New_York and UTC. The zone probe gave different local times for one instant, so the switch took effect; every run row gave identical cells in both zones. 12 pairs ran, all CONFIRMED, none REFUTED; 33 were BLOCKED, mostly because the anchor is an inner closure over React state or the DOM. Only 9 counted jobs have a runnable real member, so the top list has 9.

Importer counts below are the inventory's. They read 0 for exports of `.tsx` files imported through a `.js` specifier (`evaluatorNoteId` is imported by `panels/Binding.tsx` and `panels/Rules.tsx`, `translationKey` by `panels/Properties.tsx` and `panels/Rules.tsx`), which is reported to the tool's maintainers.

The appendix (every judged group and its table, draft accepted.jsonl lines, per-key hits, the domain mapping) is [appendix.md](appendix.md).

## Decision list

Cells marked run come from the side-by-side runs; every other cell is the judge's prediction. Items 4 to 6 sort the counted jobs by reading each member's body for this report, not by a tool count.

1. Emptied, padded or refused draft in a designer value editor (G0001: 13 inner `commit` closures in 10 files, 0 importers, none runnable). Predicted: an emptied draft is sent as `''` with the refusal reason shown and the value restored (`panels/Properties.tsx:124` and `:199`, SAME), sent as `''` and refused with a message (`panels/StyleTab.tsx:177`), sent as `onChange('')` (`FriendlyStyle.tsx:275`, `:368`, `ImageSource.tsx:47`, `ActionFields.tsx:387` for text), sent as `[]` (`ConditionEditor.tsx:364`), sent through `coerce('')` (`ConditionEditor.tsx:286`), reverted without a commit (`FixedCanvas.tsx:46`, `Binding.tsx:191`, `Rules.tsx:354`), or refused with "Parameters must be valid JSON." (`Actions.tsx:65`). A padded `' abc '` is trimmed by the Properties pair, `Binding.tsx:191` and `ImageSource.tsx:47`, and kept by the rest.
   Default: `panels/Properties.tsx:199` `commit` (the judge's anchor; no shared copy or importers decide it, and it is the most defensive: trims, sends, shows the refusal reason and restores). This supersedes the whole-repo run's items 2 and 3, which chose `ActionFields.tsx:387` and `Properties.tsx:118`.
2. Clipboard failure in the designer (G0053). `panels/PreviewData.tsx:22` `copy` focuses and selects the JSON and says it is selected; `panels/DocumentDialog.tsx:104` `copy` only tells the user to select the text. Both call `copyText` (`clipboard.ts:8`, 2 importers) and differ only in the recovery. Predicted, not run (both write to the clipboard).
   Default: PreviewData's recovery, as one failure-note helper beside `copyText` in `clipboard.ts`, because it does the user's next step for them.
3. Which line a pointer belongs to when it is in none (G0034). `dnd.ts:73` `inOneRow` and `dnd.ts:134` `bandAt` share the same nearest-by-vertical-distance loop (`dnd.ts:87-103`, `:140-156`) and differ in the containing test. Run, pointer at x 350, y 50 where two lines overlap vertically: `inOneRow` gives the group whose child holds the point (`b@r2`), `bandAt` the first line holding y (`a@r1`).
   Default: keep both containing tests (repeater rows against visual lines, as the comment at `dnd.ts:108` says) and move the shared distance loop into one private helper in `dnd.ts`.
4. SAME or near-SAME copies that need a merge, not a choice (G0008, G0028.R). Run: `dnd.ts:48` `forbiddenKeys` and `dnd.ts:415` `treeForbidden` both return `closure(...)` and gave identical cells on all 8 inputs. `panels/Rules.tsx:556` `setMessage` and `:646` `setWhen` are one "set or drop an optional rule field" body with the field name changed (predicted).
   Default: one name for the descendant closure in `dnd.ts`; one `setOptional(rule, field, next)` in `Rules.tsx`.
5. A function and its own wrapper or caller counted as a job (G0009, G0017, G0025, G0027, G0036.R, G0037, G0038, G0038.R, G0039). In each, one member calls the other: `focusRowSoon` defers `focusRow`, `setProp` calls `writeProp`, `Actions.tsx:160` `write` calls `setNodeEvents`, `usable` calls `unreadable`, `spanOf` falls back from `boxOf`, `onKeyDown` and `onCancel` call `abandon` (and `lost` skips the click swallow on purpose, per its comment at `drag.ts:190`), `Canvas.tsx:331` `refresh` calls `takeSnapshot`, `documentIndex` calls `indexInParent`. Run on G0027, G0036.R, G0039: their differences are the wrapper's job.
   Default: accept each with its draft line from the appendix, bucket `accepted`, reason "<wrapper> calls <function>".
6. The same job on two surfaces, by design (G0011, G0015, G0020, G0036, G0040, G0056). Tab and panel id suffixes; canvas measurement through `geometry.ts` `measureTree` against the tree's own row walker (`Tree.tsx:63`, `:78`); `commitDecided` with its stale-read check against `replaceDocument`, which replaces the document and clears the selection; canvas `resolveDrop` against tree `resolveTreeDrop` with their two `resolveRelease` wrappers; `FormSettings.tsx:163` `remove`, which keeps the last language, against `Rules.tsx:133` `remove`.
   Default: accept each, bucket `accepted`, with the surface or rule as the reason.

## Top 10 groups

The 9 counted jobs with a runnable real member, in the `runs` stage's priority order.

```
G0036   pointer position -> record (geometry)  10 members: 3 VARIANT, 6 DIFFERENT (4 real)
  panels/Canvas.tsx:407 resolveRelease  inner 0 [anchor] | dnd.ts:184 resolveDrop  exported 1 [canonical] | dnd.ts:379 resolveTreeDrop  exported 1 | panels/Tree.tsx:258 resolveRelease  inner 0
  x left of the list, y on a row: undefined | undefined | target, x not read | undefined (Tree wrapper)   (predicted)
  preview mode: undefined (Canvas wrapper) | resolves normally (Tree wrapper)                                 (predicted)
  if merged: no run cells (anchor BLOCKED, closure); canvas and tree resolve different shapes (decision 6).
G0011   id from a key -> text  6 members: 2 VARIANT, 3 DIFFERENT (3 real)
  panels/Tabs.tsx:31 tabId  inner 0 [anchor] | panels/Tabs.tsx:32 panelId  inner 0 | panels/EvaluatorNote.tsx:3 evaluatorNoteId  exported 0
  '': base+'-tab-' | base+'-panel-' | '-evaluator-note'                                                        (predicted)
  if merged: no run cells (tabId closes over useId); three suffixes for three elements (decision 6).
G0034   child rectangles -> collection (geometry)  4 members: 1 VARIANT, 2 DIFFERENT (2 real)
  dnd.ts:73 inOneRow  private 0 [anchor, canonical] | dnd.ts:134 bandAt  private 0
  point 350,50, lines overlap in y: ["b@r2"] | ["a@r1"]                                                       (run)
  point 500,105 nearer the second line: ["a@r2","b@r2"] | ["a@r2","b@r2"];  empty: [] | undefined              (run)
  if merged onto inOneRow: bandAt would pick by x and y, so a pointer between overlapping lines moves to the other line.
G0001   value-editor draft -> none (commit)  16 members: 1 SAME, 11 VARIANT, 3 DIFFERENT (13 real)
  panels/Properties.tsx:199 commit  inner 0 [anchor, canonical] | Properties.tsx:124 commit SAME | 11 VARIANT commit closures (decision 1)
  empty draft: onRename(''), refused: reason and restore | Rules.tsx:354 resets, no commit | Actions.tsx:65 "Parameters must be valid JSON."   (predicted)
  if merged: no run cells (every member is a closure over React state).
G0008   dragged node key -> descendant keys  4 members: 2 SAME, 1 DIFFERENT (3 real)
  dnd.ts:52 closure  private 0 [anchor, canonical] | dnd.ts:48 forbiddenKeys  exported 0 | dnd.ts:415 treeForbidden  private 0
  key a with descendants: Set["a","a1","a1x"] in all three; parent cycle: Set["x","y","z"]; '' key: Set[]       (run)
  if merged onto closure: no output changes (SAME, run on 8 inputs).
G0036.R child rectangles -> bounding rect  6 members: 1 VARIANT, 4 DIFFERENT (2 real)
  dnd.ts:304 boxOf  private 0 [anchor, canonical] | dnd.ts:297 spanOf  private 0 (calls boxOf)
  no children, parent rect {1,2,3,4}: undefined | {1,2,3,4};  first child in the parent's row: {10,10,120,40} | {1,2,3,4}   (run)
  if merged: nothing to merge; spanOf is boxOf with the parent's rect as fallback.
G0040   drag id -> snapshot  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  panels/Tree.tsx:63 measureNow  inner 0 [anchor] | panels/Canvas.tsx:307 measureNow  inner 0
  normal output: {dragId, rows, origin} | {dragId, candidates, origin}                                        (predicted)
  if merged: no run cells (both read the DOM); two surfaces (decision 6).
G0027   stored validation rule -> boolean  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  panels/Rules.tsx:94 usable  private 0 [anchor, canonical] | panels/Rules.tsx:89 unreadable  private 0 (usable calls it)
  {key:'required'}: true | false;  {key:'pattern', value:5}: false | false;  null: false | true                (run)
  if merged: nothing to merge; usable is not-unreadable plus the pattern value check.
G0039   drop slot -> index  2 members: 1 VARIANT (2 real)
  dnd.ts:275 documentIndex  private 0 [anchor, canonical] | dnd.ts:291 indexInParent  private 0 (documentIndex calls it)
  slot 3, dragged node under the parent at index 0: 2 | 3;  slot 3, no dragged key: 3 | 3                      (run)
  if merged: nothing to merge; documentIndex adds the dragged node's own slot.
```

## Groups 11 to 30

The other 11 counted jobs, in `units.jsonl` order. Canonical is the judge's anchor: none of them is imported. Every cell is predicted.

```
G0009    component key -> none            2 real  1 VARIANT  canonical panels/Tree.tsx:116 focusRow     differs: two calls in one frame (only the last runs)
G0015    component tree node -> none      2 real  1 VARIANT  canonical geometry.ts:96 visit             differs: key drawn twice, node without element, direction and depth
G0017    component property -> none       2 real  1 VARIANT  canonical store.ts:480 writeProp          differs: custom schemaFor (setProp fixes it)
G0020    form document -> none            2 real  1 VARIANT  canonical store.ts:412 commitDecided      differs: stale source, label, selection
G0025    action and event -> none         2 real  1 VARIANT  canonical store.ts:740 setNodeEvents      differs: another node's key or the whole events map
G0028.R  condition rule -> none           2 real  1 VARIANT  canonical panels/Rules.tsx:556 setMessage differs: the field written (message or when)
G0037    input event -> none              3 real  2 VARIANT  canonical drag.ts:183 onCancel            differs: other pointer or key, click swallow on focus loss
G0038    drag state -> none (cancel)      3 real  2 VARIANT  canonical drag.ts:171 abandon             differs: nothing pending, click swallow, pointer filter
G0038.R  drag state -> none (cancel)      2 real  1 VARIANT  canonical snapshot.ts:18 takeSnapshot     differs: an id other than the captured one
G0053    name stem "copy"                 2 real  1 VARIANT  canonical panels/PreviewData.tsx:22 copy  differs: text and label fixed, editor selected on failure
G0056    name stem "remove"               2 real  1 VARIANT  canonical panels/FormSettings.tsx:163 remove  differs: one item at 0 (the last language is kept)
```

## Prevention

No guard rule is ready to run. Item 1's canonical is an inner closure named `commit`, and a rule on that name would refuse every unrelated `commit`: extract the shared function first, then add its rule. Items 2, 3 and 4 create or rename a helper that does not exist yet; its rule follows the extraction. Items 5 and 6 accept copies, and a rule would refuse the wrappers themselves.

Draft catalog lines for CLAUDE.md "Shared helpers", valid only once the decision list is settled:

- `copyText` (`clipboard.ts`, already listed): after item 2, add the failure-note helper beside it, "the note and recovery a designer panel shows when the clipboard refuses".

Copies of a listed helper under another name: none in this package. `paramsText`, `nameOf` and `copyText` each have one definition; the two `copy` closures call `copyText`.

The cause: none found. CLAUDE.md says "Search for an existing helper by what it does before writing one."
