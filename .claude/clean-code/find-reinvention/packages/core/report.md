R12 check of the decisions the last run settled: there is no `settled.jsonl`, so two items of the whole-repo decision list (`.claude/clean-code/find-reinvention/report.md` at 56c96fc) that name core functions are still open or settled without a record, for the owner to say which. Item 1: `childNodesOf` (packages/core/src/tree.ts) as the canonical copy, with `childrenOf` in the renderer; now tracked as #383. Item 6: a function and its own wrapper counted as a job, including core's `isJsonValue`/`jsonValue`, `isMissing`/`isEmpty` and `updateNode` (with the designer's `writeNode`).

```
Reinvention audit: packages/core  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-reinvention/packages/core/   Work folder: a scratchpad folder outside the repo, not kept
Since last run: first run for this scope (0 unchanged, 0 changed, 21 new)
Coverage: 1.0000 over 21 files (0 adjusted)   PASS
Rows: 178 (178 utility; 48 private, 45 inner)   Excluded: 242 (197 test, 45 callback)
Files described: 19 done, 0 blocked
Groups: 40 judged on sonnet, 45 residual; unjudged: none
Spend: 1,711,024 of 2,126,361 model-weighted tokens (sum of the per-stage caps; estimate 566,506 from the first plans)
Canaries: 4 of 4 behaved as planted   PASS
Executed: 9 of 10 top groups   Network off: yes
Jobs implemented 2+ times: 17 (first run)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; caps were set per stage at three times each plan's estimate. Real spend from `finish`: describe 238,619, map 22,027, group 0, judge 1,450,378 over seven invocations (the residual recursion re-asked groups as each cap was reached; the last cap was a 30,000 floor rather than three times its 6,424 plan, and that call spent 12,831), runs 0.

Every count is from a stage's summary or output file. The judge tier, sonnet, is the repo's recorded tier (`.claude/clean-code/find-reinvention/judge-tier.jsonl`), so no tier comparison ran. Side-by-side runs used copies of the package's source transpiled into the work folder, the bare Node runtime, network off, locale en-US, America/New_York and UTC; every cell matched across the two zones.

The appendix (every judged group and its predicted table, every run table, draft accepted.jsonl lines, per-key hits, the domain mapping) is [appendix.md](appendix.md).

## Decision list

All 17 counted jobs are pairs. In 15 of them one member calls the other (found by reading each pair's bodies for this report, not a tool count), so core holds no second implementation of a job; the copies the whole-repo run found are in other packages. No copy of `isRecord`, `jsonToString`, `expressionData` or `childNodesOf` was found in core: `isRecord` was judged DIFFERENT from `isJsonValue` (G0038, run).

1. A function and its own wrapper counted as a job (G0003, G0007, G0012, G0017.R, G0019, G0025, G0027, G0029, G0029.R, G0030, G0031, G0032.R, G0037, G0038, G0040). Each wrapper's difference is its job: `safeImageSource` narrows `safeHref` to image sources (run: refuses `0`, `true`, `mailto:`, `tel:` and a backslash, accepts a raster data URL); `ruleObjectsOf` drops the non-object entries `validationsOf` returns (run: `[null,1,'x',R]` becomes `[R]`); `evaluateCondition` turns `evaluate`'s `undefined` into `false` (run); `validateDocument` catches what `inspectDocument` throws on an unreadable document (run: revoked Proxy); `isJsonValue` catches what `jsonValue` throws (run: throwing getter); `isMissing` adds `false` to `isEmpty` (run); `submittedAcross` and `validateAcross` merge `submittedData` and `validateForm` over several scopes, and an empty scope list reads as valid (run); `walk` fixes the parent and depth of its inner `visit`; `compiledPattern` caches `compilePattern` (SAME); `valuesFor` caches `optionValues` by array identity, so it serves a stale table if an options array is mutated in place, which the immutable tree (CLAUDE.md invariant 4) rules out.
   Default: accept each with its draft line from the appendix, bucket `accepted`, reason "<wrapper> calls <function>".
2. Node keys or form data keys (G0011). Judged VARIANT, but the run refuted the predicted table: `collectKeys` (tree.ts:110, exported, 1 importer) lists every node's `key`, duplicates kept, while `formKeysOf` (rows.ts:104, private) collects the data keys of schema nodes and stops at a row scope (run: a plain node gives `["a"]` against `Set[]`; a repeater with a child gives `["r","c"]` against `Set["r"]`). They answer different questions.
   Default: accept, bucket `out-of-scope`, reason "node keys vs form data keys".
3. Condition test before two walkers (G0002). `fromPropValue` (context.ts:38) and the inner `collect` in `contextValues` (context.ts:179) each check `kind === 'condition'` and pass the condition to their own walker, one collecting keys and one values (predicted; `collect` is a closure and was not run).
   Default: accept, reason "a three-line guard feeding two different walkers".

No SAME pair needs a merge: the one SAME (G0037) is a cache over its own function.

## Top 10 groups

The ten the `runs` stage planned, in its priority order. Counts are real members only (the anchor plus each member judged against it); "real" is the anchor plus its SAME and VARIANT members.

```
G0011    component tree -> collection  11 members: 1 VARIANT, 9 DIFFERENT (2 real)
  packages/core/src/tree.ts:110 collectKeys  exported, 1 importer [anchor] | rows.ts:104 formKeysOf  private, 0
  plain node 'a': ["a"] | Set[];  repeater r > c: ["r","c"] | Set["r"];  502-node chain: 501 keys | Set[]   (run, REFUTED)
  if merged: not a merge; node keys vs data keys (decision 2).
