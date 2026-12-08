# Find-reinvention appendix: packages/designer

Run at commit 56c96fc. Canary rows are left out of every list below. Table cells are the judge's predictions (`table` lines in `judgments.jsonl`), not run output; run output is in `judgments.jsonl` as `run` lines and summarised in the report.

## Judged groups

Every line of `judged.jsonl` in file order, canary rows left out: 116 lines. A job marked "counted" is one of the 20 counted jobs. Lines whose only real member is the anchor once canaries are removed are listed with no verdicts. Table cells longer than 240 characters are cut, marked with an ellipsis.

### G0001 (group), counted: job:D0001>none+stem:commit

Anchor `packages/designer/src/panels/Properties.tsx:199:commit`. 1 SAME, 11 VARIANT, 3 DIFFERENT.

- VARIANT `packages/designer/src/FixedCanvas.tsx:46:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/ActionFields.tsx:387:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/Actions.tsx:65:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/Binding.tsx:191:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/ConditionEditor.tsx:286:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/ConditionEditor.tsx:364:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/FriendlyStyle.tsx:275:commit` (run: BLOCKED)
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:34:write` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/FriendlyStyle.tsx:368:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/ImageSource.tsx:47:commit` (run: BLOCKED)
- SAME `packages/designer/src/panels/Properties.tsx:124:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/Rules.tsx:354:commit` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/StyleTab.tsx:177:commit` (run: BLOCKED)
- DIFFERENT `packages/designer/src/store.ts:59:commit` (run: BLOCKED)
- DIFFERENT `packages/designer/src/store.ts:779:setNodeCss` (run: BLOCKED)

Predicted table (sonnet):

- unchanged input: `Properties.tsx:199:commit` no onRename; `ConditionEditor.tsx:286:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing; `FixedCanvas.tsx:46:commit` if in range, onChange with same size; `Rules.tsx:354:commit` if finite, onCommit(number) again; `Binding.tsx:191:commit` setDraft(value); no rename; `store.ts:59:commit` same document object: returns history; `ImageSource.tsx:47:commit` safe or blank: clears error only; unsafe: sets error; `Actions.tsx:65:commit` clears error only; `FriendlyStyle.tsx:34:write` empty record: reprints; onChange if empty or safe; `StyleTab.tsx:177:commit` clears refusal only; `ConditionEditor.tsx:364:commit` nothing; `ActionFields.tsx:387:commit` nothing; if badInput, error; `FriendlyStyle.tsx:275:commit` nothing; `store.ts:779:setNodeCss` apply still runs with same CSS; `Properties.tsx:124:commit` no onCommit
- empty string (changed): `Properties.tsx:199:commit` onRename(''); refused: error and restore; `ConditionEditor.tsx:286:commit` onCommit(coerce('')); `FriendlyStyle.tsx:368:commit` onChange('') if valid; `FixedCanvas.tsx:46:commit` NaN: reverts input; no onChange; `Rules.tsx:354:commit` resets draft; no commit; `Binding.tsx:191:commit` reverts; no rename; `store.ts:59:commit` n/a (takes a document); `ImageSource.tsx:47:commit` clears error; onChange('') if edited; `Actions.tsx:65:commit` error 'Parameters must be valid JSON.'; `FriendlyStyle.tsx:34:write` empty value removes property; onChange if empty or safe; `StyleTab.tsx:177:commit` onCommit(''); false: refusal; `ConditionEditor.tsx:364:commit` onCommit([]); `ActionFields.tsx:387:commit` text: onChange(''); number: null (error if integer); JSON: parse error; `FriendlyStyle.tsx:275:commit` onChange('') unless invalid; `store.ts:779:setNodeCss` removes device CSS; `Properties.tsx:124:commit` onCommit(''); refused: error and restore
- whitespace only '   ': `Properties.tsx:199:commit` setDraft(''); onRename('') if value is not ''; `ConditionEditor.tsx:286:commit` onCommit(coerce('   ')); `FriendlyStyle.tsx:368:commit` onChange('   ') if valid; `FixedCanvas.tsx:46:commit` NaN: reverts; `Rules.tsx:354:commit` resets draft; `Binding.tsx:191:commit` reverts; `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` clears error; onChange('') if edited; `Actions.tsx:65:commit` invalid JSON error; `FriendlyStyle.tsx:34:write` adds '   ' value; onChange only if safe; `StyleTab.tsx:177:commit` onCommit('   '); `ConditionEditor.tsx:364:commit` onCommit([]); `ActionFields.tsx:387:commit` text: onChange('   '); number: 0 subject to limits; JSON: parse error; `FriendlyStyle.tsx:275:commit` unless invalid: onChange('   ' + unit); `store.ts:779:setNodeCss` removes device CSS; `Properties.tsx:124:commit` setDraft(''); onCommit('') if value is not ''
- padded ' abc ': `Properties.tsx:199:commit` onRename('abc') if different; `ConditionEditor.tsx:286:commit` onCommit(coerce(' abc ')); `FriendlyStyle.tsx:368:commit` onChange(' abc ') if valid; `FixedCanvas.tsx:46:commit` reverts; `Rules.tsx:354:commit` resets draft; `Binding.tsx:191:commit` onRename('abc', carried) if different; `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` safe: onChange('abc') if edited; else error; `Actions.tsx:65:commit` invalid JSON error; `FriendlyStyle.tsx:34:write` adds untrimmed value if safe; `StyleTab.tsx:177:commit` onCommit(' abc '); `ConditionEditor.tsx:364:commit` onCommit([coerce('abc')]); `ActionFields.tsx:387:commit` text: onChange(' abc '); number or JSON: error; `FriendlyStyle.tsx:275:commit` nothing; `store.ts:779:setNodeCss` stores ' abc ' untrimmed; `Properties.tsx:124:commit` onCommit('abc') if different
- invalid or refused input: `Properties.tsx:199:commit` shows reason; restores value; `ConditionEditor.tsx:286:commit` commits coerce result (string fallback); `FriendlyStyle.tsx:368:commit` nothing; `FixedCanvas.tsx:46:commit` reverts input; `Rules.tsx:354:commit` resets draft; `Binding.tsx:191:commit` any new non-blank key accepted; `store.ts:59:commit` no validation; pushes or replaces; `ImageSource.tsx:47:commit` error; draft kept; no onChange; `Actions.tsx:65:commit` error; no onChange; `FriendlyStyle.tsx:34:write` no onChange; `StyleTab.tsx:177:commit` refusal message; draft kept; `ConditionEditor.tsx:364:commit` commits coerce results (strings); `ActionFields.tsx:387:commit` error; no onChange; `FriendlyStyle.tsx:275:commit` nothing; `store.ts:779:setNodeCss` stored unvalidated; `Properties.tsx:124:commit` shows reason; restores value
- '-5': `Properties.tsx:199:commit` onRename('-5'); `ConditionEditor.tsx:286:commit` onCommit(coerce('-5')); `FriendlyStyle.tsx:368:commit` onChange('-5') if valid; `FixedCanvas.tsx:46:commit` below 100: reverts; `Rules.tsx:354:commit` onCommit(-5); `Binding.tsx:191:commit` onRename('-5', carried); `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` depends on safeImageSource; `Actions.tsx:65:commit` error 'Parameters must be a JSON object.'; `FriendlyStyle.tsx:34:write` adds '-5' if safe; `StyleTab.tsx:177:commit` onCommit('-5'); `ConditionEditor.tsx:364:commit` onCommit([coerce('-5')]); `ActionFields.tsx:387:commit` number: -5 subject to min/max; text: '-5'; JSON: shape error; `FriendlyStyle.tsx:275:commit` onChange('-5' + unit) only if negative allowed; `store.ts:779:setNodeCss` stores '-5'; `Properties.tsx:124:commit` onCommit('-5')
- '99.6' (pixel boundary and rounding): `Properties.tsx:199:commit` onRename('99.6'); `ConditionEditor.tsx:286:commit` onCommit(coerce('99.6')); `FriendlyStyle.tsx:368:commit` onChange('99.6') if valid; `FixedCanvas.tsx:46:commit` below 100 before rounding: reverts; `Rules.tsx:354:commit` onCommit(99.6); `Binding.tsx:191:commit` onRename('99.6', carried); `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` depends on safeImageSource; `Actions.tsx:65:commit` error 'Parameters must be a JSON object.'; `FriendlyStyle.tsx:34:write` adds '99.6' if safe; `StyleTab.tsx:177:commit` onCommit('99.6'); `ConditionEditor.tsx:364:commit` onCommit([coerce('99.6')]); `ActionFields.tsx:387:commit` number: 99.6 (error if integer or out of range); text: '99.6'; JSON: shape error; `FriendlyStyle.tsx:275:commit` onChange('99.6' + unit); `store.ts:779:setNodeCss` stores '99.6'; `Properties.tsx:124:commit` onCommit('99.6')

### G0001.R (residual): job:D0001>none+stem:commit

Anchor `packages/designer/src/panels/FriendlyStyle.tsx:34:write`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:59:commit`
- DIFFERENT `packages/designer/src/store.ts:779:setNodeCss`

Predicted table (sonnet):

- empty input: `FriendlyStyle.tsx:34:write` {}: reprints existing declarations; calls onChange if empty or safe; `store.ts:779:setNodeCss` blank text: device entry removed, css dropped if none remain; `store.ts:59:commit` undefined label: new undo entry if next differs
- null input: `FriendlyStyle.tsx:34:write` TypeError; `store.ts:779:setNodeCss` TypeError for null text when the node is updated; `store.ts:59:commit` TypeError for null history
- invalid CSS: `FriendlyStyle.tsx:34:write` onChange not called; `store.ts:779:setNodeCss` stored as typed; `store.ts:59:commit` n/a (no CSS check)
- no-op / unknown target: `FriendlyStyle.tsx:34:write` empty value for an absent property: existing declarations reprinted; `store.ts:779:setNodeCss` unknown key: nothing changes; `store.ts:59:commit` next === present: same history
- repeat / history boundary: `FriendlyStyle.tsx:34:write` existing priority keeps !important; `store.ts:779:setNodeCss` typing coalesces per key and device; `store.ts:59:commit` same label replaces present; past capped at MAX_HISTORY

### G0001.R.R (residual): job:D0001>none+stem:commit

Anchor `packages/designer/src/store.ts:59:commit`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:779:setNodeCss`

Predicted table (sonnet):

- unchanged input: `store.ts:59:commit` same history object; `store.ts:779:setNodeCss` void; node kept
- empty (undefined label or blank text): `store.ts:59:commit` new document pushes an undo entry; no label; `store.ts:779:setNodeCss` void; device CSS removed, and css if none remain
- null primary input: `store.ts:59:commit` null history: TypeError; `store.ts:779:setNodeCss` null text: TypeError when the update runs
- repeated label or continued typing: `store.ts:59:commit` present replaced, past kept, future cleared; `store.ts:779:setNodeCss` void; text stored untrimmed under label 'css:<key>:<device>:text'
- history over 100: `store.ts:59:commit` past trimmed to the last MAX_HISTORY; `store.ts:779:setNodeCss` void; no cap of its own

### G0002 (group): job:D0002>none

Anchor `packages/designer/src/panels/FormSettings.tsx:35:commitParams`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:104:copy`

Predicted table (sonnet):

- empty text: `FormSettings.tsx:35:commitParams` error 'Parameters must be valid JSON.'; `DocumentDialog.tsx:104:copy` copyText(''); note follows outcome
- unparseable text: `FormSettings.tsx:35:commitParams` error 'Parameters must be valid JSON.'; `DocumentDialog.tsx:104:copy` copied as given
- null, array or primitive JSON: `FormSettings.tsx:35:commitParams` error 'Parameters must be a JSON object.'; `DocumentDialog.tsx:104:copy` copied as given
- object JSON: `FormSettings.tsx:35:commitParams` onChange with params; clears error; `DocumentDialog.tsx:104:copy` copied; success note if outcome is 'copied'
- clipboard unavailable or refused: `FormSettings.tsx:35:commitParams` not used; `DocumentDialog.tsx:104:copy` note: no clipboard, or access refused

### G0003 (group): job:D0003>none

Anchor `packages/designer/src/announce.ts:19:announce`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:116:download`
- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:69:refuse`

Predicted table (sonnet):

- empty: `announce.ts:19:announce` sets ''; `DocumentDialog.tsx:69:refuse` []: clears errors; counter +1; `DocumentDialog.tsx:116:download` downloads empty file
- null or undefined: `announce.ts:19:announce` set as is unless equal to shown text, then suffixed; `DocumentDialog.tsx:69:refuse` stored as errors; counter +1; `DocumentDialog.tsx:116:download` null: file contains 'null'; undefined: file contains 'undefined'
- ordinary value: `announce.ts:19:announce` sets message; `DocumentDialog.tsx:69:refuse` sets errors; counter +1; `DocumentDialog.tsx:116:download` downloads application/json file
- repeated value: `announce.ts:19:announce` appends zero-width space if equal to shown text; `DocumentDialog.tsx:69:refuse` sets again; counter +1; `DocumentDialog.tsx:116:download` downloads again

### G0003.R (residual): job:D0003>none

Anchor `packages/designer/src/panels/DocumentDialog.tsx:116:download`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:69:refuse`

Predicted table (sonnet):

- empty input: `DocumentDialog.tsx:116:download` downloads an empty file; `DocumentDialog.tsx:69:refuse` errors set to [], counter +1
- null input: `DocumentDialog.tsx:116:download` downloads a file containing 'null'; `DocumentDialog.tsx:69:refuse` errors set to null, counter +1
- arbitrary text: `DocumentDialog.tsx:116:download` downloaded as given, type application/json; `DocumentDialog.tsx:69:refuse` ['x'] stored as errors, counter +1

### G0004 (group): job:D0003>text

Anchor `packages/designer/src/clipboard.ts:8:copyText`. 0 SAME, 0 VARIANT, 0 DIFFERENT.


### G0006 (group): job:D0004>text

Anchor `packages/designer/src/FixedCanvas.tsx:34:deviceAtWidth`. 0 SAME, 0 VARIANT, 0 DIFFERENT.


### G0007 (group): job:D0006>boolean

Anchor `packages/designer/src/store.ts:466:addPreset`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:663:moveComponent`

Predicted table (sonnet):

- unknown preset id / unknown component key: `store.ts:466:addPreset` false if buildPreset yields nothing; `store.ts:663:moveComponent` false if moveNode returns the same root
- tree unchanged by the operation: `store.ts:466:addPreset` false; `store.ts:663:moveComponent` false
- optional argument omitted: `store.ts:466:addPreset` parent chosen by containerFor(root, undefined); `store.ts:663:moveComponent` undefined index passed to moveNode
- successful change: `store.ts:466:addPreset` commits inserted node, selects it, true; `store.ts:663:moveComponent` commits moved tree, true; selection not set
- moved node carries a choice: `store.ts:466:addPreset` not applicable; `store.ts:663:moveComponent` applies withChoiceType to old and new parents, then commits; true

### G0008 (group), counted: job:D0006>collection

Anchor `packages/designer/src/dnd.ts:52:closure`. 2 SAME, 0 VARIANT, 1 DIFFERENT.

- SAME `packages/designer/src/dnd.ts:415:treeForbidden` (run: CONFIRMED)
- SAME `packages/designer/src/dnd.ts:48:forbiddenKeys` (run: CONFIRMED)
- DIFFERENT `packages/designer/src/geometry.ts:53:nodeElements` (run: BLOCKED)

Predicted table (sonnet):

- undefined or empty key: `dnd.ts:52:closure` empty Set; `dnd.ts:48:forbiddenKeys` empty Set; `geometry.ts:53:nodeElements` '': elements with empty data-fs-key, normally []; undefined: elements keyed 'undefined'; `dnd.ts:415:treeForbidden` empty Set
- empty node list or surface: `dnd.ts:52:closure` Set{key}; `dnd.ts:48:forbiddenKeys` Set{key}; `geometry.ts:53:nodeElements` []; `dnd.ts:415:treeForbidden` Set{key}
- unknown key: `dnd.ts:52:closure` Set of key plus descendants naming it; `dnd.ts:48:forbiddenKeys` Set of key plus descendants naming it; `geometry.ts:53:nodeElements` []; `dnd.ts:415:treeForbidden` Set of key plus descendants naming it
- key with descendants: `dnd.ts:52:closure` Set of key and all descendants; `dnd.ts:48:forbiddenKeys` Set of key and all descendants; `geometry.ts:53:nodeElements` array of that key's elements only; `dnd.ts:415:treeForbidden` Set of key and all descendants
- parent cycle: `dnd.ts:52:closure` terminates; reachable cycle members; `dnd.ts:48:forbiddenKeys` terminates; reachable cycle members; `geometry.ts:53:nodeElements` not applicable; `dnd.ts:415:treeForbidden` terminates; reachable cycle members

### G0009 (group), counted: job:D0006>none

Anchor `packages/designer/src/panels/Tree.tsx:116:focusRow`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:124:selectFromCanvas`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:199:commit`
- VARIANT `packages/designer/src/panels/Tree.tsx:127:focusRowSoon`
- DIFFERENT `packages/designer/src/store.ts:682:removeComponent`

Predicted table (sonnet):

- undefined: `Tree.tsx:116:focusRow` onSelect(undefined); looks for row 'undefined'; `Designer.tsx:124:selectFromCanvas` select(undefined); 'Selection cleared.'; `Properties.tsx:199:commit` undefined draft: TypeError; `store.ts:682:removeComponent` normally no document change; clears selection if already undefined; `Tree.tsx:127:focusRowSoon` next frame: focusRow(undefined)
- empty string: `Tree.tsx:116:focusRow` onSelect(''); normally no focus; `Designer.tsx:124:selectFromCanvas` select(''); 'Selection cleared.'; `Properties.tsx:199:commit` onRename('') if value is not ''; `store.ts:682:removeComponent` no match: document unchanged; `Tree.tsx:127:focusRowSoon` cancels pending frame; focusRow('') next frame
- unknown key: `Tree.tsx:116:focusRow` onSelect(key); no focus; `Designer.tsx:124:selectFromCanvas` select(key); 'key selected.'; `Properties.tsx:199:commit` onRename(key); result decides; `store.ts:682:removeComponent` document unchanged; clears selection if equal; `Tree.tsx:127:focusRowSoon` next frame: onSelect(key); no focus
- known key: `Tree.tsx:116:focusRow` selects and focuses row now; `Designer.tsx:124:selectFromCanvas` selects and announces; `Properties.tsx:199:commit` no-op if equals value; else onRename; `store.ts:682:removeComponent` removes node; clears its selection; `Tree.tsx:127:focusRowSoon` selects and focuses row next frame
- two calls within one frame: `Tree.tsx:116:focusRow` both run; `Designer.tsx:124:selectFromCanvas` both run; `Properties.tsx:199:commit` both run; `store.ts:682:removeComponent` both run; `Tree.tsx:127:focusRowSoon` only the last runs

### G0009.R (residual): job:D0006>none

Anchor `packages/designer/src/store.ts:682:removeComponent`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:124:selectFromCanvas`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:199:commit`

Predicted table (sonnet):

- empty key / draft: `store.ts:682:removeComponent` document unchanged if nothing matches; selection cleared if it equals ''; `Designer.tsx:124:selectFromCanvas` select(''), announces 'Selection cleared.'; `Properties.tsx:199:commit` onRename('') if value is not ''
- undefined input: `store.ts:682:removeComponent` document unchanged if removeNode finds no match; undefined selection stays; `Designer.tsx:124:selectFromCanvas` select(undefined), announces 'Selection cleared.'; `Properties.tsx:199:commit` takes no argument; undefined draft would throw TypeError
- unknown key / refused rename: `store.ts:682:removeComponent` document unchanged; selection cleared if equal; `Designer.tsx:124:selectFromCanvas` select(key), announces key+' selected.'; `Properties.tsx:199:commit` error shown, draft restored
- existing key / accepted rename: `store.ts:682:removeComponent` node removed, selection cleared if it was that key; `Designer.tsx:124:selectFromCanvas` selected and announced; `Properties.tsx:199:commit` committed value set, error cleared
- surrounding whitespace: `store.ts:682:removeComponent` not trimmed; `Designer.tsx:124:selectFromCanvas` not trimmed; `Properties.tsx:199:commit` trimmed; nothing further if equal to value

### G0009.R.R (residual): job:D0006>none

Anchor `packages/designer/src/panels/Properties.tsx:199:commit`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:124:selectFromCanvas`

Predicted table (sonnet):

- unchanged input: `Properties.tsx:199:commit` no onRename; `ConditionEditor.tsx:286:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing; `FixedCanvas.tsx:46:commit` if in range, onChange with same size; `Rules.tsx:354:commit` if finite, onCommit(number) again; `Binding.tsx:191:commit` setDraft(value); no rename; `store.ts:59:commit` same document object: returns history; `ImageSource.tsx:47:commit` safe or blank: clears error only; unsafe: sets error; `Actions.tsx:65:commit` clears error only; `FriendlyStyle.tsx:34:write` empty record: reprints; onChange if empty or safe; `StyleTab.tsx:177:commit` clears refusal only; `ConditionEditor.tsx:364:commit` nothing; `ActionFields.tsx:387:commit` nothing; if badInput, error; `FriendlyStyle.tsx:275:commit` nothing; `store.ts:779:setNodeCss` apply still runs with same CSS; `Properties.tsx:124:commit` no onCommit
- empty string (changed): `Properties.tsx:199:commit` onRename(''); refused: error and restore; `ConditionEditor.tsx:286:commit` onCommit(coerce('')); `FriendlyStyle.tsx:368:commit` onChange('') if valid; `FixedCanvas.tsx:46:commit` NaN: reverts input; no onChange; `Rules.tsx:354:commit` resets draft; no commit; `Binding.tsx:191:commit` reverts; no rename; `store.ts:59:commit` n/a (takes a document); `ImageSource.tsx:47:commit` clears error; onChange('') if edited; `Actions.tsx:65:commit` error 'Parameters must be valid JSON.'; `FriendlyStyle.tsx:34:write` empty value removes property; onChange if empty or safe; `StyleTab.tsx:177:commit` onCommit(''); false: refusal; `ConditionEditor.tsx:364:commit` onCommit([]); `ActionFields.tsx:387:commit` text: onChange(''); number: null (error if integer); JSON: parse error; `FriendlyStyle.tsx:275:commit` onChange('') unless invalid; `store.ts:779:setNodeCss` removes device CSS; `Properties.tsx:124:commit` onCommit(''); refused: error and restore
- whitespace only '   ': `Properties.tsx:199:commit` setDraft(''); onRename('') if value is not ''; `ConditionEditor.tsx:286:commit` onCommit(coerce('   ')); `FriendlyStyle.tsx:368:commit` onChange('   ') if valid; `FixedCanvas.tsx:46:commit` NaN: reverts; `Rules.tsx:354:commit` resets draft; `Binding.tsx:191:commit` reverts; `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` clears error; onChange('') if edited; `Actions.tsx:65:commit` invalid JSON error; `FriendlyStyle.tsx:34:write` adds '   ' value; onChange only if safe; `StyleTab.tsx:177:commit` onCommit('   '); `ConditionEditor.tsx:364:commit` onCommit([]); `ActionFields.tsx:387:commit` text: onChange('   '); number: 0 subject to limits; JSON: parse error; `FriendlyStyle.tsx:275:commit` unless invalid: onChange('   ' + unit); `store.ts:779:setNodeCss` removes device CSS; `Properties.tsx:124:commit` setDraft(''); onCommit('') if value is not ''
- padded ' abc ': `Properties.tsx:199:commit` onRename('abc') if different; `ConditionEditor.tsx:286:commit` onCommit(coerce(' abc ')); `FriendlyStyle.tsx:368:commit` onChange(' abc ') if valid; `FixedCanvas.tsx:46:commit` reverts; `Rules.tsx:354:commit` resets draft; `Binding.tsx:191:commit` onRename('abc', carried) if different; `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` safe: onChange('abc') if edited; else error; `Actions.tsx:65:commit` invalid JSON error; `FriendlyStyle.tsx:34:write` adds untrimmed value if safe; `StyleTab.tsx:177:commit` onCommit(' abc '); `ConditionEditor.tsx:364:commit` onCommit([coerce('abc')]); `ActionFields.tsx:387:commit` text: onChange(' abc '); number or JSON: error; `FriendlyStyle.tsx:275:commit` nothing; `store.ts:779:setNodeCss` stores ' abc ' untrimmed; `Properties.tsx:124:commit` onCommit('abc') if different
- invalid or refused input: `Properties.tsx:199:commit` shows reason; restores value; `ConditionEditor.tsx:286:commit` commits coerce result (string fallback); `FriendlyStyle.tsx:368:commit` nothing; `FixedCanvas.tsx:46:commit` reverts input; `Rules.tsx:354:commit` resets draft; `Binding.tsx:191:commit` any new non-blank key accepted; `store.ts:59:commit` no validation; pushes or replaces; `ImageSource.tsx:47:commit` error; draft kept; no onChange; `Actions.tsx:65:commit` error; no onChange; `FriendlyStyle.tsx:34:write` no onChange; `StyleTab.tsx:177:commit` refusal message; draft kept; `ConditionEditor.tsx:364:commit` commits coerce results (strings); `ActionFields.tsx:387:commit` error; no onChange; `FriendlyStyle.tsx:275:commit` nothing; `store.ts:779:setNodeCss` stored unvalidated; `Properties.tsx:124:commit` shows reason; restores value
- '-5': `Properties.tsx:199:commit` onRename('-5'); `ConditionEditor.tsx:286:commit` onCommit(coerce('-5')); `FriendlyStyle.tsx:368:commit` onChange('-5') if valid; `FixedCanvas.tsx:46:commit` below 100: reverts; `Rules.tsx:354:commit` onCommit(-5); `Binding.tsx:191:commit` onRename('-5', carried); `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` depends on safeImageSource; `Actions.tsx:65:commit` error 'Parameters must be a JSON object.'; `FriendlyStyle.tsx:34:write` adds '-5' if safe; `StyleTab.tsx:177:commit` onCommit('-5'); `ConditionEditor.tsx:364:commit` onCommit([coerce('-5')]); `ActionFields.tsx:387:commit` number: -5 subject to min/max; text: '-5'; JSON: shape error; `FriendlyStyle.tsx:275:commit` onChange('-5' + unit) only if negative allowed; `store.ts:779:setNodeCss` stores '-5'; `Properties.tsx:124:commit` onCommit('-5')
- '99.6' (pixel boundary and rounding): `Properties.tsx:199:commit` onRename('99.6'); `ConditionEditor.tsx:286:commit` onCommit(coerce('99.6')); `FriendlyStyle.tsx:368:commit` onChange('99.6') if valid; `FixedCanvas.tsx:46:commit` below 100 before rounding: reverts; `Rules.tsx:354:commit` onCommit(99.6); `Binding.tsx:191:commit` onRename('99.6', carried); `store.ts:59:commit` n/a; `ImageSource.tsx:47:commit` depends on safeImageSource; `Actions.tsx:65:commit` error 'Parameters must be a JSON object.'; `FriendlyStyle.tsx:34:write` adds '99.6' if safe; `StyleTab.tsx:177:commit` onCommit('99.6'); `ConditionEditor.tsx:364:commit` onCommit([coerce('99.6')]); `ActionFields.tsx:387:commit` number: 99.6 (error if integer or out of range); text: '99.6'; JSON: shape error; `FriendlyStyle.tsx:275:commit` onChange('99.6' + unit); `store.ts:779:setNodeCss` stores '99.6'; `Properties.tsx:124:commit` onCommit('99.6')

### G0010 (group): job:D0006>record

Anchor `packages/designer/src/panels/SelectionLayer.tsx:19:measure`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:42:nodeElement`
- DIFFERENT `packages/designer/src/keyboard.ts:39:moveTarget`
- DIFFERENT `packages/designer/src/presets.ts:94:buildPreset`
- DIFFERENT `packages/designer/src/store.ts:597:renameKey`

