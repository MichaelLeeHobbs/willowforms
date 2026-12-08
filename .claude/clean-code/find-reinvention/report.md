**This run failed its check: Canaries.** A planted VARIANT copy of `jsonToString` was mapped to a different input domain from its source, so grouping put it with an unrelated function and it was never judged against `jsonToString`: grouping can miss a real copy whose input is described in other words. The planted DIFFERENT canary was left unjudged in a fifth-level residual group, because the last approved cap stopped judging with 4 calls (7 residual groups, 43 functions) left.

```
Reinvention audit: willowforms (whole repo)  commit ad265c3fb1d5388220a9301627e465eeb4b12b66  2026-12-08
Catalog: .claude/clean-code/find-reinvention/   Work folder: a scratchpad folder outside the repo, not kept
Since last run: 0 files unchanged, 0 changed, 95 new (first run that keeps files.jsonl)
Coverage: 0.9982 over 95 files (0 adjusted)   PASS
Rows: 595 (442 utility, 126 component, 13 handler, 10 framework-bound, 2 method, 2 override; 242 private)   Excluded: 1404 (703 test, 685 callback, 16 object-property)
Files described: 71 done, 0 blocked
Groups: 103 judged on sonnet, 116 residual; unjudged: 7 residual groups (G0014.R.R.R.R, G0033.R.R.R.R, G0036.R.R.R.R.R, G0041.R.R.R.R, G0047.R.R.R.R, G0048.R.R.R.R.R.R, G0050.R.R.R.R.R), 43 functions
Spend: 4,021,038 of 3,800,000 model-weighted tokens approved in four caps (1.3M, 1.1M, 1.0M, 0.4M; estimate 1.0M)
Canaries: 2 of 4 behaved as planted   FAIL
Executed: 10 of 10 top groups   Network off: yes
Jobs implemented 2+ times: 48 (last run: 49 under the clean-code skill, not comparable)
```

Each cap overshot by its last call, as the tool documents. Most of the judging spend went to residual groups whose members were nearly all judged DIFFERENT again; that and the low estimates are reported to the tool's maintainers.

Every path, line number and content hash below is at the run's commit, ad265c3. Main has moved since (54 source files changed), so line numbers differ on main, a draft accepted line whose member changed will not close its group, and `apps/demo-server/src/index.ts` `fault` (G0055) no longer exists. Re-run before acting on a group whose files changed.

The appendix (every judged group and its table, draft accepted.jsonl lines, per-key hits, the domain mapping) is [appendix.md](appendix.md).

## Decision list

Cells marked run come from the side-by-side runs; every other cell is the judge's prediction. 22 of the 48 counted jobs are a function and its own wrapper or closure (item 6; found by reading each member's body for this report, not a tool count), so fewer copies need a choice than the count suggests.

1. Child entries that are not keyed nodes (G0039). Core `childNodesOf` (listed in CLAUDE.md, exported, 3 importers) keeps keyless objects and arrays, run: `[[f1]]` comes back as one child. Renderer `childrenOf` (private, 0 importers) drops both, on purpose per its comment at `packages/renderer/src/index.tsx:341`. It is a copy of a listed helper under another name, which the eslint name rule cannot see.
   Default: `childNodesOf`, changed to drop array entries (the run shows it returning an array typed as a node); `childrenOf` becomes `childNodesOf(node).filter(hasStringKey)`.
2. Emptied or invalid draft in a designer value editor (G0099.R, G0012). Eleven inner closures in nine designer files (ten named `commit`, plus FormSettings `commitParams`; 0 importers; not run, being closures) answer an emptied draft five ways: `onChange('')` or `onCommit('')` (five, and ActionFields:387 for text), `onChange(null)` (ActionFields:387 for numbers), `onCommit([])` (ConditionEditor:349), no change, reset or restore (FixedCanvas:46, Rules:292), and "Parameters must be valid JSON." (Actions:65, FormSettings:35). Invalid text 'abc' is committed as text, refused with an error, reset or restored.
   Default: `packages/designer/src/panels/ActionFields.tsx:387` `commit`, the judge's anchor and the member three superset notes name as doing more (bounds, kinds, integer limits).