G0007    component node -> collection  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  packages/core/src/tree.ts:424 validationsOf  exported, 5 [canonical] | schema.ts:48 ruleObjectsOf  private, 0 (calls validationsOf)
  validations [null,1,'x',R]: [R] | [null,1,"x",R];  [[]]: [] | [[]];  null node: TypeError | TypeError   (run)
  if merged onto validationsOf: the JSON Schema export would receive non-object rule entries it now drops.
G0029    form answers -> record  6 members: 1 VARIANT, 4 DIFFERENT (2 real)
  packages/core/src/validation.ts:472 submittedData  exported, 1 [canonical] | validation.ts:522 submittedAcross  exported, 1 (calls submittedData)
  scopes []: {} | (one scope) {"a":"x"};  two scopes showing a and b: {"a":"x","b":"y"} | {"a":"x"} for S1   (run)
  if merged: nothing to merge; submittedAcross is the multi-scope form.
G0029.R  form answers -> record  4 members: 1 VARIANT, 2 DIFFERENT (2 real)
  packages/core/src/validation.ts:389 validateForm  exported, 1 [canonical] | validation.ts:547 validateAcross  exported, 1 (calls validateForm)
  required k unanswered, scopes []: {"k":"This field is required."} | {};  two scopes failing a and b: {a} | {a, b}   (run)
  if merged: nothing to merge; validateAcross is the multi-scope form.
G0003    URL -> text  2 members: 1 VARIANT (2 real)
  packages/core/src/json.ts:120 safeHref  exported, 3 [canonical] | image.ts:8 safeImageSource  exported, 2 (calls safeHref)
  0: "0" | undefined;  'mailto:a@b.test': kept | undefined;  'a\b': kept | undefined;  small PNG data URL: undefined | kept   (run)
  if merged onto safeHref: image sources would take numbers, mailto: and tel:, and refuse raster data URLs.
G0025    form document -> collection  4 members: 1 VARIANT, 2 DIFFERENT (2 real)
  packages/core/src/tree.ts:1043 validateDocument  exported, 2 [canonical] | tree.ts:575 inspectDocument  private, 0 (validateDocument calls it)
  revoked Proxy: ["malformed:The form document could not be read safely."] | throws TypeError; the other 12 rows equal   (run)
  if merged: nothing to merge; validateDocument is inspectDocument's guard.
G0038    JSON data -> boolean  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  packages/core/src/actions.ts:75 isJsonValue  exported, 0 [canonical] | actions.ts:44 jsonValue  private, 0 (isJsonValue wraps it) | +1 DIFFERENT, isRecord
  object with a throwing getter: false | throws Error: getter; the other 11 rows equal   (run)
  if merged onto isJsonValue: jsonValue's callers get false where it threw.
G0012    component tree -> none  7 members: 1 VARIANT, 5 DIFFERENT (2 real)
  packages/core/src/tree.ts:26 walk  exported, 3 [canonical] | tree.ts:30 visit  inner (walk's own recursion)
  parent P and start depth 500 passed: visit calls fn(node, P) and skips the child | walk cannot pass them   (predicted; BLOCKED, anchor is an inner closure)
  if merged: nothing to merge.
G0019    condition expression -> boolean  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  packages/core/src/condition.ts:83 evaluateCondition  exported, 3 [canonical] | condition.ts:92 evaluate  private, 0 (evaluateCondition calls it)
  null, '', unknown op, not of unreadable, nesting over 200: false | undefined;  depth 201 on a true condition: true | undefined   (run)
  if merged: nothing to merge; evaluate keeps "unreadable" apart from false for its own recursion.
G0030    answer value -> boolean  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  packages/core/src/json.ts:146 isEmpty  exported, 3 [canonical] | validation.ts:148 isMissing  private, 0 (calls isEmpty)
  false: false | true;  the other 10 rows equal   (run)
  if merged onto isEmpty: an unchecked required checkbox would pass `required`.
```

## Groups 11 to 30

The other seven counted jobs, all predicted (none ran: `runs` plans only the top 10).

```
G0002    style property value -> none  2 members  1 VARIANT  canonical context.ts:38 fromPropValue (anchor)  differs: caller-chosen output set
G0017.R  proposed key -> text  2 members  1 VARIANT  canonical tree.ts:139 numberedKey (anchor; freeKey calls it)  differs: free base, empty base, base over MAX_KEY_LENGTH, start number
G0027    choice options -> collection  2 members  1 VARIANT  canonical json.ts:26 optionValues (exported)  differs: array mutated after the first call (valuesFor caches by identity)
G0031    answer value -> number  2 members  1 VARIANT  canonical validation.ts:185 comparableNumber (anchor; calls asNumber)  differs: undefined, 'abc', NaN, [1,2], {}
G0032.R  answer value -> text  2 members  1 VARIANT  canonical validation.ts:218 applyRule (exported)  differs: null node, no schema, wrong-type value, several rules, inside a row
G0037    regex pattern -> record  2 members  1 SAME  canonical validation.ts:94 compilePattern (anchor; compiledPattern caches it)  differs: none
G0040    JSON data -> text  2 members  1 VARIANT  canonical actions.ts:36 jsonShape (exported)  differs: object with a throwing getter
```

## Prevention

No guard rule is proposed. Every decision item accepts the pair as it is: in item 1 the wrapper calls the canonical already, so a rule would refuse the wrapper itself, and items 2 and 3 are different jobs. Core's listed helpers (`isRecord`, `jsonToString`, `expressionData`, `childNodesOf`) already have the eslint name rule CLAUDE.md describes, and this run found no copy of them under another name in core.

Catalog lines for CLAUDE.md "Shared helpers": none to add. The cause: none found; CLAUDE.md tells contributors to search for an existing helper by what it does before writing one.

The judge predicted G0011 wrongly (it treated `formKeysOf` as collecting node keys); the run caught it, which is the side-by-side step working as designed.