Predicted table (sonnet):

- empty key or id (renameKey: key '' and nextKey ''): `SelectionLayer.tsx:19:measure` undefined; `store.ts:597:renameKey` {ok:true}, no change; `geometry.ts:42:nodeElement` null if no match; `presets.ts:94:buildPreset` undefined; `keyboard.ts:39:moveTarget` undefined if no row matches
- undefined key or id (renameKey: nextKey undefined): `SelectionLayer.tsx:19:measure` undefined; `store.ts:597:renameKey` TypeError; `geometry.ts:42:nodeElement` null unless an element has key 'undefined'; `presets.ts:94:buildPreset` undefined; `keyboard.ts:39:moveTarget` undefined if no row matches
- unknown key or id (renameKey: valid, free nextKey): `SelectionLayer.tsx:19:measure` undefined; `store.ts:597:renameKey` {ok:false, reason:'There is no component keyed <key> any more.'}; `geometry.ts:42:nodeElement` null; `presets.ts:94:buildPreset` undefined; `keyboard.ts:39:moveTarget` undefined
- known key or id: `SelectionLayer.tsx:19:measure` Rect; `store.ts:597:renameKey` {ok:true}; renamed if nextKey is valid and free; `geometry.ts:42:nodeElement` HTMLElement; `presets.ts:94:buildPreset` ComponentNode, or undefined if a component fails to instantiate; `keyboard.ts:39:moveTarget` {parentKey,index}, or undefined if the move is not allowed
- known key, unknown row: `SelectionLayer.tsx:19:measure` Rect of first copy; `store.ts:597:renameKey` n/a (no row parameter); `geometry.ts:42:nodeElement` first copy of the element; `presets.ts:94:buildPreset` n/a (no row parameter); `keyboard.ts:39:moveTarget` n/a (no row parameter)

### G0010.R (residual): job:D0006>record

Anchor `packages/designer/src/keyboard.ts:39:moveTarget`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:42:nodeElement`
- DIFFERENT `packages/designer/src/presets.ts:94:buildPreset`
- DIFFERENT `packages/designer/src/store.ts:597:renameKey`

Predicted table (sonnet):

- empty key / id / new key: `keyboard.ts:39:moveTarget` undefined (no row matches); `geometry.ts:42:nodeElement` null (no match); `presets.ts:94:buildPreset` undefined; `store.ts:597:renameKey` {ok:false,reason} from keyProblem, if old key is non-empty
- unknown key / id: `keyboard.ts:39:moveTarget` undefined; `geometry.ts:42:nodeElement` null; `presets.ts:94:buildPreset` undefined; `store.ts:597:renameKey` {ok:false,reason:'There is no component keyed …'} when new key is valid and free
- root key: `keyboard.ts:39:moveTarget` undefined (no parentKey); `geometry.ts:42:nodeElement` root element if drawn, else null; `presets.ts:94:buildPreset` undefined unless it is a preset id; `store.ts:597:renameKey` {ok:true} after renaming root to a valid free key
- valid existing key / id: `keyboard.ts:39:moveTarget` {parentKey,index} or undefined if the move is impossible; `geometry.ts:42:nodeElement` first matching element; `presets.ts:94:buildPreset` ComponentNode tree, or undefined if instantiation fails; `store.ts:597:renameKey` {ok:true}, document renamed
- new key trims to old key: `keyboard.ts:39:moveTarget` n/a (no new key); `geometry.ts:42:nodeElement` n/a (no new key); `presets.ts:94:buildPreset` n/a (no new key); `store.ts:597:renameKey` {ok:true}, no change
- unknown row / direction: `keyboard.ts:39:moveTarget` unknown direction treated as left; `geometry.ts:42:nodeElement` unknown row falls back to any copy of the key; `presets.ts:94:buildPreset` n/a; `store.ts:597:renameKey` n/a
- null main argument: `keyboard.ts:39:moveTarget` depends on at(); likely TypeError for null rows; `geometry.ts:42:nodeElement` TypeError for null surface; `presets.ts:94:buildPreset` undefined for null id; `store.ts:597:renameKey` TypeError for null nextKey

### G0010.R.R (residual): job:D0006>record

Anchor `packages/designer/src/geometry.ts:42:nodeElement`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/presets.ts:94:buildPreset`
- DIFFERENT `packages/designer/src/store.ts:597:renameKey`

Predicted table (sonnet):

- empty key, new key or preset id: `geometry.ts:42:nodeElement` null when nothing matches; `store.ts:597:renameKey` {ok:true} if old key is also ''; otherwise keyProblem('') decides; `presets.ts:94:buildPreset` undefined
- whitespace-only: `geometry.ts:42:nodeElement` null when nothing matches; `store.ts:597:renameKey` trimmed to '', then as empty; `presets.ts:94:buildPreset` undefined
- unknown identifier: `geometry.ts:42:nodeElement` null; `store.ts:597:renameKey` unknown old key with a valid free new key: {ok:false, reason:'There is no component keyed <key> any more.'}; `presets.ts:94:buildPreset` undefined
- valid identifier: `geometry.ts:42:nodeElement` first matching HTMLElement; `store.ts:597:renameKey` {ok:true}; component renamed; `presets.ts:94:buildPreset` new ComponentNode, or undefined if instantiation fails
- null identifier: `geometry.ts:42:nodeElement` element keyed 'null' if any, else null; `store.ts:597:renameKey` TypeError for a null new key; `presets.ts:94:buildPreset` undefined
- collision or fallback case: `geometry.ts:42:nodeElement` unknown row: any copy of the key; `store.ts:597:renameKey` taken new key: {ok:false, reason:'<key> is already used by another component.'}; `presets.ts:94:buildPreset` existing keys and dataKeys are reserved before instantiating

### G0010.R.R.R (residual): job:D0006>record

Anchor `packages/designer/src/presets.ts:94:buildPreset`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:597:renameKey`

Predicted table (sonnet):

- empty string (id / nextKey, non-empty old key): `presets.ts:94:buildPreset` undefined, assuming no preset has id ''; `store.ts:597:renameKey` {ok:false, reason:keyProblem('')}, assuming keyProblem rejects ''
- undefined (id / nextKey): `presets.ts:94:buildPreset` undefined; `store.ts:597:renameKey` throws TypeError
- unknown (preset id / old key, with a valid unused nextKey): `presets.ts:94:buildPreset` undefined; `store.ts:597:renameKey` {ok:false, reason:'There is no component keyed <key> any more.'}
- failure (component cannot instantiate / nextKey already used): `presets.ts:94:buildPreset` undefined; `store.ts:597:renameKey` {ok:false, reason:'<nextKey> is already used by another component.'}
- surrounding whitespace (known id / old key): `presets.ts:94:buildPreset` undefined (no trim); `store.ts:597:renameKey` {ok:true}, no change
- valid input: `presets.ts:94:buildPreset` new ComponentNode subtree; `store.ts:597:renameKey` {ok:true}; document and selection updated

### G0011 (group), counted: job:D0006>text

Anchor `packages/designer/src/panels/Tabs.tsx:31:tabId`. 0 SAME, 2 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/keyboard.ts:18:focusTarget` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/EvaluatorNote.tsx:3:evaluatorNoteId` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/Tabs.tsx:32:panelId` (run: BLOCKED)
- DIFFERENT `packages/designer/src/store.ts:194:containerFor` (run: BLOCKED)
- DIFFERENT `packages/designer/src/store.ts:697:duplicateComponent` (run: BLOCKED)

Predicted table (sonnet):

- empty string: `Tabs.tsx:31:tabId` base+'-tab-'; `store.ts:697:duplicateComponent` undefined if no such key; `EvaluatorNote.tsx:3:evaluatorNoteId` '-evaluator-note'; `keyboard.ts:18:focusTarget` undefined if no such key; `Tabs.tsx:32:panelId` base+'-panel-'; `store.ts:194:containerFor` root.key if no such key
- undefined: `Tabs.tsx:31:tabId` base+'-tab-undefined'; `store.ts:697:duplicateComponent` undefined; `EvaluatorNote.tsx:3:evaluatorNoteId` 'undefined-evaluator-note'; `keyboard.ts:18:focusTarget` undefined if no row matches; `Tabs.tsx:32:panelId` base+'-panel-undefined'; `store.ts:194:containerFor` root.key
- unknown key 'zz': `Tabs.tsx:31:tabId` base+'-tab-zz'; `store.ts:697:duplicateComponent` undefined; `EvaluatorNote.tsx:3:evaluatorNoteId` 'zz-evaluator-note'; `keyboard.ts:18:focusTarget` undefined; `Tabs.tsx:32:panelId` base+'-panel-zz'; `store.ts:194:containerFor` root.key
- known non-root key 'a': `Tabs.tsx:31:tabId` base+'-tab-a'; `store.ts:697:duplicateComponent` copy's key, or undefined if copy or insert fails; `EvaluatorNote.tsx:3:evaluatorNoteId` 'a-evaluator-note'; `keyboard.ts:18:focusTarget` neighbour, child or parent key by direction, or undefined; `Tabs.tsx:32:panelId` base+'-panel-a'; `store.ts:194:containerFor` 'a' if it has children, else nearest such ancestor
- root key 'r': `Tabs.tsx:31:tabId` base+'-tab-r'; `store.ts:697:duplicateComponent` undefined; `EvaluatorNote.tsx:3:evaluatorNoteId` 'r-evaluator-note'; `keyboard.ts:18:focusTarget` by direction; left gives its parentKey (undefined for root); `Tabs.tsx:32:panelId` base+'-panel-r'; `store.ts:194:containerFor` 'r'

### G0011.R (residual): job:D0006>text

Anchor `packages/designer/src/keyboard.ts:18:focusTarget`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:194:containerFor`
- DIFFERENT `packages/designer/src/store.ts:697:duplicateComponent`

Predicted table (sonnet):

- undefined key: `keyboard.ts:18:focusTarget` undefined, assuming at() finds no match; `store.ts:194:containerFor` root.key; `store.ts:697:duplicateComponent` undefined, assuming findParent finds no match
- empty or unknown key: `keyboard.ts:18:focusTarget` undefined; `store.ts:194:containerFor` root.key; `store.ts:697:duplicateComponent` undefined
- root key: `keyboard.ts:18:focusTarget` depends on direction: next row, first child, or undefined; `store.ts:194:containerFor` root.key; `store.ts:697:duplicateComponent` undefined
- leaf child key: `keyboard.ts:18:focusTarget` neighbour key, parentKey for left, undefined for right; `store.ts:194:containerFor` nearest ancestor with a children array; `store.ts:697:duplicateComponent` copy's key, document changed; undefined if copy or insert fails
- container key: `keyboard.ts:18:focusTarget` depends on direction; right gives first child key; `store.ts:194:containerFor` that key; `store.ts:697:duplicateComponent` copy's key if it has a parent

### G0011.R.R (residual): job:D0006>text

Anchor `packages/designer/src/store.ts:194:containerFor`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:697:duplicateComponent`

Predicted table (sonnet):

- undefined key: `store.ts:194:containerFor` root.key; `store.ts:697:duplicateComponent` undefined
- unknown key: `store.ts:194:containerFor` root.key; `store.ts:697:duplicateComponent` undefined
- root key: `store.ts:194:containerFor` root.key; `store.ts:697:duplicateComponent` undefined
- leaf key: `store.ts:194:containerFor` nearest ancestor with a children array; `store.ts:697:duplicateComponent` copy's key; copy inserted after the original
- non-root container key: `store.ts:194:containerFor` the same key; `store.ts:697:duplicateComponent` copy's key, or undefined if copy or insert is refused

### G0012 (group): job:D0007>record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:113:emptyCondition`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:153:decodeRef`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:406:seedProps`
- DIFFERENT `packages/designer/src/store.ts:324:repointNodeData`
- DIFFERENT `packages/designer/src/store.ts:801:setDataKey`

Predicted table (sonnet):

- empty: `ConditionEditor.tsx:113:emptyCondition` truthy condition on dataKey ''; `Properties.tsx:406:seedProps` both lists empty: undefined; `store.ts:801:setDataKey` removes override; {ok:true}; `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:''}; `store.ts:324:repointNodeData` nothing matching: original node
- null or undefined: `ConditionEditor.tsx:113:emptyCondition` condition holding that value; `Properties.tsx:406:seedProps` undefined dataKeys without row key: TypeError; `store.ts:801:setDataKey` TypeError; `ConditionEditor.tsx:153:decodeRef` TypeError; `store.ts:324:repointNodeData` null node: TypeError
- ordinary key 'a', form scope: `ConditionEditor.tsx:113:emptyCondition` truthy ref 'a', no scope; `Properties.tsx:406:seedProps` {firstDataKey:'a'}; `store.ts:801:setDataKey` sets dataKey 'a' if valid and differs from component key; `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:'a'}; `store.ts:324:repointNodeData` repoints matching form references
- row scope: `ConditionEditor.tsx:113:emptyCondition` truthy ref with scope 'row'; `Properties.tsx:406:seedProps` {firstDataKey,firstDataKeyScope:'row'}; `store.ts:801:setDataKey` no scope input; `ConditionEditor.tsx:153:decodeRef` 'row:a': ref 'a' with scope 'row'; `store.ts:324:repointNodeData` repoints matching row references
- padded ' a ': `ConditionEditor.tsx:113:emptyCondition` keeps ' a '; `Properties.tsx:406:seedProps` keeps ' a '; `store.ts:801:setDataKey` trims to 'a'; `ConditionEditor.tsx:153:decodeRef` keeps ' a '; `store.ts:324:repointNodeData` matches exactly, no trim

### G0012.R (residual): job:D0007>record

Anchor `packages/designer/src/store.ts:324:repointNodeData`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:153:decodeRef`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:406:seedProps`
- DIFFERENT `packages/designer/src/store.ts:801:setDataKey`

Predicted table (sonnet):

- empty (node with empty props and no renderWhen/schema; '' key; empty lists): `store.ts:324:repointNodeData` original node returned; `store.ts:801:setDataKey` removes dataKey override; {ok:true}; `Properties.tsx:406:seedProps` ([], undefined or []) -> undefined; `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:''}
- null primary input: `store.ts:324:repointNodeData` TypeError; `store.ts:801:setDataKey` null dataKey: TypeError; `Properties.tsx:406:seedProps` null dataKeys with no row key: TypeError; `ConditionEditor.tsx:153:decodeRef` TypeError
- invalid (non-object validation entry; bad key grammar; empty-string key; no colon, e.g. 'abc'): `store.ts:324:repointNodeData` entry kept unchanged; `store.ts:801:setDataKey` {ok:false,reason}; no write; `Properties.tsx:406:seedProps` [''] -> {firstDataKey:''}; `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:'abc'}
- boundary (nothing to change; key equals component key; both lists filled; 'rowx'): `store.ts:324:repointNodeData` original node returned; `store.ts:801:setDataKey` removes override; {ok:true}; `Properties.tsx:406:seedProps` first row key with firstDataKeyScope:'row'; `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:'rowx',scope:'row'}
- scope or whitespace (absent rule scope; ' a '; no row list; 'form:a'): `store.ts:324:repointNodeData` absent scope matches only scope 'form'; `store.ts:801:setDataKey` trimmed to 'a' before check and write; `Properties.tsx:406:seedProps` first form key, no scope property; `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:'a'}

### G0012.R.R (residual): job:D0007>record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:153:decodeRef`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Properties.tsx:406:seedProps`
- DIFFERENT `packages/designer/src/store.ts:801:setDataKey`

Predicted table (sonnet):

- empty: `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:''}; `store.ts:801:setDataKey` {ok:true}; override removed; `Properties.tsx:406:seedProps` [] with undefined or [] row keys: undefined
- null or undefined primary input: `ConditionEditor.tsx:153:decodeRef` TypeError; `store.ts:801:setDataKey` TypeError; `Properties.tsx:406:seedProps` TypeError if there is no row key
- whitespace '  ': `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:'  '}; `store.ts:801:setDataKey` {ok:true}; override removed; `Properties.tsx:406:seedProps` as a first form key: {firstDataKey:'  '}
- row-scoped input: `ConditionEditor.tsx:153:decodeRef` 'row:a': {kind:'ref',dataKey:'a',scope:'row'}; `store.ts:801:setDataKey` 'row:a': keyProblem decides (not shown); `Properties.tsx:406:seedProps` row keys ['a']: {firstDataKey:'a',firstDataKeyScope:'row'}
- no-colon boundary 'rowx': `ConditionEditor.tsx:153:decodeRef` {kind:'ref',dataKey:'rowx',scope:'row'}; `store.ts:801:setDataKey` {ok:true} if keyProblem accepts it; `Properties.tsx:406:seedProps` as a first form key: {firstDataKey:'rowx'}

### G0012.R.R.R (residual): job:D0007>record

Anchor `packages/designer/src/store.ts:801:setDataKey`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Properties.tsx:406:seedProps`

Predicted table (sonnet):

- empty (blank dataKey / both lists empty): `store.ts:801:setDataKey` {ok:true}; override removed; `Properties.tsx:406:seedProps` undefined
- undefined (dataKey / rowDataKeys with non-empty form keys): `store.ts:801:setDataKey` throws TypeError; `Properties.tsx:406:seedProps` {firstDataKey:dataKeys[0]}
- invalid grammar: `store.ts:801:setDataKey` {ok:false, reason}; `Properties.tsx:406:seedProps` first key used unvalidated
- boundary (dataKey equals component key / first row key is ''): `store.ts:801:setDataKey` {ok:true}; override removed; `Properties.tsx:406:seedProps` {firstDataKey:'', firstDataKeyScope:'row'}
- whitespace around a valid key: `store.ts:801:setDataKey` {ok:true}; trimmed key stored if the component exists; `Properties.tsx:406:seedProps` key returned untrimmed

### G0013 (group): job:D0008>boolean

Anchor `packages/designer/src/store.ts:249:carriesChoice`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/presets.ts:72:supports`
- DIFFERENT `packages/designer/src/store.ts:447:addComponent`

Predicted table (sonnet):

- undefined: `store.ts:249:carriesChoice` false; `store.ts:447:addComponent` depends on instantiate; no local guard; `presets.ts:72:supports` TypeError
- null: `store.ts:249:carriesChoice` depends on ownProp (manifest: TypeError); `store.ts:447:addComponent` depends on instantiate; `presets.ts:72:supports` TypeError
- unknown or unusable input: `store.ts:249:carriesChoice` no 'value' prop: false; `store.ts:447:addComponent` instantiate fails or root unchanged: false; `presets.ts:72:supports` unknown type: false
- valid input: `store.ts:249:carriesChoice` true if own 'value' prop; `store.ts:447:addComponent` inserts, selects, returns true; `presets.ts:72:supports` true if all checks pass

### G0013.R (residual): job:D0008>boolean

Anchor `packages/designer/src/presets.ts:72:supports`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:447:addComponent`

Predicted table (sonnet):

- empty (empty definitions map; no parent key): `presets.ts:72:supports` false; `store.ts:447:addComponent` inserts via containerFor(root, undefined); true if the root changes
- undefined primary input: `presets.ts:72:supports` TypeError; `store.ts:447:addComponent` depends on instantiate (source not given)
- unknown reference (unknown type; unknown parent key): `presets.ts:72:supports` false; `store.ts:447:addComponent` depends on containerFor (source not given); manifest says root
- rejected operation (children on non-container; instantiate fails or root unchanged): `presets.ts:72:supports` false; `store.ts:447:addComponent` false; nothing committed
- valid input: `presets.ts:72:supports` true; no side effects; `store.ts:447:addComponent` true; commits document and selects new node

### G0014 (group): job:D0008>collection

Anchor `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:89:measureTree`
- DIFFERENT `packages/designer/src/panels/Binding.tsx:31:modesFor`
- DIFFERENT `packages/designer/src/presets.ts:89:availablePresets`
- DIFFERENT `packages/designer/src/store.ts:316:rowOwners`

Predicted table (sonnet):

- empty (bare root without schema; {} schema; kit supporting nothing): `ActionFields.tsx:19:targetsFor` []; `Binding.tsx:31:modesFor` ['static','computed']; `store.ts:316:rowOwners` Map{rootKey: undefined}; `geometry.ts:89:measureTree` [] if undrawn; else one candidate per drawn root element; `presets.ts:89:availablePresets` []
- null input: `ActionFields.tsx:19:targetsFor` depends on flatten (not shown); `Binding.tsx:31:modesFor` TypeError; `store.ts:316:rowOwners` depends on walk (not shown); `geometry.ts:89:measureTree` TypeError; `presets.ts:89:availablePresets` depends on indexKit (not shown)
- duplicate keys or addresses in a tree: `ActionFields.tsx:19:targetsFor` first address kept; `Binding.tsx:31:modesFor` n/a; `store.ts:316:rowOwners` last visited key wins; `geometry.ts:89:measureTree` each node visit emits every matching element; `presets.ts:89:availablePresets` n/a
- child of a row scope: `ActionFields.tsx:19:targetsFor` address prefixed '<scope>[].' (if it has a schema); `Binding.tsx:31:modesFor` n/a; `store.ts:316:rowOwners` child maps to scope key; `geometry.ts:89:measureTree` candidate per drawn copy, with its row; `presets.ts:89:availablePresets` n/a
- flags off or unsupported (computable:false; undrawn child; unsupported recipe): `ActionFields.tsx:19:targetsFor` unaffected by drawing; schema-less nodes omitted; `Binding.tsx:31:modesFor` ['static']; `store.ts:316:rowOwners` unaffected; `geometry.ts:89:measureTree` undrawn subtree omitted; `presets.ts:89:availablePresets` that preset omitted

### G0014.R (residual): job:D0008>collection

Anchor `packages/designer/src/geometry.ts:89:measureTree`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:31:modesFor`
- DIFFERENT `packages/designer/src/presets.ts:89:availablePresets`
- DIFFERENT `packages/designer/src/store.ts:316:rowOwners`

Predicted table (sonnet):