3. Blank or refused rename (G0099). `Properties.tsx:118` and `:193` `commit` (SAME) send the trimmed draft, '' included, and show the refusal reason; `Binding.tsx:201` `commit` reverts a blank draft silently and has no refusal path (predicted).
   Default: `packages/designer/src/panels/Properties.tsx:118` `commit` (judge's anchor; two of the three copies behave this way).
4. Playground layout builders, two sets (G0041, G0041.R, G0041.R.R, G0041.R.R.R). `builders.ts` `section`, `step`, `grid`, `repeat` vs the themed set in `character-layout.ts`, which itself imports `node`, `step`, `notes` and `repeat` from `builders.ts`. Run: `section` is an outlined Card over a Stack with gap 20 vs a Stack with gap 12 and an h3; `step` gap 24 vs 18 plus serif heading CSS; `grid` gap 20 and minColumnWidth 200 vs 12 and 160. Null children give a Card from builders `section` but a TypeError from the themed one, and a TypeError from builders `step` but a Step from `folioStep`.
   Default: `builders.ts` as the one set (the shared example module), with character-layout passing its theme values as arguments.
5. Third argument of the playground field builders (G0072). `text` and `date` take rules, both `notes` take help, `check` and `email` ignore it. Run: `notes('k','L',[rule])` stores the rule array as helperText, and `text('k','L','H')` throws "rules.map is not a function".
   Default: rules third everywhere, as `text` (3 importers) does, with help passed through the values argument of `field` (`builders.ts:27`), which already takes both.
6. A function and its own wrapper counted as a job (G0008, G0010, G0011, G0014, G0018, G0020, G0025, G0035, G0044, G0047.R.R.R, G0050, G0053, G0057, G0061, G0063, G0063.R, G0064, G0067, G0073, G0077, G0079, G0087). In each, one member calls the other: `isJsonValue` wraps `jsonValue` in try/catch, `writeNode` calls `updateNode` at depth 0, `freeKey` and `copyKey` call `numberedKey`, `isMissing` adds a documented `false` case to `isEmpty`. Their differences are the wrapper's job (run on G0008, G0011, G0050, G0053).
   Default: accept each with its draft line from the appendix, bucket `accepted`, reason "<wrapper> calls <function>".

SAME copies need a merge, not a decision: G0055 (`packages/core/src/tree.ts:578` `malformed`, `apps/demo-server/src/index.ts:123` `fault`; main has since removed `fault`), G0062 (`packages/designer/src/dnd.ts:48` `forbiddenKeys`, `:406` `treeForbidden`) and the Properties pair in item 3.

## Top 10 groups

The ten the `runs` stage executed, in its priority order. Counts leave out the canary rows the header names; "real" is the anchor plus its SAME and VARIANT members. Every run row gave identical cells in America/New_York and UTC (5 cells ran the anchor only).

```
G0041      playground section (component node -> record)  15 members: 1 VARIANT, 13 DIFFERENT (2 real)
  apps/playground/src/examples/builders.ts:71 section  exported, 1 importer [canonical] | apps/playground/src/examples/character-layout.ts:39 section  exported, 2 | +13 DIFFERENT (other builders, tree.ts:288 copy, resolveProps, ...)
  []: Card "Title" > Stack gap 20 | Stack gap 12 > h3 "Title" with serif CSS                           (run)
  4th argument 'Sub': Card subtitle "Sub" | no subtitle;  null children: Card > Stack | TypeError: children is not iterable   (run)
  if merged onto builders.section: character-play.ts and character-sheet.ts get a Card for a Stack and h3, and null children stop throwing.
G0041.R    playground step (component node -> record)  13 members: 2 VARIANT, 10 DIFFERENT (3 real)
  apps/playground/src/examples/builders.ts:104 step  exported, 2 [canonical] | character-layout.ts:73 step  exported, 2 | character-layout.ts:83 folioStep  exported, 1 (calls character-layout step) | +10 DIFFERENT
  []: Step gap 24, h2 | Step gap 18, h2 + serif CSS | folioStep: as step, children in a Grid             (run)
  null children: TypeError | TypeError | Step                                                          (run)
  if merged onto builders.step: character-play.ts and character-sheet.ts get gap 24 for 18 and lose the serif heading; folioStep's null children would throw.
G0050      update one node (component tree / form document -> record)  16 members: 1 VARIANT, 14 DIFFERENT (2 real)
  packages/core/src/tree.ts:319 updateNode  exported, 1 [canonical] | packages/designer/src/store.ts:204 writeNode  private, 0 (calls updateNode)
  null root or document: null | TypeError reading 'root';  equal-but-new node from update: new root | same document   (run)
  target at depth 501: unchanged | unchanged;  depth argument 501 at the top: root unchanged | writeNode (depth fixed at 0) updates   (run)
  if merged: nothing to merge; writeNode is updateNode's document adapter.
G0072      playground field builders (label / help text -> record)  6 members: 5 VARIANT (6 real)
  apps/playground/src/examples/builders.ts:42 text  3 [canonical] | builders.ts:44 notes 2 | :46 check 3 | :47 date 2 | :49 email 1 (calls text) | character-layout.ts:64 notes 2; all exported
  ('k','L'): TextField | TextArea rows 3 | Checkbox | DatePicker | TextField with required, email | TextArea rows 2   (run)
  third argument 'H': TypeError rules.map is not a function | helperText "H" | ignored | TypeError | ignored | helperText "H"   (run)
  if merged: not a merge; each builds another component (decision 5).
G0053      node from a component type (component type definition -> record)  5 members: 3 VARIANT, 1 DIFFERENT (4 real)
  packages/core/src/factory.ts:28 instantiate  exported, 1 [canonical: the core copy] | apps/playground/src/examples/builders.ts:5 node  exported, 4 (calls instantiate) | builders.ts:27 field  exported, 1 (calls node) | packages/designer/src/presets.ts:107 build  inner, 0 (calls instantiate; BLOCKED, closure) | +1 DIFFERENT (builders.ts:51 number)
  type 'Foo': <Foo#"foo"> | throws "Unknown example component: Foo" (field, node);  key 'textField' taken: mints "textField2" | node keeps "textField"   (run)
  if merged: nothing to merge; node and field add the example registry lookup and the caller's key on top of instantiate.
G0039      a node's children (component node -> collection)  6 members: 1 VARIANT, 4 DIFFERENT (2 real)
  packages/core/src/tree.ts:42 childNodesOf  exported, 3, listed in CLAUDE.md [canonical] | packages/renderer/src/index.tsx:342 childrenOf  private, 0
  [null, 5, {key:'a'}, {type:'X'}]: a and {type:'X'} | a only;  [[f1]] (array as a child): [[f1]] | []   (run)
  if merged onto childNodesOf: the renderer gets keyless objects and arrays it now drops; adapter: childNodesOf(node).filter(c => typeof c.key === 'string').
G0041.R.R  playground grid (component node -> record)  10 members: 1 VARIANT, 8 DIFFERENT (2 real)
  apps/playground/src/examples/builders.ts:65 grid  exported, 1 [canonical] | apps/playground/src/examples/character-layout.ts:26 grid  exported, 2
  all 7 rows: gap 20, minColumnWidth 200 | gap 12, minColumnWidth 160                                (run)
  if merged onto builders.grid: character-play.ts and character-sheet.ts get gap 20 and 200 px columns; adapter needs a gap argument builders.grid lacks.
G0008      is it JSON (unknown JSON value -> boolean)  6 members: 1 VARIANT, 4 DIFFERENT (2 real)
  packages/core/src/actions.ts:75 isJsonValue  exported, 0 [canonical] | actions.ts:44 jsonValue  private, 0 (isJsonValue wraps it) | +4 DIFFERENT, isRecord among them
  object with a throwing getter: false | throws Error: getter; the other 17 rows equal               (run)
  if merged onto isJsonValue: jsonValue's callers get false where it threw.
G0011      safe address (URL / link address -> text)  3 members: 1 VARIANT, 1 DIFFERENT (2 real)
  packages/core/src/json.ts:122 safeHref  exported, 3 [canonical] | packages/core/src/image.ts:8 safeImageSource  exported, 2 (calls safeHref)
  0, true, 'mailto:a@b.test', 'tel:+15551234', 'a\b': kept as text | undefined;  small PNG data URI: undefined | the URI   (run)
  if merged onto safeHref: image sources take numbers, mailto: and tel: and refuse raster data URIs (decision 6: keep both).
G0014      write a value at a context path (evaluation scope / context -> record)  7 members: 1 VARIANT, 5 DIFFERENT (2 real)
  packages/renderer/src/index.tsx:519 contextWith  private, 0 [canonical] | index.tsx:527 write  inner, 0 (closure inside contextWith; BLOCKED)
  path '': undefined | value;  'a..b': undefined | {...source, a: value}                                (predicted)
  if merged: no run cells; write is contextWith's own recursion step.
```

## Groups 11 to 30

Ranked by real copies, largest first, ties in `judged.jsonl` order. Canonical by the JUDGE.md rule, reason in brackets: listed in CLAUDE.md, exported from a package with importers, most importers, or the judge's anchor when nothing is imported. The other 18 counted jobs are in the appendix.

```
G0099.R       name stem "commit"  11 members, 9 VARIANT, 1 DIFFERENT  canonical packages/designer/src/panels/ActionFields.tsx:387 commit (anchor)  differs (predicted): unchanged draft / same value; empty, changed; whitespace only ' ', changed; +10
G0031         pointer event / position -> record  5 members, 3 VARIANT, 1 DIFFERENT  canonical packages/designer/src/dnd.ts:179 resolveDrop (exported)  differs (predicted): empty candidates or rows; surface or list not measurable; preview mode; +3
G0047.R.R.R   component node key -> text  6 members, 2 VARIANT, 3 DIFFERENT  canonical packages/core/src/tree.ts:129 freeKey (anchor)  differs (predicted): no table
G0090         filesystem path -> text + name stem "at"  5 members, 2 VARIANT, 2 DIFFERENT  canonical scripts/check-dist.mjs:15 at (anchor)  differs (predicted): empty string; leading slash '/x'; non-file absolute URL 'https://h/x'; +1
G0099         name stem "commit"  14 members, 1 SAME, 1 VARIANT, 11 DIFFERENT  canonical packages/designer/src/panels/Properties.tsx:118 commit (anchor)  differs (predicted): unchanged draft; empty draft (changed); whitespace-only ' ' (changed); +3
G0003         CSS declaration text -> text  5 members, 1 VARIANT, 3 DIFFERENT  canonical packages/core/src/css.ts:76 safeStyleValue (exported)  differs (predicted): 'color: red; top: 0'; 'red !important'; unbalanced quote '"a'
G0010         unknown JSON value -> text  3 members, 1 VARIANT, 1 DIFFERENT  canonical packages/core/src/actions.ts:36 jsonShape (exported)  differs (predicted): object with a throwing getter
G0012         action reference -> none  6 members, 1 VARIANT, 4 DIFFERENT  canonical packages/designer/src/panels/FormSettings.tsx:35 commitParams (anchor)  differs (predicted): empty (empty text, object, name or cho; invalid (malformed or unrecognised); null, undefined or non-object; +2
G0018         single answer value -> boolean  5 members, 1 VARIANT, 3 DIFFERENT  canonical packages/core/src/json.ts:148 isEmpty (exported)  differs (predicted): false
G0018.R       single answer value -> boolean  3 members, 1 VARIANT, 1 DIFFERENT  canonical packages/core/src/validation.ts:160 matchesFieldType (anchor)  differs (predicted): null or undefined (type 'object'; assu; empty string (type 'object'; assumes i; true (type 'boolean'); +2
G0020         single answer value -> number  3 members, 1 VARIANT, 1 DIFFERENT  canonical packages/core/src/validation.ts:185 comparableNumber (anchor)  differs (predicted): undefined; text 'abc'; NaN; +1
G0025         prop value of unknown shape -> text  3 members, 1 VARIANT, 1 DIFFERENT  canonical packages/core/src/json.ts:3 jsonToString (listed)  differs (predicted): null with fallback 'n/a'
G0033.R.R     condition operand -> none + name stem "operand"  5 members, 1 VARIANT, 3 DIFFERENT  canonical packages/core/src/tree.ts:238 operand (anchor)  differs (predicted): literal equal to old key; ref with old dataKey, matching scope
G0035         condition tree -> boolean  3 members, 1 VARIANT, 1 DIFFERENT  canonical packages/core/src/condition.ts:82 evaluateCondition (exported)  differs (predicted): null or undefined condition or express; unknown operator or unreadable operand; 'not' of an unreadable condition; +2
G0036         condition tree -> none + name stem "visit"  16 members, 1 VARIANT, 14 DIFFERENT  canonical packages/core/src/tree.ts:29 visit (anchor)  differs (predicted): empty: null or undefined primary input; invalid: the number 5; minimal: leaf node {key:'a',type:'t'};; +5
G0036.R       condition tree -> none + name stem "visit"  14 members, 1 VARIANT, 12 DIFFERENT  canonical packages/core/src/context.ts:13 fromCondition (anchor)  differs (predicted): null or undefined primary input; invalid: truthy non-object (5); empty: {} ([] for the list walker); +2
G0036.R.R.R.R condition tree -> none + name stem "visit"  10 members, 1 VARIANT, 8 DIFFERENT  canonical packages/designer/src/geometry.ts:94 visit (anchor)  differs (predicted): invalid: the string 'x' as primary inp; empty object {} as primary input; empty child or entry list; +3
G0041.R.R.R   component node -> record  8 members, 1 VARIANT, 6 DIFFERENT  canonical apps/playground/src/examples/builders.ts:81 repeat (most importers)  differs (predicted): typical input; empty (no children, props or rules); null primary argument; +2
G0044         component node key -> none  6 members, 1 VARIANT, 4 DIFFERENT  canonical packages/designer/src/panels/Tree.tsx:116 focusRow (anchor)  differs (predicted): empty key; undefined key; unknown or new key; +4
G0055         error / message text -> none  5 members, 1 SAME, 3 DIFFERENT  canonical packages/core/src/tree.ts:578 malformed (anchor)  differs (predicted): no table
```

## Prevention

Ready to run on the owner's yes, one block per decision item. The names are generic: each rule refuses a later function of that name outside its home unless `--allow` lists the path, so drop an `--allow` when the owner merges that copy.

```
# 1  (eslint already refuses a second childNodesOf; neither rule sees a copy under another name such as childrenOf)
node ~/.claude/swf/bin/swf-guard.mjs add --name childNodesOf --path packages/core/src/tree.ts --signature "childNodesOf(node: ComponentNode): ComponentNode[]" --behaviour "a node's children that are objects; [] when children is not an array"
# 4  (--allow only if the themed set stays)
node ~/.claude/swf/bin/swf-guard.mjs add --name section --path apps/playground/src/examples/builders.ts --signature "section(key: string, title: string, children: ComponentNode[], subtitle = ''): ComponentNode" --behaviour "outlined Card titled title and subtitle around a column Stack, gap 20" --allow apps/playground/src/examples/character-layout.ts
node ~/.claude/swf/bin/swf-guard.mjs add --name step --path apps/playground/src/examples/builders.ts --signature "step(key: string, title: string, children: ComponentNode[]): ComponentNode" --behaviour "Step with an h2 heading, gap 24, shown when context step equals title" --allow apps/playground/src/examples/character-layout.ts
node ~/.claude/swf/bin/swf-guard.mjs add --name grid --path apps/playground/src/examples/builders.ts --signature "grid(key: string, children: ComponentNode[], columns = 2, minColumnWidth = 200): ComponentNode" --behaviour "Grid of children, gap 20, 2 columns of at least 200 px by default" --allow apps/playground/src/examples/character-layout.ts
node ~/.claude/swf/bin/swf-guard.mjs add --name repeat --path apps/playground/src/examples/builders.ts --signature "repeat(key: string, label: string, children: ComponentNode[], help: string): ComponentNode" --behaviour "Repeater bound to key, at most 30 rows, gap 20, each row a section of the children" --allow apps/playground/src/examples/character-layout.ts
# 5
node ~/.claude/swf/bin/swf-guard.mjs add --name field --path apps/playground/src/examples/builders.ts --signature "field(type: string, key: string, label: string, rules: ValidationRule[] = [], values: Record<string, JsonValue> = {}): ComponentNode" --behaviour "registered field component with the caller's key, label, rules and props; throws on an unknown or non-field type"
```

No rule for items 2, 3 and 6. Items 2 and 3: each canonical is an inner closure named `commit`, and a rule on that name would refuse every unrelated `commit`; extract the shared function first, then add its rule. Item 6: the wrappers call the canonical already, so a rule would refuse the wrappers themselves.

Draft catalog lines for CLAUDE.md "Shared helpers", valid only once the decision list is settled:

- `childNodesOf(node: ComponentNode): ComponentNode[]` (already listed): after item 1, add "drops array entries; the renderer narrows it to keyed nodes rather than copying it".
- `node`, `field`, `section`, `step`, `grid`, `repeat` (`apps/playground/src/examples/builders.ts`): the example builders; a themed example passes its spacing to these instead of copying them.

Copies of a listed helper under another name: only `childrenOf` (item 1). `str` calls `jsonToString` (both listed; G0025), and the two `copy` closures in G0100 call `copyText`, so those are wrappers, not copies.

The cause: none found. Neither CLAUDE.md nor CONTRIBUTING.md tells contributors to keep helpers local; CLAUDE.md says the opposite: "Search for an existing helper by what it does before writing one."