- empty (undrawn root / lone root / no flags / unsupportive kit): `geometry.ts:89:measureTree` []; `store.ts:316:rowOwners` Map{rootKey→undefined}; `Binding.tsx:31:modesFor` ['static','computed']; `presets.ts:89:availablePresets` []
- null main argument: `geometry.ts:89:measureTree` TypeError for null root; `store.ts:316:rowOwners` depends on walk; `Binding.tsx:31:modesFor` TypeError; `presets.ts:89:availablePresets` depends on indexKit
- partly unsupported input: `geometry.ts:89:measureTree` undrawn nodes and their subtrees omitted; `store.ts:316:rowOwners` nodes outside row scope map to undefined; `Binding.tsx:31:modesFor` computable:false gives ['static']; `presets.ts:89:availablePresets` unsupported presets omitted
- duplicate keys: `geometry.ts:89:measureTree` each visit emits every element with that key, so entries repeat; `store.ts:316:rowOwners` last visited wins; `Binding.tsx:31:modesFor` n/a; `presets.ts:89:availablePresets` n/a
- units / direction: `geometry.ts:89:measureTree` rects from measureIn; containers get 'rtl' or 'ltr'; `store.ts:316:rowOwners` none; `Binding.tsx:31:modesFor` none; `presets.ts:89:availablePresets` none

### G0014.R.R (residual): job:D0008>collection

Anchor `packages/designer/src/presets.ts:89:availablePresets`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:31:modesFor`
- DIFFERENT `packages/designer/src/store.ts:316:rowOwners`

Predicted table (sonnet):

- minimal input (unsupporting kit, leaf root, flagless schema): `presets.ts:89:availablePresets` []; `store.ts:316:rowOwners` Map{root.key => undefined}; `Binding.tsx:31:modesFor` ['static','computed']
- null input: `presets.ts:89:availablePresets` depends on indexKit (not shown); `store.ts:316:rowOwners` depends on walk (not shown); `Binding.tsx:31:modesFor` TypeError
- fully featured input: `presets.ts:89:availablePresets` every supported preset; `store.ts:316:rowOwners` each key mapped to its nearest row-scope ancestor key or undefined; `Binding.tsx:31:modesFor` localizable and conditional: ['static','computed','i18n','condition']
- restricted or duplicate case: `presets.ts:89:availablePresets` partly supported preset omitted; `store.ts:316:rowOwners` duplicate key keeps the last visited; `Binding.tsx:31:modesFor` computable:false only: ['static']

### G0014.R.R.R (residual): job:D0008>collection

Anchor `packages/designer/src/store.ts:316:rowOwners`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:31:modesFor`

Predicted table (sonnet):

- empty (leaf root / schema with no flags): `store.ts:316:rowOwners` Map {root.key => undefined}, assuming walk visits the root without a parent; `Binding.tsx:31:modesFor` ['static','computed']
- null or undefined: `store.ts:316:rowOwners` depends on walk (no own guard); `Binding.tsx:31:modesFor` throws TypeError
- invalid (duplicate keys / computable:0): `store.ts:316:rowOwners` last visited entry wins; `Binding.tsx:31:modesFor` ['static','computed']
- boundary (child of a row scope / computable:false only): `store.ts:316:rowOwners` child maps to the row scope's key; `Binding.tsx:31:modesFor` ['static']
- nested (grandchild of a row scope / localizable and conditional true): `store.ts:316:rowOwners` inherits the row owner, if its parent is not itself a row scope; `Binding.tsx:31:modesFor` ['static','computed','i18n','condition']

### G0015 (group), counted: job:D0008>none

Anchor `packages/designer/src/geometry.ts:96:visit`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:131:write`
- VARIANT `packages/designer/src/panels/Tree.tsx:78:visit`

Predicted table (sonnet):

- null or undefined input: `geometry.ts:96:visit` TypeError; `Tree.tsx:78:visit` TypeError; `Rules.tsx:131:write` writes unchanged schema copy
- node without element: `geometry.ts:96:visit` returns; children skipped; `Tree.tsx:78:visit` no row; children still visited; `Rules.tsx:131:write` not applicable
- node without children: `geometry.ts:96:visit` one entry per drawn copy; `Tree.tsx:78:visit` at most one row; `Rules.tsx:131:write` not applicable
- key drawn more than once: `geometry.ts:96:visit` entry for every copy; `Tree.tsx:78:visit` one row from the byKey element; `Rules.tsx:131:write` not applicable
- container node: `geometry.ts:96:visit` container true, with direction and depth; `Tree.tsx:78:visit` container true, no direction or depth; `Rules.tsx:131:write` not applicable
- units: `geometry.ts:96:visit` rect from measureIn(surface); `Tree.tsx:78:visit` pixels relative to list origin, unrounded; `Rules.tsx:131:write` none

### G0016 (group): job:D0008>record

Anchor `packages/designer/src/presets.ts:107:build`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:312:withRoot`

Predicted table (sonnet):

- null or undefined input: `presets.ts:107:build` TypeError; `store.ts:312:withRoot` null doc: TypeError; undefined root: stored if different
- unknown or unvalidated input: `presets.ts:107:build` unknown type: undefined; `store.ts:312:withRoot` stored without validation
- no children or same root: `presets.ts:107:build` node with no recipe children added; `store.ts:312:withRoot` same root: same document
- failing child: `presets.ts:107:build` undefined; `store.ts:312:withRoot` not checked
- valid input: `presets.ts:107:build` new node with recipe props and children; `store.ts:312:withRoot` new document with that root

### G0017 (group), counted: job:D0009>none

Anchor `packages/designer/src/store.ts:480:writeProp`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Properties.tsx:449:set`
- VARIANT `packages/designer/src/store.ts:507:setProp` — note: writeProp is the superset: it takes schemaFor, which setProp fixes to the default (node) => node.schema

Predicted table (sonnet):

- value undefined: `store.ts:480:writeProp` deletes props[name], keeps schema; `store.ts:507:setProp` deletes props[name], keeps schema; `Properties.tsx:449:set` onChange({kind:'static',value:undefined})
- value null, empty string or 0: `store.ts:480:writeProp` stores the raw value in props[name]; `store.ts:507:setProp` stores the raw value in props[name]; `Properties.tsx:449:set` onChange({kind:'static',value:v})
- unvalidated or invalid value: `store.ts:480:writeProp` stored as given; `store.ts:507:setProp` stored as given; `Properties.tsx:449:set` wrapped as static and passed to onChange
- unknown component key: `store.ts:480:writeProp` document unchanged (via writeNode); `store.ts:507:setProp` document unchanged (via writeNode); `Properties.tsx:449:set` n/a: takes no key
- name 'value' and document changed: `store.ts:480:writeProp` writes, then applies withChoiceType to the parent; `store.ts:507:setProp` writes, then applies withChoiceType to the parent; `Properties.tsx:449:set` n/a: takes no name
- custom schemaFor returning a new schema: `store.ts:480:writeProp` writes the prop and the returned schema; `store.ts:507:setProp` cannot pass it; keeps node.schema; `Properties.tsx:449:set` n/a

### G0018 (group): job:D0009>record

Anchor `packages/designer/src/store.ts:211:ownProp`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:330:binding`

Predicted table (sonnet):

- null / undefined first argument: `store.ts:211:ownProp` TypeError; `store.ts:330:binding` result of repointDataKey
- node without props / empty value: `store.ts:211:ownProp` undefined; `store.ts:330:binding` result of repointDataKey
- name not an own property: `store.ts:211:ownProp` undefined; `store.ts:330:binding` not applicable: takes no name
- valid input: `store.ts:211:ownProp` props[name]; `store.ts:330:binding` repointDataKey(value, from, to, scope)

### G0019 (group): job:D0009>text

Anchor `packages/designer/src/store.ts:367:bindingKind`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:27:translationKey`

Predicted table (sonnet):

- undefined: `store.ts:367:bindingKind` 'none'; `Binding.tsx:27:translationKey` both arguments undefined: 'undefined_undefined'
- null: `store.ts:367:bindingKind` 'static'; `Binding.tsx:27:translationKey` both arguments null: 'null_null'
- empty string: `store.ts:367:bindingKind` 'static'; `Binding.tsx:27:translationKey` both arguments empty: '_'
- object with kind 'computed': `store.ts:367:bindingKind` 'computed'; `Binding.tsx:27:translationKey` as first argument with 'p': '[object Object]_p'
- ordinary strings 'a','b': `store.ts:367:bindingKind` 'a' alone: 'static'; `Binding.tsx:27:translationKey` 'a_b'

### G0020 (group), counted: job:D0010>none

Anchor `packages/designer/src/store.ts:412:commitDecided`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:82:apply`
- DIFFERENT `packages/designer/src/panels/PreviewData.tsx:22:copy`
- DIFFERENT `packages/designer/src/store.ts:550:renameDocument`
- VARIANT `packages/designer/src/store.ts:829:replaceDocument` — note: commitDecided does more on the commit itself: it checks for a stale read and takes a label, which replaceDocument fixes to the batch label only. replaceDocument additionally clears the selection.

Predicted table (sonnet):

- stale source document: `store.ts:412:commitDecided` throws Error; `store.ts:829:replaceDocument` no source argument; commits next and clears selection; `store.ts:550:renameDocument` no source argument; edits through apply; `PreviewData.tsx:22:copy` n/a; `DocumentDialog.tsx:82:apply` n/a
- unchanged input: `store.ts:412:commitDecided` no history entry (per commit); selection kept; `store.ts:829:replaceDocument` no history entry (per commit); selection cleared; `store.ts:550:renameDocument` same name: returns doc unchanged; `PreviewData.tsx:22:copy` copies the JSON again; `DocumentDialog.tsx:82:apply` valid unedited draft: calls onReplace and onClose
- empty input: `store.ts:412:commitDecided` undefined next with current doc: commits undefined; `store.ts:829:replaceDocument` undefined next: commits undefined, clears selection; `store.ts:550:renameDocument` '' stored as name if different; `PreviewData.tsx:22:copy` {} data: copies '{}' and sets note on success; `DocumentDialog.tsx:82:apply` '' draft: shows parse error, stays open
- invalid input: `store.ts:412:commitDecided` committed without validation; `store.ts:829:replaceDocument` committed without validation; `store.ts:550:renameDocument` stored without validation; `PreviewData.tsx:22:copy` circular or BigInt data: rejects TypeError; `DocumentDialog.tsx:82:apply` shows errors; no replace or close
- explicit label, no batch active: `store.ts:412:commitDecided` commits under that label; `store.ts:829:replaceDocument` cannot pass it; commits unlabelled; `store.ts:550:renameDocument` cannot pass it; uses 'document-name'; `PreviewData.tsx:22:copy` n/a; `DocumentDialog.tsx:82:apply` n/a

### G0020.R (residual): job:D0010>none

Anchor `packages/designer/src/panels/DocumentDialog.tsx:82:apply`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/PreviewData.tsx:22:copy`
- DIFFERENT `packages/designer/src/store.ts:550:renameDocument`

Predicted table (sonnet):

- empty ('' draft; '' name; {} data): `DocumentDialog.tsx:82:apply` refuses with parser error message; `store.ts:550:renameDocument` name set to '' unless already ''; `PreviewData.tsx:22:copy` passes '{}' to copyText; note depends on outcome
- invalid (bad JSON; arbitrary name; circular or BigInt data): `DocumentDialog.tsx:82:apply` refuses; no replace or close; `store.ts:550:renameDocument` stored without validation; `PreviewData.tsx:22:copy` promise rejects with TypeError
- rejected downstream (loadDocument fails; unchanged name; clipboard not 'copied'): `DocumentDialog.tsx:82:apply` refuses with loader error messages; `store.ts:550:renameDocument` same document returned; `PreviewData.tsx:22:copy` focuses and selects editor; unavailable or refused note
- success: `DocumentDialog.tsx:82:apply` clears errors, replaces document, closes; `store.ts:550:renameDocument` document with new name; `PreviewData.tsx:22:copy` 'Form data copied to the clipboard.'

### G0020.R.R (residual): job:D0010>none

Anchor `packages/designer/src/panels/PreviewData.tsx:22:copy`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:550:renameDocument`

Predicted table (sonnet):

- empty ({} for copy, '' for rename): `PreviewData.tsx:22:copy` copies '{}'; if copied, sets the confirmation note; `store.ts:550:renameDocument` name becomes ''; same document if already ''
- null / undefined: `PreviewData.tsx:22:copy` copies 'null' for null; passes undefined to copyText for undefined; `store.ts:550:renameDocument` stores null or undefined as name unless identical
- invalid (circular or BigInt): `PreviewData.tsx:22:copy` rejects with TypeError; `store.ts:550:renameDocument` stored as name without validation
- unchanged value: `PreviewData.tsx:22:copy` copies again; `store.ts:550:renameDocument` same document returned
- clipboard unavailable or refused: `PreviewData.tsx:22:copy` focuses and selects editor; sets the matching failure note; `store.ts:550:renameDocument` not applicable; clipboard unused
- units / format: `PreviewData.tsx:22:copy` JSON with 2-space indent; `store.ts:550:renameDocument` none; string stored as is

### G0021 (group): job:D0010>record

Anchor `packages/designer/src/store.ts:253:withChoiceType`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Canvas.tsx:240:checkAnswers`
- DIFFERENT `packages/designer/src/store.ts:278:writeNode`
- DIFFERENT `packages/designer/src/store.ts:375:useDesigner`

Predicted table (sonnet):

- null or undefined document: `store.ts:253:withChoiceType` key undefined: returns the null/undefined input; key given: TypeError on doc.root; `store.ts:278:writeNode` TypeError on doc.root; `Canvas.tsx:240:checkAnswers` null/undefined api.document: TypeError when the dependency list reads api.document.root; `store.ts:375:useDesigner` first render returns an API holding that document; effect passes it to validateDocument (behaviour not shown); edits that read its root or fields throw TypeError
- undefined key: `store.ts:253:withChoiceType` same document; `store.ts:278:writeNode` no guard; passes undefined to updateNode (result depends on updateNode, not shown); `Canvas.tsx:240:checkAnswers` n/a (no parameters); `store.ts:375:useDesigner` n/a (takes no key; selectedKey starts undefined)
- key not in document: `store.ts:253:withChoiceType` update not applied, assuming updateNode skips unknown keys; same document if withRoot preserves an unchanged root (neither shown); `store.ts:278:writeNode` update not applied, assuming updateNode skips unknown keys; same document if withRoot preserves an unchanged root (neither shown); `Canvas.tsx:240:checkAnswers` n/a; `store.ts:375:useDesigner` n/a at call time
- target node has no options: `store.ts:253:withChoiceType` calls choiceSchema(node, []); replaces schema only if a schema is returned with a different type; `store.ts:278:writeNode` applies the supplied update; options are not inspected; `Canvas.tsx:240:checkAnswers` n/a; `store.ts:375:useDesigner` n/a at call time
- target node has non-static options: `store.ts:253:withChoiceType` node unchanged; `store.ts:278:writeNode` applies the supplied update; options are not inspected; `Canvas.tsx:240:checkAnswers` n/a; `store.ts:375:useDesigner` n/a at call time
- structurally equal but new node from update: `store.ts:253:withChoiceType` n/a (fixed update; keeps node when schema type is unchanged); `store.ts:278:writeNode` original node kept, assuming same compares structurally; `Canvas.tsx:240:checkAnswers` n/a; `store.ts:375:useDesigner` n/a at call time
- caller-supplied update changing a non-schema field: `store.ts:253:withChoiceType` cannot express it; only schema can change; `store.ts:278:writeNode` document with the updated node; `Canvas.tsx:240:checkAnswers` n/a; `store.ts:375:useDesigner` n/a at call time
- invalid document: `store.ts:253:withChoiceType` not validated; processed as given; `store.ts:278:writeNode` not validated; processed as given; `Canvas.tsx:240:checkAnswers` document itself not checked here; root passed to validateForm; `store.ts:375:useDesigner` still used; console.warn from the mount effect
- empty answers, no steps: `store.ts:253:withChoiceType` n/a; `store.ts:278:writeNode` n/a; `Canvas.tsx:240:checkAnswers` validates once with context; if no errors: {valid:true, invalidSteps:[], note:'All answers are valid.'}; `store.ts:375:useDesigner` n/a
- invalid answers: `store.ts:253:withChoiceType` n/a; `store.ts:278:writeNode` n/a; `Canvas.tsx:240:checkAnswers` valid:false; note counts distinct error addresses; invalidSteps lists failing steps ([] when there are no steps); `store.ts:375:useDesigner` n/a
- steps at or above MAX_CONTEXT_VALUES: `store.ts:253:withChoiceType` n/a; `store.ts:278:writeNode` n/a; `Canvas.tsx:240:checkAnswers` valid:false even with no errors; note says preview cannot confirm every answer; `store.ts:375:useDesigner` n/a
- time zone or units: `store.ts:253:withChoiceType` none; `store.ts:278:writeNode` none; `Canvas.tsx:240:checkAnswers` count of distinct error addresses; 'field' for 1, otherwise 'fields'; `store.ts:375:useDesigner` no time zone; any history cap is inside commit (not shown)

### G0021.R (residual): job:D0010>record

Anchor `packages/designer/src/store.ts:375:useDesigner`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Canvas.tsx:240:checkAnswers`
- DIFFERENT `packages/designer/src/store.ts:278:writeNode`

Predicted table (sonnet):

- empty input (no steps, empty answers; document with an empty root; unknown key): `store.ts:375:useDesigner` DesignerApi with that document, selectedKey and selectedNode undefined, canUndo and canRedo false; console.warn after mount only if validateDocument reports problems; `Canvas.tsx:240:checkAnswers` validates once against context; with no errors returns {valid:true, invalidSteps:[], note:'All answers are valid.'}; `store.ts:278:writeNode` unknown key: the same document, assuming updateNode and withRoot preserve identity
- null or undefined primary input (document; answers.current): `store.ts:375:useDesigner` the render reads no property of the document and returns an API holding it; the mount check depends on validateDocument; document edits that read root throw TypeError; `Canvas.tsx:240:checkAnswers` null answers are passed to validateForm; result depends on validateForm; `store.ts:278:writeNode` throws TypeError reading doc.root
- invalid content: `store.ts:375:useDesigner` document is used anyway; console.warn with the joined problem messages; `Canvas.tsx:240:checkAnswers` {valid:false, invalidSteps:steps with errors, note:'Check N field(s) before submitting.'}; N counts distinct error addresses; `store.ts:278:writeNode` no validation; applies update to the node matching key
- no-op change: `store.ts:375:useDesigner` mounting makes no edit; history stays empty; `Canvas.tsx:240:checkAnswers` no edit concept; recomputes the result and calls setValidated(true); `store.ts:278:writeNode` update result that is same() as the node keeps the original node, so the same document is returned
- boundary: steps.length >= MAX_CONTEXT_VALUES: `store.ts:375:useDesigner` no step concept; returns DesignerApi; `Canvas.tsx:240:checkAnswers` valid:false even with no errors; note says Preview checks at most MAX_CONTEXT_VALUES steps (appended after the field count if there are errors); `store.ts:278:writeNode` no step concept; returns a FormDocument
- time zone or units: `store.ts:375:useDesigner` no time zone; undo history cap of 100 per the manifest (commit is not shown); `Canvas.tsx:240:checkAnswers` no time zone; counts distinct fields across steps; fixed English notes; `store.ts:278:writeNode` none

### G0021.R.R (residual): job:D0010>record

Anchor `packages/designer/src/panels/Canvas.tsx:240:checkAnswers`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:278:writeNode`

Predicted table (sonnet):

- empty (no steps, no errors; or no-op update): `Canvas.tsx:240:checkAnswers` {valid:true, invalidSteps:[], note:'All answers are valid.'}; `store.ts:278:writeNode` same document
- invalid answers (one address, no steps): `Canvas.tsx:240:checkAnswers` {valid:false, invalidSteps:[], note:'Check 1 field before submitting.'}; `store.ts:278:writeNode` n/a (does not validate)
- changed node: `Canvas.tsx:240:checkAnswers` n/a (does not edit); `store.ts:278:writeNode` document with the updated node
- step cap reached, no errors: `Canvas.tsx:240:checkAnswers` valid:false with the preview step-limit note; `store.ts:278:writeNode` n/a
- null document: `Canvas.tsx:240:checkAnswers` depends on validateForm for a null root (not shown); `store.ts:278:writeNode` TypeError

### G0022 (group): job:D0011>collection

Anchor `packages/designer/src/panels/ListLabelTranslations.tsx:104:keyed`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:200:choicesFor`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:41:asList`
- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:111:unkeyed`
- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:25:ownKeys`

Predicted table (sonnet):

- empty list: `ListLabelTranslations.tsx:104:keyed` []; `ListLabelTranslations.tsx:111:unkeyed` []; `ActionFields.tsx:200:choicesFor` static [] options: [] (RadioGroup: static RadioItem children); `ConditionEditor.tsx:41:asList` same []; `ListLabelTranslations.tsx:25:ownKeys` []
- null or undefined input: `ListLabelTranslations.tsx:104:keyed` entries nullish: throws; `ListLabelTranslations.tsx:111:unkeyed` entries nullish: TypeError; `ActionFields.tsx:200:choicesFor` node nullish: TypeError; `ConditionEditor.tsx:41:asList` []; `ListLabelTranslations.tsx:25:ownKeys` TypeError
- non-object entries [1]: `ListLabelTranslations.tsx:104:keyed` [1]; `ListLabelTranslations.tsx:111:unkeyed` [1]; `ActionFields.tsx:200:choicesFor` dropped from options; `ConditionEditor.tsx:41:asList` [1]; `ListLabelTranslations.tsx:25:ownKeys` [undefined]
- object without labelKey [{}]: `ListLabelTranslations.tsx:104:keyed` [{labelKey:new key}]; `ListLabelTranslations.tsx:111:unkeyed` [{}]; `ActionFields.tsx:200:choicesFor` dropped from options; `ConditionEditor.tsx:41:asList` [{}]; `ListLabelTranslations.tsx:25:ownKeys` [undefined]
- duplicate labelKey 'k','k': `ListLabelTranslations.tsx:104:keyed` first kept, second rekeyed; `ListLabelTranslations.tsx:111:unkeyed` both labelKeys removed; `ActionFields.tsx:200:choicesFor` labelKey ignored; kept if string label and own value; `ConditionEditor.tsx:41:asList` unchanged; `ListLabelTranslations.tsx:25:ownKeys` ['k',undefined]
- non-array input: `ListLabelTranslations.tsx:104:keyed` entries without map: throws; `ListLabelTranslations.tsx:111:unkeyed` entries without map: TypeError; `ActionFields.tsx:200:choicesFor` options count as [] (RadioGroup may use children); `ConditionEditor.tsx:41:asList` []; `ListLabelTranslations.tsx:25:ownKeys` value without map: TypeError

### G0022.R (residual): job:D0011>collection

Anchor `packages/designer/src/panels/ActionFields.tsx:200:choicesFor`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:41:asList`
- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:111:unkeyed`
- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:25:ownKeys`

Predicted table (sonnet):

- empty list: `ActionFields.tsx:200:choicesFor` []; RadioGroup uses static RadioItem children; `ListLabelTranslations.tsx:25:ownKeys` []; `ListLabelTranslations.tsx:111:unkeyed` []; `ConditionEditor.tsx:41:asList` same empty array
- null or undefined input: `ActionFields.tsx:200:choicesFor` null node: TypeError; `ListLabelTranslations.tsx:25:ownKeys` TypeError; `ListLabelTranslations.tsx:111:unkeyed` null entries: TypeError; `ConditionEditor.tsx:41:asList` []
- non-array list: `ActionFields.tsx:200:choicesFor` counts as []; RadioGroup may fall back to children; `ListLabelTranslations.tsx:25:ownKeys` TypeError if it has no map method; `ListLabelTranslations.tsx:111:unkeyed` TypeError if it has no map method; `ConditionEditor.tsx:41:asList` []
- non-object entry: `ActionFields.tsx:200:choicesFor` dropped; `ListLabelTranslations.tsx:25:ownKeys` depends on keyOf (not given); manifest says undefined; `ListLabelTranslations.tsx:111:unkeyed` kept (isEntry source not given); `ConditionEditor.tsx:41:asList` kept
- two entries with the same labelKey, each with label and value: `ActionFields.tsx:200:choicesFor` both kept unchanged; `ListLabelTranslations.tsx:25:ownKeys` [key, undefined]; `ListLabelTranslations.tsx:111:unkeyed` both returned without labelKey; `ConditionEditor.tsx:41:asList` same array

### G0022.R.R (residual): job:D0011>collection

Anchor `packages/designer/src/panels/ConditionEditor.tsx:41:asList`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:111:unkeyed`
- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:25:ownKeys`

Predicted table (sonnet):

- empty array: `ConditionEditor.tsx:41:asList` the same []; `ListLabelTranslations.tsx:25:ownKeys` new []; `ListLabelTranslations.tsx:111:unkeyed` new []
- null / undefined list: `ConditionEditor.tsx:41:asList` []; `ListLabelTranslations.tsx:25:ownKeys` TypeError; `ListLabelTranslations.tsx:111:unkeyed` TypeError
- non-array object: `ConditionEditor.tsx:41:asList` []; `ListLabelTranslations.tsx:25:ownKeys` TypeError if it has no map method; `ListLabelTranslations.tsx:111:unkeyed` TypeError if it has no map method
- non-object entries, e.g. [1]: `ConditionEditor.tsx:41:asList` [1], same array; `ListLabelTranslations.tsx:25:ownKeys` [undefined], assuming keyOf rejects non-objects; `ListLabelTranslations.tsx:111:unkeyed` [1], new array
- duplicate labelKey 'a','a': `ConditionEditor.tsx:41:asList` same array; `ListLabelTranslations.tsx:25:ownKeys` ['a', undefined]; `ListLabelTranslations.tsx:111:unkeyed` both entries without labelKey
- units / time zone: `ConditionEditor.tsx:41:asList` none; `ListLabelTranslations.tsx:25:ownKeys` none; `ListLabelTranslations.tsx:111:unkeyed` none

### G0022.R.R.R (residual): job:D0011>collection

Anchor `packages/designer/src/panels/ListLabelTranslations.tsx:25:ownKeys`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:111:unkeyed`

Predicted table (sonnet):

- empty list: `ListLabelTranslations.tsx:111:unkeyed` []; `ListLabelTranslations.tsx:25:ownKeys` []
- null or undefined list: `ListLabelTranslations.tsx:111:unkeyed` throws TypeError; `ListLabelTranslations.tsx:25:ownKeys` throws TypeError
- non-object entry: `ListLabelTranslations.tsx:111:unkeyed` entry unchanged, assuming isEntry rejects it; `ListLabelTranslations.tsx:25:ownKeys` undefined at that position, assuming keyOf rejects it
- entry with non-empty string labelKey: `ListLabelTranslations.tsx:111:unkeyed` copy without labelKey; `ListLabelTranslations.tsx:25:ownKeys` the key string
- duplicate labelKey (second occurrence): `ListLabelTranslations.tsx:111:unkeyed` copy without labelKey; `ListLabelTranslations.tsx:25:ownKeys` undefined

### G0023 (group): job:D0011>none

Anchor `packages/designer/src/store.ts:512:setChoices`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:364:commit`
- DIFFERENT `packages/designer/src/panels/OptionsEditor.tsx:35:save`

Predicted table (sonnet):

- empty list or text: `store.ts:512:setChoices` static []: stored, schema = choiceSchema(node, []); `OptionsEditor.tsx:35:save` order 'fixed', onChange([]); `ConditionEditor.tsx:364:commit` changed to blank: onCommit([]); unchanged: nothing
- undefined: `store.ts:512:setChoices` deletes prop, schema = choiceSchema(node, []); `OptionsEditor.tsx:35:save` order 'fixed', onChange(undefined); `ConditionEditor.tsx:364:commit` no argument; reads draft
- null: `store.ts:512:setChoices` TypeError on null.kind when node is updated; `OptionsEditor.tsx:35:save` order 'fixed', onChange(null); `ConditionEditor.tsx:364:commit` no argument; reads draft
- invalid or malformed: `store.ts:512:setChoices` non-static: stored, schema kept; `OptionsEditor.tsx:35:save` forwarded as given; `ConditionEditor.tsx:364:commit` lines trimmed, blanks dropped, each passed through coerce
- unknown component key: `store.ts:512:setChoices` document unchanged; `OptionsEditor.tsx:35:save` n/a; `ConditionEditor.tsx:364:commit` n/a

### G0023.R (residual): job:D0011>none

Anchor `packages/designer/src/panels/ConditionEditor.tsx:364:commit`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/OptionsEditor.tsx:35:save`

Predicted table (sonnet):

- empty: `ConditionEditor.tsx:364:commit` changed '' draft: onCommit([]); `OptionsEditor.tsx:35:save` order 'fixed'; onChange([])
- unchanged input: `ConditionEditor.tsx:364:commit` nothing happens; `OptionsEditor.tsx:35:save` order 'fixed'; onChange(next)
- blank or whitespace items: `ConditionEditor.tsx:364:commit` lines trimmed, blanks dropped; `OptionsEditor.tsx:35:save` passed as given
- invalid items: `ConditionEditor.tsx:364:commit` each line goes through coerce (not given); `OptionsEditor.tsx:35:save` passed as given
- local state after a write: `ConditionEditor.tsx:364:commit` draft and committed set to respelled text; `OptionsEditor.tsx:35:save` order set to 'fixed'

### G0024 (group): job:D0011>text

Anchor `packages/designer/src/panels/ListLabelTranslations.tsx:14:keyOf`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:224:choiceType`

Predicted table (sonnet):

- null / undefined: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- '' / 0 / non-object: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- {} or plain array: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- {key:'a'}: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` 'a'
- {labelKey:'a'}: `ListLabelTranslations.tsx:14:keyOf` 'a'; `Rules.tsx:82:keyOf` undefined
- empty-string property {key:'',labelKey:''}: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` ''
- non-string property {key:1,labelKey:1}: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- inherited string key and labelKey: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` the inherited key

### G0025 (group), counted: job:D0012>none+stem:write

Anchor `packages/designer/src/store.ts:740:setNodeEvents`. 0 SAME, 1 VARIANT, 6 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:53:write`
- VARIANT `packages/designer/src/panels/Actions.tsx:160:write` — note: setNodeEvents does more: it takes any node key and the whole events map, while write fixes node.key and replaces only one event's list
- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:112:addAction`
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:34:write`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:131:write`
- DIFFERENT `packages/designer/src/store.ts:762:setCodeActions`

Predicted table (sonnet):

- empty input: `store.ts:740:setNodeEvents` {}: removes events; `Actions.tsx:160:write` refs []: that event dropped; others kept; `Actions.tsx:164:add` no choice: nothing; `ActionFields.tsx:53:write` {}: onChange with copied params; `FriendlyStyle.tsx:34:write` {}: reprints declarations; onChange if empty or safe; `FormSettings.tsx:112:addAction` blank name: keyProblem result shown if any; `store.ts:762:setCodeActions` {}: removes all actions and their non-builtin refs; `Rules.tsx:131:write` {}: writes unchanged schema copy
- null or undefined input: `store.ts:740:setNodeEvents` removes events; `Actions.tsx:160:write` refs nullish: that event dropped; `Actions.tsx:164:add` event with no choice: nothing; `ActionFields.tsx:53:write` TypeError; `FriendlyStyle.tsx:34:write` TypeError; `FormSettings.tsx:112:addAction` no argument; reads actionName; `store.ts:762:setCodeActions` TypeError; `Rules.tsx:131:write` writes unchanged schema copy
- invalid input: `store.ts:740:setNodeEvents` non-array or empty ref lists dropped; `Actions.tsx:160:write` non-array refs dropped downstream; `Actions.tsx:164:add` non-'builtin' prefix: appends code ref; `ActionFields.tsx:53:write` stored unchecked; `FriendlyStyle.tsx:34:write` unsafe result: onChange not called; `FormSettings.tsx:112:addAction` bad or existing name: sets error, adds nothing; `store.ts:762:setCodeActions` stored unvalidated; `Rules.tsx:131:write` stored unchecked
- another node's key with a whole events map: `store.ts:740:setNodeEvents` replaces that node's events; `Actions.tsx:160:write` cannot pass it; writes node.key, one event; `Actions.tsx:164:add` cannot pass it; `ActionFields.tsx:53:write` n/a; `FriendlyStyle.tsx:34:write` n/a; `FormSettings.tsx:112:addAction` n/a; `store.ts:762:setCodeActions` n/a; `Rules.tsx:131:write` n/a

### G0025.R (residual): job:D0012>none+stem:write

Anchor `packages/designer/src/panels/ActionFields.tsx:53:write`. 0 SAME, 0 VARIANT, 5 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:112:addAction`
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:34:write`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:131:write`
- DIFFERENT `packages/designer/src/store.ts:762:setCodeActions`

Predicted table (sonnet):

- empty: `ActionFields.tsx:53:write` onChange with copied, unchanged params; `Rules.tsx:131:write` writes unchanged schema copy; `FriendlyStyle.tsx:34:write` reprints declarations; onChange if empty or safe; `Actions.tsx:164:add` no choice: nothing; `FormSettings.tsx:112:addAction` keyProblem(''); any problem shown, nothing added; `store.ts:762:setCodeActions` {} removes all actions; strips refs if any removed
- null or undefined argument: `ActionFields.tsx:53:write` TypeError; `Rules.tsx:131:write` writes unchanged schema copy; `FriendlyStyle.tsx:34:write` TypeError; `Actions.tsx:164:add` nothing, absent a matching choice; `FormSettings.tsx:112:addAction` takes no argument; `store.ts:762:setCodeActions` TypeError
- undefined or empty value in changes: `ActionFields.tsx:53:write` undefined deletes key; '' stored; `Rules.tsx:131:write` property set to undefined or ''; `FriendlyStyle.tsx:34:write` property removed; `Actions.tsx:164:add` not applicable; `FormSettings.tsx:112:addAction` not applicable; `store.ts:762:setCodeActions` entry stored as given
- invalid content: `ActionFields.tsx:53:write` stored unchecked; `Rules.tsx:131:write` stored unchecked; `FriendlyStyle.tsx:34:write` unsafe non-empty result: no onChange; `Actions.tsx:164:add` non-'builtin' prefix becomes code action; `FormSettings.tsx:112:addAction` error set; nothing added; `store.ts:762:setCodeActions` stored unchecked
- duplicate or existing name: `ActionFields.tsx:53:write` overwrites key; `Rules.tsx:131:write` overwrites property; `FriendlyStyle.tsx:34:write` replaces declaration, keeping !important priority; `Actions.tsx:164:add` appends another ref; `FormSettings.tsx:112:addAction` '<name> already exists.'; `store.ts:762:setCodeActions` collection replaced

### G0025.R.R (residual): job:D0012>none+stem:write

Anchor `packages/designer/src/panels/FormSettings.tsx:112:addAction`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:34:write`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:131:write`
- DIFFERENT `packages/designer/src/store.ts:762:setCodeActions`

Predicted table (sonnet):

- empty input: `FormSettings.tsx:112:addAction` '' goes to keyProblem; any reported problem is shown and nothing added; `Actions.tsx:164:add` no choice: nothing happens; `Rules.tsx:131:write` {}: writes an unchanged schema copy; `store.ts:762:setCodeActions` {}: removes all actions; strips refs if any existed; `FriendlyStyle.tsx:34:write` {}: reprints existing declarations; calls onChange if empty or safe
- null / undefined input: `FormSettings.tsx:112:addAction` takes no argument; reads actionName (TypeError if nullish); `Actions.tsx:164:add` undefined event with no stored choice: nothing; `Rules.tsx:131:write` writes an unchanged schema copy; `store.ts:762:setCodeActions` TypeError; `FriendlyStyle.tsx:34:write` TypeError from Object.entries (or the in check)
- invalid value: `FormSettings.tsx:112:addAction` keyProblem message set; nothing added; `Actions.tsx:164:add` non-builtin prefix appends a code ref; unknown builtin gets {} params; `Rules.tsx:131:write` written without checks; `store.ts:762:setCodeActions` stored without validation; `FriendlyStyle.tsx:34:write` unsafe non-empty result: onChange not called
- existing name / property: `FormSettings.tsx:112:addAction` error '<name> already exists.'; `Actions.tsx:164:add` appends another ref, duplicates allowed; `Rules.tsx:131:write` property overwritten; `store.ts:762:setCodeActions` collection replaced; `FriendlyStyle.tsx:34:write` declaration replaced, or removed if value is ''
- whitespace / units: `FormSettings.tsx:112:addAction` name trimmed; `Actions.tsx:164:add` choice not trimmed; `Rules.tsx:131:write` none; `store.ts:762:setCodeActions` names sorted in undo label; `FriendlyStyle.tsx:34:write` adds !important where priority existed

### G0025.R.R.R (residual): job:D0012>none+stem:write

Anchor `packages/designer/src/panels/FriendlyStyle.tsx:34:write`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:131:write`
- DIFFERENT `packages/designer/src/store.ts:762:setCodeActions`

Predicted table (sonnet):

- empty input: `FriendlyStyle.tsx:34:write` {}: reprints existing declarations; calls onChange if empty or safe; `store.ts:779:setNodeCss` blank text: device entry removed, css dropped if none remain; `store.ts:59:commit` undefined label: new undo entry if next differs
- null input: `FriendlyStyle.tsx:34:write` TypeError; `store.ts:779:setNodeCss` TypeError for null text when the node is updated; `store.ts:59:commit` TypeError for null history
- invalid CSS: `FriendlyStyle.tsx:34:write` onChange not called; `store.ts:779:setNodeCss` stored as typed; `store.ts:59:commit` n/a (no CSS check)
- no-op / unknown target: `FriendlyStyle.tsx:34:write` empty value for an absent property: existing declarations reprinted; `store.ts:779:setNodeCss` unknown key: nothing changes; `store.ts:59:commit` next === present: same history
- repeat / history boundary: `FriendlyStyle.tsx:34:write` existing priority keeps !important; `store.ts:779:setNodeCss` typing coalesces per key and device; `store.ts:59:commit` same label replaces present; past capped at MAX_HISTORY

### G0025.R.R.R.R (residual): job:D0012>none+stem:write

Anchor `packages/designer/src/panels/Actions.tsx:164:add`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:131:write`
- DIFFERENT `packages/designer/src/store.ts:762:setCodeActions`

Predicted table (sonnet):

- undefined argument: `Actions.tsx:164:add` no-op, assuming choices has no 'undefined' key; `Rules.tsx:131:write` writes an unchanged copy of schema; `store.ts:762:setCodeActions` throws TypeError while building the label
- null argument: `Actions.tsx:164:add` no-op, assuming choices has no 'null' key; `Rules.tsx:131:write` writes an unchanged copy of schema; `store.ts:762:setCodeActions` throws TypeError while building the label
- empty value ('' for add, {} for others): `Actions.tsx:164:add` no-op, assuming choices has no '' key; `Rules.tsx:131:write` writes an unchanged copy of schema; `store.ts:762:setCodeActions` actions set to {}; if any existed, root passed through retainActionRefs; label 'document-actions:'
- known event with no choice made (add only): `Actions.tsx:164:add` returns undefined, nothing written; `Rules.tsx:131:write` n/a; `store.ts:762:setCodeActions` n/a
- typical valid input: `Actions.tsx:164:add` appends an ActionRef to the event's list and resets that choice to ''; `Rules.tsx:131:write` calls api.setFieldSchema with schema shallow-merged with the changes; `store.ts:762:setCodeActions` replaces doc.actions; label lists sorted names
- unrecognised content (choice 'foo', unknown property, unvalidated action): `Actions.tsx:164:add` appends {type:'code',name:'',params:{}}; `Rules.tsx:131:write` unknown property merged and written; `store.ts:762:setCodeActions` stored without validation
- unknown builtin choice 'builtin:x' (add only): `Actions.tsx:164:add` appends {type:'builtin',name:'x',params:{}}; `Rules.tsx:131:write` n/a; `store.ts:762:setCodeActions` n/a
- input omits an existing entry: `Actions.tsx:164:add` n/a; existing refs are kept and appended to; `Rules.tsx:131:write` omitted schema properties are kept; `store.ts:762:setCodeActions` omitted action is removed and root passed through retainActionRefs
- time zone or units: `Actions.tsx:164:add` none; `Rules.tsx:131:write` none; `store.ts:762:setCodeActions` none; label names use default sort order

### G0025.R.R.R.R.R (residual): job:D0012>none+stem:write

Anchor `packages/designer/src/panels/Rules.tsx:131:write`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:762:setCodeActions`

Predicted table (sonnet):

- empty object {}: `Rules.tsx:131:write` calls api.setFieldSchema(node.key, unchanged copy of schema); `store.ts:762:setCodeActions` actions becomes {}; if there were actions, root = retainActionRefs(root, {}), else root unchanged; label 'document-actions:'
- null or undefined: `Rules.tsx:131:write` writes unchanged copy of schema; `store.ts:762:setCodeActions` throws TypeError from Object.keys while building the label, before apply is called
- invalid: number 5: `Rules.tsx:131:write` writes unchanged copy of schema; `store.ts:762:setCodeActions` actions becomes 5; if there were actions, root = retainActionRefs(root, 5); label 'document-actions:'
- invalid: string 'ab': `Rules.tsx:131:write` writes {...schema, '0':'a', '1':'b'}; `store.ts:762:setCodeActions` actions becomes 'ab'; root = retainActionRefs(root, 'ab') if any existing action name is not an own property of the string; label 'document-actions:0,1'
- object adding a new key, all existing keys kept: `Rules.tsx:131:write` writes schema with the new property added; `store.ts:762:setCodeActions` actions replaced by the argument; root unchanged; label lists sorted argument names
- object omitting existing keys: `Rules.tsx:131:write` omitted schema properties are retained; `store.ts:762:setCodeActions` omitted actions are removed; root = retainActionRefs(root, actions)
- key present with value undefined: `Rules.tsx:131:write` writes schema with that property set to undefined; `store.ts:762:setCodeActions` name counts as present in actions with value undefined; it does not trigger ref stripping and appears in the label
- units or ordering: keys supplied as b, a: `Rules.tsx:131:write` writes merged schema; no sorting or label; `store.ts:762:setCodeActions` actions stored as given; label 'document-actions:a,b'

### G0026 (group): job:D0012>text

Anchor `packages/designer/src/panels/text.ts:6:paramsText`. 0 SAME, 0 VARIANT, 0 DIFFERENT.


### G0027 (group), counted: job:D0013>boolean

Anchor `packages/designer/src/panels/Rules.tsx:94:usable`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:305:isNumeric` (run: CONFIRMED)
- VARIANT `packages/designer/src/panels/Rules.tsx:89:unreadable` (run: CONFIRMED)

Predicted table (sonnet):

- null / undefined: `Rules.tsx:94:usable` false; `Rules.tsx:89:unreadable` true; `Rules.tsx:305:isNumeric` TypeError
- '' / 0: `Rules.tsx:94:usable` false; `Rules.tsx:89:unreadable` true; `Rules.tsx:305:isNumeric` false
- {} or non-string key: `Rules.tsx:94:usable` false; `Rules.tsx:89:unreadable` true; `Rules.tsx:305:isNumeric` false
- unknown string key: `Rules.tsx:94:usable` false; `Rules.tsx:89:unreadable` true; `Rules.tsx:305:isNumeric` false
- {key:'required'} (assumed known): `Rules.tsx:94:usable` true; `Rules.tsx:89:unreadable` false; `Rules.tsx:305:isNumeric` false
- {key:'min'} without value (assumed known): `Rules.tsx:94:usable` true; `Rules.tsx:89:unreadable` false; `Rules.tsx:305:isNumeric` true
- pattern with string value (assumed known): `Rules.tsx:94:usable` true; `Rules.tsx:89:unreadable` false; `Rules.tsx:305:isNumeric` false
- pattern with non-string value (assumed known): `Rules.tsx:94:usable` false; `Rules.tsx:89:unreadable` false; `Rules.tsx:305:isNumeric` false

### G0028 (group): job:D0013>none

Anchor `packages/designer/src/store.ts:521:setFieldSchema`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:133:remove`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:556:setMessage`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:646:setWhen`
- DIFFERENT `packages/designer/src/store.ts:722:setRenderWhen`

Predicted table (sonnet):

- undefined: `store.ts:521:setFieldSchema` removes node.schema; `Rules.tsx:646:setWhen` removes rule.when; `Rules.tsx:133:remove` writes unchanged list copy; `store.ts:722:setRenderWhen` removes node.renderWhen; `Rules.tsx:556:setMessage` removes rule.message
- null: `store.ts:521:setFieldSchema` removes node.schema; `Rules.tsx:646:setWhen` stores when:null; `Rules.tsx:133:remove` writes unchanged list copy; `store.ts:722:setRenderWhen` removes node.renderWhen; `Rules.tsx:556:setMessage` stores message:null
- empty string or 0: `store.ts:521:setFieldSchema` removes node.schema; `Rules.tsx:646:setWhen` stored as when; `Rules.tsx:133:remove` 0 removes first rule; '' removes none; `store.ts:722:setRenderWhen` removes node.renderWhen; `Rules.tsx:556:setMessage` stored as message
- invalid or out of range: `store.ts:521:setFieldSchema` truthy value stored unvalidated; `Rules.tsx:646:setWhen` stored unvalidated; `Rules.tsx:133:remove` -1 or past end: unchanged list copy; `store.ts:722:setRenderWhen` truthy value stored unvalidated; `Rules.tsx:556:setMessage` stored unvalidated
- unknown component key: `store.ts:521:setFieldSchema` document unchanged; `Rules.tsx:646:setWhen` n/a; `Rules.tsx:133:remove` n/a; `store.ts:722:setRenderWhen` document unchanged; `Rules.tsx:556:setMessage` n/a

### G0028.R (residual), counted: job:D0013>none

Anchor `packages/designer/src/panels/Rules.tsx:556:setMessage`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:133:remove`
- VARIANT `packages/designer/src/panels/Rules.tsx:646:setWhen`
- DIFFERENT `packages/designer/src/store.ts:722:setRenderWhen`

Predicted table (sonnet):

- undefined value: `Rules.tsx:556:setMessage` rule without message; `Rules.tsx:133:remove` unchanged list copy written; `store.ts:722:setRenderWhen` node without renderWhen; `Rules.tsx:646:setWhen` rule without when
- null value: `Rules.tsx:556:setMessage` message:null; `Rules.tsx:133:remove` unchanged list copy written; `store.ts:722:setRenderWhen` node without renderWhen; `Rules.tsx:646:setWhen` when:null
- '' or 0: `Rules.tsx:556:setMessage` stored as message; `Rules.tsx:133:remove` 0 removes first rule; '' removes none; `store.ts:722:setRenderWhen` node without renderWhen; `Rules.tsx:646:setWhen` stored as when
- defined truthy value: `Rules.tsx:556:setMessage` rule with message:value; `Rules.tsx:133:remove` in-range index removes that rule; `store.ts:722:setRenderWhen` node with renderWhen:value; `Rules.tsx:646:setWhen` rule with when:value
- invalid or unknown target: `Rules.tsx:556:setMessage` any defined value stored; `Rules.tsx:133:remove` negative or out of range: unchanged copy; `store.ts:722:setRenderWhen` unknown key: no change (per manifest; writeNode not given); `Rules.tsx:646:setWhen` any defined value stored

### G0028.R.R (residual): job:D0013>none

Anchor `packages/designer/src/store.ts:722:setRenderWhen`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:133:remove`

Predicted table (sonnet):

- undefined / null: `store.ts:722:setRenderWhen` removes renderWhen; `Rules.tsx:133:remove` writes an unchanged copy of the rules
- zero: `store.ts:722:setRenderWhen` value 0 removes renderWhen; `Rules.tsx:133:remove` removes the first rule
- negative / out of range: `store.ts:722:setRenderWhen` not an index; a truthy number is stored as renderWhen; `Rules.tsx:133:remove` writes an unchanged copy
- invalid target or value: `store.ts:722:setRenderWhen` unknown key changes nothing; truthy value stored unvalidated; `Rules.tsx:133:remove` non-matching position removes nothing
- units: `store.ts:722:setRenderWhen` none; `Rules.tsx:133:remove` zero-based index

### G0029 (group): job:D0013>record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:50:asOperand`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:101:asCondition`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:245:switchKind`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:58:morph`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:54:makeRule`

Predicted table (sonnet):

- null or undefined: `ConditionEditor.tsx:50:asOperand` literal(''); `Rules.tsx:54:makeRule` {key: input}; `ConditionEditor.tsx:245:switchKind` current nullish: 'context' gives empty path; 'ref' gives ref or literal(''); other kinds TypeError; `ConditionEditor.tsx:58:morph` TypeError; `ConditionEditor.tsx:101:asCondition` {op:'truthy',value:literal('')}
- non-object 5: `ConditionEditor.tsx:50:asOperand` literal(''); `Rules.tsx:54:makeRule` {key:5}; `ConditionEditor.tsx:245:switchKind` to 'literal': literal(''); `ConditionEditor.tsx:58:morph` TypeError; `ConditionEditor.tsx:101:asCondition` {op:'truthy',value:literal('')}
- unknown discriminant: `ConditionEditor.tsx:50:asOperand` literal(''); `Rules.tsx:54:makeRule` {key}; `ConditionEditor.tsx:245:switchKind` unknown target: literal (current value if literal, else ''); `ConditionEditor.tsx:58:morph` unknown target op: current unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy',value:literal('')}
- known discriminant, missing fields: `ConditionEditor.tsx:50:asOperand` {kind:'ref'}: literal(''); `Rules.tsx:54:makeRule` 'min': {key:'min',value:0}; `ConditionEditor.tsx:245:switchKind` to 'ref' with no keys: literal(''); `ConditionEditor.tsx:58:morph` {op:'eq'} to 'eq': left and right literal(''); `ConditionEditor.tsx:101:asCondition` {op:'eq'} returned unchanged (if in ORDER)

### G0029.R (residual): job:D0013>record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:101:asCondition`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:245:switchKind`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:58:morph`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:54:makeRule`

Predicted table (sonnet):

- undefined primary input: `ConditionEditor.tsx:101:asCondition` truthy on literal(''); `ConditionEditor.tsx:58:morph` TypeError; `Rules.tsx:54:makeRule` {key:undefined}; `ConditionEditor.tsx:245:switchKind` 'ref'/'context' build new operand; other kinds TypeError
- unknown operator, key or kind: `ConditionEditor.tsx:101:asCondition` truthy on literal(''); `ConditionEditor.tsx:58:morph` current returned; `Rules.tsx:54:makeRule` {key}; `ConditionEditor.tsx:245:switchKind` literal: current value if literal, else ''
- missing operands or keys: `ConditionEditor.tsx:101:asCondition` known op returned unchanged; `ConditionEditor.tsx:58:morph` literal('') operands; [] options; `Rules.tsx:54:makeRule` default value 0, '', field '' or expression '' by key; `ConditionEditor.tsx:245:switchKind` 'ref' with no keys: literal('')
- valid input: `ConditionEditor.tsx:101:asCondition` same condition; `ConditionEditor.tsx:58:morph` condition reshaped to target op; `Rules.tsx:54:makeRule` new default rule; `ConditionEditor.tsx:245:switchKind` operand of target kind; row ref preferred

### G0029.R.R (residual): job:D0013>record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:58:morph`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:245:switchKind`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:54:makeRule`

Predicted table (sonnet):

- null / undefined first argument: `ConditionEditor.tsx:58:morph` TypeError; `Rules.tsx:54:makeRule` {key: null or undefined}; `ConditionEditor.tsx:245:switchKind` 'ref' or 'context' ignores current; other kinds throw TypeError
- unknown target: `ConditionEditor.tsx:58:morph` current unchanged; `Rules.tsx:54:makeRule` {key}; `ConditionEditor.tsx:245:switchKind` literal with current literal value, else literal('')
- empty target string: `ConditionEditor.tsx:58:morph` current unchanged, assuming no operator list holds ''; `Rules.tsx:54:makeRule` {key: ''}; `ConditionEditor.tsx:245:switchKind` literal with current literal value, else literal('')
- missing operands or keys: `ConditionEditor.tsx:58:morph` literal('') operands; [] options; `Rules.tsx:54:makeRule` default 0, '' or empty field/expression by key; `ConditionEditor.tsx:245:switchKind` 'ref' with no keys: literal(''); 'context': path ''
- row scope: `ConditionEditor.tsx:58:morph` no row handling; `Rules.tsx:54:makeRule` no row handling; `ConditionEditor.tsx:245:switchKind` 'ref' prefers the first row key with scope 'row'

### G0029.R.R.R (residual): job:D0013>record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:245:switchKind`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:54:makeRule`

Predicted table (sonnet):

- empty (kind '' with literal current / key ''): `ConditionEditor.tsx:245:switchKind` literal(current.value); `Rules.tsx:54:makeRule` {key:''}
- unknown kind or key (non-literal current): `ConditionEditor.tsx:245:switchKind` literal(''); `Rules.tsx:54:makeRule` {key}
- undefined kind or key: `ConditionEditor.tsx:245:switchKind` literal(current.value) if current is literal, else literal(''); `Rules.tsx:54:makeRule` {key:undefined}
- 'ref' with no keys / 'min': `ConditionEditor.tsx:245:switchKind` literal(''); `Rules.tsx:54:makeRule` {key:'min', value:0}
- 'ref' with row keys / 'matches': `ConditionEditor.tsx:245:switchKind` {kind:'ref', dataKey:rowDataKeys[0], scope:'row'}; `Rules.tsx:54:makeRule` {key:'matches', field:''}
- 'context' / 'custom': `ConditionEditor.tsx:245:switchKind` {kind:'context', path:''}; `Rules.tsx:54:makeRule` {key:'custom', expression:''}

### G0030 (group): job:D0013>text

Anchor `packages/designer/src/panels/Rules.tsx:82:keyOf`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:127:guardMode`
- DIFFERENT `packages/designer/src/store.ts:270:conditionShape`

Predicted table (sonnet):

- null or undefined: `Rules.tsx:82:keyOf` undefined; `ConditionEditor.tsx:127:guardMode` 'always'; `store.ts:270:conditionShape` ''
- empty string or 0: `Rules.tsx:82:keyOf` undefined; `ConditionEditor.tsx:127:guardMode` 'always'; `store.ts:270:conditionShape` ''
- truthy non-object 'x': `Rules.tsx:82:keyOf` undefined; `ConditionEditor.tsx:127:guardMode` 'other'; `store.ts:270:conditionShape` ''
- {kind:'static',value:false}: `Rules.tsx:82:keyOf` undefined; `ConditionEditor.tsx:127:guardMode` 'never'; `store.ts:270:conditionShape` ''
- {kind:'condition',condition:{op:'and',conditions:[a,b]}}: `Rules.tsx:82:keyOf` undefined; `ConditionEditor.tsx:127:guardMode` 'condition'; `store.ts:270:conditionShape` 'and:2'
- {key:'min'}: `Rules.tsx:82:keyOf` 'min'; `ConditionEditor.tsx:127:guardMode` 'other'; `store.ts:270:conditionShape` ''

### G0030.R (residual): job:D0013>text

Anchor `packages/designer/src/panels/ConditionEditor.tsx:127:guardMode`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:270:conditionShape`

Predicted table (sonnet):

- undefined or null: `ConditionEditor.tsx:127:guardMode` 'always'; `store.ts:270:conditionShape` ''
- static falsy: `ConditionEditor.tsx:127:guardMode` 'never'; `store.ts:270:conditionShape` ''
- static truthy or unknown kind: `ConditionEditor.tsx:127:guardMode` 'other'; `store.ts:270:conditionShape` ''
- computed: `ConditionEditor.tsx:127:guardMode` 'computed'; `store.ts:270:conditionShape` ''
- condition 'and' with two children: `ConditionEditor.tsx:127:guardMode` 'condition'; `store.ts:270:conditionShape` 'and:2'
- condition kind with missing condition: `ConditionEditor.tsx:127:guardMode` 'condition'; `store.ts:270:conditionShape` '?:0'

### G0031 (group): job:D0014>none

Anchor `packages/designer/src/store.ts:576:setLanguages`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:191:commit`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:128:add`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:163:remove`
- DIFFERENT `packages/designer/src/store.ts:557:setTranslation`

Predicted table (sonnet):

- empty input: `store.ts:576:setLanguages` [] returns the same doc; nothing changes; `FormSettings.tsx:128:add` blank code: sets 'Enter a language code, such as fr or pt-BR.'; `FormSettings.tsx:163:remove` no argument or undefined, with 2+ languages: writes a copy with nothing removed; `Binding.tsx:191:commit` blank draft: reverts draft to current key; no rename; `store.ts:557:setTranslation` empty text: deletes the entry and returns a new doc
- invalid input: `store.ts:576:setLanguages` null list throws TypeError; unknown default replaced by first language's tag; `FormSettings.tsx:128:add` non-matching code: sets an error (script-subtag message if more than two hyphen parts); `FormSettings.tsx:163:remove` out-of-range index with 2+ languages: writes an unchanged copy; `Binding.tsx:191:commit` any non-blank string differing from the current key is accepted and renamed; `store.ts:557:setTranslation` unknown language gets a new bundle; non-object translations or bundle replaced
- boundary: single or duplicate entry: `store.ts:576:setLanguages` one-item list is stored; duplicate tags are stored without a check; `FormSettings.tsx:128:add` duplicate tag, ignoring case: sets '<tag> is already in the list.'; `FormSettings.tsx:163:remove` only one language: does nothing; `Binding.tsx:191:commit` trimmed draft equals current key: reverts; no rename; `store.ts:557:setTranslation` same text as held: still returns a new doc
- language tag / units: `store.ts:576:setLanguages` compares the default with full tags, case-sensitively; `FormSettings.tsx:128:add` ' PT-br ' becomes code pt, dialect BR, bidi ltr; `FormSettings.tsx:163:remove` zero-based index; 0 removes the first; `Binding.tsx:191:commit` carries old text per language tag only where the new key has no text; `store.ts:557:setTranslation` language string used as the bundle key unchanged

### G0031.R (residual): job:D0014>none

Anchor `packages/designer/src/panels/FormSettings.tsx:128:add`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:191:commit`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:163:remove`
- DIFFERENT `packages/designer/src/store.ts:557:setTranslation`

Predicted table (sonnet):

- empty ('' code, draft or text; position 0): `FormSettings.tsx:128:add` 'Enter a language code, such as fr or pt-BR.'; `Binding.tsx:191:commit` draft reverts; no rename; `store.ts:557:setTranslation` entry deleted; new document returned; `FormSettings.tsx:163:remove` removes first language if more than one
- whitespace-only text: `FormSettings.tsx:128:add` same enter-a-code error; `Binding.tsx:191:commit` draft reverts; `store.ts:557:setTranslation` stored as given; `FormSettings.tsx:163:remove` not applicable
- invalid (zh-Hans-CN; arbitrary key; unknown language; out-of-range index): `FormSettings.tsx:128:add` script-subtag error; `Binding.tsx:191:commit` any new trimmed key accepted; `store.ts:557:setTranslation` new bundle created (empty if text is ''); `FormSettings.tsx:163:remove` list written with nothing removed, if more than one
- duplicate, unchanged or last item: `FormSettings.tsx:128:add` '<tag> is already in the list.' (case ignored); `Binding.tsx:191:commit` same key: draft reverts; `store.ts:557:setTranslation` same text: still returns new document; `FormSettings.tsx:163:remove` one language left: nothing
- case and units (' FR-ca '; ' k '; language code; index): `FormSettings.tsx:128:add` adds code 'fr', dialect 'CA', bidi 'ltr'; `Binding.tsx:191:commit` trimmed to 'k'; `store.ts:557:setTranslation` language and key used verbatim; `FormSettings.tsx:163:remove` zero-based index

### G0031.R.R (residual): job:D0014>none

Anchor `packages/designer/src/store.ts:557:setTranslation`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:191:commit`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:163:remove`

Predicted table (sonnet):

- empty input: `store.ts:557:setTranslation` text '': deletes entry and commits a new document; `FormSettings.tsx:163:remove` position 0 removes the first language; `Binding.tsx:191:commit` blank draft reverts to current key
- invalid input: `store.ts:557:setTranslation` unknown language gets a new bundle; non-object bundles replaced; `FormSettings.tsx:163:remove` out of range: writes an equal copy of the list; `Binding.tsx:191:commit` any other non-blank string accepted
- boundary: unchanged / last item: `store.ts:557:setTranslation` same text still commits a new document; `FormSettings.tsx:163:remove` one language left: nothing; `Binding.tsx:191:commit` draft equal to current key: reverts
- whitespace: `store.ts:557:setTranslation` whitespace text stored as is; `FormSettings.tsx:163:remove` not applicable; `Binding.tsx:191:commit` draft trimmed
- language / units: `store.ts:557:setTranslation` per language code; `FormSettings.tsx:163:remove` zero-based index; `Binding.tsx:191:commit` carries old text per language tag where new key is empty

### G0031.R.R.R (residual): job:D0014>none

Anchor `packages/designer/src/panels/Binding.tsx:191:commit`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:163:remove`

Predicted table (sonnet):

- empty (blank draft / position 0 with one language): `Binding.tsx:191:commit` draft reverted; no rename; `FormSettings.tsx:163:remove` no-op
- invalid (draft equals current key / out-of-range index with several languages): `Binding.tsx:191:commit` draft reverted; no rename; `FormSettings.tsx:163:remove` setLanguages with an unchanged copy
- boundary (new key / position 0 with two languages): `Binding.tsx:191:commit` onRename(trimmed, carried); `FormSettings.tsx:163:remove` setLanguages with only the second language
- new key already has text in a language / negative index with several languages: `Binding.tsx:191:commit` that language omitted from carried; rename proceeds; `FormSettings.tsx:163:remove` setLanguages with an unchanged copy

### G0032 (group): job:D0014>text

Anchor `packages/designer/src/language.ts:3:nameOf`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:51:keyMaker`
- DIFFERENT `packages/designer/src/panels/translations.ts:16:textFor`

### G0032.R (residual): job:D0014>text

Anchor `packages/designer/src/panels/translations.ts:16:textFor`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ListLabelTranslations.tsx:51:keyMaker`

### G0032.R.R (residual): job:D0014>text

Anchor `packages/designer/src/panels/ListLabelTranslations.tsx:51:keyMaker`. 0 SAME, 0 VARIANT, 0 DIFFERENT.


### G0033 (group): job:D0015>boolean

Anchor `packages/designer/src/dnd.ts:22:contains`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:159:onStartSide`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:26:samePlace`

Predicted table (sonnet):

- null or undefined rect/child: `dnd.ts:22:contains` TypeError; `SelectionLayer.tsx:26:samePlace` true if a === b (both undefined or both null), else false; `dnd.ts:159:onStartSide` TypeError
- NaN coordinate or field: `dnd.ts:22:contains` false; `SelectionLayer.tsx:26:samePlace` false; `dnd.ts:159:onStartSide` false
- zero-size rect at its own position: `dnd.ts:22:contains` true; `SelectionLayer.tsx:26:samePlace` true against an identical rect; `dnd.ts:159:onStartSide` x = left: false
- boundary: edge or middle: `dnd.ts:22:contains` point on any edge: true; `SelectionLayer.tsx:26:samePlace` any difference, however small: false; `dnd.ts:159:onStartSide` x exactly at the middle: false
- direction / units: `dnd.ts:22:contains` rect units; no direction handling; `SelectionLayer.tsx:26:samePlace` exact equality; no tolerance; `dnd.ts:159:onStartSide` rtl: true right of middle; otherwise true left of middle

### G0033.R (residual): job:D0015>boolean

Anchor `packages/designer/src/panels/SelectionLayer.tsx:26:samePlace`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:159:onStartSide`

Predicted table (sonnet):

- both arguments missing (undefined): `SelectionLayer.tsx:26:samePlace` true; `dnd.ts:159:onStartSide` TypeError (child.rect)
- first argument a value, second missing: `SelectionLayer.tsx:26:samePlace` false; `dnd.ts:159:onStartSide` x undefined: false
- NaN numeric input: `SelectionLayer.tsx:26:samePlace` NaN field: false; `dnd.ts:159:onStartSide` NaN x: false
- boundary: exact equality or exact middle: `SelectionLayer.tsx:26:samePlace` identical rects: true; `dnd.ts:159:onStartSide` x equals middle: false (ltr and rtl)
- zero-width rect: `SelectionLayer.tsx:26:samePlace` two identical zero-width rects: true; `dnd.ts:159:onStartSide` ltr: x < left; rtl: x > left
- units and direction: `SelectionLayer.tsx:26:samePlace` exact comparison, no tolerance or direction; sub-pixel difference: false; `dnd.ts:159:onStartSide` rect units; rtl with x right of middle: true

### G0034 (group), counted: job:D0015>collection

Anchor `packages/designer/src/dnd.ts:73:inOneRow`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:114:visualRows` (run: CONFIRMED)
- VARIANT `packages/designer/src/dnd.ts:134:bandAt` (run: CONFIRMED)
- DIFFERENT `packages/designer/src/geometry.ts:85:toLocal` (run: CONFIRMED)

Predicted table (sonnet):

- empty input (toLocal: point 0,0): `dnd.ts:73:inOneRow` [] (same array); `dnd.ts:134:bandAt` undefined; `dnd.ts:114:visualRows` []; `geometry.ts:85:toLocal` [-origin.x,-origin.y]
- single group: `dnd.ts:73:inOneRow` all children; `dnd.ts:134:bandAt` that band; `dnd.ts:114:visualRows` lines split by centre tolerance; `geometry.ts:85:toLocal` n/a
- several groups, point outside all: `dnd.ts:73:inOneRow` vertically nearest group; `dnd.ts:134:bandAt` vertically nearest band; `dnd.ts:114:visualRows` n/a (no point); `geometry.ts:85:toLocal` [clientX-origin.x, clientY-origin.y]
- two groups span y, x inside only the second: `dnd.ts:73:inOneRow` second group; `dnd.ts:134:bandAt` first band; `dnd.ts:114:visualRows` n/a (no point); `geometry.ts:85:toLocal` [clientX-origin.x, clientY-origin.y]
- NaN y: `dnd.ts:73:inOneRow` first group (all children if one group); `dnd.ts:134:bandAt` first band; `dnd.ts:114:visualRows` n/a (no point); `geometry.ts:85:toLocal` [clientX-origin.x, NaN]
- zero-height rectangles with different centres: `dnd.ts:73:inOneRow` groups by row id regardless of height; `dnd.ts:134:bandAt` containing or nearest band; `dnd.ts:114:visualRows` separate lines; `geometry.ts:85:toLocal` n/a

### G0034.R (residual): job:D0015>collection

Anchor `packages/designer/src/dnd.ts:114:visualRows`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:85:toLocal`

Predicted table (sonnet):

- empty / zero input: `dnd.ts:114:visualRows` []; `geometry.ts:85:toLocal` point (0,0): [-origin.x,-origin.y]
- null input: `dnd.ts:114:visualRows` TypeError; `geometry.ts:85:toLocal` TypeError for null origin
- NaN values: `dnd.ts:114:visualRows` a NaN-centred child gets its own band; `geometry.ts:85:toLocal` NaN propagates
- zero-height boundary: `dnd.ts:114:visualRows` same band only if centres are equal; `geometry.ts:85:toLocal` n/a (no heights)
- centre difference exactly half the shorter height: `dnd.ts:114:visualRows` same band; `geometry.ts:85:toLocal` n/a (no heights)

### G0035 (group): job:D0015>number

Anchor `packages/designer/src/dnd.ts:329:start`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:330:end`

Predicted table (sonnet):

- LTR {left:10,width:5}: `dnd.ts:329:start` 10; `dnd.ts:330:end` 15
- RTL {left:10,width:5}: `dnd.ts:329:start` 15; `dnd.ts:330:end` 10
- zero width {left:10,width:0}: `dnd.ts:329:start` 10; `dnd.ts:330:end` 10
- negative width, LTR {left:10,width:-5}: `dnd.ts:329:start` 10; `dnd.ts:330:end` 5
- null rect: `dnd.ts:329:start` TypeError; `dnd.ts:330:end` TypeError

### G0036 (group), counted: job:D0015>record

Anchor `packages/designer/src/panels/Canvas.tsx:407:resolveRelease`. 0 SAME, 3 VARIANT, 6 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:118:currentSize` (run: BLOCKED)
- DIFFERENT `packages/designer/src/dnd.ts:164:parentAt` (run: BLOCKED)
- VARIANT `packages/designer/src/dnd.ts:184:resolveDrop` (run: BLOCKED)
- DIFFERENT `packages/designer/src/dnd.ts:297:spanOf` (run: BLOCKED)
- DIFFERENT `packages/designer/src/dnd.ts:304:boxOf` (run: BLOCKED)
- VARIANT `packages/designer/src/dnd.ts:379:resolveTreeDrop` (run: BLOCKED)
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:32:keepIfSame` (run: BLOCKED)
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/Tree.tsx:258:resolveRelease` (run: BLOCKED)

Predicted table (sonnet):

- empty (no surface/list/rows/children): `Canvas.tsx:407:resolveRelease` undefined; `Tree.tsx:258:resolveRelease` undefined; `dnd.ts:297:spanOf` parent.rect; `dnd.ts:379:resolveTreeDrop` undefined; `dnd.ts:184:resolveDrop` undefined; `dnd.ts:304:boxOf` undefined; `PanelResize.tsx:118:currentSize` last size state; `SelectionLayer.tsx:32:keepIfSame` undefined (both undefined); `dnd.ts:164:parentAt` undefined; `SelectionLayer.tsx:36:frameStyle` TypeError (undefined box)
- point outside everything: `Canvas.tsx:407:resolveRelease` undefined; `Tree.tsx:258:resolveRelease` undefined; `dnd.ts:297:spanOf` n/a (no point); `dnd.ts:379:resolveTreeDrop` undefined; `dnd.ts:184:resolveDrop` undefined; `dnd.ts:304:boxOf` n/a (no point); `PanelResize.tsx:118:currentSize` n/a (no point); `SelectionLayer.tsx:32:keepIfSame` n/a (no point); `dnd.ts:164:parentAt` undefined; `SelectionLayer.tsx:36:frameStyle` n/a (no point)
- point over a valid target: `Canvas.tsx:407:resolveRelease` {parentKey,index}; `Tree.tsx:258:resolveRelease` {parentKey,index}; `dnd.ts:297:spanOf` n/a (no point); `dnd.ts:379:resolveTreeDrop` {parentKey,index,mode,rowKey}; `dnd.ts:184:resolveDrop` {parentKey,index,indicator,orientation,empty}; `dnd.ts:304:boxOf` n/a (no point); `PanelResize.tsx:118:currentSize` n/a (no point); `SelectionLayer.tsx:32:keepIfSame` n/a (no point); `dnd.ts:164:parentAt` deepest containing container; `SelectionLayer.tsx:36:frameStyle` n/a (no point)
- x left of the list, y on a row: `Canvas.tsx:407:resolveRelease` undefined if outside every container; `Tree.tsx:258:resolveRelease` undefined; `dnd.ts:297:spanOf` n/a; `dnd.ts:379:resolveTreeDrop` target (x not taken); `dnd.ts:184:resolveDrop` undefined if outside every container; `dnd.ts:304:boxOf` n/a; `PanelResize.tsx:118:currentSize` n/a; `SelectionLayer.tsx:32:keepIfSame` n/a; `dnd.ts:164:parentAt` undefined if outside every container; `SelectionLayer.tsx:36:frameStyle` n/a
- preview mode: `Canvas.tsx:407:resolveRelease` undefined; `Tree.tsx:258:resolveRelease` not checked; resolves normally; `dnd.ts:297:spanOf` n/a; `dnd.ts:379:resolveTreeDrop` n/a; `dnd.ts:184:resolveDrop` n/a; `dnd.ts:304:boxOf` n/a; `PanelResize.tsx:118:currentSize` n/a; `SelectionLayer.tsx:32:keepIfSame` n/a; `dnd.ts:164:parentAt` n/a; `SelectionLayer.tsx:36:frameStyle` n/a
- ordinary rectangle or layout input: `Canvas.tsx:407:resolveRelease` n/a (takes a point); `Tree.tsx:258:resolveRelease` n/a (takes a point); `dnd.ts:297:spanOf` parent.rect if first child's row equals parent's; else bounding box; `dnd.ts:379:resolveTreeDrop` n/a (takes a point); `dnd.ts:184:resolveDrop` n/a (takes a point); `dnd.ts:304:boxOf` bounding box; `PanelResize.tsx:118:currentSize` measured {width,max}; `SelectionLayer.tsx:32:keepIfSame` previous if samePlace, else next; `dnd.ts:164:parentAt` n/a (takes a point); `SelectionLayer.tsx:36:frameStyle` {top,left,width,height}

### G0036.R (residual), counted: job:D0015>record

Anchor `packages/designer/src/dnd.ts:304:boxOf`. 0 SAME, 1 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:118:currentSize` (run: BLOCKED)
- DIFFERENT `packages/designer/src/dnd.ts:164:parentAt` (run: CONFIRMED)
- VARIANT `packages/designer/src/dnd.ts:297:spanOf` (run: CONFIRMED) — note: spanOf does more: it takes the parent, whose rect is the fallback (boxOf fixes undefined) and is also returned when the first child shares the parent's row.
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:32:keepIfSame` (run: CONFIRMED)
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle` (run: CONFIRMED)

Predicted table (sonnet):

- empty / absent input: `dnd.ts:304:boxOf` undefined; `dnd.ts:297:spanOf` parent.rect; `dnd.ts:164:parentAt` undefined; `SelectionLayer.tsx:36:frameStyle` TypeError for undefined box; `PanelResize.tsx:118:currentSize` last size state when elements are missing; `SelectionLayer.tsx:32:keepIfSame` both undefined: undefined
- null input: `dnd.ts:304:boxOf` TypeError; `dnd.ts:297:spanOf` TypeError for null children; `dnd.ts:164:parentAt` TypeError for null candidates; `SelectionLayer.tsx:36:frameStyle` TypeError; `PanelResize.tsx:118:currentSize` null ref: last size state; `SelectionLayer.tsx:32:keepIfSame` depends on samePlace
- children in another row than parent: `dnd.ts:304:boxOf` bounding box; `dnd.ts:297:spanOf` bounding box; `dnd.ts:164:parentAt` deepest allowed container holding the point, else undefined; `SelectionLayer.tsx:36:frameStyle` copy of the given rect; `PanelResize.tsx:118:currentSize` measured Size, else last size; `SelectionLayer.tsx:32:keepIfSame` previous if same place, else next
- first child in parent's row (including both undefined): `dnd.ts:304:boxOf` bounding box; `dnd.ts:297:spanOf` parent.rect; `dnd.ts:164:parentAt` row ignored; `SelectionLayer.tsx:36:frameStyle` row n/a; `PanelResize.tsx:118:currentSize` row n/a; `SelectionLayer.tsx:32:keepIfSame` row n/a
- fallback value: empty children, parent rect {top:1,left:2,width:3,height:4}: `dnd.ts:304:boxOf` undefined; `dnd.ts:297:spanOf` {top:1,left:2,width:3,height:4}; `dnd.ts:164:parentAt` n/a; `SelectionLayer.tsx:36:frameStyle` given that rect: same four values; `PanelResize.tsx:118:currentSize` n/a; `SelectionLayer.tsx:32:keepIfSame` n/a
- NaN / negative dimensions: `dnd.ts:304:boxOf` flow into the box; NaN propagates; `dnd.ts:297:spanOf` as boxOf in another row; else parent.rect; `dnd.ts:164:parentAt` depends on contains; `SelectionLayer.tsx:36:frameStyle` copied unchanged; `PanelResize.tsx:118:currentSize` zero or negative width: last size; `SelectionLayer.tsx:32:keepIfSame` depends on samePlace; manifest says NaN gives next

### G0036.R.R (residual): job:D0015>record

Anchor `packages/designer/src/PanelResize.tsx:118:currentSize`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:164:parentAt`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:32:keepIfSame`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle`

Predicted table (sonnet):

- empty: `PanelResize.tsx:118:currentSize` no elements: last size; `SelectionLayer.tsx:36:frameStyle` zero box: {top:0,left:0,width:0,height:0}; `dnd.ts:164:parentAt` no candidates: undefined; `SelectionLayer.tsx:32:keepIfSame` both undefined: undefined
- null primary input: `PanelResize.tsx:118:currentSize` null ref: last size; `SelectionLayer.tsx:36:frameStyle` TypeError; `dnd.ts:164:parentAt` TypeError; `SelectionLayer.tsx:32:keepIfSame` both null: null
- valid input: `PanelResize.tsx:118:currentSize` measured size; `SelectionLayer.tsx:36:frameStyle` style object with the box's four values; `dnd.ts:164:parentAt` deepest allowed container holding the point; `SelectionLayer.tsx:32:keepIfSame` previous if same place, else next
- out of range or NaN: `PanelResize.tsx:118:currentSize` last size if measure returns null or undefined; `SelectionLayer.tsx:36:frameStyle` values copied unchanged; `dnd.ts:164:parentAt` point outside all containers: undefined; `SelectionLayer.tsx:32:keepIfSame` NaN fields: next, assuming samePlace uses exact equality

### G0036.R.R.R (residual): job:D0015>record

Anchor `packages/designer/src/dnd.ts:164:parentAt`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:32:keepIfSame`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle`

Predicted table (sonnet):

- empty (both undefined / undefined box / no candidates): `SelectionLayer.tsx:32:keepIfSame` undefined; `SelectionLayer.tsx:36:frameStyle` throws TypeError; `dnd.ts:164:parentAt` undefined
- one side missing (previous undefined / null box / null candidates): `SelectionLayer.tsx:32:keepIfSame` next, assuming samePlace returns false; `SelectionLayer.tsx:36:frameStyle` throws TypeError; `dnd.ts:164:parentAt` throws TypeError
- NaN coordinates: `SelectionLayer.tsx:32:keepIfSame` next, assuming samePlace compares exactly; `SelectionLayer.tsx:36:frameStyle` NaN copied into style; `dnd.ts:164:parentAt` undefined, assuming contains rejects NaN
- boundary (equal rects / zero-size box / equal-depth containers both hit): `SelectionLayer.tsx:32:keepIfSame` previous, assuming samePlace returns true; `SelectionLayer.tsx:36:frameStyle` style with zero width and height; `dnd.ts:164:parentAt` first such candidate
- units: `SelectionLayer.tsx:32:keepIfSame` returns one input object unchanged; `SelectionLayer.tsx:36:frameStyle` unitless numbers copied; `dnd.ts:164:parentAt` rect coordinate units

### G0036.R.R.R.R (residual): job:D0015>record

Anchor `packages/designer/src/panels/SelectionLayer.tsx:32:keepIfSame`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle`

Predicted table (sonnet):

- all arguments undefined: `SelectionLayer.tsx:32:keepIfSame` undefined; `SelectionLayer.tsx:36:frameStyle` throws TypeError
- all arguments null (outside the type): `SelectionLayer.tsx:32:keepIfSame` null; `SelectionLayer.tsx:36:frameStyle` throws TypeError
- previous undefined, next a rect (frameStyle given next): `SelectionLayer.tsx:32:keepIfSame` next, assuming samePlace returns false (samePlace not shown); `SelectionLayer.tsx:36:frameStyle` new object with next's top, left, width, height
- previous a rect, next undefined (frameStyle given next): `SelectionLayer.tsx:32:keepIfSame` undefined, assuming samePlace returns false; `SelectionLayer.tsx:36:frameStyle` throws TypeError
- two distinct objects with equal geometry (frameStyle given next): `SelectionLayer.tsx:32:keepIfSame` previous reference, assuming samePlace returns true; `SelectionLayer.tsx:36:frameStyle` new object with next's four values
- different geometry, including sub-pixel difference (frameStyle given next): `SelectionLayer.tsx:32:keepIfSame` next, assuming samePlace compares exactly; `SelectionLayer.tsx:36:frameStyle` new object with next's four values, unrounded
- zero or negative values, previous equal to next: `SelectionLayer.tsx:32:keepIfSame` previous, assuming samePlace returns true; `SelectionLayer.tsx:36:frameStyle` values copied unchanged
- NaN fields in both: `SelectionLayer.tsx:32:keepIfSame` depends on samePlace; next if it compares with ===; `SelectionLayer.tsx:36:frameStyle` NaN copied unchanged

### G0037 (group), counted: job:D0016>none

Anchor `packages/designer/src/drag.ts:183:onCancel`. 0 SAME, 2 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:550:onKeyDown`
- DIFFERENT `packages/designer/src/drag.ts:118:onMove`
- DIFFERENT `packages/designer/src/drag.ts:133:onUp`
- VARIANT `packages/designer/src/drag.ts:178:onKeyDown`
- VARIANT `packages/designer/src/drag.ts:193:lost`
- DIFFERENT `packages/designer/src/drag.ts:79:begin`

Predicted table (sonnet):

- nothing pending: `drag.ts:183:onCancel` abandon returns; nothing changes; `drag.ts:79:begin` records the press and resets moved/abandoned; `drag.ts:133:onUp` no commit; sets swallowClick from moved or abandoned, clears abandoned, cancels; `drag.ts:178:onKeyDown` Escape: abandon returns; nothing changes; `drag.ts:193:lost` returns; `drag.ts:118:onMove` returns; `Designer.tsx:550:onKeyDown` depends on key and selection, not on a pending press
- pending, moved, matching trigger: `drag.ts:183:onCancel` swallowClick = true, abandoned = true, drag cleared; `drag.ts:79:begin` ignored; `drag.ts:133:onUp` commits if a zone resolves; swallowClick = true; clears drag; `drag.ts:178:onKeyDown` Escape: swallowClick = true, abandoned = true, drag cleared; `drag.ts:193:lost` abandoned = true, drag cleared; swallowClick untouched; `drag.ts:118:onMove` updates position and drag state; `Designer.tsx:550:onKeyDown` Escape with selection while dragging: ignored
- pending, never moved: `drag.ts:183:onCancel` swallowClick = false, abandoned = false, cleared; `drag.ts:79:begin` ignored; `drag.ts:133:onUp` no commit; swallowClick = earlier abandoned value; cleared; `drag.ts:178:onKeyDown` Escape: swallowClick = false, abandoned = false, cleared; `drag.ts:193:lost` abandoned = false, cleared; swallowClick untouched; `drag.ts:118:onMove` under 4px: ignored; 4px or more: starts the drag; `Designer.tsx:550:onKeyDown` Escape with selection and not dragging: clears selection
- other pointer id or other key: `drag.ts:183:onCancel` other pointer id: ignored; `drag.ts:79:begin` second press while pending: ignored; `drag.ts:133:onUp` other pointer id: ignored; `drag.ts:178:onKeyDown` non-Escape key: ignored; `drag.ts:193:lost` no filter; abandons any pending press; `drag.ts:118:onMove` other pointer id: ignored; `Designer.tsx:550:onKeyDown` unmatched key: nothing; Ctrl/Meta+Z or Y: undo/redo
- null event: `drag.ts:183:onCancel` pending: depends on pointerOf (not shown); nothing pending: no-op; `drag.ts:79:begin` nothing pending: TypeError; pending: ignored; `drag.ts:133:onUp` TypeError at event.clientX unless pointerOf throws or filters first; `drag.ts:178:onKeyDown` TypeError; `drag.ts:193:lost` argument ignored; `drag.ts:118:onMove` nothing pending: returns; pending: depends on pointerOf, then TypeError if it matches; `Designer.tsx:550:onKeyDown` TypeError

### G0037.R (residual): job:D0016>none

Anchor `packages/designer/src/drag.ts:133:onUp`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:550:onKeyDown`
- DIFFERENT `packages/designer/src/drag.ts:118:onMove`
- DIFFERENT `packages/designer/src/drag.ts:79:begin`

Predicted table (sonnet):

- no pending press: `drag.ts:133:onUp` no commit; swallowClick = moved or abandoned; abandoned cleared; cancel(); `drag.ts:118:onMove` returns; `drag.ts:79:begin` records press and position; moved and abandoned set false; `Designer.tsx:550:onKeyDown` not consulted; handles the key normally
- pending press, other pointer id: `drag.ts:133:onUp` returns; `drag.ts:118:onMove` returns; `drag.ts:79:begin` returns (any press while one is pending); `Designer.tsx:550:onKeyDown` not applicable: no pointer check
- same pointer, travel under 4px, not yet dragging: `drag.ts:133:onUp` no commit; swallowClick = abandoned; cancel(); `drag.ts:118:onMove` returns; `drag.ts:79:begin` returns; `Designer.tsx:550:onKeyDown` not applicable: keyboard only
- travel exactly 4px or more: `drag.ts:133:onUp` if already moved: resolves zones, commits if a target is found; cancel(); `drag.ts:118:onMove` starts drag, increments id, publishes state; `drag.ts:79:begin` returns if pending; `Designer.tsx:550:onKeyDown` not applicable: keyboard only
- NaN client coordinates: `drag.ts:133:onUp` uses last position in at.current; `drag.ts:118:onMove` NaN travel passes the threshold test; drag starts and NaN position is published; `drag.ts:79:begin` stores NaN if no press is pending; `Designer.tsx:550:onKeyDown` not applicable: no coordinates
- null event: `drag.ts:133:onUp` TypeError; `drag.ts:118:onMove` no press: returns; pending press: TypeError expected via pointerOf (not shown); `drag.ts:79:begin` pending press: returns; otherwise TypeError; `Designer.tsx:550:onKeyDown` TypeError
- units: `drag.ts:133:onUp` client pixels; `drag.ts:118:onMove` client pixels, Euclidean threshold; `drag.ts:79:begin` client pixels; `Designer.tsx:550:onKeyDown` none

### G0037.R.R (residual): job:D0016>none

Anchor `packages/designer/src/drag.ts:118:onMove`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:550:onKeyDown`
- DIFFERENT `packages/designer/src/drag.ts:79:begin`

Predicted table (sonnet):

- empty state: `drag.ts:118:onMove` no pending press: returns; `Designer.tsx:550:onKeyDown` no selection: Delete, Backspace, Escape do nothing; `drag.ts:79:begin` no pending press: records one
- null event: `drag.ts:118:onMove` returns if no press; otherwise depends on pointerOf; `Designer.tsx:550:onKeyDown` TypeError; `drag.ts:79:begin` returns if pending; otherwise TypeError
- invalid / mismatched: `drag.ts:118:onMove` other pointer id ignored; `Designer.tsx:550:onKeyDown` typing field, open dialog, preview or non-Element target ignored; `drag.ts:79:begin` ignored if a press is pending
- 4 px threshold: `drag.ts:118:onMove` before drag starts, travel below THRESHOLD ignored; at or above starts drag; `Designer.tsx:550:onKeyDown` not applicable; `drag.ts:79:begin` no threshold; stores client x, y
- Escape while dragging: `drag.ts:118:onMove` not handled; `Designer.tsx:550:onKeyDown` selection kept; `drag.ts:79:begin` not handled

### G0037.R.R.R (residual): job:D0016>none

Anchor `packages/designer/src/Designer.tsx:550:onKeyDown`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:79:begin`

Predicted table (sonnet):

- null event: `drag.ts:79:begin` no-op if a press is pending, else throws TypeError; `Designer.tsx:550:onKeyDown` throws TypeError
- empty (no pointerId / non-Element target): `drag.ts:79:begin` pending press with pointerId from pointerOf (0 per manifest), if none pending; `Designer.tsx:550:onKeyDown` no action
- ignored state (press already pending / typing field, open dialog or preview): `drag.ts:79:begin` no-op; `Designer.tsx:550:onKeyDown` no action
- valid (first press / Delete with selection): `drag.ts:79:begin` records pending press and position; resets moved and abandoned; `Designer.tsx:550:onKeyDown` preventDefault, removes selection, announces
- units: `drag.ts:79:begin` client pixels; `Designer.tsx:550:onKeyDown` none

### G0038 (group), counted: job:D0017>none+stem:cancel

Anchor `packages/designer/src/drag.ts:171:abandon`. 0 SAME, 2 VARIANT, 5 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:107:commitDrop`
- DIFFERENT `packages/designer/src/PanelResize.tsx:128:cancel`
- VARIANT `packages/designer/src/drag.ts:112:cancel`
- VARIANT `packages/designer/src/drag.ts:183:onCancel`
- DIFFERENT `packages/designer/src/panels/Canvas.tsx:331:refresh`
- DIFFERENT `packages/designer/src/snapshot.ts:18:takeSnapshot`
- DIFFERENT `packages/designer/src/snapshot.ts:26:clearSnapshot`

Predicted table (sonnet):

- nothing pending or active: `drag.ts:171:abandon` returns; `Designer.tsx:107:commitDrop` does not consult pending state; acts on its arguments; `PanelResize.tsx:128:cancel` returns; `snapshot.ts:18:takeSnapshot` measures; stores if truthy; `drag.ts:112:cancel` clears pending and moved; sets state undefined; `drag.ts:183:onCancel` abandon returns; `snapshot.ts:26:clearSnapshot` sets snapshot undefined; `Canvas.tsx:331:refresh` calls takeSnapshot(captured dragId)
- active and moved: `drag.ts:171:abandon` swallowClick = true, abandoned = true, cleared; `Designer.tsx:107:commitDrop` adds or moves component; announces on success; `PanelResize.tsx:128:cancel` restores original width unsaved; releases capture if held; `snapshot.ts:18:takeSnapshot` replaces snapshot if measure is truthy; `drag.ts:112:cancel` cleared; swallowClick and abandoned untouched; `drag.ts:183:onCancel` matching id: same as abandon; `snapshot.ts:26:clearSnapshot` sets snapshot undefined; `Canvas.tsx:331:refresh` takes a new snapshot
- other pointer id: `drag.ts:171:abandon` no input; abandons any pending press; `Designer.tsx:107:commitDrop` no pointer input; `PanelResize.tsx:128:cancel` no input; cancels the active resize; `snapshot.ts:18:takeSnapshot` no pointer input; `drag.ts:112:cancel` no input; clears; `drag.ts:183:onCancel` ignored; `snapshot.ts:26:clearSnapshot` no input; clears snapshot; `Canvas.tsx:331:refresh` no input; takes snapshot
- invalid or failed operation: `drag.ts:171:abandon` no input; `Designer.tsx:107:commitDrop` undefined source/target: TypeError; add/move returns false: no announcement; `PanelResize.tsx:128:cancel` capture not held: no release; `snapshot.ts:18:takeSnapshot` falsy measure: previous snapshot kept; `drag.ts:112:cancel` no input; `drag.ts:183:onCancel` null event while pending: depends on pointerOf (not shown); `snapshot.ts:26:clearSnapshot` no input; `Canvas.tsx:331:refresh` no checks

### G0038.R (residual), counted: job:D0017>none+stem:cancel

Anchor `packages/designer/src/snapshot.ts:18:takeSnapshot`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:107:commitDrop`
- DIFFERENT `packages/designer/src/PanelResize.tsx:128:cancel`
- VARIANT `packages/designer/src/panels/Canvas.tsx:331:refresh` — note: packages/designer/src/snapshot.ts:18:takeSnapshot does more: it accepts any dragId, while refresh fixes it to the captured one.
- DIFFERENT `packages/designer/src/snapshot.ts:26:clearSnapshot`

Predicted table (sonnet):

- no arguments or no active state: `snapshot.ts:18:takeSnapshot` calls measureNow(undefined); sets only a truthy result; `Canvas.tsx:331:refresh` not registered when dragId is undefined (per manifest; registration not shown); `snapshot.ts:26:clearSnapshot` snapshot set to undefined; `PanelResize.tsx:128:cancel` no active drag: nothing; `Designer.tsx:107:commitDrop` TypeError
- measurement returns undefined: `snapshot.ts:18:takeSnapshot` previous snapshot kept; `Canvas.tsx:331:refresh` previous snapshot kept; `snapshot.ts:26:clearSnapshot` snapshot set to undefined; `PanelResize.tsx:128:cancel` not applicable: no measurement; `Designer.tsx:107:commitDrop` not applicable: no measurement
- measurement returns a snapshot: `snapshot.ts:18:takeSnapshot` snapshot replaced; `Canvas.tsx:331:refresh` snapshot replaced; `snapshot.ts:26:clearSnapshot` snapshot set to undefined; `PanelResize.tsx:128:cancel` not applicable: no measurement; `Designer.tsx:107:commitDrop` not applicable: no measurement
- boundary: id or index 0: `snapshot.ts:18:takeSnapshot` measures drag 0; `Canvas.tsx:331:refresh` captured 0: measures drag 0; `snapshot.ts:26:clearSnapshot` ignores input; clears; `PanelResize.tsx:128:cancel` active drag with pointer id 0: restores original width, releases capture if held; `Designer.tsx:107:commitDrop` index 0 passed to add or move
- caller passes an id other than the captured one: `snapshot.ts:18:takeSnapshot` measures the passed id; `Canvas.tsx:331:refresh` argument not accepted; measures the captured id; `snapshot.ts:26:clearSnapshot` ignores input; clears; `PanelResize.tsx:128:cancel` argument not accepted; `Designer.tsx:107:commitDrop` not applicable: takes source and target
- operation refused or invalid: `snapshot.ts:18:takeSnapshot` unknown id with falsy measurement: previous kept; `Canvas.tsx:331:refresh` stale id with falsy measurement: previous kept; `snapshot.ts:26:clearSnapshot` clears; `PanelResize.tsx:128:cancel` capture not held: width restored, no release; `Designer.tsx:107:commitDrop` add or move returns false: no announcement
- units: `snapshot.ts:18:takeSnapshot` none; `Canvas.tsx:331:refresh` none; `snapshot.ts:26:clearSnapshot` none; `PanelResize.tsx:128:cancel` pixels; `Designer.tsx:107:commitDrop` none

### G0038.R.R (residual): job:D0017>none+stem:cancel

Anchor `packages/designer/src/PanelResize.tsx:128:cancel`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:107:commitDrop`
- DIFFERENT `packages/designer/src/snapshot.ts:26:clearSnapshot`

Predicted table (sonnet):

- nothing active / empty: `PanelResize.tsx:128:cancel` nothing; `Designer.tsx:107:commitDrop` undefined source or target: TypeError; `snapshot.ts:26:clearSnapshot` snapshot set to undefined
- invalid / rejected: `PanelResize.tsx:128:cancel` capture not held: restores width without releasing; `Designer.tsx:107:commitDrop` add or move returns false: no announcement; `snapshot.ts:26:clearSnapshot` takes no input; sets undefined
- active operation: `PanelResize.tsx:128:cancel` clears drag, restores original width unsaved, releases capture; `Designer.tsx:107:commitDrop` adds or moves, then announces on success; `snapshot.ts:26:clearSnapshot` snapshot set to undefined
- boundary: zero: `PanelResize.tsx:128:cancel` original width 0 restored as 0; `Designer.tsx:107:commitDrop` index 0 passed through; `snapshot.ts:26:clearSnapshot` not applicable
- units: `PanelResize.tsx:128:cancel` pixels; `Designer.tsx:107:commitDrop` child index; `snapshot.ts:26:clearSnapshot` none

### G0038.R.R.R (residual): job:D0017>none+stem:cancel

Anchor `packages/designer/src/Designer.tsx:107:commitDrop`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/snapshot.ts:26:clearSnapshot`

Predicted table (sonnet):

- no arguments: `Designer.tsx:107:commitDrop` throws TypeError; `snapshot.ts:26:clearSnapshot` snapshot set to undefined
- valid new-component drop: `Designer.tsx:107:commitDrop` addComponent; announces '<label> added to <parentKey>.' if true; `snapshot.ts:26:clearSnapshot` arguments ignored; snapshot set to undefined
- valid move: `Designer.tsx:107:commitDrop` moveComponent; announces '<key> moved into <parentKey>.' if true; `snapshot.ts:26:clearSnapshot` arguments ignored; snapshot set to undefined
- rejected drop: `Designer.tsx:107:commitDrop` no announcement; `snapshot.ts:26:clearSnapshot` arguments ignored; snapshot set to undefined
- boundary (index 0): `Designer.tsx:107:commitDrop` 0 passed through; `snapshot.ts:26:clearSnapshot` arguments ignored; snapshot set to undefined

### G0039 (group), counted: job:D0017>number

Anchor `packages/designer/src/dnd.ts:275:documentIndex`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/designer/src/dnd.ts:291:indexInParent` (run: CONFIRMED) — note: Superset: packages/designer/src/dnd.ts:275:documentIndex does more. It takes draggedKey (with candidates and parentKey) and subtracts 1 when the dragged node under that parent precedes the target. indexInParent behaves as documentIndex wit…

Predicted table (sonnet):

- empty filtered, slot 0, no draggedKey: `dnd.ts:275:documentIndex` 0; `dnd.ts:291:indexInParent` 0
- non-empty filtered, slot 0, dragged node under parent: `dnd.ts:275:documentIndex` 0; `dnd.ts:291:indexInParent` 0
- negative slot (ordinary array): `dnd.ts:275:documentIndex` 0; `dnd.ts:291:indexInParent` 0
- slot greater than filtered.length: `dnd.ts:275:documentIndex` 0; `dnd.ts:291:indexInParent` 0
- non-integer slot, e.g. 1.5: `dnd.ts:275:documentIndex` 0; `dnd.ts:291:indexInParent` 0
- filtered null or undefined: `dnd.ts:275:documentIndex` throws TypeError; `dnd.ts:291:indexInParent` throws TypeError
- valid slot, preceding index 2, draggedKey undefined: `dnd.ts:275:documentIndex` 3; `dnd.ts:291:indexInParent` 3
- slot equals filtered.length, last index 4, no draggedKey: `dnd.ts:275:documentIndex` 5; `dnd.ts:291:indexInParent` 5
- preceding index 2, draggedKey empty string: `dnd.ts:275:documentIndex` 3; `dnd.ts:291:indexInParent` 3
- preceding index 2, draggedKey not found or under another parent: `dnd.ts:275:documentIndex` 3; `dnd.ts:291:indexInParent` 3
- preceding index 2, dragged node under parent at index 0 (superset input): `dnd.ts:275:documentIndex` 2; `dnd.ts:291:indexInParent` 3 (cannot receive draggedKey)
- preceding index 2, dragged node under parent at index 2 (target - 1): `dnd.ts:275:documentIndex` 2; `dnd.ts:291:indexInParent` 3
- preceding index 2, dragged node under parent at index 3 (equals target): `dnd.ts:275:documentIndex` 3; `dnd.ts:291:indexInParent` 3
- preceding index 2, dragged node under parent at index 5 (after target): `dnd.ts:275:documentIndex` 3; `dnd.ts:291:indexInParent` 3

### G0040 (group), counted: job:D0017>record

Anchor `packages/designer/src/panels/Tree.tsx:63:measureNow`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:321:barFor` (run: BLOCKED)
- VARIANT `packages/designer/src/panels/Canvas.tsx:307:measureNow` (run: BLOCKED)

Predicted table (sonnet):

- empty: missing element or no children: `Tree.tsx:63:measureNow` no list element: undefined; `Canvas.tsx:307:measureNow` no surface element: undefined; `dnd.ts:321:barFor` no children: bar at parent's start edge (row) or top (column)
- id 0 or -1, or slot past end: `Tree.tsx:63:measureNow` id stored unchecked; `Canvas.tsx:307:measureNow` id stored unchecked; `dnd.ts:321:barFor` slot past end: bar after last child
- normal output: `Tree.tsx:63:measureNow` {dragId, rows, origin}; `Canvas.tsx:307:measureNow` {dragId, candidates, origin}; `dnd.ts:321:barFor` Rect {top,left,width,height}
- node without element / duplicate key: `Tree.tsx:63:measureNow` missing node omitted, children still visited; first element wins for a duplicate; `Canvas.tsx:307:measureNow` decided by measureTree (not shown); `dnd.ts:321:barFor` no element lookup
- units / direction: `Tree.tsx:63:measureNow` viewport box minus list origin, unrounded; `Canvas.tsx:307:measureNow` decided by measureTree and originOf (not shown); `dnd.ts:321:barFor` rect units; bar BAR thick; row axis honours rtl

### G0041 (group): job:D0017>text

Anchor `packages/designer/src/keyboard.ts:104:describeMove`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:228:dragLabel`

Predicted table (sonnet):

- empty text (key ''; label ''): `keyboard.ts:104:describeMove` ' moved up.' for 'up'; `drag.ts:228:dragLabel` ''
- null input (key null with 'up'; source null): `keyboard.ts:104:describeMove` 'null moved up.'; `drag.ts:228:dragLabel` TypeError
- unknown direction or kind: `keyboard.ts:104:describeMove` undefined; `drag.ts:228:dragLabel` source.label
- normal ('a','left'; kind 'new'): `keyboard.ts:104:describeMove` 'a moved out one level.'; `drag.ts:228:dragLabel` source.def.label

### G0042 (group): job:D0018>boolean

Anchor `packages/designer/src/panels/Canvas.tsx:101:canvasSwallowsFocus`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Canvas.tsx:98:isOwnChrome`

Predicted table (sonnet):

- null: `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` false
- undefined (outside declared type): `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` false
- non-Element target (window, document, text node): `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` false
- Element outside any surface and any .fs-selection: `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` false
- Element in non-preview surface, not in .fs-selection: `Canvas.tsx:101:canvasSwallowsFocus` true; `Canvas.tsx:98:isOwnChrome` false
- Element is the non-preview surface itself, no .fs-selection ancestor: `Canvas.tsx:101:canvasSwallowsFocus` true; `Canvas.tsx:98:isOwnChrome` false
- Element in non-preview surface and in .fs-selection: `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` true
- Element is .fs-selection itself, in non-preview surface: `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` true
- Element in preview surface only, not in .fs-selection: `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` false
- Element in .fs-selection, outside any non-preview surface: `Canvas.tsx:101:canvasSwallowsFocus` false; `Canvas.tsx:98:isOwnChrome` true

### G0043 (group): job:D0018>record

Anchor `packages/designer/src/geometry.ts:61:measureIn`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:66:resizeParts`
- DIFFERENT `packages/designer/src/PanelResize.tsx:73:measure`
- DIFFERENT `packages/designer/src/geometry.ts:77:originOf`

Predicted table (sonnet):

- null input: `geometry.ts:61:measureIn` TypeError; `PanelResize.tsx:66:resizeParts` undefined (null handle); `geometry.ts:77:originOf` TypeError; `PanelResize.tsx:73:measure` TypeError
- target without layout (zero box): `geometry.ts:61:measureIn` width 0, height 0; top/left offset from surface; `PanelResize.tsx:66:resizeParts` {panel,canvas} if both found; `geometry.ts:77:originOf` {x:0,y:0}; `PanelResize.tsx:73:measure` undefined
- related element not found: `geometry.ts:61:measureIn` TypeError if null is passed; `PanelResize.tsx:66:resizeParts` undefined; `geometry.ts:77:originOf` TypeError if null is passed; `PanelResize.tsx:73:measure` n/a (receives found parts)
- fractional pixels (width 300.5, canvas 700): `geometry.ts:61:measureIn` width 300.5, unrounded; `PanelResize.tsx:66:resizeParts` {panel,canvas}; `geometry.ts:77:originOf` unrounded x,y; `PanelResize.tsx:73:measure` {width:301, max:560}
- bordered and scrolled surface: `geometry.ts:61:measureIn` subtracts border, adds scroll; `PanelResize.tsx:66:resizeParts` unaffected; `geometry.ts:77:originOf` adds border, subtracts scroll; `PanelResize.tsx:73:measure` unaffected

### G0043.R (residual): job:D0018>record

Anchor `packages/designer/src/PanelResize.tsx:73:measure`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:66:resizeParts`
- DIFFERENT `packages/designer/src/geometry.ts:77:originOf`

Predicted table (sonnet):

- null input: `PanelResize.tsx:73:measure` TypeError; `PanelResize.tsx:66:resizeParts` undefined; `geometry.ts:77:originOf` TypeError
- element without layout (zero box): `PanelResize.tsx:73:measure` undefined; `PanelResize.tsx:66:resizeParts` {panel,canvas} if both found; `geometry.ts:77:originOf` {x:0,y:0}
- missing panel or canvas: `PanelResize.tsx:73:measure` TypeError if the missing part is read (missing canvas with width>0, or missing panel); `PanelResize.tsx:66:resizeParts` undefined; `geometry.ts:77:originOf` n/a (single element)
- panel 300px, canvas 500px: `PanelResize.tsx:73:measure` {width:300,max:480}; `PanelResize.tsx:66:resizeParts` {panel,canvas}; `geometry.ts:77:originOf` for the panel: {x:left+clientLeft-scrollLeft,y:top+clientTop-scrollTop}
- panel 300px, canvas 100px: `PanelResize.tsx:73:measure` {width:300,max:240}; `PanelResize.tsx:66:resizeParts` {panel,canvas}; `geometry.ts:77:originOf` position only; widths ignored
- panel 300px, canvas 2000px: `PanelResize.tsx:73:measure` {width:300,max:560}; `PanelResize.tsx:66:resizeParts` {panel,canvas}; `geometry.ts:77:originOf` position only; widths ignored

### G0043.R.R (residual): job:D0018>record

Anchor `packages/designer/src/PanelResize.tsx:66:resizeParts`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:77:originOf`

Predicted table (sonnet):

- null element: `PanelResize.tsx:66:resizeParts` undefined; `geometry.ts:77:originOf` TypeError
- detached element without layout, border or scroll: `PanelResize.tsx:66:resizeParts` undefined if panel or canvas is not found; `geometry.ts:77:originOf` {x:0,y:0}
- empty controls id: `PanelResize.tsx:66:resizeParts` undefined; `geometry.ts:77:originOf` n/a (no such parameter)
- valid mounted element: `PanelResize.tsx:66:resizeParts` {panel,canvas}; `geometry.ts:77:originOf` {x,y} of its box
- bordered and scrolled element (pixels): `PanelResize.tsx:66:resizeParts` {panel,canvas} if both found; geometry ignored; `geometry.ts:77:originOf` {x:left+clientLeft-scrollLeft, y:top+clientTop-scrollTop}

### G0044 (group): job:D0018>text

Anchor `packages/designer/src/geometry.ts:32:keyFromEventTarget`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:37:rowFromEventTarget`

Predicted table (sonnet):

- null or non-Element: `geometry.ts:32:keyFromEventTarget` undefined; `geometry.ts:37:rowFromEventTarget` undefined
- no data-fs-key on self or ancestors: `geometry.ts:32:keyFromEventTarget` undefined; `geometry.ts:37:rowFromEventTarget` undefined
- closest has key='a', no row: `geometry.ts:32:keyFromEventTarget` 'a'; `geometry.ts:37:rowFromEventTarget` undefined
- closest has key='a', row='2': `geometry.ts:32:keyFromEventTarget` 'a'; `geometry.ts:37:rowFromEventTarget` '2'
- closest has key='', no row: `geometry.ts:32:keyFromEventTarget` ''; `geometry.ts:37:rowFromEventTarget` undefined
- row only on an ancestor above the closest keyed element: `geometry.ts:32:keyFromEventTarget` closest key; `geometry.ts:37:rowFromEventTarget` undefined

### G0045 (group): job:D0019>none

Anchor `packages/designer/src/store.ts:437:apply`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:98:registerZone`
- DIFFERENT `packages/designer/src/store.ts:422:batch`

Predicted table (sonnet):

- null or undefined function: `store.ts:437:apply` TypeError; `store.ts:422:batch` TypeError; label cleared if this call set it; `drag.ts:98:registerZone` stored as is; returns unregister function
- no-op callback or empty name: `store.ts:437:apply` same doc returned: nothing committed; `store.ts:422:batch` runs it, then clears label; `drag.ts:98:registerZone` empty name stored as an ordinary key
- nested or repeated call: `store.ts:437:apply` each changing call goes to commitDecided; `store.ts:422:batch` nested batch just runs inside the outer one; `drag.ts:98:registerZone` duplicate name overwrites, keeping its position
- callback throws: `store.ts:437:apply` propagates; nothing committed; `store.ts:422:batch` propagates; outer label cleared; `drag.ts:98:registerZone` resolver is not called at registration

### G0045.R (residual): job:D0019>none

Anchor `packages/designer/src/store.ts:422:batch`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:98:registerZone`

Predicted table (sonnet):

- undefined function argument: `store.ts:422:batch` TypeError; label cleared if this call set it; `drag.ts:98:registerZone` stores undefined; returns unregister
- empty string name: `store.ts:422:batch` not applicable: no name; `drag.ts:98:registerZone` stored under ""
- normal call: `store.ts:422:batch` runs callback under a new batch label; returns undefined; `drag.ts:98:registerZone` stores resolver without calling it; returns unregister
- repeated or nested call: `store.ts:422:batch` nested: runs inside outer label; `drag.ts:98:registerZone` duplicate name overwrites, keeps order position
- callback throws when run: `store.ts:422:batch` error propagates; outer label cleared; `drag.ts:98:registerZone` not run at registration; no error
- units or time zone: `store.ts:422:batch` none; `drag.ts:98:registerZone` none

### G0046 (group): job:D0019>record

Anchor `packages/designer/src/drag.ts:56:useDrag`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/snapshot.ts:15:useDragSnapshot`

Predicted table (sonnet):

- initial call: `drag.ts:56:useDrag` {state: undefined, begin, registerZone, consumeClick}; `snapshot.ts:15:useDragSnapshot` {snapshot: undefined, takeSnapshot, clearSnapshot}
- missing function argument: `drag.ts:56:useDrag` TypeError on a landed drop, rethrown in a timeout; `snapshot.ts:15:useDragSnapshot` takeSnapshot throws TypeError
- supplied function throws: `drag.ts:56:useDrag` onCommit error rethrown in a timeout; drag state cleared; `snapshot.ts:15:useDragSnapshot` takeSnapshot propagates the error
- zone or measurement returns a falsy value: `drag.ts:56:useDrag` no commit; drag state cleared on release; `snapshot.ts:15:useDragSnapshot` snapshot unchanged
- pointer travel below THRESHOLD: `drag.ts:56:useDrag` no drag state, no commit; `snapshot.ts:15:useDragSnapshot` not applicable: handles no pointer events

### G0047 (group): job:D0020>none

Anchor `packages/designer/src/store.ts:843:undoNow`. 0 SAME, 0 VARIANT, 5 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:146:chooseTheme`
- DIFFERENT `packages/designer/src/Designer.tsx:158:toggle`
- DIFFERENT `packages/designer/src/Designer.tsx:535:useKeyboardShortcuts`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:79:remeasure`
- DIFFERENT `packages/designer/src/store.ts:852:redoNow`

Predicted table (sonnet):

- empty state or input: `store.ts:843:undoNow` empty past: history unchanged; `SelectionLayer.tsx:79:remeasure` no surface: returns; `Designer.tsx:146:chooseTheme` undefined stored if uncontrolled and passed to callback; `Designer.tsx:535:useKeyboardShortcuts` shell.current null: no listener; `store.ts:852:redoNow` empty future: history unchanged; `Designer.tsx:158:toggle` undefined: sets key 'undefined' to true
- invalid input: `store.ts:843:undoNow` takes no input; `SelectionLayer.tsx:79:remeasure` unmatched keys: result of measure (not shown); `Designer.tsx:146:chooseTheme` accepted unchecked; `Designer.tsx:535:useKeyboardShortcuts` no validation; `store.ts:852:redoNow` takes no input; `Designer.tsx:158:toggle` unknown side set to true
- normal call: `store.ts:843:undoNow` history steps back; latest = present; `SelectionLayer.tsx:79:remeasure` updates selected, hover and hidden state; `Designer.tsx:146:chooseTheme` sets theme if uncontrolled; notifies; `Designer.tsx:535:useKeyboardShortcuts` attaches keydown listener to shell; removes on cleanup; `store.ts:852:redoNow` history steps forward; latest = present; `Designer.tsx:158:toggle` flips the side's collapsed flag

### G0047.R (residual): job:D0020>none

Anchor `packages/designer/src/panels/SelectionLayer.tsx:79:remeasure`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:146:chooseTheme`
- DIFFERENT `packages/designer/src/Designer.tsx:158:toggle`
- DIFFERENT `packages/designer/src/Designer.tsx:535:useKeyboardShortcuts`
- DIFFERENT `packages/designer/src/store.ts:852:redoNow`

Predicted table (sonnet):

- empty state or missing element: `SelectionLayer.tsx:79:remeasure` no surface: returns; `store.ts:852:redoNow` empty future: history unchanged; latest = present; `Designer.tsx:146:chooseTheme` undefined: stored if uncontrolled; passed to callback if present; `Designer.tsx:535:useKeyboardShortcuts` shell null: no listener; `Designer.tsx:158:toggle` undefined side: adds "undefined": true when absent
- invalid value: `SelectionLayer.tsx:79:remeasure` unmatched keys: frames from measure (not shown; manifest says cleared); hidden false; `store.ts:852:redoNow` takes no input; `Designer.tsx:146:chooseTheme` unknown theme stored if uncontrolled and passed on; `Designer.tsx:535:useKeyboardShortcuts` no validation of api or announce at setup; `Designer.tsx:158:toggle` unknown side: property set to true when absent
- normal call: `SelectionLayer.tsx:79:remeasure` updates hidden flag, selected frame and hover frame; `store.ts:852:redoNow` moves history forward one step; latest updated; `Designer.tsx:146:chooseTheme` sets theme and notifies; `Designer.tsx:535:useKeyboardShortcuts` attaches keydown listener; returns void; `Designer.tsx:158:toggle` flips that side's collapsed flag
- boundary: same target or repeated call: `SelectionLayer.tsx:79:remeasure` hover on same key and row as selection: hover measured with undefined key; `store.ts:852:redoNow` repeats until future is empty, then unchanged; `Designer.tsx:146:chooseTheme` same theme: still calls callback; `Designer.tsx:535:useKeyboardShortcuts` dependency change: listener removed and re-added; `Designer.tsx:158:toggle` second call restores the flag
- units: `SelectionLayer.tsx:79:remeasure` surface-relative rectangles; `store.ts:852:redoNow` none; `Designer.tsx:146:chooseTheme` none; `Designer.tsx:535:useKeyboardShortcuts` none; `Designer.tsx:158:toggle` none

### G0047.R.R (residual): job:D0020>none

Anchor `packages/designer/src/Designer.tsx:146:chooseTheme`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:158:toggle`
- DIFFERENT `packages/designer/src/Designer.tsx:535:useKeyboardShortcuts`
- DIFFERENT `packages/designer/src/store.ts:852:redoNow`

Predicted table (sonnet):

- empty: `Designer.tsx:146:chooseTheme` undefined stored if uncontrolled and passed to callback; `Designer.tsx:158:toggle` undefined side sets property 'undefined' to true if absent; `Designer.tsx:535:useKeyboardShortcuts` null shell.current: no listener; `store.ts:852:redoNow` empty future: history unchanged
- invalid: `Designer.tsx:146:chooseTheme` stored and passed unchecked; `Designer.tsx:158:toggle` unknown side added as true; `Designer.tsx:535:useKeyboardShortcuts` no validation of arguments; `store.ts:852:redoNow` takes no input
- boundary: controlled / repeated: `Designer.tsx:146:chooseTheme` controlled: only calls onThemeChange; `Designer.tsx:158:toggle` second call flips back; `Designer.tsx:535:useKeyboardShortcuts` cleanup removes the listener; `store.ts:852:redoNow` each call advances one entry while future remains
- units / time zone: `Designer.tsx:146:chooseTheme` none; `Designer.tsx:158:toggle` none; `Designer.tsx:535:useKeyboardShortcuts` none; `store.ts:852:redoNow` none

### G0047.R.R.R (residual): job:D0020>none

Anchor `packages/designer/src/store.ts:852:redoNow`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:158:toggle`
- DIFFERENT `packages/designer/src/Designer.tsx:535:useKeyboardShortcuts`

Predicted table (sonnet):

- empty (no argument, empty future, null shell, or undefined side): `store.ts:852:redoNow` empty future: history unchanged; latest.current = present; `Designer.tsx:535:useKeyboardShortcuts` shell.current null: no listener attached; returns void; `Designer.tsx:158:toggle` undefined side: state gains property 'undefined' = true if it was absent or falsy
- invalid input: `store.ts:852:redoNow` takes no argument; any passed argument is ignored; `Designer.tsx:535:useKeyboardShortcuts` no validation of parameters; keydown whose target is not an Element is ignored; `Designer.tsx:158:toggle` unknown side: that property is set to the negation of its current value (true if absent)
- non-empty redo future (truthy first entry): `store.ts:852:redoNow` present = future[0], old present appended to past, future shortened; latest.current = new present; `Designer.tsx:535:useKeyboardShortcuts` no effect until a keydown arrives; `Designer.tsx:158:toggle` does not read or change history
- valid side 'left' or 'right': `store.ts:852:redoNow` argument ignored; performs redo; `Designer.tsx:535:useKeyboardShortcuts` not an input; `Designer.tsx:158:toggle` that side's collapsed flag is inverted
- called twice: `store.ts:852:redoNow` redoes up to two steps; `Designer.tsx:535:useKeyboardShortcuts` two separate hook calls with a non-null shell each attach their own listener; `Designer.tsx:158:toggle` same side twice: flag returns to its original truthiness
- Ctrl/Meta+Y keydown on a non-typing element inside the shell, outside open dialog and preview: `store.ts:852:redoNow` does not handle events; `Designer.tsx:535:useKeyboardShortcuts` preventDefault and api.redo(); `Designer.tsx:158:toggle` does not handle events
- time zone or units: `store.ts:852:redoNow` none; `Designer.tsx:535:useKeyboardShortcuts` none; `Designer.tsx:158:toggle` none

### G0047.R.R.R.R (residual): job:D0020>none

Anchor `packages/designer/src/Designer.tsx:535:useKeyboardShortcuts`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:158:toggle`

Predicted table (sonnet):

- first argument undefined or null: `Designer.tsx:535:useKeyboardShortcuts` throws TypeError destructuring api; `Designer.tsx:158:toggle` flips an 'undefined' or 'null' property (true on first call)
- unrecognised string as first argument: `Designer.tsx:535:useKeyboardShortcuts` no throw at setup; destructured members are undefined; `Designer.tsx:158:toggle` flips a property of that name (true on first call)
- valid input: `Designer.tsx:535:useKeyboardShortcuts` returns void; attaches a keydown listener to the shell and removes it on cleanup; `Designer.tsx:158:toggle` returns void; negates collapsed[side]
- shell.current null: `Designer.tsx:535:useKeyboardShortcuts` no listener attached; `Designer.tsx:158:toggle` n/a
- keydown while typing, in an open dialog or in preview: `Designer.tsx:535:useKeyboardShortcuts` ignored; `Designer.tsx:158:toggle` n/a
- Ctrl/Meta+Z, with or without Shift, on an eligible Element: `Designer.tsx:535:useKeyboardShortcuts` undo, or redo with Shift; default prevented; `Designer.tsx:158:toggle` n/a
- Delete with a selection on an eligible Element: `Designer.tsx:535:useKeyboardShortcuts` removes the selected component and announces it; `Designer.tsx:158:toggle` n/a
- Backspace outside the shell element and tree rows: `Designer.tsx:535:useKeyboardShortcuts` ignored; `Designer.tsx:158:toggle` n/a
- Escape with a selection while dragging: `Designer.tsx:535:useKeyboardShortcuts` ignored; `Designer.tsx:158:toggle` n/a
- time zone or units: `Designer.tsx:535:useKeyboardShortcuts` none; `Designer.tsx:158:toggle` none

### G0048 (group): job:D0020>record

Anchor `packages/designer/src/store.ts:76:undo`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:13:readWidths`
- DIFFERENT `packages/designer/src/PanelResize.tsx:32:usePanelWidths`
- DIFFERENT `packages/designer/src/store.ts:59:commit`
- DIFFERENT `packages/designer/src/store.ts:88:redo`

Predicted table (sonnet):

- empty: `store.ts:76:undo` empty past: same history; `PanelResize.tsx:32:usePanelWidths` nothing stored: {widths:{}, resize}; `store.ts:59:commit` undefined label: pushes present to past; `PanelResize.tsx:13:readWidths` missing or empty entry: {}; `store.ts:88:redo` empty future: same history
- null or invalid: `store.ts:76:undo` null history: TypeError; `PanelResize.tsx:32:usePanelWidths` bad storage: widths from readWidths ({} or filtered); `store.ts:59:commit` null history: TypeError; `PanelResize.tsx:13:readWidths` bad JSON, non-object, array or storage error: {}; `store.ts:88:redo` null history: TypeError
- boundary: `store.ts:76:undo` one past entry: it becomes present, past []; `PanelResize.tsx:32:usePanelWidths` resize(side, undefined) deletes the side; other widths clamped; `store.ts:59:commit` next === present: unchanged; same label: replaces present; past capped at MAX_HISTORY; `PanelResize.tsx:13:readWidths` keeps MIN_WIDTH and MAX_WIDTH inclusive; drops outside; `store.ts:88:redo` one future entry: it becomes present, future []
- label / units: `store.ts:76:undo` result has no label; `PanelResize.tsx:32:usePanelWidths` pixels; saves only when save is true; `store.ts:59:commit` label kept when given; future cleared; `PanelResize.tsx:13:readWidths` pixels, unrounded; `store.ts:88:redo` result has no label

### G0048.R (residual): job:D0020>record

Anchor `packages/designer/src/PanelResize.tsx:13:readWidths`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:32:usePanelWidths`
- DIFFERENT `packages/designer/src/store.ts:59:commit`
- DIFFERENT `packages/designer/src/store.ts:88:redo`

Predicted table (sonnet):

- empty: `PanelResize.tsx:13:readWidths` no stored entry: {}; `store.ts:59:commit` empty past, new document: past=[present], future=[]; `store.ts:88:redo` empty future: same history; `PanelResize.tsx:32:usePanelWidths` {widths: {}, resize}
- null argument or empty string storage: `PanelResize.tsx:13:readWidths` stored "": {}; `store.ts:59:commit` null history: TypeError; `store.ts:88:redo` null history: TypeError; `PanelResize.tsx:32:usePanelWidths` stored "": {widths: {}, resize}
- invalid: `PanelResize.tsx:13:readWidths` bad JSON, array, non-object or storage error: {}; `store.ts:59:commit` next identical to present: same history; `store.ts:88:redo` falsy future[0]: same history; `PanelResize.tsx:32:usePanelWidths` bad stored data: widths {}
- boundary: width 240 or 560, and outside: `PanelResize.tsx:13:readWidths` 240 and 560 kept; outside dropped; `store.ts:59:commit` not applicable: no widths; `store.ts:88:redo` not applicable: no widths; `PanelResize.tsx:32:usePanelWidths` initial load same filter; resize passes width through clamp (not shown)
- boundary: history at 100 past entries: `PanelResize.tsx:13:readWidths` not applicable: no history; `store.ts:59:commit` new unlabelled or new-label edit: oldest dropped, past stays at MAX_HISTORY (100 per manifest); `store.ts:88:redo` appends without cap; `PanelResize.tsx:32:usePanelWidths` not applicable: no history
- matching label: `PanelResize.tsx:13:readWidths` not applicable; `store.ts:59:commit` present replaced, past unchanged, future cleared; `store.ts:88:redo` label not carried into result; `PanelResize.tsx:32:usePanelWidths` not applicable
- resize with width undefined: `PanelResize.tsx:13:readWidths` no such operation; `store.ts:59:commit` not applicable; `store.ts:88:redo` not applicable; `PanelResize.tsx:32:usePanelWidths` removes that side; writes storage only if save
- units: `PanelResize.tsx:13:readWidths` pixels, no rounding; `store.ts:59:commit` document count; `store.ts:88:redo` none; `PanelResize.tsx:32:usePanelWidths` pixels

### G0048.R.R (residual): job:D0020>record

Anchor `packages/designer/src/store.ts:59:commit`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:32:usePanelWidths`
- DIFFERENT `packages/designer/src/store.ts:88:redo`

Predicted table (sonnet):

- unchanged input: `store.ts:59:commit` same history object; `store.ts:779:setNodeCss` void; node kept
- empty (undefined label or blank text): `store.ts:59:commit` new document pushes an undo entry; no label; `store.ts:779:setNodeCss` void; device CSS removed, and css if none remain
- null primary input: `store.ts:59:commit` null history: TypeError; `store.ts:779:setNodeCss` null text: TypeError when the update runs
- repeated label or continued typing: `store.ts:59:commit` present replaced, past kept, future cleared; `store.ts:779:setNodeCss` void; text stored untrimmed under label 'css:<key>:<device>:text'
- history over 100: `store.ts:59:commit` past trimmed to the last MAX_HISTORY; `store.ts:779:setNodeCss` void; no cap of its own

### G0048.R.R.R (residual): job:D0020>record

Anchor `packages/designer/src/PanelResize.tsx:32:usePanelWidths`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:88:redo`

Predicted table (sonnet):

- empty (nothing stored or empty future): `PanelResize.tsx:32:usePanelWidths` {widths: result of readWidths (empty per manifest; source not shown), resize}; `store.ts:88:redo` same history object
- invalid (unreadable storage or null history): `PanelResize.tsx:32:usePanelWidths` depends on readWidths (empty or filtered per manifest; source not shown); `store.ts:88:redo` null history: throws TypeError
- falsy first future entry: `PanelResize.tsx:32:usePanelWidths` not an input; `store.ts:88:redo` same history object
- non-empty future with truthy first entry: `PanelResize.tsx:32:usePanelWidths` not an input; `store.ts:88:redo` new {past: [...past, present], present: future[0], future: future.slice(1)}
- resize with width undefined: `PanelResize.tsx:32:usePanelWidths` that side is deleted from widths; written to localStorage if save is true; `store.ts:88:redo` no such operation
- resize with out-of-range width: `PanelResize.tsx:32:usePanelWidths` stores clamp(width) (clamp source not shown); written to localStorage if save is true; `store.ts:88:redo` no such operation
- storage write throws on save: `PanelResize.tsx:32:usePanelWidths` error swallowed; widths state still updated; `store.ts:88:redo` does not use storage
- time zone or units: `PanelResize.tsx:32:usePanelWidths` pixels per manifest; `store.ts:88:redo` none

### G0049 (group): stem:add

Anchor `packages/designer/src/panels/FormSettings.tsx:128:add`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`

Predicted table (sonnet):

- empty ('' code, draft or text; position 0): `FormSettings.tsx:128:add` 'Enter a language code, such as fr or pt-BR.'; `Binding.tsx:191:commit` draft reverts; no rename; `store.ts:557:setTranslation` entry deleted; new document returned; `FormSettings.tsx:163:remove` removes first language if more than one
- whitespace-only text: `FormSettings.tsx:128:add` same enter-a-code error; `Binding.tsx:191:commit` draft reverts; `store.ts:557:setTranslation` stored as given; `FormSettings.tsx:163:remove` not applicable
- invalid (zh-Hans-CN; arbitrary key; unknown language; out-of-range index): `FormSettings.tsx:128:add` script-subtag error; `Binding.tsx:191:commit` any new trimmed key accepted; `store.ts:557:setTranslation` new bundle created (empty if text is ''); `FormSettings.tsx:163:remove` list written with nothing removed, if more than one
- duplicate, unchanged or last item: `FormSettings.tsx:128:add` '<tag> is already in the list.' (case ignored); `Binding.tsx:191:commit` same key: draft reverts; `store.ts:557:setTranslation` same text: still returns new document; `FormSettings.tsx:163:remove` one language left: nothing
- case and units (' FR-ca '; ' k '; language code; index): `FormSettings.tsx:128:add` adds code 'fr', dialect 'CA', bidi 'ltr'; `Binding.tsx:191:commit` trimmed to 'k'; `store.ts:557:setTranslation` language and key used verbatim; `FormSettings.tsx:163:remove` zero-based index

### G0050 (group): stem:apply

Anchor `packages/designer/src/panels/DocumentDialog.tsx:82:apply`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:437:apply`

Predicted table (sonnet):

- empty ('' draft; '' name; {} data): `DocumentDialog.tsx:82:apply` refuses with parser error message; `store.ts:550:renameDocument` name set to '' unless already ''; `PreviewData.tsx:22:copy` passes '{}' to copyText; note depends on outcome
- invalid (bad JSON; arbitrary name; circular or BigInt data): `DocumentDialog.tsx:82:apply` refuses; no replace or close; `store.ts:550:renameDocument` stored without validation; `PreviewData.tsx:22:copy` promise rejects with TypeError
- rejected downstream (loadDocument fails; unchanged name; clipboard not 'copied'): `DocumentDialog.tsx:82:apply` refuses with loader error messages; `store.ts:550:renameDocument` same document returned; `PreviewData.tsx:22:copy` focuses and selects editor; unavailable or refused note
- success: `DocumentDialog.tsx:82:apply` clears errors, replaces document, closes; `store.ts:550:renameDocument` document with new name; `PreviewData.tsx:22:copy` 'Form data copied to the clipboard.'

### G0053 (group), counted: stem:copy

Anchor `packages/designer/src/panels/PreviewData.tsx:22:copy`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/designer/src/panels/DocumentDialog.tsx:104:copy` — note: Superset on inputs: DocumentDialog.tsx:104:copy takes the text and the label, which the anchor fixes to the JSON of data and 'Form data'. The anchor alone also focuses and selects the editor on failure.

Predicted table (sonnet):

- empty ({} for copy, '' for rename): `PreviewData.tsx:22:copy` copies '{}'; if copied, sets the confirmation note; `store.ts:550:renameDocument` name becomes ''; same document if already ''
- null / undefined: `PreviewData.tsx:22:copy` copies 'null' for null; passes undefined to copyText for undefined; `store.ts:550:renameDocument` stores null or undefined as name unless identical
- invalid (circular or BigInt): `PreviewData.tsx:22:copy` rejects with TypeError; `store.ts:550:renameDocument` stored as name without validation
- unchanged value: `PreviewData.tsx:22:copy` copies again; `store.ts:550:renameDocument` same document returned
- clipboard unavailable or refused: `PreviewData.tsx:22:copy` focuses and selects editor; sets the matching failure note; `store.ts:550:renameDocument` not applicable; clipboard unused
- units / format: `PreviewData.tsx:22:copy` JSON with 2-space indent; `store.ts:550:renameDocument` none; string stored as is

### G0054 (group): stem:keyof

Anchor `packages/designer/src/panels/ListLabelTranslations.tsx:14:keyOf`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:82:keyOf`

Predicted table (sonnet):

- null / undefined: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- '' / 0 / non-object: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- {} or plain array: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- {key:'a'}: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` 'a'
- {labelKey:'a'}: `ListLabelTranslations.tsx:14:keyOf` 'a'; `Rules.tsx:82:keyOf` undefined
- empty-string property {key:'',labelKey:''}: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` ''
- non-string property {key:1,labelKey:1}: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` undefined
- inherited string key and labelKey: `ListLabelTranslations.tsx:14:keyOf` undefined; `Rules.tsx:82:keyOf` the inherited key

### G0055 (group): stem:measure

Anchor `packages/designer/src/panels/SelectionLayer.tsx:19:measure`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:73:measure`

Predicted table (sonnet):

- empty key or id (renameKey: key '' and nextKey ''): `SelectionLayer.tsx:19:measure` undefined; `store.ts:597:renameKey` {ok:true}, no change; `geometry.ts:42:nodeElement` null if no match; `presets.ts:94:buildPreset` undefined; `keyboard.ts:39:moveTarget` undefined if no row matches
- undefined key or id (renameKey: nextKey undefined): `SelectionLayer.tsx:19:measure` undefined; `store.ts:597:renameKey` TypeError; `geometry.ts:42:nodeElement` null unless an element has key 'undefined'; `presets.ts:94:buildPreset` undefined; `keyboard.ts:39:moveTarget` undefined if no row matches
- unknown key or id (renameKey: valid, free nextKey): `SelectionLayer.tsx:19:measure` undefined; `store.ts:597:renameKey` {ok:false, reason:'There is no component keyed <key> any more.'}; `geometry.ts:42:nodeElement` null; `presets.ts:94:buildPreset` undefined; `keyboard.ts:39:moveTarget` undefined
- known key or id: `SelectionLayer.tsx:19:measure` Rect; `store.ts:597:renameKey` {ok:true}; renamed if nextKey is valid and free; `geometry.ts:42:nodeElement` HTMLElement; `presets.ts:94:buildPreset` ComponentNode, or undefined if a component fails to instantiate; `keyboard.ts:39:moveTarget` {parentKey,index}, or undefined if the move is not allowed
- known key, unknown row: `SelectionLayer.tsx:19:measure` Rect of first copy; `store.ts:597:renameKey` n/a (no row parameter); `geometry.ts:42:nodeElement` first copy of the element; `presets.ts:94:buildPreset` n/a (no row parameter); `keyboard.ts:39:moveTarget` n/a (no row parameter)

### G0056 (group), counted: stem:remove

Anchor `packages/designer/src/panels/FormSettings.tsx:163:remove`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/designer/src/panels/Rules.tsx:133:remove`

Predicted table (sonnet):

- empty list, at=0: `FormSettings.tsx:163:remove` calls setLanguages([]); `Rules.tsx:133:remove` writes {validations: []}
- one item, at=0: `FormSettings.tsx:163:remove` no write; `Rules.tsx:133:remove` writes {validations: []}
- one item, out of range: `FormSettings.tsx:163:remove` no write; `Rules.tsx:133:remove` writes unchanged copy
- several items, at=0: `FormSettings.tsx:163:remove` writes list without first item; `Rules.tsx:133:remove` writes list without first item
- several items, negative / out of range / NaN / undefined: `FormSettings.tsx:163:remove` writes unchanged copy; `Rules.tsx:133:remove` writes unchanged copy

## Union lines

`init` reported `union: present`: the repo's `.gitattributes` already holds the merge lines. Nothing to add.

## Closed groups and unmatched accepted lines

None: the package has no `accepted.jsonl`.

## Draft accepted.jsonl lines

One per counted job, ready to paste once `bucket` and `reason` are filled. The run writes none of them.

```
{"group":"G0001","bucket":"","members":["packages/designer/src/FixedCanvas.tsx:46:commit","packages/designer/src/panels/ActionFields.tsx:387:commit","packages/designer/src/panels/Actions.tsx:65:commit","packages/designer/src/panels/Binding.tsx:191:commit","packages/designer/src/panels/ConditionEditor.tsx:286:commit","packages/designer/src/panels/ConditionEditor.tsx:364:commit","packages/designer/src/panels/FriendlyStyle.tsx:275:commit","packages/designer/src/panels/FriendlyStyle.tsx:368:commit","packages/designer/src/panels/ImageSource.tsx:47:commit","packages/designer/src/panels/Properties.tsx:124:commit","packages/designer/src/panels/Properties.tsx:199:commit","packages/designer/src/panels/Rules.tsx:354:commit","packages/designer/src/panels/StyleTab.tsx:177:commit"],"hashes":["b66af8a24eb05485b6d8a9117612157b9570415051c527e0fc59fba69d9f598c","6c8cbbda3c6fa9d2ddd8e0c160fb60b55caec8d52163336400db8ba88b5473d4","bb47fa261be74bdb49c8654582c9e991469069b2a8e6951d532c6bbc3358ee8a","a5a2b8db1bba75ff602d2dff422ffd020020fed8223493685f7956782f5ef118","30f04e3068b8107612d6467e08a5e88dae5113eea1d80f6102178bf34a18054d","4aaf78907dc04917ea13d02bdd1b1c6fc85c1485d5651215fd7d700c4f165bb0","d82ca5e54a87cd06c515e5e283ef8dfe29ebdc0284e95569f716a65520bc8c43","17ab0f740eaf89e77953a75313817b565326ca6cad4849d7cb290d9dda61fbfc","925297aac13cbd1e8edb2a400fcc628fb8f70f5b6b67a7284bf4178dec59c9c0","74952f70f9895d10958fb4077cce5df52548c904e9f5377bf74ad2ed4bab6c9e","a328233f2138646e8c1c1765338b5490e3c178088069b004602a1793623cb0c2","186ed0ce411644cdb08b683d8dc36ebd38a522bc47345a53282bad112ede43c4","e2902382c3609f410431d3f2c3d113ad914d104608061fc2791156165de5437b"],"reason":""}
{"group":"G0008","bucket":"","members":["packages/designer/src/dnd.ts:415:treeForbidden","packages/designer/src/dnd.ts:48:forbiddenKeys","packages/designer/src/dnd.ts:52:closure"],"hashes":["9384146d07aabe5547013fb2ffddce1d3d60267ec05db9379213aebb66c851fc","78afdbd3d00a53cfed73e677a54d1c30e40d965ea48c70369cc364050d1d31a5","e48a9de7cd9231e380a6dc5451e107db624bcd0df4e742451cfb12526de2a099"],"reason":""}
{"group":"G0009","bucket":"","members":["packages/designer/src/panels/Tree.tsx:116:focusRow","packages/designer/src/panels/Tree.tsx:127:focusRowSoon"],"hashes":["2240c39a4fed320f2e2d5ca76fe310247d0659191edca50f6007fc66c4b16d92","fa71b13dc234b9858185fe9f324c4ad0ae526103383aeabe9dc696db7279b8d2"],"reason":""}
{"group":"G0011","bucket":"","members":["packages/designer/src/panels/EvaluatorNote.tsx:3:evaluatorNoteId","packages/designer/src/panels/Tabs.tsx:31:tabId","packages/designer/src/panels/Tabs.tsx:32:panelId"],"hashes":["13909802d4ffb5d381ac8c9a48b81c054ae85e69ce07966609355acc46c51d11","075ec423c4f82f81f5cc32718c2f569c54389736ff73f1303a9d31d9b6b8ee09","ae9b85ffecacd4731624e299ddf317546e55b93995e5ae90729b947489c9c8a2"],"reason":""}
{"group":"G0015","bucket":"","members":["packages/designer/src/geometry.ts:96:visit","packages/designer/src/panels/Tree.tsx:78:visit"],"hashes":["8ee19d3f85fb97e63836882cbebc8615cc758ed835c8417b8bcb380fb5f82b64","65d5107e7e51a514a49f3d9f4e235efe3e0affcc92f1febcb0f48f72446b8ba2"],"reason":""}
{"group":"G0017","bucket":"","members":["packages/designer/src/store.ts:480:writeProp","packages/designer/src/store.ts:507:setProp"],"hashes":["47c53a562f3f133882877d721703ac85ae2bcd1991d5ea5fa11f8dfe574b3c00","821f6bf49947c870f61546eb7caf845b2478b126f2d14f47023742419f1868e1"],"reason":""}
{"group":"G0020","bucket":"","members":["packages/designer/src/store.ts:412:commitDecided","packages/designer/src/store.ts:829:replaceDocument"],"hashes":["8bba1b1163ffb5d8e924179fdc2d2ed268193246426c61103aa9c01fe9fdfe71","49b2ee1da41a46e0301ea58dc690eea2dd4f2b1587d1fd1056da2a92a6282de8"],"reason":""}
{"group":"G0025","bucket":"","members":["packages/designer/src/panels/Actions.tsx:160:write","packages/designer/src/store.ts:740:setNodeEvents"],"hashes":["80688702c088407820cb9240a38f6d9558000073ebba4a93db98c57be5fa9a15","9dace4c4622da6976eb606fe006af86c9b9b5d4ab7342a1c218a8535eecfc585"],"reason":""}
{"group":"G0027","bucket":"","members":["packages/designer/src/panels/Rules.tsx:89:unreadable","packages/designer/src/panels/Rules.tsx:94:usable"],"hashes":["470664b893637e0650ab10f1c75bcae9810807a8ed20854fbf111f3cc8ddbd9c","98cab42de223de6fa22be875c0fa984ae2c920a5d7b37df1c2746b7ffbaf24fd"],"reason":""}
{"group":"G0028.R","bucket":"","members":["packages/designer/src/panels/Rules.tsx:556:setMessage","packages/designer/src/panels/Rules.tsx:646:setWhen"],"hashes":["22468e1592cb28d5e2a8d44a97c0f38e64aafb554e19abeeee51fa22b5534e33","38770c1f3fba95e4a3abf5499c52cfd559a5bb26d2e51a0e4ee0cbc8f499bdd5"],"reason":""}
{"group":"G0034","bucket":"","members":["packages/designer/src/dnd.ts:134:bandAt","packages/designer/src/dnd.ts:73:inOneRow"],"hashes":["ddd53df94ba5115c83bc5bdaaaa5cb8c0e56b2a695f4013f67ba04a16bed65bc","f8c18438b478dd1ab5f40179e87fe38742b84da03bf10f3dcd2c90dffcac101c"],"reason":""}
{"group":"G0036","bucket":"","members":["packages/designer/src/dnd.ts:184:resolveDrop","packages/designer/src/dnd.ts:379:resolveTreeDrop","packages/designer/src/panels/Canvas.tsx:407:resolveRelease","packages/designer/src/panels/Tree.tsx:258:resolveRelease"],"hashes":["6a1fe53310b41f3a9a909d54021b80b8daf1116eabfb4111191b66c3a5fbd14e","e33b41118d938a040a478070862e1c71b4cd7dae14bdd1418d1b3c20866b39b2","003536db612146639199abda40eb3b316a27d5ee77fa12708125394c31d6f878","4e67e40c225868056190537e3b9316220bdf2ba2a167b6fbadb29abb169a403a"],"reason":""}
{"group":"G0036.R","bucket":"","members":["packages/designer/src/dnd.ts:297:spanOf","packages/designer/src/dnd.ts:304:boxOf"],"hashes":["c9541ab48f1eacbc66708011848c81335f69194b9ba880fd4246c0777fae130a","4780910b4204c4b164aca3584fa1f536d3a5668fb3dde106aacf2d0c921c2f32"],"reason":""}
{"group":"G0037","bucket":"","members":["packages/designer/src/drag.ts:178:onKeyDown","packages/designer/src/drag.ts:183:onCancel","packages/designer/src/drag.ts:193:lost"],"hashes":["8037bc90a8fbd429a481482c127e9a4a0e02b89c8f4da3e98bc9f189cf0aa250","026cc7bbba3740bfb6b5ee26973f6291522729e4bd09e87929061bc7d3d29797","db7d36550f24b7ce8ac5d110b95c54713b15a193fe74ddf5499ff7b6ba16d022"],"reason":""}
{"group":"G0038","bucket":"","members":["packages/designer/src/drag.ts:112:cancel","packages/designer/src/drag.ts:171:abandon","packages/designer/src/drag.ts:183:onCancel"],"hashes":["7b128717e0cde288b738c3cd8aeadd1be121924c23b8e9c62c681765cfd80d38","0c623f6aa43ce66eb31b3ab9027d173c041bdfe1250d568b24b03fca34cc32e2","026cc7bbba3740bfb6b5ee26973f6291522729e4bd09e87929061bc7d3d29797"],"reason":""}
{"group":"G0038.R","bucket":"","members":["packages/designer/src/panels/Canvas.tsx:331:refresh","packages/designer/src/snapshot.ts:18:takeSnapshot"],"hashes":["e75ed81634d1f8013411353f8523a178c3fd1a0f59bb5a5d77a36417b66a6c68","674dc431cee42f7deb9eab14024a70a9a551864a4ebafada1ab2fdd4b2e6685c"],"reason":""}
{"group":"G0039","bucket":"","members":["packages/designer/src/dnd.ts:275:documentIndex","packages/designer/src/dnd.ts:291:indexInParent"],"hashes":["6462d13214b66f32765ae1395acddf816aa2d197dd3643ca7362ebfd7b496f8a","26e7b581e795cd7892b66bbaaed6392b749c5a23157e112c4aedfecb7d195567"],"reason":""}
{"group":"G0040","bucket":"","members":["packages/designer/src/panels/Canvas.tsx:307:measureNow","packages/designer/src/panels/Tree.tsx:63:measureNow"],"hashes":["ddb80742baa747153999ce19f462c6005d8e9c30a42119783dd4b46cde952575","c96c7fd621461afaea232004b3eeb5dfa6fdd0632a2948e8cb86cbada3d50862"],"reason":""}
{"group":"G0053","bucket":"","members":["packages/designer/src/panels/DocumentDialog.tsx:104:copy","packages/designer/src/panels/PreviewData.tsx:22:copy"],"hashes":["d1c3043c75e51148b65e453885cfec582d53826dd0ad11cba3001b09dac17d51","f9da11a684584b0e5c79288ded7d05156919311745fa3499e96303d2367080d7"],"reason":""}
{"group":"G0056","bucket":"","members":["packages/designer/src/panels/FormSettings.tsx:163:remove","packages/designer/src/panels/Rules.tsx:133:remove"],"hashes":["0babc3d41f63781d7d709b4a92ea1c1a50c83333c47463f339b0cc2374e31531","36e3d47ae17e4576e86053aaa28775b34711b0a6b4131cb3317e94a521adb5a6"],"reason":""}
```

## Per-key unique hits

Of the 20 counted jobs, by the key of the group they came from (a residual counts under its group): job key only 14, name stem only 2, both (merged) 4. First run of this package scope, so no key can be judged over two runs yet.

## Domain mapping

Version 21 (the length of the append-only `domains.jsonl`). No-input domains: D0021.

- D0001 CSS styling: CSS property names, values, declarations, or style text. (5 strings: CSS declaration draft; CSS property name; CSS property values; color text; device CSS text)
- D0002 JSON data: JSON text, literal values, or parsed JSON values, including drafts of JSON parameters. (6 strings: JSON literal value; JSON text; JSON value; parameter JSON draft; parameter JSON text; typed literal text)
- D0003 text value: An arbitrary string, typed text draft, file content, or message text. (7 strings: announcement message; arbitrary string payload; error messages; field value draft; file text content; image address; typed value text)
- D0004 numeric value: A number, dimension, size, width, or typed numeric draft. (7 strings: canvas size setting; panel width; shell element width; size draft text; typed dimension value; typed number draft; viewport width)
- D0005 boolean flag: A true/false setting such as a suppression flag. (2 strings: click suppression flag; click suppression flags)
- D0006 identifier key: A key, id, or name that identifies a component, node, field, tab, preset, drag, or translation entry. (9 strings: component key; component key draft; component node key; dragged node key; field id; new component key; preset identifier; tab identifier; tree node key)
- D0007 data key: A key or reference naming a piece of form data, including drafts, lists, and scoped or encoded references. (9 strings: available data keys; component data references; data key; data key draft; data key list; encoded field reference; field data key; scoped data key; submitted data key)
- D0008 component definition: A component node, tree, kit, recipe, or schema describing designer components and their properties. (9 strings: component definition; component kit; component node; component tree; component tree node; field schema changes; preset component recipe; property schema; root component node)
- D0009 component property: A property name, value, or binding of a component. (5 strings: component node property; component property name; component property value; property value; property value binding)
- D0010 form document: A form document or its JSON, name, initial/replacement/edited version, or answers. (8 strings: document name; edited form document; form answers; form document; form document JSON; form name; initial form document; replacement form document)
- D0011 option list: A list of choice options or list entries, or text describing them. (7 strings: choice option list; component choice options; list entries; list entry; option entries; option list text; possible list)
- D0012 action and event: Event names, actions, action parameters, and event-to-action wiring. (9 strings: action name; action parameter changes; action parameter name; code action collection; component event references; event action list; event action wiring; event name; parameter value)
- D0013 condition rule: A visibility condition, guard, operand, or validation rule and its settings. (12 strings: condition operand; field validation schema; form condition; guard property binding; rule guard condition; rule list position; stored validation rule; validation message setting; validation rule; validation rule key; visibility condition; visibility condition value)
- D0014 translation and language: Language codes, names, lists, translation keys, texts, or tables. (9 strings: language code; language list; language list position; language name; language translation table; translation key; translation key draft; translation key seed; translation text)
- D0015 geometry: Points, rectangles, positions, and layout measurements on screen. (14 strings: child layout rectangles; client point; element rectangle; panel layout measurement; pointer horizontal position; pointer position; pointer release position; pointer vertical position; previous and next rectangles; rectangle and point; repeated child rectangles; screen rectangle; two screen rectangles; visual line groups)
- D0016 input event: A pointer, keyboard, focus, or other DOM interaction event. (7 strings: focus or visibility loss; keyboard event; pointer cancel event; pointer event; pointer movement; pointer press; pointer release)
- D0017 drag and drop state: Drag identifiers, sources, snapshots, placements, drop slots, and resize drags. (10 strings: active drag identifier; active resize drag; component move; drag drop placement; drag identifier; drag source; drag state; drop slot position; pending drag; stored drag snapshot)
- D0018 DOM element: A rendered or interacted DOM element or surface. (6 strings: drawn element; event target; interacted DOM node; panel and canvas; resize handle element; surface element)
- D0019 callback function: A function passed in to perform edits, mutations, measurements, commits, or resolutions. (5 strings: document mutation function; drop commit callback; drop zone resolver; edit callback; measurement function)
- D0020 editor state: Designer editing context, selection, undo history, panel settings, or theme. (6 strings: designer editing context; panel side; selected and hovered keys; stored panel widths; theme choice; undo history state)
- D0021 no input: The function takes no input. (1 strings: none)
