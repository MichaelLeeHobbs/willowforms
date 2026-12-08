# Find-reinvention appendix

Run at commit ad265c3. Canary rows are left out of every list below. Table cells are the judge's predictions (`table` lines in `judgments.jsonl`), not run output; run output for the ten executed groups is in the report.

## Judged groups

Every line of `judged.jsonl` in file order: 221 lines (105 groups, 116 residuals) less G0022 and G0045, which hold one function each once canary rows are left out. A job marked "counted" is one of the 48 counted jobs. Members marked unjudged were left without a verdict when the last approved cap ran out (seven residual groups). Table cells longer than 240 characters are cut, marked with an ellipsis; `judgments.jsonl` in the work folder held them in full.

### G0001 (group): CSS declaration text -> collection

Anchor `packages/core/src/css.ts:143:parseDeclarations`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/css.ts:165:splitTop`

Predicted table (sonnet):

- undefined or null text: `css.ts:143:parseDeclarations` []; `css.ts:165:splitTop` throws TypeError
- empty string (separator ';'): `css.ts:143:parseDeclarations` []; `css.ts:165:splitTop` [""]
- 'Color: red; x' (separator ';'): `css.ts:143:parseDeclarations` [["color","red"]]; `css.ts:165:splitTop` ["Color: red"," x"]
- quoted separator "a:';'": `css.ts:143:parseDeclarations` [["a","';'"]]; `css.ts:165:splitTop` ["a:';'"]
- unclosed parenthesis 'a:(;b:c': `css.ts:143:parseDeclarations` [["a","(;b:c"]]; `css.ts:165:splitTop` ["a:(;b:c"]
- extra ')' in 'a:);b:c': `css.ts:143:parseDeclarations` [["a",")"],["b","c"]]; `css.ts:165:splitTop` ["a:)","b:c"]

### G0002 (group): CSS declaration text -> none

Anchor `packages/designer/src/panels/FriendlyStyle.tsx:34:write`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/StyleTab.tsx:172:commit`
- DIFFERENT `packages/designer/src/store.ts:643:setNodeCss`

Predicted table (sonnet):

- empty input ({}; ''; draft '' equal to committed): `FriendlyStyle.tsx:34:write` onChange(reprinted existing declarations) if empty or safe; `store.ts:643:setNodeCss` deletes that device's entry, and css if none remain; `StyleTab.tsx:172:commit` clears error only
- clearing a set value: `FriendlyStyle.tsx:34:write` removes that property; onChange(rest) if empty or safe; `store.ts:643:setNodeCss` deletes the device entry; `StyleTab.tsx:172:commit` onCommit(''); commits if it returns true
- whitespace-only: `FriendlyStyle.tsx:34:write` value is truthy, so appended; onChange only if result is empty or safe; `store.ts:643:setNodeCss` deletes the device entry; `StyleTab.tsx:172:commit` passed to onCommit if changed
- unsafe CSS ('}'): `FriendlyStyle.tsx:34:write` onChange not called if safeDeclarations rejects; `store.ts:643:setNodeCss` stored unchecked; `StyleTab.tsx:172:commit` if onCommit returns false: refusal message, committed unchanged
- property previously !important: `FriendlyStyle.tsx:34:write` ' !important' appended to the new value; `store.ts:643:setNodeCss` text stored as given; `StyleTab.tsx:172:commit` draft passed as given
- units / scope: `FriendlyStyle.tsx:34:write` CSS declarations text; `store.ts:643:setNodeCss` per device layer, with undo grouping; `StyleTab.tsx:172:commit` single draft value

### G0002.R (residual): CSS declaration text -> none

Anchor `packages/designer/src/panels/StyleTab.tsx:172:commit`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:643:setNodeCss`

Predicted table (sonnet):

- empty text, already empty: `StyleTab.tsx:172:commit` clears error; onCommit not called; `store.ts:643:setNodeCss` deletes the device entry; removes css if nothing remains
- changed to empty: `StyleTab.tsx:172:commit` onCommit(''); on true clears error and sets committed ''; `store.ts:643:setNodeCss` deletes the device entry; removes css if nothing remains
- whitespace only (changed): `StyleTab.tsx:172:commit` onCommit receives it untrimmed; result decides; `store.ts:643:setNodeCss` deletes the device entry
- braces or other refused CSS: `StyleTab.tsx:172:commit` if onCommit returns false: refusal message, committed unchanged; `store.ts:643:setNodeCss` stored untrimmed and unchecked
- valid changed CSS: `StyleTab.tsx:172:commit` if onCommit returns true: error cleared, committed = draft; `store.ts:643:setNodeCss` stored under the device

### G0003 (group, counted): CSS declaration text -> text

Anchor `packages/core/src/css.ts:76:safeStyleValue`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- VARIANT `packages/core/src/css.ts:49:safeDeclarations`
- DIFFERENT `packages/core/src/css.ts:195:printDeclarations`
- DIFFERENT `packages/core/src/css.ts:199:setDeclaration`
- DIFFERENT `packages/core/src/css.ts:222:readDeclaration`

Predicted table (sonnet):

- undefined (set: value 'blue', name 'color'; read: name 'color'): `css.ts:76:safeStyleValue` undefined; `css.ts:49:safeDeclarations` undefined; `css.ts:195:printDeclarations` TypeError; `css.ts:199:setDeclaration` 'color: blue'; `css.ts:222:readDeclaration` ''
- empty or whitespace string: `css.ts:76:safeStyleValue` undefined; `css.ts:49:safeDeclarations` undefined; `css.ts:195:printDeclarations` TypeError; `css.ts:199:setDeclaration` 'color: blue'; `css.ts:222:readDeclaration` ''
- ' red ': `css.ts:76:safeStyleValue` 'red'; `css.ts:49:safeDeclarations` 'red'; `css.ts:195:printDeclarations` TypeError; `css.ts:199:setDeclaration` 'color: blue'; `css.ts:222:readDeclaration` ''
- 'color: red; top: 0': `css.ts:76:safeStyleValue` undefined; `css.ts:49:safeDeclarations` 'color: red; top: 0'; `css.ts:195:printDeclarations` TypeError; `css.ts:199:setDeclaration` 'color: blue;\ntop: 0'; `css.ts:222:readDeclaration` 'red'
- 'red !important': `css.ts:76:safeStyleValue` undefined; `css.ts:49:safeDeclarations` 'red !important'; `css.ts:195:printDeclarations` TypeError; `css.ts:199:setDeclaration` 'color: blue'; `css.ts:222:readDeclaration` ''
- unbalanced quote '"a': `css.ts:76:safeStyleValue` '"a'; `css.ts:49:safeDeclarations` undefined; `css.ts:195:printDeclarations` TypeError; `css.ts:199:setDeclaration` 'color: blue'; `css.ts:222:readDeclaration` ''
- braces '{}': `css.ts:76:safeStyleValue` undefined; `css.ts:49:safeDeclarations` undefined; `css.ts:195:printDeclarations` TypeError; `css.ts:199:setDeclaration` 'color: blue'; `css.ts:222:readDeclaration` ''
- pairs [['color','red']]: `css.ts:76:safeStyleValue` undefined (non-string); `css.ts:49:safeDeclarations` undefined (non-string); `css.ts:195:printDeclarations` 'color: red'; `css.ts:199:setDeclaration` depends on parseDeclarations (not shown); `css.ts:222:readDeclaration` depends on parseDeclarations (not shown)

### G0003.R (residual): CSS declaration text -> text

Anchor `packages/core/src/css.ts:199:setDeclaration`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/css.ts:195:printDeclarations`
- DIFFERENT `packages/core/src/css.ts:222:readDeclaration`

Predicted table (sonnet):

- empty input ('' text or [] list): `css.ts:199:setDeclaration` 'name: value', or '' if value is blank; `css.ts:195:printDeclarations` ''; `css.ts:222:readDeclaration` ''
- undefined text or list: `css.ts:199:setDeclaration` same as empty text; `css.ts:195:printDeclarations` TypeError; `css.ts:222:readDeclaration` ''
- absent property: `css.ts:199:setDeclaration` appends it, or only reprints if value is blank; `css.ts:195:printDeclarations` prints the given pairs; `css.ts:222:readDeclaration` ''
- duplicate property: `css.ts:199:setDeclaration` replaces or removes the first only; `css.ts:195:printDeclarations` prints all; `css.ts:222:readDeclaration` first value
- invalid names or values: `css.ts:199:setDeclaration` unparseable parts dropped; new name and value not validated; `css.ts:195:printDeclarations` printed verbatim; `css.ts:222:readDeclaration` '' if no match
- units / case / separator: `css.ts:199:setDeclaration` normalised name; ';\n' joined; `css.ts:195:printDeclarations` names as given; ';\n' joined, no trailing ';'; `css.ts:222:readDeclaration` normalised name; returns the value only

### G0003.R.R (residual): CSS declaration text -> text

Anchor `packages/core/src/css.ts:222:readDeclaration`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/css.ts:195:printDeclarations`

Predicted table (sonnet):

- empty input ([] or ''): `css.ts:222:readDeclaration` '' (assumes parseDeclarations('') yields no pairs); `css.ts:195:printDeclarations` ''
- undefined input: `css.ts:222:readDeclaration` '' (per manifest; depends on parseDeclarations); `css.ts:195:printDeclarations` TypeError
- one declaration color/red: `css.ts:222:readDeclaration` 'red' when name is 'color'; `css.ts:195:printDeclarations` 'color: red'
- absent property or unvalidated name: `css.ts:222:readDeclaration` ''; `css.ts:195:printDeclarations` name and value printed verbatim
- duplicate property: `css.ts:222:readDeclaration` first parsed match (depends on parseDeclarations order); `css.ts:195:printDeclarations` both printed, joined by ';\n', no trailing ';'

### G0004 (group): CSS property name -> text

Anchor `packages/core/src/css.ts:159:normaliseName`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:33:read`

Predicted table (sonnet):

- empty '': `css.ts:159:normaliseName` ''; `FriendlyStyle.tsx:33:read` ''
- undefined: `css.ts:159:normaliseName` ''; `FriendlyStyle.tsx:33:read` '' (no css, or no such property)
- 'Color' with color:red set: `css.ts:159:normaliseName` 'color'; `FriendlyStyle.tsx:33:read` 'red' (CSSOM matches case-insensitively)
- padded ' COLOR ': `css.ts:159:normaliseName` 'color'; `FriendlyStyle.tsx:33:read` '' (not trimmed)
- custom property '--Foo' set to 1: `css.ts:159:normaliseName` '--Foo'; `FriendlyStyle.tsx:33:read` '1'
- unknown name 'foo': `css.ts:159:normaliseName` 'foo'; `FriendlyStyle.tsx:33:read` ''

### G0005 (group): DOM element -> boolean

Anchor `packages/designer/src/panels/Canvas.tsx:99:canvasSwallowsFocus`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Canvas.tsx:96:isOwnChrome`

Predicted table (sonnet):

- null: `Canvas.tsx:99:canvasSwallowsFocus` false; `Canvas.tsx:96:isOwnChrome` false
- non-Element target: `Canvas.tsx:99:canvasSwallowsFocus` false; `Canvas.tsx:96:isOwnChrome` false
- Element in non-preview surface, outside .fs-selection: `Canvas.tsx:99:canvasSwallowsFocus` true; `Canvas.tsx:96:isOwnChrome` false
- Element in .fs-selection inside non-preview surface: `Canvas.tsx:99:canvasSwallowsFocus` false; `Canvas.tsx:96:isOwnChrome` true
- Element in preview surface, outside .fs-selection: `Canvas.tsx:99:canvasSwallowsFocus` false; `Canvas.tsx:96:isOwnChrome` false
- Element in .fs-selection outside any surface: `Canvas.tsx:99:canvasSwallowsFocus` false; `Canvas.tsx:96:isOwnChrome` true

### G0006 (group): DOM element -> text

Anchor `packages/designer/src/geometry.ts:30:keyFromEventTarget`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:35:rowFromEventTarget`

Predicted table (sonnet):

- null or non-Element: `geometry.ts:30:keyFromEventTarget` undefined; `geometry.ts:35:rowFromEventTarget` undefined
- no data-fs-key on self or ancestors: `geometry.ts:30:keyFromEventTarget` undefined; `geometry.ts:35:rowFromEventTarget` undefined
- closest keyed element has key 'a', no row: `geometry.ts:30:keyFromEventTarget` 'a'; `geometry.ts:35:rowFromEventTarget` undefined
- closest keyed element has key 'a', row '2': `geometry.ts:30:keyFromEventTarget` 'a'; `geometry.ts:35:rowFromEventTarget` '2'

### G0007 (group): HTTP request body -> record

Anchor `apps/demo-server/src/index.ts:196:bodyOf`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/demo-server/src/index.ts:214:refusalOf`

Predicted table (sonnet):

- empty string (as body / as reason): `index.ts:196:bodyOf` {refused:'not-json'}; `index.ts:214:refusalOf` {message:'Body is not valid JSON',status:400}
- invalid text 'abc': `index.ts:196:bodyOf` {refused:'not-json'}; `index.ts:214:refusalOf` {message:'Body is not valid JSON',status:400}
- body over the size cap / reason 'too-large': `index.ts:196:bodyOf` {refused:'too-large'} (when textOf returns undefined); `index.ts:214:refusalOf` {message:'Body is larger than 1 MB',status:413}
- JSON past MAX_CONDITION_DEPTH / reason 'too-deep': `index.ts:196:bodyOf` {refused:'too-deep'}; `index.ts:214:refusalOf` {message:'JSON is nested deeper than this server will read',status:400}
- text '0': `index.ts:196:bodyOf` {value:0}; `index.ts:214:refusalOf` {message:'Body is not valid JSON',status:400}

### G0008 (group, counted): unknown JSON value -> boolean

Anchor `packages/core/src/actions.ts:75:isJsonValue`. 0 SAME, 1 VARIANT, 4 DIFFERENT.

- VARIANT `packages/core/src/actions.ts:44:jsonValue`
- DIFFERENT `apps/demo-server/src/index.ts:267:deeperThan`
- DIFFERENT `packages/core/src/condition.ts:7:same`
- DIFFERENT `packages/core/src/guards.ts:2:isRecord`
- DIFFERENT `packages/designer/src/language.ts:8:isLanguage`

Predicted table (sonnet):

- undefined (deeperThan limit=32; same(v,v)): `actions.ts:75:isJsonValue` false; `actions.ts:44:jsonValue` false; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` false; `condition.ts:7:same` true
- null: `actions.ts:75:isJsonValue` true; `actions.ts:44:jsonValue` true; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` false; `condition.ts:7:same` true
- empty string or 0: `actions.ts:75:isJsonValue` true; `actions.ts:44:jsonValue` true; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` false; `condition.ts:7:same` true
- empty object: `actions.ts:75:isJsonValue` true; `actions.ts:44:jsonValue` true; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` true; `condition.ts:7:same` true
- empty array: `actions.ts:75:isJsonValue` true; `actions.ts:44:jsonValue` true; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` false; `condition.ts:7:same` true
- NaN: `actions.ts:75:isJsonValue` false; `actions.ts:44:jsonValue` false; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` false; `condition.ts:7:same` false
- cyclic object: `actions.ts:75:isJsonValue` false; `actions.ts:44:jsonValue` false; `index.ts:267:deeperThan` true; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` true; `condition.ts:7:same` true
- over 10000 values (flat array): `actions.ts:75:isJsonValue` false; `actions.ts:44:jsonValue` false; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` false; `guards.ts:2:isRecord` false; `condition.ts:7:same` true
- object with throwing enumerable getter: `actions.ts:75:isJsonValue` false; `actions.ts:44:jsonValue` throws; `index.ts:267:deeperThan` throws; `language.ts:8:isLanguage` false (getter not on a language field); `guards.ts:2:isRecord` true; `condition.ts:7:same` true
- valid language object: `actions.ts:75:isJsonValue` true; `actions.ts:44:jsonValue` true; `index.ts:267:deeperThan` false; `language.ts:8:isLanguage` true; `guards.ts:2:isRecord` true; `condition.ts:7:same` true

### G0008.R (residual): unknown JSON value -> boolean

Anchor `packages/core/src/guards.ts:2:isRecord`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `apps/demo-server/src/index.ts:267:deeperThan`
- DIFFERENT `packages/core/src/condition.ts:7:same`
- DIFFERENT `packages/designer/src/language.ts:8:isLanguage`

Predicted table (sonnet):

- null or undefined (same: x,x; deeperThan limit 0): `guards.ts:2:isRecord` false; `condition.ts:7:same` true; `language.ts:8:isLanguage` false; `index.ts:267:deeperThan` false
- '' or 0 (same: x,x; limit 0): `guards.ts:2:isRecord` false; `condition.ts:7:same` true; `language.ts:8:isLanguage` false; `index.ts:267:deeperThan` false
- {} (same: equal copy; limit 0): `guards.ts:2:isRecord` true; `condition.ts:7:same` true; `language.ts:8:isLanguage` false; `index.ts:267:deeperThan` false
- [] (same: equal copy; limit 0): `guards.ts:2:isRecord` false; `condition.ts:7:same` true; `language.ts:8:isLanguage` false; `index.ts:267:deeperThan` false
- valid Language object (same: equal copy; limit 0): `guards.ts:2:isRecord` true; `condition.ts:7:same` true; `language.ts:8:isLanguage` true; `index.ts:267:deeperThan` true
- NaN (same: NaN,NaN; limit 0): `guards.ts:2:isRecord` false; `condition.ts:7:same` false; `language.ts:8:isLanguage` false; `index.ts:267:deeperThan` false
- negative limit, scalar value 1: `guards.ts:2:isRecord` false; `condition.ts:7:same` true for (1,1); `language.ts:8:isLanguage` false; `index.ts:267:deeperThan` true

### G0008.R.R (residual): unknown JSON value -> boolean

Anchor `packages/designer/src/language.ts:8:isLanguage`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/demo-server/src/index.ts:267:deeperThan`
- DIFFERENT `packages/core/src/condition.ts:7:same`

Predicted table (sonnet):

- null: `language.ts:8:isLanguage` false; `condition.ts:7:same` (null,null) true; (null,undefined) false; `index.ts:267:deeperThan` false for limit >= 0
- empty object: `language.ts:8:isLanguage` false; `condition.ts:7:same` ({},{}) true; `index.ts:267:deeperThan` false for limit >= 0
- wrong type or NaN: `language.ts:8:isLanguage` false; `condition.ts:7:same` (NaN,NaN) false; ('1',1) false; `index.ts:267:deeperThan` false for limit >= 0
- deep nesting: `language.ts:8:isLanguage` checks top-level fields only; `condition.ts:7:same` false for non-identical values past depth 200; `index.ts:267:deeperThan` true once depth > limit
- negative limit or depth argument: `language.ts:8:isLanguage` no such parameter; `condition.ts:7:same` negative starting depth permits more recursion; `index.ts:267:deeperThan` true

### G0008.R.R.R (residual): unknown JSON value -> boolean

Anchor `packages/core/src/condition.ts:7:same`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/demo-server/src/index.ts:267:deeperThan`

Predicted table (sonnet):

- (null, null): `condition.ts:7:same` true; `index.ts:267:deeperThan` false
- ([], 0): `condition.ts:7:same` false; `index.ts:267:deeperThan` false
- ([1], 0): `condition.ts:7:same` false; `index.ts:267:deeperThan` true
- (1, -1): `condition.ts:7:same` false; `index.ts:267:deeperThan` true
- (NaN, NaN): `condition.ts:7:same` false; `index.ts:267:deeperThan` false
- (undefined, undefined): `condition.ts:7:same` true; `index.ts:267:deeperThan` false
- depth boundary (nesting past 200; second arg: equal distinct copy / limit 200): `condition.ts:7:same` false; `index.ts:267:deeperThan` true

### G0009 (group): unknown JSON value -> none

Anchor `packages/designer/src/panels/DocumentDialog.tsx:104:copy`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:116:download`

Predicted table (sonnet):

- empty text: `DocumentDialog.tsx:104:copy` passes '' to copyText; note follows the outcome; `DocumentDialog.tsx:116:download` downloads an empty file
- ordinary text, browser allows: `DocumentDialog.tsx:104:copy` clipboard copy; note '<what> copied to the clipboard.'; `DocumentDialog.tsx:116:download` downloads the text as application/json under filename
- clipboard unavailable: `DocumentDialog.tsx:104:copy` note: no clipboard here, copy manually; `DocumentDialog.tsx:116:download` unaffected; downloads
- clipboard refused: `DocumentDialog.tsx:104:copy` note: access refused, copy manually; `DocumentDialog.tsx:116:download` unaffected; downloads
- non-JSON text: `DocumentDialog.tsx:104:copy` passed to copyText unchecked; `DocumentDialog.tsx:116:download` downloaded unchecked

### G0010 (group, counted): unknown JSON value -> text

Anchor `packages/core/src/actions.ts:36:jsonShape`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/core/src/actions.ts:48:walkJson`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:299:spell`

Predicted table (sonnet):

- null: `actions.ts:36:jsonShape` 'json'; `ConditionEditor.tsx:299:spell` 'null'; `actions.ts:48:walkJson` 'json'
- undefined: `actions.ts:36:jsonShape` 'not-json'; `ConditionEditor.tsx:299:spell` undefined, unless jsonToString throws; `actions.ts:48:walkJson` 'not-json'
- empty string: `actions.ts:36:jsonShape` 'json'; `ConditionEditor.tsx:299:spell` '' if jsonToString('') is '', else depends on it coercing back; `actions.ts:48:walkJson` 'json'
- NaN: `actions.ts:36:jsonShape` 'not-json'; `ConditionEditor.tsx:299:spell` 'null'; `actions.ts:48:walkJson` 'not-json'
- cyclic object: `actions.ts:36:jsonShape` 'not-json'; `ConditionEditor.tsx:299:spell` throws TypeError; `actions.ts:48:walkJson` 'not-json'
- object with a throwing getter: `actions.ts:36:jsonShape` 'not-json'; `ConditionEditor.tsx:299:spell` throws; `actions.ts:48:walkJson` throws
- value 0 with limit 0: `actions.ts:36:jsonShape` 'too-large'; `ConditionEditor.tsx:299:spell` '0' (no limit parameter); `actions.ts:48:walkJson` 'too-large'

### G0011 (group, counted): URL / link address -> text

Anchor `packages/core/src/image.ts:8:safeImageSource`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/core/src/json.ts:122:safeHref`
- DIFFERENT `apps/playground/src/App.tsx:62:initialExample`

Predicted table (sonnet):

- undefined or null: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` undefined; `App.tsx:62:initialExample` takes no argument; no ?example gives ''
- empty or blank string: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` undefined; `App.tsx:62:initialExample` ?example= gives ''
- number 0: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` '0'; `App.tsx:62:initialExample` n/a
- relative path 'a.png': `image.ts:8:safeImageSource` 'a.png'; `json.ts:122:safeHref` 'a.png'; `App.tsx:62:initialExample` n/a
- padded https URL: `image.ts:8:safeImageSource` trimmed URL; `json.ts:122:safeHref` trimmed URL; `App.tsx:62:initialExample` n/a
- mailto: or tel:: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` the address; `App.tsx:62:initialExample` n/a
- javascript: URL: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` undefined; `App.tsx:62:initialExample` n/a
- leading //host: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` undefined; `App.tsx:62:initialExample` n/a
- interior backslash 'a\b': `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` 'a\b'; `App.tsx:62:initialExample` n/a
- interior control character: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` undefined; `App.tsx:62:initialExample` n/a
- small raster data URI (png base64): `image.ts:8:safeImageSource` the data URI; `json.ts:122:safeHref` undefined; `App.tsx:62:initialExample` n/a
- data URI over 2 MiB decoded: `image.ts:8:safeImageSource` undefined; `json.ts:122:safeHref` undefined; `App.tsx:62:initialExample` n/a
- known / unknown example id: `image.ts:8:safeImageSource` as a relative string: returned; `json.ts:122:safeHref` as a relative string: returned; `App.tsx:62:initialExample` the id / ''

### G0012 (group, counted): action reference -> none

Anchor `packages/designer/src/panels/FormSettings.tsx:35:commitParams`. 0 SAME, 1 VARIANT, 4 DIFFERENT.

- VARIANT `packages/designer/src/panels/Actions.tsx:65:commit`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:53:write`
- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:112:addAction`
- DIFFERENT `packages/designer/src/store.ts:626:setCodeActions`

Predicted table (sonnet):

- empty (empty text, object, name or choice): `FormSettings.tsx:35:commitParams` error 'Parameters must be valid JSON.'; `Actions.tsx:65:commit` if equal to stored: clears error; otherwise error 'Parameters must be valid JSON.'; `ActionFields.tsx:53:write` {}: onChange with copy of existing params; `store.ts:626:setCodeActions` {}: actions set to {}; if any were removed, root passed through retainActionRefs; `FormSettings.tsx:112:addAction` trimmed '': shows keyProblem result if any; otherwise adds action '' unless it exists; `Actions.tsx:164:add` returns, no effect
- invalid (malformed or unrecognised): `FormSettings.tsx:35:commitParams` error 'Parameters must be valid JSON.'; `Actions.tsx:65:commit` if changed: error 'Parameters must be valid JSON.'; if equal to stored: clears error; `ActionFields.tsx:53:write` unknown keys added unchecked; `store.ts:626:setCodeActions` entries stored unchecked; `FormSettings.tsx:112:addAction` shows keyProblem result; adds nothing; `Actions.tsx:164:add` non-'builtin' prefix: appends code ref with params {}
- null, undefined or non-object: `FormSettings.tsx:35:commitParams` text 'null', '0' or '[]': error 'Parameters must be a JSON object.'; `Actions.tsx:65:commit` if changed: error 'Parameters must be a JSON object.'; if equal to stored: clears error; `ActionFields.tsx:53:write` null or undefined argument: throws TypeError; `store.ts:626:setCodeActions` null or undefined: throws TypeError; `FormSettings.tsx:112:addAction` name 'null' is treated as an ordinary string; `Actions.tsx:164:add` missing choice: returns, no effect
- unchanged or already existing input: `FormSettings.tsx:35:commitParams` valid object text: onChange called again, error cleared; `Actions.tsx:65:commit` error cleared, onChange not called; `ActionFields.tsx:53:write` onChange called with equal params in a new object; `store.ts:626:setCodeActions` apply called; root kept; `FormSettings.tsx:112:addAction` error '<name> already exists.'; `Actions.tsx:164:add` appends another ref even if a duplicate
- valid new input: `FormSettings.tsx:35:commitParams` onChange with params replaced; error cleared; `Actions.tsx:65:commit` onChange with params replaced; error cleared; `ActionFields.tsx:53:write` onChange with merged params; `store.ts:626:setCodeActions` document actions replaced; `FormSettings.tsx:112:addAction` action added; name and error cleared; `Actions.tsx:164:add` ref appended; choice reset
- undefined value for a key: `FormSettings.tsx:35:commitParams` not expressible in JSON; text 'undefined' gives 'Parameters must be valid JSON.'; `Actions.tsx:65:commit` text 'undefined', if changed: 'Parameters must be valid JSON.'; `ActionFields.tsx:53:write` key deleted from params; `store.ts:626:setCodeActions` key counts as present and is stored with undefined; `FormSettings.tsx:112:addAction` not applicable; `Actions.tsx:164:add` not applicable
- time zone or units: `FormSettings.tsx:35:commitParams` none; `Actions.tsx:65:commit` none; `ActionFields.tsx:53:write` none; `store.ts:626:setCodeActions` names sorted for undo label; `FormSettings.tsx:112:addAction` name trimmed; `Actions.tsx:164:add` none

### G0012.R (residual): action reference -> none

Anchor `packages/designer/src/panels/FormSettings.tsx:112:addAction`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:53:write`
- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`
- DIFFERENT `packages/designer/src/store.ts:626:setCodeActions`

Predicted table (sonnet):

- empty input: `FormSettings.tsx:112:addAction` keyProblem('') decides: error shown, or action '' added; `ActionFields.tsx:53:write` {}: onChange with copied params; `Actions.tsx:164:add` '' choice: nothing happens; `store.ts:626:setCodeActions` {}: actions cleared; refs pruned if any name was removed
- null input: `FormSettings.tsx:112:addAction` null actionName: TypeError; `ActionFields.tsx:53:write` TypeError; `Actions.tsx:164:add` null choice: nothing happens; `store.ts:626:setCodeActions` TypeError
- whitespace-padded or blank text: `FormSettings.tsx:112:addAction` name trimmed, then checked; `ActionFields.tsx:53:write` string values stored untrimmed; `Actions.tsx:164:add` choice ' ': appends code action named '' with empty params; `store.ts:626:setCodeActions` names stored untrimmed
- unknown or malformed value: `FormSettings.tsx:112:addAction` keyProblem result sets error; nothing added; `ActionFields.tsx:53:write` unknown keys added unchecked; `Actions.tsx:164:add` non-builtin prefix: code action; unknown builtin: empty params; `store.ts:626:setCodeActions` stored unchecked
- existing name: `FormSettings.tsx:112:addAction` '<name> already exists.' if it passes keyProblem; nothing added; `ActionFields.tsx:53:write` existing param overwritten; `Actions.tsx:164:add` another reference appended; `store.ts:626:setCodeActions` supplied set replaces the old one
- undefined entry value: `FormSettings.tsx:112:addAction` not applicable: takes no argument; `ActionFields.tsx:53:write` that param key is deleted; `Actions.tsx:164:add` undefined choice: nothing happens; `store.ts:626:setCodeActions` stored under its name unchecked

### G0012.R.R (residual): action reference -> none

Anchor `packages/designer/src/panels/Actions.tsx:164:add`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:53:write`
- DIFFERENT `packages/designer/src/store.ts:626:setCodeActions`

Predicted table (sonnet):

- empty (no choice / {}): `Actions.tsx:164:add` returns, nothing written; `store.ts:626:setCodeActions` actions set to {}; non-builtin refs pruned if any name was removed; `ActionFields.tsx:53:write` onChange with copy of existing params
- null or undefined argument: `Actions.tsx:164:add` returns if choices has no entry for it; `store.ts:626:setCodeActions` throws TypeError; `ActionFields.tsx:53:write` throws TypeError
- unknown name or key: `Actions.tsx:164:add` unknown builtin gets empty params; non-builtin prefix makes code action; `store.ts:626:setCodeActions` stored unchecked; `ActionFields.tsx:53:write` added to params
- undefined entry value: `Actions.tsx:164:add` choice treated as ''; returns; `store.ts:626:setCodeActions` stored with the name present; `ActionFields.tsx:53:write` key deleted
- ordinary input: `Actions.tsx:164:add` appends action ref to event and clears choice; `store.ts:626:setCodeActions` replaces document actions; `ActionFields.tsx:53:write` onChange with merged params
- time zone or units: `Actions.tsx:164:add` none; `store.ts:626:setCodeActions` names sorted for undo label; `ActionFields.tsx:53:write` none

### G0012.R.R.R (residual): action reference -> none

Anchor `packages/designer/src/panels/ActionFields.tsx:53:write`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:626:setCodeActions`

Predicted table (sonnet):

- empty object: `ActionFields.tsx:53:write` onChange with action holding a copy of existing params; `store.ts:626:setCodeActions` replaces doc.actions with {}; prunes references if any action was removed
- null or undefined argument: `ActionFields.tsx:53:write` TypeError; `store.ts:626:setCodeActions` TypeError
- entry with undefined value: `ActionFields.tsx:53:write` that param key deleted; `store.ts:626:setCodeActions` name stored with undefined value
- entry with null value: `ActionFields.tsx:53:write` null stored in params; `store.ts:626:setCodeActions` name stored with null value, unchecked here
- unrecognized key: `ActionFields.tsx:53:write` added to params; `store.ts:626:setCodeActions` stored as an action name
- existing key omitted: `ActionFields.tsx:53:write` existing param kept; `store.ts:626:setCodeActions` action removed and references pruned

### G0013 (group): action reference -> record

Anchor `packages/core/src/actions.ts:152:runActions`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/actions.ts:144:builtin`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:138:decodeRef`

Predicted table (sonnet):

- empty ([] / '' / {}): `actions.ts:152:runActions` [] -> {ok:true,effects:[]}; `actions.ts:144:builtin` {} -> effectOf({kind:undefined}), expected undefined; `ConditionEditor.tsx:138:decodeRef` '' -> {kind:'ref',dataKey:''}
- null: `actions.ts:152:runActions` throws TypeError; `actions.ts:144:builtin` undefined; `ConditionEditor.tsx:138:decodeRef` throws TypeError
- unknown built-in name (string 'x' for decodeRef): `actions.ts:152:runActions` {ok:false,error:'Invalid built-in action.',action:name}; `actions.ts:144:builtin` undefined; `ConditionEditor.tsx:138:decodeRef` {kind:'ref',dataKey:'x'}
- code action without evaluator: `actions.ts:152:runActions` known name skipped, ok:true; unknown name ok:false; `actions.ts:144:builtin` ignores type; converts by name; `ConditionEditor.tsx:138:decodeRef` n/a
- 'row:a': `actions.ts:152:runActions` n/a (takes a list of references); `actions.ts:144:builtin` n/a (takes a reference); `ConditionEditor.tsx:138:decodeRef` {kind:'ref',dataKey:'a',scope:'row'}

### G0013.R (residual): action reference -> record

Anchor `packages/core/src/actions.ts:144:builtin`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:138:decodeRef`

Predicted table (sonnet):

- null or undefined: `actions.ts:144:builtin` undefined; `ConditionEditor.tsx:138:decodeRef` throws TypeError
- empty string: `actions.ts:144:builtin` undefined (effectOf not shown; per manifest); `ConditionEditor.tsx:138:decodeRef` {kind:'ref',dataKey:''}
- 'row:a': `actions.ts:144:builtin` undefined (no name); `ConditionEditor.tsx:138:decodeRef` {kind:'ref',dataKey:'a',scope:'row'}
- 'rowx' (no colon): `actions.ts:144:builtin` undefined; `ConditionEditor.tsx:138:decodeRef` {kind:'ref',dataKey:'rowx',scope:'row'}
- action reference with unknown name: `actions.ts:144:builtin` undefined; `ConditionEditor.tsx:138:decodeRef` throws TypeError (no indexOf)

### G0014 (group, counted): evaluation scope / context -> record

Anchor `packages/renderer/src/index.tsx:519:contextWith`. 0 SAME, 1 VARIANT, 5 DIFFERENT.

- VARIANT `packages/renderer/src/index.tsx:527:write`
- DIFFERENT `packages/core/src/json.ts:173:readPath`
- DIFFERENT `packages/core/src/validation.ts:456:rowData`
- DIFFERENT `packages/core/src/validation.ts:522:submittedAcross`
- DIFFERENT `packages/core/src/validation.ts:547:validateAcross`
- DIFFERENT `packages/renderer/src/index.tsx:172:useRenderContext`

Predicted table (sonnet):

- empty (path '', scopes [], scope {}): `index.tsx:519:contextWith` undefined (keyProblem rejects ''); `index.tsx:527:write` value; `validation.ts:456:rowData` data; `json.ts:173:readPath` undefined; `validation.ts:547:validateAcross` empty prototype-less object; `index.tsx:172:useRenderContext` takes no argument; `validation.ts:522:submittedAcross` {}
- null or undefined main input: `index.tsx:519:contextWith` null path: TypeError; `index.tsx:527:write` source nullish, path 'a': {a:value}; `validation.ts:456:rowData` null scope: TypeError; `json.ts:173:readPath` null source: undefined; `validation.ts:547:validateAcross` null scopes: TypeError; `index.tsx:172:useRenderContext` no provider: throws Error; `validation.ts:522:submittedAcross` null scopes: TypeError
- nominal: `index.tsx:519:contextWith` copy with value set at path; `index.tsx:527:write` copy with value set at path; `validation.ts:456:rowData` row values, else data; `json.ts:173:readPath` value at path; `validation.ts:547:validateAcross` merged errors, first wins; `index.tsx:172:useRenderContext` the context; `validation.ts:522:submittedAcross` merged answers, first non-null wins
- array or primitive intermediate, path 'a.b': `index.tsx:519:contextWith` replaced: {a:{b:value}}; `index.tsx:527:write` replaced: {a:{b:value}}; `validation.ts:456:rowData` n/a; `json.ts:173:readPath` undefined; `validation.ts:547:validateAcross` n/a; `index.tsx:172:useRenderContext` n/a; `validation.ts:522:submittedAcross` n/a
- empty segment 'a..b': `index.tsx:519:contextWith` undefined; `index.tsx:527:write` {...source, a:value}; `validation.ts:456:rowData` n/a; `json.ts:173:readPath` undefined; `validation.ts:547:validateAcross` n/a; `index.tsx:172:useRenderContext` n/a; `validation.ts:522:submittedAcross` n/a
- reserved segment '__proto__': `index.tsx:519:contextWith` undefined (assuming keyProblem rejects it); `index.tsx:527:write` object with own '__proto__' property; `validation.ts:456:rowData` n/a; `json.ts:173:readPath` undefined unless an own key; `validation.ts:547:validateAcross` n/a; `index.tsx:172:useRenderContext` n/a; `validation.ts:522:submittedAcross` n/a
- start index at=1, path 'a.b', source {}: `index.tsx:519:contextWith` cannot be passed; yields {a:{b:value}}; `index.tsx:527:write` {b:value}; `validation.ts:456:rowData` n/a; `json.ts:173:readPath` n/a; `validation.ts:547:validateAcross` n/a; `index.tsx:172:useRenderContext` n/a; `validation.ts:522:submittedAcross` n/a

### G0014.R (residual): evaluation scope / context -> record

Anchor `packages/core/src/validation.ts:547:validateAcross`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/core/src/json.ts:173:readPath`
- DIFFERENT `packages/core/src/validation.ts:456:rowData`
- DIFFERENT `packages/core/src/validation.ts:522:submittedAcross`
- DIFFERENT `packages/renderer/src/index.tsx:172:useRenderContext`

Predicted table (sonnet):

- empty input: `validation.ts:547:validateAcross` scopes []: {} without prototype; `validation.ts:456:rowData` scope {}: data; `json.ts:173:readPath` path '': undefined; `validation.ts:522:submittedAcross` scopes []: {} plain object; `index.tsx:172:useRenderContext` no provider (null context): throws Error
- null or undefined input: `validation.ts:547:validateAcross` null scopes: TypeError; `validation.ts:456:rowData` null scope: TypeError; `json.ts:173:readPath` null source with non-empty path: undefined; `validation.ts:522:submittedAcross` null scopes: TypeError; `index.tsx:172:useRenderContext` takes no arguments
- valid input: `validation.ts:547:validateAcross` merged error messages by address; `validation.ts:456:rowData` row.values if present, else data; `json.ts:173:readPath` value at the dotted path; `validation.ts:522:submittedAcross` merged submitted answers by key; `index.tsx:172:useRenderContext` the context object
- repeated key across scopes: `validation.ts:547:validateAcross` first non-nullish message kept; `validation.ts:456:rowData` not applicable; `json.ts:173:readPath` not applicable; `validation.ts:522:submittedAcross` first non-nullish value kept; `index.tsx:172:useRenderContext` not applicable

### G0014.R.R (residual): evaluation scope / context -> record

Anchor `packages/core/src/json.ts:173:readPath`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:456:rowData`
- DIFFERENT `packages/core/src/validation.ts:522:submittedAcross`
- DIFFERENT `packages/renderer/src/index.tsx:172:useRenderContext`

Predicted table (sonnet):

- empty input: `json.ts:173:readPath` empty path: undefined; `validation.ts:456:rowData` scope {}: data; `validation.ts:522:submittedAcross` empty scopes: {}; `index.tsx:172:useRenderContext` no provider with null context: throws Error
- null input: `json.ts:173:readPath` null source: undefined; `validation.ts:456:rowData` null scope: TypeError; `validation.ts:522:submittedAcross` null scopes: TypeError; `index.tsx:172:useRenderContext` null context: throws Error
- invalid input: `json.ts:173:readPath` empty segment, array step or non-own key: undefined; `validation.ts:456:rowData` non-null row values returned unchecked; `validation.ts:522:submittedAcross` repeated key: first non-null value kept; `index.tsx:172:useRenderContext` any truthy context returned
- valid input: `json.ts:173:readPath` value at dotted path; `validation.ts:456:rowData` row values, else data; `validation.ts:522:submittedAcross` merged submitted data; `index.tsx:172:useRenderContext` the context

### G0014.R.R.R (residual): evaluation scope / context -> record

Anchor `packages/core/src/validation.ts:456:rowData`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:522:submittedAcross`
- DIFFERENT `packages/renderer/src/index.tsx:172:useRenderContext`

Predicted table (sonnet):

- empty (no row / empty scopes / no provider): `validation.ts:456:rowData` form data unchanged; `validation.ts:522:submittedAcross` {}; `index.tsx:172:useRenderContext` throws Error (inside <FormRenderer>)
- null scope or scopes: `validation.ts:456:rowData` TypeError; `validation.ts:522:submittedAcross` null scopes: TypeError; `index.tsx:172:useRenderContext` takes no argument; null context throws Error
- scope with row values: `validation.ts:456:rowData` row.values; `validation.ts:522:submittedAcross` merged submittedData for each scope; `index.tsx:172:useRenderContext` takes no argument; returns the truthy context
- repeated keys across scopes: `validation.ts:456:rowData` not applicable: one scope; `validation.ts:522:submittedAcross` first non-null value wins; `index.tsx:172:useRenderContext` not applicable
- invalid value: `validation.ts:456:rowData` non-nullish row values returned unchecked; `validation.ts:522:submittedAcross` depends on submittedData; `index.tsx:172:useRenderContext` falsy context throws; truthy returned unchanged

### G0014.R.R.R.R (residual): evaluation scope / context -> record

Unjudged: `packages/core/src/validation.ts:522:submittedAcross`, `packages/renderer/src/index.tsx:172:useRenderContext`

### G0015 (group): data key / answer path -> collection

Anchor `packages/core/src/tree.ts:273:writersOf`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:25:pushRow`
- DIFFERENT `packages/core/src/rows.ts:53:decodeRow`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:397:withoutOwn`

Predicted table (sonnet):

- empty input: `tree.ts:273:writersOf` unmatched '' key: []; `rows.ts:53:decodeRow` empty path []; `Properties.tsx:397:withoutOwn` []; `rows.ts:25:pushRow` [frame]
- null main input: `tree.ts:273:writersOf` []; `rows.ts:53:decodeRow` TypeError; `Properties.tsx:397:withoutOwn` TypeError with node schema; else null; `rows.ts:25:pushRow` TypeError
- invalid or unmatched: `tree.ts:273:writersOf` []; `rows.ts:53:decodeRow` undefined; `Properties.tsx:397:withoutOwn` equal copy if own key absent; same list if no schema; `rows.ts:25:pushRow` frame appended unchecked
- nominal: `tree.ts:273:writersOf` keys of schema nodes writing the data key; `rows.ts:53:decodeRow` frames with zero-based indexes; `Properties.tsx:397:withoutOwn` list without the node's data key; `rows.ts:25:pushRow` path plus frame

### G0015.R (residual): data key / answer path -> collection

Anchor `packages/core/src/rows.ts:53:decodeRow`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:25:pushRow`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:397:withoutOwn`

Predicted table (sonnet):

- empty input: `rows.ts:53:decodeRow` '': NO_ROWS (empty path); `Properties.tsx:397:withoutOwn` []: []; `rows.ts:25:pushRow` path []: [frame]
- null or undefined input: `rows.ts:53:decodeRow` TypeError; `Properties.tsx:397:withoutOwn` null keys: TypeError with schema, else returned as is; `rows.ts:25:pushRow` null path: TypeError
- invalid input: `rows.ts:53:decodeRow` malformed segment or reserved key: undefined; `Properties.tsx:397:withoutOwn` node without schema: same list; `rows.ts:25:pushRow` any frame appended
- valid input: `rows.ts:53:decodeRow` array of {key, index} frames; `Properties.tsx:397:withoutOwn` list without the node's own data key; `rows.ts:25:pushRow` new path with the frame appended

### G0015.R.R (residual): data key / answer path -> collection

Anchor `packages/designer/src/panels/Properties.tsx:397:withoutOwn`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:25:pushRow`

Predicted table (sonnet):

- empty list: `Properties.tsx:397:withoutOwn` []; `rows.ts:25:pushRow` [frame]
- null list: `Properties.tsx:397:withoutOwn` with schema: TypeError; without: null; `rows.ts:25:pushRow` TypeError
- non-empty list: `Properties.tsx:397:withoutOwn` with schema: copy without own data key; without: same list; `rows.ts:25:pushRow` new array with frame appended
- null second argument: `Properties.tsx:397:withoutOwn` null node: TypeError; `rows.ts:25:pushRow` null frame appended

### G0016 (group): data key / answer path -> record

Anchor `packages/core/src/rows.ts:380:decodeAddress`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:29:innermost`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:113:emptyCondition`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:405:seedProps`

Predicted table (sonnet):

- empty input ('' or []; seedProps row keys undefined): `rows.ts:380:decodeAddress` '' gives undefined; `Properties.tsx:405:seedProps` [] gives undefined; `ConditionEditor.tsx:113:emptyCondition` '' gives {op:'truthy',value:{kind:'ref',dataKey:''}}; `rows.ts:29:innermost` [] gives undefined
- null first argument (seedProps row keys undefined): `rows.ts:380:decodeAddress` throws TypeError; `Properties.tsx:405:seedProps` throws TypeError; `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:null}}; `rows.ts:29:innermost` throws TypeError
- valid input ('a', or ['a'] for array parameters): `rows.ts:380:decodeAddress` {path:NO_ROWS,name:'a'}; `Properties.tsx:405:seedProps` {firstDataKey:'a'}; `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:'a'}}; `rows.ts:29:innermost` 'a'
- row scope (second argument ['r'] or 'row'; first 'a' or ['a']): `rows.ts:380:decodeAddress` second argument ignored; {path:NO_ROWS,name:'a'}; `Properties.tsx:405:seedProps` {firstDataKey:'r',firstDataKeyScope:'row'}; `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:'a',scope:'row'}}; `rows.ts:29:innermost` second argument ignored; 'a'

### G0016.R (residual): data key / answer path -> record

Anchor `packages/designer/src/panels/Properties.tsx:405:seedProps`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:29:innermost`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:113:emptyCondition`

Predicted table (sonnet):

- empty array first argument (no second): `Properties.tsx:405:seedProps` undefined; `rows.ts:29:innermost` undefined; `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:[]}}
- undefined first argument (no second): `Properties.tsx:405:seedProps` throws TypeError; `rows.ts:29:innermost` throws TypeError; `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:undefined}}
- ['a','b'] (no second): `Properties.tsx:405:seedProps` {firstDataKey:'a'}; `rows.ts:29:innermost` 'b'; `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:['a','b']}}
- empty string first argument (no second): `Properties.tsx:405:seedProps` undefined; `rows.ts:29:innermost` undefined; `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:''}}
- row case: seedProps(['a'],['r']); emptyCondition('r','row'): `Properties.tsx:405:seedProps` {firstDataKey:'r',firstDataKeyScope:'row'}; `rows.ts:29:innermost` 'a' (second argument ignored); `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:'r',scope:'row'}}

### G0016.R.R (residual): data key / answer path -> record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:113:emptyCondition`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:29:innermost`

Predicted table (sonnet):

- empty ('' key / [] path): `ConditionEditor.tsx:113:emptyCondition` {op:'truthy',value:{kind:'ref',dataKey:''}}; `rows.ts:29:innermost` undefined
- null or undefined: `ConditionEditor.tsx:113:emptyCondition` truthy condition whose ref holds null/undefined; `rows.ts:29:innermost` throws TypeError
- ordinary input: `ConditionEditor.tsx:113:emptyCondition` truthy condition referencing the key; `rows.ts:29:innermost` last RowFrame
- scope 'row': `ConditionEditor.tsx:113:emptyCondition` ref includes scope:'row'; `rows.ts:29:innermost` not applicable (no scope parameter)
- time zone or units: `ConditionEditor.tsx:113:emptyCondition` none; `rows.ts:29:innermost` none

### G0017 (group): data key / answer path -> text

Anchor `packages/core/src/rows.ts:34:encodeRow`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:45:addressOf`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:134:encodeRef`
- DIFFERENT `packages/renderer/src/index.tsx:316:errorAt`

Predicted table (sonnet):

- empty path / empty map / empty key (name 'n', address '', scope 'form'): `rows.ts:34:encodeRow` ''; `rows.ts:45:addressOf` 'n'; `index.tsx:316:errorAt` undefined; `ConditionEditor.tsx:134:encodeRef` 'form:'
- null first argument (second 'n', or 'k' for encodeRef): `rows.ts:34:encodeRow` throws TypeError; `rows.ts:45:addressOf` throws TypeError; `index.tsx:316:errorAt` throws TypeError; `ConditionEditor.tsx:134:encodeRef` 'null:k'
- path [{key:'a',index:0}], name 'n' (errors {}, scope 'row', key 'n'): `rows.ts:34:encodeRow` 'a[0]'; `rows.ts:45:addressOf` 'a[0].n'; `index.tsx:316:errorAt` undefined; `ConditionEditor.tsx:134:encodeRef` 'row:n'
- invalid frame {key:'',index:-1}, name '' (errors {}, scope 'form', key ''): `rows.ts:34:encodeRow` '[-1]'; `rows.ts:45:addressOf` '[-1].'; `index.tsx:316:errorAt` undefined; `ConditionEditor.tsx:134:encodeRef` 'form:'

### G0017.R (residual): data key / answer path -> text

Anchor `packages/core/src/rows.ts:45:addressOf`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:134:encodeRef`
- DIFFERENT `packages/renderer/src/index.tsx:316:errorAt`

Predicted table (sonnet):

- empty prefix or collection: `rows.ts:45:addressOf` path []: name alone; `ConditionEditor.tsx:134:encodeRef` key '': scope + ':'; `index.tsx:316:errorAt` errors {}: undefined
- null input: `rows.ts:45:addressOf` null path: TypeError; `ConditionEditor.tsx:134:encodeRef` null key: scope + ':null'; `index.tsx:316:errorAt` null errors: TypeError
- unvalidated or unknown name: `rows.ts:45:addressOf` appended as is; `ConditionEditor.tsx:134:encodeRef` joined as is; `index.tsx:316:errorAt` undefined
- non-empty valid input: `rows.ts:45:addressOf` encoded row path + '.' + name; `ConditionEditor.tsx:134:encodeRef` scope + ':' + dataKey; `index.tsx:316:errorAt` the error stored at that own key

### G0017.R.R (residual): data key / answer path -> text

Anchor `packages/renderer/src/index.tsx:316:errorAt`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:134:encodeRef`

Predicted table (sonnet):

- empty string key: `index.tsx:316:errorAt` errors[''] if own, else undefined; `ConditionEditor.tsx:134:encodeRef` scope + ':'
- null first argument: `index.tsx:316:errorAt` TypeError; `ConditionEditor.tsx:134:encodeRef` 'null:' + dataKey
- null second argument: `index.tsx:316:errorAt` errors['null'] if own, else undefined; `ConditionEditor.tsx:134:encodeRef` scope + ':null'
- unknown or inherited name: `index.tsx:316:errorAt` undefined; `ConditionEditor.tsx:134:encodeRef` scope + ':' + name

### G0018 (group, counted): single answer value -> boolean

Anchor `packages/core/src/json.ts:148:isEmpty`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- VARIANT `packages/core/src/validation.ts:148:isMissing`
- DIFFERENT `apps/demo-server/src/index.ts:132:object`
- DIFFERENT `packages/core/src/validation.ts:160:matchesFieldType`
- DIFFERENT `packages/renderer/src/kit-props.ts:15:bool`

Predicted table (sonnet):

- 0: `json.ts:148:isEmpty` false; `validation.ts:148:isMissing` false; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` false; `index.ts:132:object` false
- undefined or null (matchesFieldType type='string'): `json.ts:148:isEmpty` true; `validation.ts:148:isMissing` true; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` true; `index.ts:132:object` false
- empty or blank string: `json.ts:148:isEmpty` true; `validation.ts:148:isMissing` true; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` true; `index.ts:132:object` false
- empty array: `json.ts:148:isEmpty` true; `validation.ts:148:isMissing` true; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` true; `index.ts:132:object` false
- empty object: `json.ts:148:isEmpty` true; `validation.ts:148:isMissing` true; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` true; `index.ts:132:object` true
- false: `json.ts:148:isEmpty` false; `validation.ts:148:isMissing` true; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` false; `index.ts:132:object` false
- true: `json.ts:148:isEmpty` false; `validation.ts:148:isMissing` false; `kit-props.ts:15:bool` true; `validation.ts:160:matchesFieldType` false; `index.ts:132:object` false
- NaN: `json.ts:148:isEmpty` false; `validation.ts:148:isMissing` false; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` false; `index.ts:132:object` false
- string 'abc': `json.ts:148:isEmpty` false; `validation.ts:148:isMissing` false; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` true; `index.ts:132:object` false
- non-empty object: `json.ts:148:isEmpty` false; `validation.ts:148:isMissing` false; `kit-props.ts:15:bool` false; `validation.ts:160:matchesFieldType` false; `index.ts:132:object` true

### G0018.R (residual, counted): single answer value -> boolean

Anchor `packages/core/src/validation.ts:160:matchesFieldType`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `apps/demo-server/src/index.ts:132:object`
- DIFFERENT `packages/renderer/src/kit-props.ts:15:bool`

Predicted table (sonnet):

- null or undefined (type 'object'; assumes isEmpty is true): `validation.ts:160:matchesFieldType` true; `kit-props.ts:15:bool` false; `index.ts:132:object` false
- empty string (type 'object'; assumes isEmpty is true): `validation.ts:160:matchesFieldType` true; `kit-props.ts:15:bool` false; `index.ts:132:object` false
- 0 (type 'object'; assumes 0 is not empty): `validation.ts:160:matchesFieldType` false; `kit-props.ts:15:bool` false; `index.ts:132:object` false
- plain non-empty object (type 'object'): `validation.ts:160:matchesFieldType` true; `kit-props.ts:15:bool` false; `index.ts:132:object` true
- non-empty array (type 'object'): `validation.ts:160:matchesFieldType` false; `kit-props.ts:15:bool` false; `index.ts:132:object` false
- true (type 'boolean'): `validation.ts:160:matchesFieldType` true; `kit-props.ts:15:bool` true; `index.ts:132:object` false
- false (type 'boolean'; assumes false is not empty): `validation.ts:160:matchesFieldType` true; `kit-props.ts:15:bool` false; `index.ts:132:object` false
- superset: type 'number', value 5: `validation.ts:160:matchesFieldType` true; `kit-props.ts:15:bool` false; `index.ts:132:object` false

### G0019 (group): single answer value -> none

Anchor `packages/core/src/tree.ts:738:text`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/PreviewData.tsx:22:copy`
- DIFFERENT `packages/renderer/src/kit-props.ts:25:changed`

Predicted table (sonnet):

- 0: `tree.ts:738:text` records malformed error; `kit-props.ts:25:changed` passes 0; `PreviewData.tsx:22:copy` copies '0'
- null (data for copy): `tree.ts:738:text` records malformed error; `kit-props.ts:25:changed` onChange(null), then events.onChange(null) if present; `PreviewData.tsx:22:copy` copies 'null'
- empty string: `tree.ts:738:text` accepted, nothing recorded; `kit-props.ts:25:changed` passes ''; `PreviewData.tsx:22:copy` copies '""'
- circular object: `tree.ts:738:text` records malformed error; `kit-props.ts:25:changed` passes it through; `PreviewData.tsx:22:copy` promise rejects with TypeError
- clipboard refused: `tree.ts:738:text` n/a; `kit-props.ts:25:changed` n/a; `PreviewData.tsx:22:copy` focuses and selects editor, sets refused note

### G0019.R (residual): single answer value -> none

Anchor `packages/designer/src/panels/PreviewData.tsx:22:copy`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/renderer/src/kit-props.ts:25:changed`

Predicted table (sonnet):

- empty value (copy: data {}; changed: value ''): `PreviewData.tsx:22:copy` copies '{}'; sets note by outcome; `kit-props.ts:25:changed` onChange(''), then events.onChange('') if present
- null value: `PreviewData.tsx:22:copy` copies 'null'; `kit-props.ts:25:changed` onChange(null), then events.onChange(null) if present
- circular or BigInt value: `PreviewData.tsx:22:copy` promise rejects; `kit-props.ts:25:changed` passed through unchanged
- missing handler or clipboard unavailable: `PreviewData.tsx:22:copy` focuses and selects editor; unavailable note; `kit-props.ts:25:changed` events undefined: only onChange is called
- failing operation (clipboard refused; onChange throws): `PreviewData.tsx:22:copy` focuses and selects editor; refused note; `kit-props.ts:25:changed` error propagates; event handler not called

### G0020 (group, counted): single answer value -> number

Anchor `packages/core/src/validation.ts:185:comparableNumber`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/core/src/validation.ts:156:asNumber`
- DIFFERENT `packages/core/src/validation.ts:152:lengthOf`

Predicted table (sonnet):

- undefined: `validation.ts:185:comparableNumber` undefined; `validation.ts:156:asNumber` NaN; `validation.ts:152:lengthOf` jsonToString(undefined).length
- null: `validation.ts:185:comparableNumber` 0; `validation.ts:156:asNumber` 0; `validation.ts:152:lengthOf` jsonToString(null).length
- empty string: `validation.ts:185:comparableNumber` 0; `validation.ts:156:asNumber` 0; `validation.ts:152:lengthOf` jsonToString('').length
- number 0: `validation.ts:185:comparableNumber` 0; `validation.ts:156:asNumber` 0; `validation.ts:152:lengthOf` jsonToString(0).length
- text 'abc': `validation.ts:185:comparableNumber` undefined; `validation.ts:156:asNumber` NaN; `validation.ts:152:lengthOf` jsonToString('abc').length
- NaN: `validation.ts:185:comparableNumber` undefined; `validation.ts:156:asNumber` NaN; `validation.ts:152:lengthOf` jsonToString(NaN).length
- empty array: `validation.ts:185:comparableNumber` 0; `validation.ts:156:asNumber` 0; `validation.ts:152:lengthOf` 0
- array [1,2]: `validation.ts:185:comparableNumber` undefined; `validation.ts:156:asNumber` NaN; `validation.ts:152:lengthOf` 2

### G0021 (group): single answer value -> record

Anchor `packages/core/src/json.ts:161:valueOf`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/json.ts:66:optionValue`
- DIFFERENT `packages/core/src/rows.ts:396:applyChange`

Predicted table (sonnet):

- empty key or address: `json.ts:161:valueOf` undefined unless '' is an own key; `json.ts:66:optionValue` unmatched '': ''; `rows.ts:396:applyChange` data unchanged
- null collection: `json.ts:161:valueOf` TypeError; `json.ts:66:optionValue` TypeError; `rows.ts:396:applyChange` plain address: {[name]:value}; row address: TypeError
- absent or unmatched: `json.ts:161:valueOf` undefined; `json.ts:66:optionValue` the submitted string; `rows.ts:396:applyChange` missing list or row: original data; plain new name: copy with it added
- match: `json.ts:161:valueOf` stored value; `json.ts:66:optionValue` declared value, else the submitted string; `rows.ts:396:applyChange` updated copy
- malformed address: `json.ts:161:valueOf` undefined unless an own key; `json.ts:66:optionValue` the string, if unmatched; `rows.ts:396:applyChange` original data

### G0021.R (residual): single answer value -> record

Anchor `packages/core/src/rows.ts:396:applyChange`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/json.ts:66:optionValue`

Predicted table (sonnet):

- empty input: `rows.ts:396:applyChange` address '': original data; `json.ts:66:optionValue` unmatched '': ''
- null or undefined input: `rows.ts:396:applyChange` null address: TypeError; `json.ts:66:optionValue` null options: TypeError
- invalid or unmatched: `rows.ts:396:applyChange` malformed address or missing list/row: original data; `json.ts:66:optionValue` the submitted string
- valid match: `rows.ts:396:applyChange` updated copy of data; `json.ts:66:optionValue` the option's declared value, or the submitted string if none

### G0023 (group): form answers record -> record

Anchor `packages/core/src/rows.ts:79:rowContext`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:401:place`
- DIFFERENT `packages/core/src/rows.ts:86:expressionData`
- DIFFERENT `packages/core/src/validation.ts:472:submittedData`
- DIFFERENT `packages/designer/src/panels/Canvas.tsx:237:checkAnswers`

Predicted table (sonnet):

- empty record input: `rows.ts:79:rowContext` {path, values:{}}; `rows.ts:401:place` no frame: {[name]:value}; `validation.ts:472:submittedData` {}; `rows.ts:86:expressionData` no row: same {} object; `Canvas.tsx:237:checkAnswers` no errors: {valid:true, invalidSteps:[], note:'All answers are valid.'}
- null input: `rows.ts:79:rowContext` value null: {path, values:{}}; `rows.ts:401:place` holder null: {[name]:value} without frame; TypeError with frame; `validation.ts:472:submittedData` null root: TypeError; `rows.ts:86:expressionData` data null, no row: null; `Canvas.tsx:237:checkAnswers` takes no arguments
- invalid shape (array or primitive): `rows.ts:79:rowContext` {path, values:{}}; `rows.ts:401:place` non-array list or non-object row: undefined; `validation.ts:472:submittedData` non-array repeater value: key omitted; `rows.ts:86:expressionData` row.values merged unchecked; `Canvas.tsx:237:checkAnswers` validation errors: {valid:false, invalidSteps, note:'Check N field(s) before submitting.'}
- nominal record: `rows.ts:79:rowContext` {path, values:record}; `rows.ts:401:place` copy with value set at path; `validation.ts:472:submittedData` copy of visible schema answers; `rows.ts:86:expressionData` with row: {...data,...row.values}; else data; `Canvas.tsx:237:checkAnswers` validity summary; marks form validated

### G0023.R (residual): form answers record -> record

Anchor `packages/core/src/rows.ts:86:expressionData`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:401:place`
- DIFFERENT `packages/core/src/validation.ts:472:submittedData`
- DIFFERENT `packages/designer/src/panels/Canvas.tsx:237:checkAnswers`

Predicted table (sonnet):

- empty input: `rows.ts:86:expressionData` row undefined: the same data object; `validation.ts:472:submittedData` visible root with no schema or children: {}; `rows.ts:401:place` empty holder, no frame: {[name]: value}; `Canvas.tsx:237:checkAnswers` no errors: {valid: true, invalidSteps: [], note: 'All answers are valid.'}
- null or undefined primary input: `rows.ts:86:expressionData` null data without row: null; with row: copy of row.values; `validation.ts:472:submittedData` null root: TypeError; `rows.ts:401:place` null holder, no frame: {[name]: value}; with frame: TypeError; `Canvas.tsx:237:checkAnswers` takes no arguments
- invalid data: `rows.ts:86:expressionData` merged unchecked; `validation.ts:472:submittedData` non-array repeater value: key omitted; `rows.ts:401:place` non-array list or non-object row: undefined; `Canvas.tsx:237:checkAnswers` {valid: false, invalidSteps, note: 'Check N field(s) before submitting.'}
- row scope: `rows.ts:86:expressionData` {...data, ...row.values}; row wins; `validation.ts:472:submittedData` array of per-row kept answers; `rows.ts:401:place` copy with the value set in the indexed row; `Canvas.tsx:237:checkAnswers` validity summary over each step or the current context
- size or depth limits: `rows.ts:86:expressionData` no limit; `validation.ts:472:submittedData` over 5000 rows or depth over 500: omitted; `rows.ts:401:place` index out of range: undefined; `Canvas.tsx:237:checkAnswers` no limit of its own

### G0023.R.R (residual): form answers record -> record

Anchor `packages/core/src/validation.ts:472:submittedData`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:401:place`
- DIFFERENT `packages/designer/src/panels/Canvas.tsx:237:checkAnswers`

Predicted table (sonnet):

- empty answers or holder: `validation.ts:472:submittedData` {}; `rows.ts:401:place` no frame: {[name]:value}; with frame: undefined; `Canvas.tsx:237:checkAnswers` result of validateForm; valid true if no errors
- null primary input: `validation.ts:472:submittedData` null root: TypeError (via isVisible or node access); `rows.ts:401:place` null holder: {[name]:value} without frame, TypeError with frame; `Canvas.tsx:237:checkAnswers` takes no arguments
- invalid rows: `validation.ts:472:submittedData` non-array repeater value omitted; `rows.ts:401:place` non-array list or non-object row: undefined; `Canvas.tsx:237:checkAnswers` errors from validateForm give valid false, invalidSteps and count note
- row or depth limits: `validation.ts:472:submittedData` repeater over MAX_ROWS omitted; beyond MAX_TREE_DEPTH omitted; `rows.ts:401:place` missing zero-based row: undefined; `Canvas.tsx:237:checkAnswers` no own limit; note uses 'field' for 1, 'fields' otherwise above 0

### G0023.R.R.R (residual): form answers record -> record

Anchor `packages/core/src/rows.ts:401:place`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Canvas.tsx:237:checkAnswers`

Predicted table (sonnet):

- no frames / no steps: `rows.ts:401:place` copy of holder with [name]=value; `Canvas.tsx:237:checkAnswers` validates once with context; invalidSteps []; marks validated
- empty data, no errors: `rows.ts:401:place` {[name]:value} when no frame; undefined when a frame's list is missing; `Canvas.tsx:237:checkAnswers` {valid:true,invalidSteps:[],note:'All answers are valid.'}
- null holder / null answers: `rows.ts:401:place` no frame: {[name]:value}; with frame: TypeError; `Canvas.tsx:237:checkAnswers` depends on validateForm
- list not array or row index out of range: `rows.ts:401:place` undefined; `Canvas.tsx:237:checkAnswers` not applicable: takes no arguments
- one distinct error address: `rows.ts:401:place` not applicable: does no validation; `Canvas.tsx:237:checkAnswers` valid false, note 'Check 1 field before submitting.'
- two or more distinct error addresses: `rows.ts:401:place` not applicable: does no validation; `Canvas.tsx:237:checkAnswers` valid false, note 'Check N fields before submitting.'

### G0024 (group): prop value of unknown shape -> none

Anchor `packages/designer/src/store.ts:381:setProp`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Properties.tsx:446:set`

Predicted table (sonnet):

- undefined: `store.ts:381:setProp` property deleted; `Properties.tsx:446:set` onChange({kind:'static', value:undefined})
- null, empty string or 0: `store.ts:381:setProp` stored as given; `Properties.tsx:446:set` onChange({kind:'static', value:v})
- invalid value: `store.ts:381:setProp` stored unchecked; `Properties.tsx:446:set` wrapped unchecked
- valid raw value 'a': `store.ts:381:setProp` props[name]='a'; `Properties.tsx:446:set` onChange({kind:'static', value:'a'})
- time zone or units: `store.ts:381:setProp` none; `Properties.tsx:446:set` none

### G0025 (group, counted): prop value of unknown shape -> text

Anchor `packages/core/src/json.ts:3:jsonToString`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/renderer/src/kit-props.ts:5:str`
- DIFFERENT `packages/designer/src/panels/text.ts:6:paramsText`

Predicted table (sonnet):

- undefined or null: `json.ts:3:jsonToString` ''; `kit-props.ts:5:str` ''; `text.ts:6:paramsText` '{}'
- empty string: `json.ts:3:jsonToString` ''; `kit-props.ts:5:str` ''; `text.ts:6:paramsText` '""'
- string 'abc': `json.ts:3:jsonToString` 'abc'; `kit-props.ts:5:str` 'abc'; `text.ts:6:paramsText` '"abc"'
- 0 / false: `json.ts:3:jsonToString` '0' / 'false'; `kit-props.ts:5:str` '0' / 'false'; `text.ts:6:paramsText` '0' / 'false'
- NaN / Infinity: `json.ts:3:jsonToString` 'NaN' / 'Infinity'; `kit-props.ts:5:str` 'NaN' / 'Infinity'; `text.ts:6:paramsText` 'null' / 'null'
- empty object / empty array: `json.ts:3:jsonToString` '' / ''; `kit-props.ts:5:str` '' / ''; `text.ts:6:paramsText` '{}' / '[]'
- function, cycle or BigInt: `json.ts:3:jsonToString` ''; `kit-props.ts:5:str` ''; `text.ts:6:paramsText` '{}'
- null with fallback 'n/a': `json.ts:3:jsonToString` '' (no fallback parameter); `kit-props.ts:5:str` 'n/a'; `text.ts:6:paramsText` '{}' (no fallback parameter)

### G0026 (group): property / attribute name -> text

Anchor `packages/core/src/keys.ts:35:keyProblem`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:25:translationKey`

No table line for this job.

### G0027 (group): rectangle geometry -> boolean

Anchor `packages/designer/src/panels/SelectionLayer.tsx:26:samePlace`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:22:contains`

Predicted table (sonnet):

- both rectangle and other argument undefined: `SelectionLayer.tsx:26:samePlace` true; `dnd.ts:22:contains` throws TypeError
- rectangle defined, second argument undefined: `SelectionLayer.tsx:26:samePlace` false; `dnd.ts:22:contains` false (x and y undefined)
- NaN values: `SelectionLayer.tsx:26:samePlace` false; `dnd.ts:22:contains` false
- zero size, identical rect or its corner point: `SelectionLayer.tsx:26:samePlace` true; `dnd.ts:22:contains` true
- negative width, identical rect or any point: `SelectionLayer.tsx:26:samePlace` true; `dnd.ts:22:contains` false
- time zone or units: `SelectionLayer.tsx:26:samePlace` exact, no rounding; `dnd.ts:22:contains` rect units, edges inclusive

### G0028 (group): rectangle geometry -> collection

Anchor `packages/designer/src/dnd.ts:114:visualRows`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/dnd.ts:73:inOneRow`

Predicted table (sonnet):

- empty array: `dnd.ts:114:visualRows` []; `dnd.ts:73:inOneRow` the input empty array
- null children: `dnd.ts:114:visualRows` throws TypeError; `dnd.ts:73:inOneRow` throws TypeError
- single child a: `dnd.ts:114:visualRows` [[a]]; `dnd.ts:73:inOneRow` [a] (input array)
- a and b on different lines, same row key: `dnd.ts:114:visualRows` [[a],[b]]; `dnd.ts:73:inOneRow` [a,b]
- a and b on one line, different row keys, point only in b: `dnd.ts:114:visualRows` [[a,b]]; `dnd.ts:73:inOneRow` [b]
- centres differ by exactly half the shorter height, same row key: `dnd.ts:114:visualRows` [[a,b]]; `dnd.ts:73:inOneRow` [a,b]
- different row keys, point outside both and equally near vertically: `dnd.ts:114:visualRows` bands by geometry; point not used; `dnd.ts:73:inOneRow` first row group

### G0029 (group): rectangle geometry -> record

Anchor `packages/designer/src/dnd.ts:300:boxOf`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:32:keepIfSame`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle`
- DIFFERENT `packages/designer/src/snapshot.ts:15:useDragSnapshot`

Predicted table (sonnet):

- empty ([] / undefined): `dnd.ts:300:boxOf` [] -> undefined; `snapshot.ts:15:useDragSnapshot` initial snapshot undefined; takeSnapshot with undefined measureNow throws TypeError; `SelectionLayer.tsx:32:keepIfSame` (undefined, undefined) -> undefined; `SelectionLayer.tsx:36:frameStyle` throws TypeError
- one rect / ordinary value: `dnd.ts:300:boxOf` [child] -> new box with the child's top, left, width, height (for non-negative sizes); `snapshot.ts:15:useDragSnapshot` takeSnapshot stores the truthy measurement; `SelectionLayer.tsx:32:keepIfSame` previous if samePlace is true, else next; `SelectionLayer.tsx:36:frameStyle` {top,left,width,height} copied
- zero-size rect at origin: `dnd.ts:300:boxOf` {top:0,left:0,width:0,height:0}; `snapshot.ts:15:useDragSnapshot` a measured object is stored; a measured 0 is ignored; `SelectionLayer.tsx:32:keepIfSame` previous if samePlace is true, else next; `SelectionLayer.tsx:36:frameStyle` {top:0,left:0,width:0,height:0}
- negative width (left 10, width -5): `dnd.ts:300:boxOf` single child: left 10, width -5; `snapshot.ts:15:useDragSnapshot` a measured object is stored unchecked; `SelectionLayer.tsx:32:keepIfSame` previous if samePlace is true, else next; `SelectionLayer.tsx:36:frameStyle` left 10, width -5 copied
- NaN top: `dnd.ts:300:boxOf` top NaN and height NaN; `snapshot.ts:15:useDragSnapshot` a measured object is stored; a measured NaN is ignored; `SelectionLayer.tsx:32:keepIfSame` depends on samePlace (not shown); next if it compares with ===; `SelectionLayer.tsx:36:frameStyle` top NaN copied

### G0029.R (residual): rectangle geometry -> record

Anchor `packages/designer/src/panels/SelectionLayer.tsx:32:keepIfSame`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle`
- DIFFERENT `packages/designer/src/snapshot.ts:15:useDragSnapshot`

Predicted table (sonnet):

- undefined input(s): `SelectionLayer.tsx:32:keepIfSame` undefined; `SelectionLayer.tsx:36:frameStyle` throws TypeError; `snapshot.ts:15:useDragSnapshot` {snapshot:undefined,takeSnapshot,clearSnapshot}; takeSnapshot call throws TypeError
- zero-sized rectangle as first argument (keepIfSame next undefined): `SelectionLayer.tsx:32:keepIfSame` undefined; `SelectionLayer.tsx:36:frameStyle` {top,left,width:0,height:0} copied; `snapshot.ts:15:useDragSnapshot` hook object; takeSnapshot call throws TypeError (not a function)
- two equal rectangles: `SelectionLayer.tsx:32:keepIfSame` previous (per manifest; samePlace not shown); `SelectionLayer.tsx:36:frameStyle` style copy of the first; `snapshot.ts:15:useDragSnapshot` hook object; takeSnapshot call throws TypeError
- NaN or negative fields: `SelectionLayer.tsx:32:keepIfSame` NaN: next; equal negatives: previous (per manifest); `SelectionLayer.tsx:36:frameStyle` copied unchanged; `snapshot.ts:15:useDragSnapshot` hook object; takeSnapshot call throws TypeError
- measurement function returning falsy: `SelectionLayer.tsx:32:keepIfSame` next is undefined: the function itself is not equal to it (samePlace not shown); `SelectionLayer.tsx:36:frameStyle` {top:undefined,left:undefined,width:undefined,height:undefined}; `snapshot.ts:15:useDragSnapshot` snapshot not replaced

### G0029.R.R (residual): rectangle geometry -> record

Anchor `packages/designer/src/panels/SelectionLayer.tsx:36:frameStyle`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/snapshot.ts:15:useDragSnapshot`

Predicted table (sonnet):

- null or undefined argument: `SelectionLayer.tsx:36:frameStyle` throws TypeError; `snapshot.ts:15:useDragSnapshot` returns record with snapshot undefined; takeSnapshot throws TypeError when called
- zero values (zero rect / measurement returns 0): `SelectionLayer.tsx:36:frameStyle` {top:0,left:0,width:0,height:0}; `snapshot.ts:15:useDragSnapshot` snapshot not replaced
- negative or NaN: `SelectionLayer.tsx:36:frameStyle` copied unchanged; `snapshot.ts:15:useDragSnapshot` measurement returning NaN is ignored; negative number is stored
- ordinary input: `SelectionLayer.tsx:36:frameStyle` {top,left,width,height} copied from box; `snapshot.ts:15:useDragSnapshot` {snapshot,takeSnapshot,clearSnapshot}
- time zone or units: `SelectionLayer.tsx:36:frameStyle` unitless numbers, no rounding; `snapshot.ts:15:useDragSnapshot` none

### G0030 (group): pointer event / position -> none

Anchor `packages/designer/src/drag.ts:133:onUp`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:118:onMove`
- DIFFERENT `packages/designer/src/drag.ts:183:onCancel`
- DIFFERENT `packages/designer/src/drag.ts:79:begin`

Predicted table (sonnet):

- no pending press: `drag.ts:133:onUp` no commit (zones still resolved if moved is set); sets swallowClick = moved or abandoned; clears abandoned; cancel(); `drag.ts:118:onMove` nothing; `drag.ts:79:begin` records press and position; clears moved and abandoned; `drag.ts:183:onCancel` calls abandon()
- pending press, different pointer id: `drag.ts:133:onUp` ignored; `drag.ts:118:onMove` ignored; `drag.ts:79:begin` ignored; `drag.ts:183:onCancel` ignored
- matching pointer, not yet dragging, travel under 4px: `drag.ts:133:onUp` no commit; swallowClick = abandoned; cancel(); `drag.ts:118:onMove` nothing; `drag.ts:79:begin` ignored; `drag.ts:183:onCancel` calls abandon()
- matching pointer, not yet dragging, travel exactly 4px: `drag.ts:133:onUp` no commit unless a move already set moved; cancel(); `drag.ts:118:onMove` starts drag, increments id, sets state; `drag.ts:79:begin` ignored; `drag.ts:183:onCancel` calls abandon()
- matching pointer, dragging, zone resolves: `drag.ts:133:onUp` commits drop; swallowClick true; cancel(); `drag.ts:118:onMove` updates position and state; `drag.ts:79:begin` ignored; `drag.ts:183:onCancel` calls abandon(); no direct commit
- NaN coordinates (begin: no press; others: matching press): `drag.ts:133:onUp` uses last stored position; `drag.ts:118:onMove` passes threshold test; stores NaN position and drags; `drag.ts:79:begin` stores NaN as press position; `drag.ts:183:onCancel` coordinates unused; calls abandon()

### G0030.R (residual): pointer event / position -> none

Anchor `packages/designer/src/drag.ts:118:onMove`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:183:onCancel`
- DIFFERENT `packages/designer/src/drag.ts:79:begin`

Predicted table (sonnet):

- no pending press: `drag.ts:118:onMove` nothing; `drag.ts:79:begin` records press, resets moved and abandoned; `drag.ts:183:onCancel` calls abandon()
- pending press, same pointer: `drag.ts:118:onMove` tracks and sets drag state once past threshold or already moved; `drag.ts:79:begin` ignored; `drag.ts:183:onCancel` calls abandon()
- pending press, different pointer: `drag.ts:118:onMove` ignored; `drag.ts:79:begin` ignored; `drag.ts:183:onCancel` ignored
- null event, no pending press: `drag.ts:118:onMove` nothing; `drag.ts:79:begin` TypeError; `drag.ts:183:onCancel` calls abandon()
- travel under 4 px before dragging: `drag.ts:118:onMove` ignored; `drag.ts:79:begin` ignored if pending; else records press; `drag.ts:183:onCancel` abandon() regardless of travel
- travel exactly 4 px (THRESHOLD per manifest): `drag.ts:118:onMove` starts drag; `drag.ts:79:begin` no travel test; `drag.ts:183:onCancel` no travel test
- NaN coordinates, matching pointer: `drag.ts:118:onMove` passes threshold, sets NaN position; `drag.ts:79:begin` stores NaN if no press pending; `drag.ts:183:onCancel` calls abandon()
- time zone / units: `drag.ts:118:onMove` client pixels; `drag.ts:79:begin` client pixels; `drag.ts:183:onCancel` none

### G0030.R.R (residual): pointer event / position -> none

Anchor `packages/designer/src/drag.ts:183:onCancel`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:79:begin`

Predicted table (sonnet):

- no pending press: `drag.ts:183:onCancel` calls abandon(); `drag.ts:79:begin` stores press and position; moved=false, abandoned=false
- pending press, same pointer id: `drag.ts:183:onCancel` calls abandon(); `drag.ts:79:begin` returns, nothing changes
- pending press, different pointer id: `drag.ts:183:onCancel` returns, nothing changes; `drag.ts:79:begin` returns, nothing changes
- null event, no pending press: `drag.ts:183:onCancel` calls abandon(); event not read; `drag.ts:79:begin` TypeError
- null event, pending press: `drag.ts:183:onCancel` depends on pointerOf(null); `drag.ts:79:begin` returns, nothing changes

### G0031 (group, counted): pointer event / position -> record

Anchor `packages/designer/src/panels/Tree.tsx:258:resolveRelease`. 0 SAME, 3 VARIANT, 1 DIFFERENT.

- VARIANT `packages/designer/src/dnd.ts:179:resolveDrop`
- VARIANT `packages/designer/src/dnd.ts:370:resolveTreeDrop`
- VARIANT `packages/designer/src/panels/Canvas.tsx:398:resolveRelease`
- DIFFERENT `packages/designer/src/dnd.ts:159:parentAt`

Predicted table (sonnet):

- empty candidates or rows: `Tree.tsx:258:resolveRelease` undefined (width 0); `Canvas.tsx:398:resolveRelease` undefined, snapshot cleared; `dnd.ts:159:parentAt` undefined; `dnd.ts:179:resolveDrop` undefined; `dnd.ts:370:resolveTreeDrop` undefined
- surface or list not measurable: `Tree.tsx:258:resolveRelease` undefined; `Canvas.tsx:398:resolveRelease` undefined; `dnd.ts:159:parentAt` n/a (takes candidates); `dnd.ts:179:resolveDrop` n/a (takes candidates); `dnd.ts:370:resolveTreeDrop` n/a (takes rows)
- preview mode: `Tree.tsx:258:resolveRelease` no preview check; resolves normally; `Canvas.tsx:398:resolveRelease` undefined; `dnd.ts:159:parentAt` no preview check; `dnd.ts:179:resolveDrop` no preview check; `dnd.ts:370:resolveTreeDrop` no preview check
- point below every target: `Tree.tsx:258:resolveRelease` undefined; `Canvas.tsx:398:resolveRelease` undefined; `dnd.ts:159:parentAt` undefined; `dnd.ts:179:resolveDrop` undefined; `dnd.ts:370:resolveTreeDrop` undefined
- x outside the widest row or container, y level with a target: `Tree.tsx:258:resolveRelease` undefined; `Canvas.tsx:398:resolveRelease` undefined if no container holds the point; `dnd.ts:159:parentAt` undefined; `dnd.ts:179:resolveDrop` undefined; `dnd.ts:370:resolveTreeDrop` a drop target (x ignored)
- middle of an empty container P: `Tree.tsx:258:resolveRelease` {parentKey:P,index:0}; `Canvas.tsx:398:resolveRelease` {parentKey:P,index:0}; `dnd.ts:159:parentAt` candidate P; `dnd.ts:179:resolveDrop` {parentKey:P,index:0,indicator:inset rect,orientation:'column',empty:true}; `dnd.ts:370:resolveTreeDrop` {parentKey:P,index:0,mode:'inside',rowKey:P}
- units of the input point: `Tree.tsx:258:resolveRelease` client pixels minus list origin; `Canvas.tsx:398:resolveRelease` client pixels converted by toLocal; `dnd.ts:159:parentAt` same units as rects; `dnd.ts:179:resolveDrop` surface coordinates; `dnd.ts:370:resolveTreeDrop` list-relative y

### G0032 (group): condition operand -> boolean

Anchor `packages/core/src/condition.ts:109:unreadable`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:146:reads`

Predicted table (sonnet):

- no arguments: `condition.ts:109:unreadable` false; `context.ts:146:reads` false
- null, undefined, '' or 0: `condition.ts:109:unreadable` false; `context.ts:146:reads` false
- UNREADABLE symbol: `condition.ts:109:unreadable` true; `context.ts:146:reads` false
- context operand with the requested path: `condition.ts:109:unreadable` false; `context.ts:146:reads` true
- time zone or units: `condition.ts:109:unreadable` none; `context.ts:146:reads` none

### G0033 (group): condition operand -> none + name stem "operand"

Anchor `packages/core/src/rows.ts:346:operand`. 0 SAME, 0 VARIANT, 6 DIFFERENT.

- DIFFERENT `packages/core/src/condition.ts:37:operand`
- DIFFERENT `packages/core/src/context.ts:141:add`
- DIFFERENT `packages/core/src/context.ts:17:operand`
- DIFFERENT `packages/core/src/tree.ts:190:operand`
- DIFFERENT `packages/core/src/tree.ts:238:operand`
- DIFFERENT `packages/core/src/tree.ts:773:operand`

Predicted table (sonnet):

- null or undefined: `rows.ts:346:operand` no effect; `condition.ts:37:operand` UNREADABLE; `tree.ts:238:operand` returned unchanged; `context.ts:141:add` undefined ignored; null added if new and under cap; `tree.ts:773:operand` error 'must be an object.'; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- '' or 0: `rows.ts:346:operand` no effect; `condition.ts:37:operand` UNREADABLE; `tree.ts:238:operand` returned unchanged; `context.ts:141:add` added if new and under cap; `tree.ts:773:operand` error 'must be an object.'; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- unknown kind: `rows.ts:346:operand` no effect; `condition.ts:37:operand` UNREADABLE; `tree.ts:238:operand` returned unchanged; `context.ts:141:add` object added if new and under cap; `tree.ts:773:operand` kind error from oneOf; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- literal with value equal to the old key: `rows.ts:346:operand` no effect; `condition.ts:37:operand` the value; `tree.ts:238:operand` returned unchanged; `context.ts:141:add` operand object added if new and under cap; `tree.ts:773:operand` no error; `context.ts:17:operand` no effect; `tree.ts:190:operand` {kind:'literal', value:to}
- literal without value: `rows.ts:346:operand` no effect; `condition.ts:37:operand` undefined; `tree.ts:238:operand` returned unchanged; `context.ts:141:add` operand object added if new and under cap; `tree.ts:773:operand` no error; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- ref to the target key, no scope: `rows.ts:346:operand` pushes key if wanted is 'form'; `condition.ts:37:operand` valueOf(data, key); `tree.ts:238:operand` copy with dataKey=to if scope is undefined or 'form'; `context.ts:141:add` operand object added if new and under cap; `tree.ts:773:operand` no error for a text key; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- ref with row scope: `rows.ts:346:operand` pushes key if wanted is 'row'; `condition.ts:37:operand` row value, or undefined without a row; `tree.ts:238:operand` renamed if key matches and scope is undefined or 'row'; `context.ts:141:add` operand object added if new and under cap; `tree.ts:773:operand` no error if 'row' is in ROW_SCOPES; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- ref with non-string dataKey: `rows.ts:346:operand` no effect; `condition.ts:37:operand` UNREADABLE; `tree.ts:238:operand` returned unchanged; `context.ts:141:add` operand object added if new and under cap; `tree.ts:773:operand` data key error; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- context with non-empty path: `rows.ts:346:operand` no effect; `condition.ts:37:operand` readPath(context, path); `tree.ts:238:operand` returned unchanged; `context.ts:141:add` operand object added if new and under cap; `tree.ts:773:operand` no error; `context.ts:17:operand` path added to out; `tree.ts:190:operand` returned unchanged
- context with empty path: `rows.ts:346:operand` no effect; `condition.ts:37:operand` readPath(context, '') (undefined per source comment); `tree.ts:238:operand` returned unchanged; `context.ts:141:add` operand object added if new and under cap; `tree.ts:773:operand` path error; `context.ts:17:operand` no effect; `tree.ts:190:operand` returned unchanged
- time zone or units: `rows.ts:346:operand` none; `condition.ts:37:operand` none; `tree.ts:238:operand` none; `context.ts:141:add` cap MAX_CONTEXT_VALUES; `tree.ts:773:operand` none; `context.ts:17:operand` none; `tree.ts:190:operand` none

### G0033.R (residual): condition operand -> none + name stem "operand"

Anchor `packages/core/src/condition.ts:37:operand`. 0 SAME, 0 VARIANT, 5 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:141:add`
- DIFFERENT `packages/core/src/context.ts:17:operand`
- DIFFERENT `packages/core/src/tree.ts:190:operand`
- DIFFERENT `packages/core/src/tree.ts:238:operand`
- DIFFERENT `packages/core/src/tree.ts:773:operand`

Predicted table (sonnet):

- undefined: `condition.ts:37:operand` UNREADABLE; `context.ts:141:add` ignored; `tree.ts:190:operand` undefined; `tree.ts:773:operand` error: must be an object; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` undefined
- null: `condition.ts:37:operand` UNREADABLE; `context.ts:141:add` added if new and under cap; `tree.ts:190:operand` null; `tree.ts:773:operand` error: must be an object; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` null
- non-object 'x': `condition.ts:37:operand` UNREADABLE; `context.ts:141:add` added if new and under cap; `tree.ts:190:operand` 'x'; `tree.ts:773:operand` error: must be an object; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` 'x'
- literal 'a' (rename a to b): `condition.ts:37:operand` 'a'; `context.ts:141:add` the object is added if new and under cap; `tree.ts:190:operand` {kind:'literal', value:'b'}; `tree.ts:773:operand` no error; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` unchanged
- form ref dataKey 'a' (rename a to b, no scope filter): `condition.ts:37:operand` value of data 'a'; `context.ts:141:add` the object is added if new and under cap; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` no error; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` ref with dataKey 'b'
- row ref 'a' with no row: `condition.ts:37:operand` undefined; `context.ts:141:add` the object is added if new and under cap; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` no error; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` row ref with dataKey 'b'
- context path 'u': `condition.ts:37:operand` readPath(context,'u'); `context.ts:141:add` the object is added if new and under cap; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` no error; `context.ts:17:operand` adds 'u'; `tree.ts:238:operand` unchanged
- context path '': `condition.ts:37:operand` readPath(context,''), undefined; `context.ts:141:add` the object is added if new and under cap; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` error: path; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` unchanged
- unknown kind: `condition.ts:37:operand` UNREADABLE; `context.ts:141:add` the object is added if new and under cap; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` error: kind; `context.ts:17:operand` adds nothing; `tree.ts:238:operand` unchanged

### G0033.R.R (residual, counted): condition operand -> none + name stem "operand"

Anchor `packages/core/src/tree.ts:238:operand`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- VARIANT `packages/core/src/tree.ts:190:operand`
- DIFFERENT `packages/core/src/context.ts:141:add`
- DIFFERENT `packages/core/src/context.ts:17:operand`
- DIFFERENT `packages/core/src/tree.ts:773:operand`

Predicted table (sonnet):

- undefined: `tree.ts:238:operand` undefined; `tree.ts:190:operand` undefined; `tree.ts:773:operand` records 'must be an object' error; `context.ts:17:operand` adds nothing; `context.ts:141:add` ignored
- null, '' or 0: `tree.ts:238:operand` returned unchanged; `tree.ts:190:operand` returned unchanged; `tree.ts:773:operand` records error; `context.ts:17:operand` adds nothing; `context.ts:141:add` added unless duplicate or at cap
- literal equal to old key: `tree.ts:238:operand` unchanged; `tree.ts:190:operand` {kind:'literal',value:to}; `tree.ts:773:operand` accepted, no error; `context.ts:17:operand` adds nothing; `context.ts:141:add` whole object added as a value
- ref with old dataKey, matching scope: `tree.ts:238:operand` copy with dataKey:to; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` accepted if scope absent or valid; `context.ts:17:operand` adds nothing; `context.ts:141:add` whole object added
- ref with old dataKey, other scope: `tree.ts:238:operand` unchanged; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` accepted if scope is in ROW_SCOPES, else error; `context.ts:17:operand` adds nothing; `context.ts:141:add` whole object added
- context with empty path: `tree.ts:238:operand` unchanged; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` records path error; `context.ts:17:operand` adds nothing; `context.ts:141:add` whole object added
- context with non-empty path: `tree.ts:238:operand` unchanged; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` accepted; `context.ts:17:operand` path added; `context.ts:141:add` whole object added
- unknown kind: `tree.ts:238:operand` unchanged; `tree.ts:190:operand` unchanged; `tree.ts:773:operand` records kind error; `context.ts:17:operand` adds nothing; `context.ts:141:add` whole object added
- at 1000 collected values: `tree.ts:238:operand` no cap; `tree.ts:190:operand` no cap; `tree.ts:773:operand` no cap in this function; `context.ts:17:operand` no cap in this function; `context.ts:141:add` ignored

### G0033.R.R.R (residual): condition operand -> none + name stem "operand"

Anchor `packages/core/src/context.ts:17:operand`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:141:add`
- DIFFERENT `packages/core/src/tree.ts:773:operand`

Predicted table (sonnet):

- undefined: `context.ts:17:operand` adds nothing; `context.ts:141:add` ignored; `tree.ts:773:operand` records 'must be an object' error
- null: `context.ts:17:operand` adds nothing; `context.ts:141:add` adds null unless held or at cap; `tree.ts:773:operand` records 'must be an object' error
- empty string or 0: `context.ts:17:operand` adds nothing; `context.ts:141:add` adds the value unless held or at cap; `tree.ts:773:operand` records 'must be an object' error
- {kind:'context',path:'a'}: `context.ts:17:operand` adds 'a' to the set; `context.ts:141:add` adds the whole object unless held or at cap; `tree.ts:773:operand` no error
- {kind:'context',path:''} or non-string path: `context.ts:17:operand` adds nothing; `context.ts:141:add` adds the whole object unless held or at cap; `tree.ts:773:operand` records path error
- {kind:'ref',dataKey:'x'}: `context.ts:17:operand` adds nothing; `context.ts:141:add` adds the whole object unless held or at cap; `tree.ts:773:operand` no error
- {kind:'literal'}: `context.ts:17:operand` adds nothing; `context.ts:141:add` adds the whole object unless held or at cap; `tree.ts:773:operand` no error
- unknown kind: `context.ts:17:operand` adds nothing; `context.ts:141:add` adds the whole object unless held or at cap; `tree.ts:773:operand` records kind error
- deep-equal duplicate of a context operand: `context.ts:17:operand` set unchanged; `context.ts:141:add` ignored; `tree.ts:773:operand` validated again, no error if valid
- valid context operand when 1000 values are already held: `context.ts:17:operand` still adds the path (no cap); `context.ts:141:add` ignored; `tree.ts:773:operand` no error

### G0033.R.R.R.R (residual): condition operand -> none + name stem "operand"

Unjudged: `packages/core/src/context.ts:141:add`, `packages/core/src/tree.ts:773:operand`

### G0034 (group): condition operand -> record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:50:asOperand`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/condition.ts:103:read`
- DIFFERENT `packages/core/src/context.ts:152:literal`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:230:switchKind`

Predicted table (sonnet):

- null or undefined: `ConditionEditor.tsx:50:asOperand` literal(''); `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` kind 'ref' or 'context': new operand; other kinds: throws TypeError; `context.ts:152:literal` undefined
- '', 0 or other non-object: `ConditionEditor.tsx:50:asOperand` literal(''); `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` to 'literal': literal(''); `context.ts:152:literal` undefined
- unknown operand kind: `ConditionEditor.tsx:50:asOperand` literal(''); `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` to 'literal': literal(''); `context.ts:152:literal` undefined
- literal with value v: `ConditionEditor.tsx:50:asOperand` same operand; `condition.ts:103:read` v; `ConditionEditor.tsx:230:switchKind` to 'literal': literal(v); `context.ts:152:literal` v
- literal without value: `ConditionEditor.tsx:50:asOperand` same operand; `condition.ts:103:read` undefined; `ConditionEditor.tsx:230:switchKind` to 'literal': literal(undefined); `context.ts:152:literal` undefined
- ref with string dataKey: `ConditionEditor.tsx:50:asOperand` same operand; `condition.ts:103:read` resolved form or row value; `ConditionEditor.tsx:230:switchKind` to 'literal': literal(''); `context.ts:152:literal` undefined
- ref with non-string dataKey: `ConditionEditor.tsx:50:asOperand` literal(''); `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` to 'literal': literal(''); `context.ts:152:literal` undefined
- context with string path: `ConditionEditor.tsx:50:asOperand` same operand; `condition.ts:103:read` readPath(context, path); `ConditionEditor.tsx:230:switchKind` to 'literal': literal(''); `context.ts:152:literal` undefined
- context with non-string path: `ConditionEditor.tsx:50:asOperand` literal(''); `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` to 'literal': literal(''); `context.ts:152:literal` undefined
- requested kind 'ref' with no keys: `ConditionEditor.tsx:50:asOperand` not accepted; `condition.ts:103:read` not accepted; `ConditionEditor.tsx:230:switchKind` literal(''); `context.ts:152:literal` not accepted
- time zone or units: `ConditionEditor.tsx:50:asOperand` none; `condition.ts:103:read` none; `ConditionEditor.tsx:230:switchKind` none; `context.ts:152:literal` none

### G0034.R (residual): condition operand -> record

Anchor `packages/core/src/context.ts:152:literal`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/condition.ts:103:read`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:230:switchKind`

Predicted table (sonnet):

- undefined or null (switchKind to 'literal'): `context.ts:152:literal` undefined; `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` TypeError
- '' or 0: `context.ts:152:literal` undefined; `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` literal('')
- literal 'x': `context.ts:152:literal` 'x'; `condition.ts:103:read` 'x'; `ConditionEditor.tsx:230:switchKind` literal('x')
- literal without value: `context.ts:152:literal` undefined; `condition.ts:103:read` undefined; `ConditionEditor.tsx:230:switchKind` literal(undefined)
- ref operand: `context.ts:152:literal` undefined; `condition.ts:103:read` referenced value; UNREADABLE for non-string key; `ConditionEditor.tsx:230:switchKind` literal('')
- context operand: `context.ts:152:literal` undefined; `condition.ts:103:read` context value at path; UNREADABLE for non-string path; `ConditionEditor.tsx:230:switchKind` literal('')
- unknown kind: `context.ts:152:literal` undefined; `condition.ts:103:read` UNREADABLE; `ConditionEditor.tsx:230:switchKind` literal('')
- literal 'x', requested kind 'ref' with no keys: `context.ts:152:literal` 'x' (no kind parameter); `condition.ts:103:read` 'x' (no kind parameter); `ConditionEditor.tsx:230:switchKind` literal('')

### G0034.R.R (residual): condition operand -> record

Anchor `packages/core/src/condition.ts:103:read`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:230:switchKind`

Predicted table (sonnet):

- undefined operand: `condition.ts:103:read` UNREADABLE (per row; operand() not shown); `ConditionEditor.tsx:230:switchKind` ref/context kinds build a new operand; literal branch throws TypeError
- unknown kind or malformed key/path: `condition.ts:103:read` UNREADABLE (per row); `ConditionEditor.tsx:230:switchKind` literal; keeps value only if current is a literal, else ''
- 'ref' with no available keys: `condition.ts:103:read` not applicable; `ConditionEditor.tsx:230:switchKind` literal('')
- 'ref' with row keys: `condition.ts:103:read` not applicable; `ConditionEditor.tsx:230:switchKind` {kind:'ref',dataKey:rowDataKeys[0],scope:'row'}
- empty kind string: `condition.ts:103:read` not applicable (no kind argument); `ConditionEditor.tsx:230:switchKind` literal branch
- valid operand: `condition.ts:103:read` result of operand(value,data,context,row); `ConditionEditor.tsx:230:switchKind` new Operand of the requested kind
- time zone or units: `condition.ts:103:read` none; `ConditionEditor.tsx:230:switchKind` none

### G0035 (group, counted): condition tree -> boolean

Anchor `packages/core/src/condition.ts:82:evaluateCondition`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/core/src/condition.ts:91:evaluate`
- DIFFERENT `packages/core/src/visibility.ts:8:runs`

Predicted table (sonnet):

- null or undefined condition or expression: `condition.ts:82:evaluateCondition` false; `condition.ts:91:evaluate` undefined; `visibility.ts:8:runs` Boolean of evaluator result; false if it throws
- empty 'and' (runs: empty expression): `condition.ts:82:evaluateCondition` true; `condition.ts:91:evaluate` true; `visibility.ts:8:runs` Boolean of evaluator result for ''; false if it throws
- empty 'or': `condition.ts:82:evaluateCondition` false; `condition.ts:91:evaluate` false; `visibility.ts:8:runs` not a string expression; Boolean of evaluator result, false if it throws
- unknown operator or unreadable operand: `condition.ts:82:evaluateCondition` false; `condition.ts:91:evaluate` undefined; `visibility.ts:8:runs` false if the evaluator throws, else Boolean of its result
- 'not' of an unreadable condition: `condition.ts:82:evaluateCondition` false; `condition.ts:91:evaluate` undefined; `visibility.ts:8:runs` not a string expression; Boolean of evaluator result, false if it throws
- nesting deeper than 200: `condition.ts:82:evaluateCondition` false; `condition.ts:91:evaluate` undefined; `visibility.ts:8:runs` no depth check; depends on evaluator
- truthy condition on a true value, caller supplies depth 201: `condition.ts:82:evaluateCondition` true (depth cannot be passed); `condition.ts:91:evaluate` undefined; `visibility.ts:8:runs` no depth parameter; depends on evaluator

### G0036 (group, counted): condition tree -> none + name stem "visit"

Anchor `packages/core/src/tree.ts:29:visit`. 0 SAME, 1 VARIANT, 14 DIFFERENT.

- VARIANT `packages/core/src/tree.ts:94:visit`
- DIFFERENT `apps/playground/src/examples/everyday.ts:406:visit`
- DIFFERENT `packages/core/src/context.ts:13:fromCondition`
- DIFFERENT `packages/core/src/context.ts:157:visit`
- DIFFERENT `packages/core/src/context.ts:50:visit`
- DIFFERENT `packages/core/src/rows.ts:127:visit`
- DIFFERENT `packages/core/src/rows.ts:177:visit`
- DIFFERENT `packages/core/src/rows.ts:354:visit`
- DIFFERENT `packages/core/src/schema.ts:246:visit`
- DIFFERENT `packages/core/src/tree.ts:643:visit`
- DIFFERENT `packages/core/src/tree.ts:799:condition`
- DIFFERENT `packages/core/src/validation.ts:401:visit`
- DIFFERENT `packages/designer/src/geometry.ts:94:visit`
- DIFFERENT `packages/designer/src/panels/Tree.tsx:78:visit`
- DIFFERENT `packages/designer/src/store.ts:586:setRenderWhen`

Predicted table (sonnet):

- empty: null or undefined primary input: `tree.ts:29:visit` returns; fn not called; `tree.ts:94:visit` returns; no entry; `validation.ts:401:visit` TypeError (assumes isVisible or later node access does not guard); `rows.ts:354:visit` returns; `context.ts:50:visit` returns; no keys; `schema.ts:246:visit` returns; `tree.ts:643:visit` records '<path> is not a component node.'; `store.ts:586:setRenderWhen` undefined or null value: removes renderWhen from the keyed node; `context.ts:157:visit` returns; `rows.ts:127:visit` returns; `tree.ts:799:condition` records 'must be an object.'; `rows.ts:177:visit` returns; `Tree.tsx:78:visit` TypeError; `everyday.ts:406:visit` TypeError; `geometry.ts:94:visit` TypeError; `context.ts:13:fromCondition` returns; adds nothing
- invalid: the number 5: `tree.ts:29:visit` returns; fn not called; `tree.ts:94:visit` returns; no entry; `validation.ts:401:visit` depends on external isVisible and validateField; no type guard here; `rows.ts:354:visit` returns; `context.ts:50:visit` returns; `schema.ts:246:visit` returns; `tree.ts:643:visit` records 'not a component node'; `store.ts:586:setRenderWhen` stores renderWhen: 5 unchecked; `context.ts:157:visit` returns; `rows.ts:127:visit` returns; `tree.ts:799:condition` records 'must be an object.'; `rows.ts:177:visit` returns; `Tree.tsx:78:visit` no row (key undefined has no element), no recursion; `everyday.ts:406:visit` TypeError (not iterable); `geometry.ts:94:visit` returns if external nodeElements finds nothing for key undefined; `context.ts:13:fromCondition` returns
- minimal: leaf node {key:'a',type:'t'}; {} for condition inputs; [] for the list input: `tree.ts:29:visit` fn(node,parent) once; `tree.ts:94:visit` one entry {node,parentKey,index,depth}; `validation.ts:401:visit` if visible, records validateField's error if any; `rows.ts:354:visit` calls operand(undefined) three times; no truncation; `context.ts:50:visit` no keys added (external helpers given nothing); `schema.ts:246:visit` no property (no schema); `tree.ts:643:visit` adds 'a' to seen; no error from this body (visitShape external); `store.ts:586:setRenderWhen` value {}: stores renderWhen: {}; `context.ts:157:visit` adds nothing; `rows.ts:127:visit` matched=true if nodeKey is 'a'; row set only if enclosed; `tree.ts:799:condition` operator undefined: rejected by external oneOf; returns; `rows.ts:177:visit` no problems; `Tree.tsx:78:visit` one row if element exists, else none; `everyday.ts:406:visit` nothing; `geometry.ts:94:visit` one entry per drawn element; none if undrawn; `context.ts:13:fromCondition` adds nothing
- boundary: depth exactly at the maximum: `tree.ts:29:visit` processed (fn called); `tree.ts:94:visit` processed (entry added); `validation.ts:401:visit` validated normally; `rows.ts:354:visit` processed; `context.ts:50:visit` processed; `schema.ts:246:visit` processed; `tree.ts:643:visit` checked normally; `store.ts:586:setRenderWhen` no depth parameter; `context.ts:157:visit` processed; `rows.ts:127:visit` processed; `tree.ts:799:condition` checked normally; `rows.ts:177:visit` checked normally; `Tree.tsx:78:visit` no depth limit; processed; `everyday.ts:406:visit` no depth limit; processed; `geometry.ts:94:visit` no depth limit; processed; `context.ts:13:fromCondition` processed
- boundary: depth maximum + 1: `tree.ts:29:visit` returns; fn not called; `tree.ts:94:visit` returns; no entry; `validation.ts:401:visit` if visible, records TOO_DEEP unless an error exists there; `rows.ts:354:visit` sets truncated=true (object input); `context.ts:50:visit` returns; `schema.ts:246:visit` returns; `tree.ts:643:visit` records 'nested deeper' (record input); `store.ts:586:setRenderWhen` no depth parameter; `context.ts:157:visit` returns; `rows.ts:127:visit` returns; `tree.ts:799:condition` records 'nested deeper' (record input); `rows.ts:177:visit` returns; `Tree.tsx:78:visit` processed; `everyday.ts:406:visit` processed; `geometry.ts:94:visit` processed; `context.ts:13:fromCondition` returns
- invalid: children (or conditions) is the string 'x': `tree.ts:29:visit` fn called; no descent; `tree.ts:94:visit` entry added; descent decided by external childNodesOf; `validation.ts:401:visit` node validated; descent decided by external childNodesOf; `rows.ts:354:visit` conditions ignored; `context.ts:50:visit` children skipped; `schema.ts:246:visit` descent decided by external childNodesOf; `tree.ts:643:visit` records '.children must be an array.'; `store.ts:586:setRenderWhen` value stored unchecked; `context.ts:157:visit` conditions ignored; `rows.ts:127:visit` descent decided by external childNodesOf; `tree.ts:799:condition` and/or: records 'must hold a list of conditions.'; other operators ignore it; `rows.ts:177:visit` descent decided by external childNodesOf; `Tree.tsx:78:visit` TypeError (forEach is not a function); `everyday.ts:406:visit` iterates the character 'x'; no effect; `geometry.ts:94:visit` TypeError if node drawn; otherwise returns early; `context.ts:13:fromCondition` conditions ignored
- hidden or undrawn node with children: `tree.ts:29:visit` visibility ignored; node and children visited; `tree.ts:94:visit` visibility ignored; node and children listed; `validation.ts:401:visit` hidden: node and subtree skipped; `rows.ts:354:visit` not applicable (condition input); `context.ts:50:visit` keys collected from node and children; `schema.ts:246:visit` still exported; rules skipped for a node in conditional; `tree.ts:643:visit` checked regardless; `store.ts:586:setRenderWhen` sets or removes the condition; does not evaluate it; `context.ts:157:visit` not applicable (condition input); `rows.ts:127:visit` searched regardless; `tree.ts:799:condition` not applicable (condition input); `rows.ts:177:visit` checked regardless; `Tree.tsx:78:visit` no element: no row, children still visited; `everyday.ts:406:visit` localised regardless; `geometry.ts:94:visit` undrawn: whole subtree skipped; `context.ts:13:fromCondition` not applicable (condition input)
- units and size limits: `tree.ts:29:visit` depth cap MAX_TREE_DEPTH only; `tree.ts:94:visit` depth cap MAX_TREE_DEPTH only; `validation.ts:401:visit` over MAX_ROWS: records TOO_MANY_ROWS unless an error exists; rows not validated; `rows.ts:354:visit` depth cap MAX_CONDITION_DEPTH; `context.ts:50:visit` depth cap MAX_TREE_DEPTH; `schema.ts:246:visit` depth cap MAX_TREE_DEPTH; `tree.ts:643:visit` depth cap MAX_TREE_DEPTH; `store.ts:586:setRenderWhen` none; `context.ts:157:visit` depth cap MAX_CONDITION_DEPTH; `rows.ts:127:visit` depth cap MAX_TREE_DEPTH; `tree.ts:799:condition` depth cap MAX_CONDITION_DEPTH; `rows.ts:177:visit` depth cap MAX_TREE_DEPTH; `Tree.tsx:78:visit` unrounded CSS pixels relative to list origin; `everyday.ts:406:visit` localises only keys found in the en-US table; `geometry.ts:94:visit` rect from external measureIn relative to surface; `context.ts:13:fromCondition` depth cap MAX_CONDITION_DEPTH
- superset: caller wants only each node's type collected: `tree.ts:29:visit` possible via fn; collects types in pre-order; `tree.ts:94:visit` cannot; always pushes {node,parentKey,index,depth}; `validation.ts:401:visit` not applicable; `rows.ts:354:visit` not applicable; `context.ts:50:visit` not applicable; `schema.ts:246:visit` not applicable; `tree.ts:643:visit` not applicable; `store.ts:586:setRenderWhen` not applicable; `context.ts:157:visit` not applicable; `rows.ts:127:visit` not applicable; `tree.ts:799:condition` not applicable; `rows.ts:177:visit` not applicable; `Tree.tsx:78:visit` not applicable; `everyday.ts:406:visit` not applicable; `geometry.ts:94:visit` not applicable; `context.ts:13:fromCondition` not applicable

### G0036.R (residual, counted): condition tree -> none + name stem "visit"

Anchor `packages/core/src/context.ts:13:fromCondition`. 0 SAME, 1 VARIANT, 12 DIFFERENT.

- VARIANT `packages/core/src/rows.ts:354:visit`
- DIFFERENT `apps/playground/src/examples/everyday.ts:406:visit`
- DIFFERENT `packages/core/src/context.ts:157:visit`
- DIFFERENT `packages/core/src/context.ts:50:visit`
- DIFFERENT `packages/core/src/rows.ts:127:visit`
- DIFFERENT `packages/core/src/rows.ts:177:visit`
- DIFFERENT `packages/core/src/schema.ts:246:visit`
- DIFFERENT `packages/core/src/tree.ts:643:visit`
- DIFFERENT `packages/core/src/tree.ts:799:condition`
- DIFFERENT `packages/core/src/validation.ts:401:visit`
- DIFFERENT `packages/designer/src/geometry.ts:94:visit`
- DIFFERENT `packages/designer/src/panels/Tree.tsx:78:visit`
- DIFFERENT `packages/designer/src/store.ts:586:setRenderWhen`

Predicted table (sonnet):

- null or undefined primary input: `context.ts:13:fromCondition` adds nothing; `schema.ts:246:visit` returns, no change; `context.ts:50:visit` returns, adds nothing; `store.ts:586:setRenderWhen` removes renderWhen from the keyed node; `tree.ts:799:condition` records 'must be an object'; `everyday.ts:406:visit` throws TypeError; `geometry.ts:94:visit` throws TypeError; `rows.ts:177:visit` returns, no problems; `Tree.tsx:78:visit` throws TypeError; `rows.ts:354:visit` returns; truncated unchanged; `validation.ts:401:visit` likely TypeError (isVisible not shown); `context.ts:157:visit` adds nothing; `rows.ts:127:visit` returns, no change; `tree.ts:643:visit` records 'is not a component node'
- invalid: truthy non-object (5): `context.ts:13:fromCondition` adds nothing; `schema.ts:246:visit` returns, no change; `context.ts:50:visit` returns, adds nothing; `store.ts:586:setRenderWhen` stores renderWhen: 5 unchecked; `tree.ts:799:condition` records 'must be an object'; `everyday.ts:406:visit` throws TypeError (not iterable); `geometry.ts:94:visit` depends on nodeElements(surface, undefined); nothing if it finds none; `rows.ts:177:visit` returns, no problems; `Tree.tsx:78:visit` adds no row unless byKey holds undefined; `rows.ts:354:visit` returns; truncated unchanged; `validation.ts:401:visit` depends on unshown isVisible and validateField; `context.ts:157:visit` adds nothing; `rows.ts:127:visit` returns, no change; `tree.ts:643:visit` records 'is not a component node'
- empty: {} ([] for the list walker): `context.ts:13:fromCondition` adds nothing; `schema.ts:246:visit` no property added; visits childNodesOf; `context.ts:50:visit` adds nothing (assuming helpers yield nothing for absent values); `store.ts:586:setRenderWhen` stores renderWhen: {}; `tree.ts:799:condition` operator check (oneOf) fails and returns; `everyday.ts:406:visit` does nothing; `geometry.ts:94:visit` nothing if nodeElements finds none; `rows.ts:177:visit` no problems (assuming helpers yield nothing); `Tree.tsx:78:visit` adds no row unless byKey holds undefined; `rows.ts:354:visit` passes undefined to operand three times (body not shown); truncated unchanged; `validation.ts:401:visit` depends on unshown isVisible and validateField; `context.ts:157:visit` adds nothing (assuming reads(undefined) is false); `rows.ts:127:visit` no match when nodeKey is defined; `tree.ts:643:visit` records missing string type and string key; runs visitShape
- boundary: object past the depth limit: `context.ts:13:fromCondition` silently adds nothing (depth > MAX_CONDITION_DEPTH); `schema.ts:246:visit` silently returns (MAX_TREE_DEPTH); `context.ts:50:visit` silently returns (MAX_TREE_DEPTH); `store.ts:586:setRenderWhen` no depth limit; stores value; `tree.ts:799:condition` records 'nested deeper'; `everyday.ts:406:visit` no depth limit; processes entries; `geometry.ts:94:visit` no depth limit; measures drawn node; `rows.ts:177:visit` silently returns; `Tree.tsx:78:visit` no depth limit; processes node; `rows.ts:354:visit` sets truncated = true and returns; `validation.ts:401:visit` if visible, records TOO_DEEP unless an error exists; if hidden, nothing; `context.ts:157:visit` silently adds nothing; `rows.ts:127:visit` silently returns; `tree.ts:643:visit` records 'nested deeper'
- invalid: non-array child list (conditions: 5 or children: 5): `context.ts:13:fromCondition` ignores conditions; `schema.ts:246:visit` depends on childNodesOf; `context.ts:50:visit` ignores children; `store.ts:586:setRenderWhen` stores value unchecked; `tree.ts:799:condition` for and/or, records 'must hold a list of conditions'; `everyday.ts:406:visit` throws TypeError on children: 5; `geometry.ts:94:visit` throws TypeError if node is drawn; otherwise returns early; `rows.ts:177:visit` depends on childNodesOf; `Tree.tsx:78:visit` throws TypeError; `rows.ts:354:visit` ignores conditions; `validation.ts:401:visit` depends on childNodesOf; `context.ts:157:visit` ignores conditions; `rows.ts:127:visit` depends on childNodesOf; `tree.ts:643:visit` records 'children must be an array'
- typical valid input (condition eq: context path 'p' vs literal 1, or a node/list): `context.ts:13:fromCondition` adds 'p' to out; `schema.ts:246:visit` builds JSON Schema properties and required; `context.ts:50:visit` collects keys from renderWhen, props and rule guards, then children; `store.ts:586:setRenderWhen` sets renderWhen on the keyed node; `tree.ts:799:condition` validates both operands; `everyday.ts:406:visit` rewrites props and validation messages to i18n references; `geometry.ts:94:visit` pushes measured rects for drawn nodes; `rows.ts:177:visit` pushes row-scope reference problems; `Tree.tsx:78:visit` pushes tree-panel row rects; `rows.ts:354:visit` passes left, right and value to operand (body not shown); `validation.ts:401:visit` records field validation errors; `context.ts:157:visit` adds literal 1 if reads() accepts the left operand; `rows.ts:127:visit` on first key match inside a repeater, assigns its row keys; `tree.ts:643:visit` records structural errors, if any

### G0036.R.R (residual): condition tree -> none + name stem "visit"

Anchor `packages/core/src/context.ts:50:visit`. 0 SAME, 0 VARIANT, 11 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/everyday.ts:406:visit`
- DIFFERENT `packages/core/src/context.ts:157:visit`
- DIFFERENT `packages/core/src/rows.ts:127:visit`
- DIFFERENT `packages/core/src/rows.ts:177:visit`
- DIFFERENT `packages/core/src/schema.ts:246:visit`
- DIFFERENT `packages/core/src/tree.ts:643:visit`
- DIFFERENT `packages/core/src/tree.ts:799:condition`
- DIFFERENT `packages/core/src/validation.ts:401:visit`
- DIFFERENT `packages/designer/src/geometry.ts:94:visit`
- DIFFERENT `packages/designer/src/panels/Tree.tsx:78:visit`
- DIFFERENT `packages/designer/src/store.ts:586:setRenderWhen`

Predicted table (sonnet):

- null or undefined primary input (setRenderWhen: value): `everyday.ts:406:visit` throws TypeError; `schema.ts:246:visit` returns; no change; `store.ts:586:setRenderWhen` removes renderWhen from the addressed node; `tree.ts:799:condition` records 'must be an object'; `validation.ts:401:visit` throws TypeError (inferred; isVisible not shown); `rows.ts:127:visit` returns; no change; `context.ts:157:visit` returns; adds nothing; `Tree.tsx:78:visit` throws TypeError; `geometry.ts:94:visit` throws TypeError; `context.ts:50:visit` returns; adds no keys; `tree.ts:643:visit` records '<path> is not a component node.'; `rows.ts:177:visit` returns; no problems
- invalid non-object primary input, the number 5 (setRenderWhen: value): `everyday.ts:406:visit` throws TypeError (not iterable); `schema.ts:246:visit` returns; no change; `store.ts:586:setRenderWhen` sets renderWhen to 5 unchecked; `tree.ts:799:condition` records 'must be an object'; `validation.ts:401:visit` depends on isVisible, validateField and childNodesOf (not shown); `rows.ts:127:visit` returns; no change; `context.ts:157:visit` returns; adds nothing; `Tree.tsx:78:visit` no row, assuming byKey has no undefined key; no recursion; `geometry.ts:94:visit` returns if nodeElements finds nothing for an undefined key (helper not shown); `context.ts:50:visit` returns; adds no keys; `tree.ts:643:visit` records '<path> is not a component node.'; `rows.ts:177:visit` returns; no problems
- empty container: [] for everyday, {} for others (setRenderWhen: value {}): `everyday.ts:406:visit` does nothing; `schema.ts:246:visit` no schema; adds no property (assuming childNodesOf returns none); `store.ts:586:setRenderWhen` sets renderWhen to {}; `tree.ts:799:condition` returns at the operator check; error recorded by oneOf (helper not shown); `validation.ts:401:visit` depends on isVisible and validateField (not shown); no children expected; `rows.ts:127:visit` matches only if nodeKey is undefined; row unchanged at root; `context.ts:157:visit` adds nothing; `Tree.tsx:78:visit` no row unless byKey holds undefined; no recursion; `geometry.ts:94:visit` returns if no elements are found for an undefined key; `context.ts:50:visit` adds no keys (assuming fromPropValue and validationsOf yield none); `tree.ts:643:visit` records missing string type and string key, plus any visitShape errors; `rows.ts:177:visit` no problems
- valid leaf node or entry, no schema, props empty, no children (condition: a node is not a condition; setRenderWhen: passed as value): `everyday.ts:406:visit` as a one-entry list: sets props.label (or text/title) to an i18n ref only if the key is translated; `schema.ts:246:visit` adds no property; `store.ts:586:setRenderWhen` stores the object as renderWhen; `tree.ts:799:condition` returns at the operator check; error recorded by oneOf; `validation.ts:401:visit` records validateField's error if visible and one is returned; `rows.ts:127:visit` sets matched if key equals nodeKey; row unchanged at root; `context.ts:157:visit` adds nothing; `Tree.tsx:78:visit` pushes one row if its element exists, else nothing; `geometry.ts:94:visit` pushes one entry per drawn element, else nothing; `context.ts:50:visit` adds no keys; `tree.ts:643:visit` no error for a unique valid key and string type, barring visitEvents or visitShape; `rows.ts:177:visit` no problems
- depth beyond the walk limit: `everyday.ts:406:visit` no limit; keeps recursing; `schema.ts:246:visit` returns silently past MAX_TREE_DEPTH; `store.ts:586:setRenderWhen` no depth check in this code; `tree.ts:799:condition` records 'nested deeper' past MAX_CONDITION_DEPTH; `validation.ts:401:visit` records TOO_DEEP if visible and no error at that address; `rows.ts:127:visit` returns silently; `context.ts:157:visit` returns silently past MAX_CONDITION_DEPTH; `Tree.tsx:78:visit` no limit; keeps recursing; `geometry.ts:94:visit` no limit; records depth and recurses while elements exist; `context.ts:50:visit` returns silently past MAX_TREE_DEPTH; `tree.ts:643:visit` records 'nested deeper' for a record node; `rows.ts:177:visit` returns silently
- units or time zone: `everyday.ts:406:visit` en-US table decides which keys are localized; `schema.ts:246:visit` none; `store.ts:586:setRenderWhen` none; `tree.ts:799:condition` none; `validation.ts:401:visit` row count; over MAX_ROWS records TOO_MANY_ROWS; `rows.ts:127:visit` none; `context.ts:157:visit` none; `Tree.tsx:78:visit` unrounded pixels relative to the list origin; `geometry.ts:94:visit` rect from measureIn relative to surface; `context.ts:50:visit` none; `tree.ts:643:visit` none; `rows.ts:177:visit` none

### G0036.R.R.R (residual): condition tree -> none + name stem "visit"

Anchor `packages/core/src/tree.ts:643:visit`. 0 SAME, 0 VARIANT, 10 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/everyday.ts:406:visit`
- DIFFERENT `packages/core/src/context.ts:157:visit`
- DIFFERENT `packages/core/src/rows.ts:127:visit`
- DIFFERENT `packages/core/src/rows.ts:177:visit`
- DIFFERENT `packages/core/src/schema.ts:246:visit`
- DIFFERENT `packages/core/src/tree.ts:799:condition`
- DIFFERENT `packages/core/src/validation.ts:401:visit`
- DIFFERENT `packages/designer/src/geometry.ts:94:visit`
- DIFFERENT `packages/designer/src/panels/Tree.tsx:78:visit`
- DIFFERENT `packages/designer/src/store.ts:586:setRenderWhen`

Predicted table (sonnet):

- null or undefined primary input: `tree.ts:643:visit` records malformed '<path> is not a component node.'; `rows.ts:177:visit` returns; no problems; `validation.ts:401:visit` throws TypeError (isVisible not shown; per manifest); `rows.ts:127:visit` returns; row unchanged; `context.ts:157:visit` returns; adds nothing; `geometry.ts:94:visit` throws TypeError on node.key; `schema.ts:246:visit` returns; schema unchanged; `store.ts:586:setRenderWhen` falsy value: removes renderWhen from the keyed node; `tree.ts:799:condition` records malformed '<where> must be an object.'; `everyday.ts:406:visit` throws TypeError (not iterable); `Tree.tsx:78:visit` throws TypeError on node.key
- wrong primitive input (5): `tree.ts:643:visit` records malformed 'not a component node'; `rows.ts:177:visit` returns; no problems; `validation.ts:401:visit` depends on unshown isVisible, validateField, isRowScope, childNodesOf; `rows.ts:127:visit` returns; row unchanged; `context.ts:157:visit` returns; adds nothing; `geometry.ts:94:visit` looks up nodeElements(surface, undefined); returns if none found; `schema.ts:246:visit` returns; schema unchanged; `store.ts:586:setRenderWhen` stores renderWhen: 5 unchecked (conditionShape not shown); `tree.ts:799:condition` records malformed 'must be an object'; `everyday.ts:406:visit` throws TypeError (not iterable); `Tree.tsx:78:visit` adds no row; no recursion
- empty list as primary input: `tree.ts:643:visit` records 'not a component node' if isRecord rejects arrays (not shown); `rows.ts:177:visit` no early return; outcome depends on unshown helpers; `validation.ts:401:visit` depends on unshown helpers; `rows.ts:127:visit` no match for a string nodeKey; children depend on childNodesOf; `context.ts:157:visit` adds nothing, assuming reads(undefined) is false; `geometry.ts:94:visit` looks up nodeElements(surface, undefined); returns if none found; `schema.ts:246:visit` no schema: recurses over childNodesOf([]); `store.ts:586:setRenderWhen` stores renderWhen: [] (truthy); `tree.ts:799:condition` records 'must be an object' if isRecord rejects arrays (not shown); `everyday.ts:406:visit` does nothing; `Tree.tsx:78:visit` adds no row; no recursion
- ordinary valid leaf item of the function's own domain: `tree.ts:643:visit` no errors (given events and shape pass); key added to seen; `rows.ts:177:visit` no problems if all references are in scope; `validation.ts:401:visit` if visible, records the field error if any, else nothing; `rows.ts:127:visit` on first key match inside a repeater, row = that repeater's row keys; else unchanged; `context.ts:157:visit` adds the literal compared against a matching read; `geometry.ts:94:visit` pushes one measured entry per drawn element; nothing if undrawn; `schema.ts:246:visit` with schema, sets properties[name] and possibly required; without, nothing; `store.ts:586:setRenderWhen` sets renderWhen on the keyed node; no commit if unchanged; `tree.ts:799:condition` no errors if operator and operands pass; `everyday.ts:406:visit` (one-item list) replaces translated prop with i18n ref and rewrites rule messages; `Tree.tsx:78:visit` pushes one row with relative rect if its element exists
- node with blank key: `tree.ts:643:visit` records empty-key; still checks shape and children; `rows.ts:177:visit` no key check; processes normally; `validation.ts:401:visit` no key check; any error filed under the blank-key address; `rows.ts:127:visit` matches only if nodeKey is the same blank string; `context.ts:157:visit` n/a (takes a condition); `geometry.ts:94:visit` looks up elements for the blank key; returns if none; `schema.ts:246:visit` no key check; property named by dataKeyOf(node); `store.ts:586:setRenderWhen` blank key passed to writeNode unchecked; `tree.ts:799:condition` n/a (takes a condition); `everyday.ts:406:visit` looks up translation for ''; property is 'label'; `Tree.tsx:78:visit` pushes a row only if byKey has ''
- two sibling nodes with the same key: `tree.ts:643:visit` records duplicate-key on the second; `rows.ts:177:visit` no duplicate check; both processed; `validation.ts:401:visit` both validated; a later field error overwrites at the same address; `rows.ts:127:visit` only the first match is used; `context.ts:157:visit` n/a; `geometry.ts:94:visit` each pushes entries for all elements found under that key; `schema.ts:246:visit` with the same data key, later property overwrites; required not duplicated; `store.ts:586:setRenderWhen` depends on unshown writeNode; `tree.ts:799:condition` n/a; `everyday.ts:406:visit` both rewritten; `Tree.tsx:78:visit` both push a row for the same element
- children is a non-array (5): `tree.ts:643:visit` records '<path>.children must be an array.'; `rows.ts:177:visit` depends on unshown childNodesOf; `validation.ts:401:visit` depends on unshown childNodesOf; `rows.ts:127:visit` depends on unshown childNodesOf; `context.ts:157:visit` n/a; a non-array 'conditions' is ignored; `geometry.ts:94:visit` throws TypeError if the node is drawn; else returns early; `schema.ts:246:visit` depends on unshown childNodesOf; `store.ts:586:setRenderWhen` n/a; `tree.ts:799:condition` n/a; non-array 'conditions' under and/or records malformed; `everyday.ts:406:visit` recursive call throws TypeError (5 not iterable); `Tree.tsx:78:visit` throws TypeError (forEach is not a function)
- nesting exactly at the maximum depth: `tree.ts:643:visit` processed (limit MAX_TREE_DEPTH, 500); `rows.ts:177:visit` processed; `validation.ts:401:visit` processed; `rows.ts:127:visit` processed; `context.ts:157:visit` processed (limit MAX_CONDITION_DEPTH, 200); `geometry.ts:94:visit` processed; no limit; `schema.ts:246:visit` processed; `store.ts:586:setRenderWhen` n/a; no depth check; `tree.ts:799:condition` processed (limit MAX_CONDITION_DEPTH); `everyday.ts:406:visit` processed; no limit; `Tree.tsx:78:visit` processed; no limit
- nesting one past the maximum depth: `tree.ts:643:visit` records 'nested deeper than this library will walk'; stops; `rows.ts:177:visit` returns silently; `validation.ts:401:visit` if visible, records TOO_DEEP unless an error exists there; stops; `rows.ts:127:visit` returns silently; `context.ts:157:visit` returns silently; `geometry.ts:94:visit` processed; no limit; `schema.ts:246:visit` returns silently; `store.ts:586:setRenderWhen` n/a; no depth check; `tree.ts:799:condition` records 'nested deeper than this library will walk' (if a record); `everyday.ts:406:visit` processed; no limit; `Tree.tsx:78:visit` processed; no limit

### G0036.R.R.R.R (residual, counted): condition tree -> none + name stem "visit"

Anchor `packages/designer/src/geometry.ts:94:visit`. 0 SAME, 1 VARIANT, 8 DIFFERENT.

- VARIANT `packages/designer/src/panels/Tree.tsx:78:visit`
- DIFFERENT `apps/playground/src/examples/everyday.ts:406:visit`
- DIFFERENT `packages/core/src/context.ts:157:visit`
- DIFFERENT `packages/core/src/rows.ts:127:visit`
- DIFFERENT `packages/core/src/rows.ts:177:visit`
- DIFFERENT `packages/core/src/schema.ts:246:visit`
- DIFFERENT `packages/core/src/tree.ts:799:condition`
- DIFFERENT `packages/core/src/validation.ts:401:visit`
- DIFFERENT `packages/designer/src/store.ts:586:setRenderWhen`

Predicted table (sonnet):

- null or undefined primary input: `geometry.ts:94:visit` throws TypeError; `Tree.tsx:78:visit` throws TypeError; `schema.ts:246:visit` returns, nothing added; `tree.ts:799:condition` records 'must be an object'; `rows.ts:127:visit` returns; `store.ts:586:setRenderWhen` undefined value: renderWhen removed; `context.ts:157:visit` returns; `rows.ts:177:visit` returns; `validation.ts:401:visit` throws TypeError (assumes isVisible, not shown, reads the node); `everyday.ts:406:visit` throws TypeError
- invalid: the string 'x' as primary input: `geometry.ts:94:visit` returns, nothing pushed (assumes nodeElements finds none for an undefined key); `Tree.tsx:78:visit` no row, no recursion (assumes byKey has no undefined key); `schema.ts:246:visit` returns; `tree.ts:799:condition` records 'must be an object'; `rows.ts:127:visit` returns; `store.ts:586:setRenderWhen` stores 'x' as renderWhen unchecked; `context.ts:157:visit` returns; `rows.ts:177:visit` returns; `validation.ts:401:visit` not determinable: depends on isVisible and validateField (not shown); `everyday.ts:406:visit` iterates the character; changes nothing (assumes no translation for an undefined key)
- empty object {} as primary input: `geometry.ts:94:visit` returns, nothing pushed; `Tree.tsx:78:visit` no row, no recursion; `schema.ts:246:visit` nothing added (assumes childNodesOf gives none); `tree.ts:799:condition` unknown-operator error from oneOf, returns; `rows.ts:127:visit` no row keys set when nodeKey is a defined string; `store.ts:586:setRenderWhen` stores {} as renderWhen; `context.ts:157:visit` adds nothing (assumes reads(undefined) is false); `rows.ts:177:visit` no problems (assumes no validations or children are derived); `validation.ts:401:visit` not determinable: depends on helpers not shown; `everyday.ts:406:visit` throws TypeError (not iterable)
- empty child or entry list: `geometry.ts:94:visit` drawn node: one entry per element, no recursion; `Tree.tsx:78:visit` drawn node: one row, no recursion; `schema.ts:246:visit` property added if node has schema; no recursion; `tree.ts:799:condition` {op:'and',conditions:[]} accepted; `rows.ts:127:visit` checks this node only; `store.ts:586:setRenderWhen` not applicable: takes no list; `context.ts:157:visit` {conditions:[]}: adds nothing; `rows.ts:177:visit` checks this node only; `validation.ts:401:visit` visible node: validates this node only; `everyday.ts:406:visit` [] does nothing
- beyond the maximum depth: `geometry.ts:94:visit` no bound: measures and recurses; `Tree.tsx:78:visit` no bound: measures and recurses; `schema.ts:246:visit` returns silently past MAX_TREE_DEPTH; `tree.ts:799:condition` records 'nested deeper' for a record past MAX_CONDITION_DEPTH; `rows.ts:127:visit` returns silently past MAX_TREE_DEPTH; `store.ts:586:setRenderWhen` no bound in this function; value stored; `context.ts:157:visit` ignored past MAX_CONDITION_DEPTH; `rows.ts:177:visit` returns silently past MAX_TREE_DEPTH; `validation.ts:401:visit` visible node: records TOO_DEEP if no error at that address; hidden: nothing; `everyday.ts:406:visit` no bound: recurses
- node not drawn in the DOM, children drawn: `geometry.ts:94:visit` whole subtree skipped; `Tree.tsx:78:visit` no row for the node; children measured; `schema.ts:246:visit` DOM not read; `tree.ts:799:condition` DOM not read; `rows.ts:127:visit` DOM not read; `store.ts:586:setRenderWhen` DOM not read; `context.ts:157:visit` DOM not read; `rows.ts:177:visit` DOM not read; `validation.ts:401:visit` DOM not read; `everyday.ts:406:visit` DOM not read
- one node key drawn as several elements: `geometry.ts:94:visit` one entry per element, each with its fsRow; `Tree.tsx:78:visit` one row, for the element byKey holds; `schema.ts:246:visit` DOM not read; `tree.ts:799:condition` DOM not read; `rows.ts:127:visit` DOM not read; `store.ts:586:setRenderWhen` DOM not read; `context.ts:157:visit` DOM not read; `rows.ts:177:visit` DOM not read; `validation.ts:401:visit` DOM not read; `everyday.ts:406:visit` DOM not read
- units or limits: `geometry.ts:94:visit` rect from measureIn in surface space (px per manifest); records depth; `Tree.tsx:78:visit` unrounded px relative to the list origin; no depth recorded; `schema.ts:246:visit` MAX_TREE_DEPTH; `tree.ts:799:condition` MAX_CONDITION_DEPTH; `rows.ts:127:visit` MAX_TREE_DEPTH; `store.ts:586:setRenderWhen` none; `context.ts:157:visit` MAX_CONDITION_DEPTH; `rows.ts:177:visit` MAX_TREE_DEPTH; `validation.ts:401:visit` MAX_TREE_DEPTH and MAX_ROWS; `everyday.ts:406:visit` en-US translation table; no limits

### G0036.R.R.R.R.R (residual): condition tree -> none + name stem "visit"

Unjudged: `apps/playground/src/examples/everyday.ts:406:visit`, `packages/core/src/context.ts:157:visit`, `packages/core/src/rows.ts:127:visit`, `packages/core/src/rows.ts:177:visit`, `packages/core/src/schema.ts:246:visit`, `packages/core/src/tree.ts:799:condition`, `packages/core/src/validation.ts:401:visit`, `packages/designer/src/store.ts:586:setRenderWhen`

### G0037 (group): condition tree -> record

Anchor `packages/core/src/tree.ts:234:inCondition`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:96:when`
- DIFFERENT `packages/core/src/rows.ts:339:refsAtScope`
- DIFFERENT `packages/core/src/tree.ts:185:inCondition`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:58:morph`

Predicted table (sonnet):

- null or undefined condition (component for when): `tree.ts:234:inCondition` returned unchanged; `ConditionEditor.tsx:58:morph` throws TypeError; `tree.ts:185:inCondition` returned unchanged; `builders.ts:96:when` throws TypeError; `rows.ts:339:refsAtScope` {refs:[],truncated:false}
- eq(ref a, literal 'a'); from a, to b; op eq; scope form: `tree.ts:234:inCondition` eq(ref b, literal 'a'); `ConditionEditor.tsx:58:morph` eq(ref a, literal 'a'); `tree.ts:185:inCondition` eq(ref a, literal 'a'); `builders.ts:96:when` when(c,'a','a'): c.renderWhen set to eq(ref a, literal 'a'); `rows.ts:339:refsAtScope` {refs:['a'],truncated:false}
- eq(context, literal 'a'); from a, to b: `tree.ts:234:inCondition` unchanged copy; `ConditionEditor.tsx:58:morph` op eq: eq(context, literal 'a'); `tree.ts:185:inCondition` eq(context, literal 'b'); `builders.ts:96:when` n/a (takes a component, key and value); `rows.ts:339:refsAtScope` {refs:[],truncated:false}
- nesting beyond MAX_CONDITION_DEPTH: `tree.ts:234:inCondition` deep part left unchanged; `ConditionEditor.tsx:58:morph` no depth walk or limit of its own; `tree.ts:185:inCondition` deep part left unchanged; `builders.ts:96:when` n/a; `rows.ts:339:refsAtScope` truncated:true
- unknown op: `tree.ts:234:inCondition` walked and copied regardless of op; `ConditionEditor.tsx:58:morph` current returned unchanged; `tree.ts:185:inCondition` walked and copied regardless of op; `builders.ts:96:when` n/a (op fixed to eq); `rows.ts:339:refsAtScope` operands read regardless of op

### G0037.R (residual): condition tree -> record

Anchor `packages/core/src/rows.ts:339:refsAtScope`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:96:when`
- DIFFERENT `packages/core/src/tree.ts:185:inCondition`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:58:morph`

Predicted table (sonnet):

- null or undefined first argument: `rows.ts:339:refsAtScope` {refs:[],truncated:false}; `builders.ts:96:when` throws TypeError; `tree.ts:185:inCondition` returned unchanged; `ConditionEditor.tsx:58:morph` throws TypeError
- empty object first argument: `rows.ts:339:refsAtScope` {refs:[],truncated:false}; `builders.ts:96:when` same object with renderWhen eq condition added; `tree.ts:185:inCondition` new {}; `ConditionEditor.tsx:58:morph` op 'eq': {op:'eq',left:literal(''),right:literal('')}; unknown op: {}
- non-object string first argument: `rows.ts:339:refsAtScope` {refs:[],truncated:false}; `builders.ts:96:when` throws TypeError (strict mode); `tree.ts:185:inCondition` returned unchanged; `ConditionEditor.tsx:58:morph` throws TypeError
- condition with row-scoped ref in value: `rows.ts:339:refsAtScope` wanted 'row': refs [key]; wanted 'form': []; `builders.ts:96:when` treats it as a component; sets renderWhen on it; `tree.ts:185:inCondition` equivalent shallow copy; `ConditionEditor.tsx:58:morph` rebuilt under the new op with that operand (via asOperand)
- nesting beyond MAX_CONDITION_DEPTH: `rows.ts:339:refsAtScope` truncated:true; deeper refs omitted; `builders.ts:96:when` no depth handling; sets renderWhen; `tree.ts:185:inCondition` deeper part left unchanged; `ConditionEditor.tsx:58:morph` no depth check

### G0037.R.R (residual): condition tree -> record

Anchor `packages/core/src/tree.ts:185:inCondition`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:96:when`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:58:morph`

Predicted table (sonnet):

- null or undefined first argument: `tree.ts:185:inCondition` returned unchanged; `builders.ts:96:when` throws TypeError; `ConditionEditor.tsx:58:morph` throws TypeError
- non-empty string as first argument: `tree.ts:185:inCondition` returned unchanged; `builders.ts:96:when` throws TypeError (property set on primitive, strict module); `ConditionEditor.tsx:58:morph` throws TypeError ('in' on primitive)
- ordinary object: `tree.ts:185:inCondition` shallow copy; matching literals/options rewritten if a side reads context; nested conditions recursed; `builders.ts:96:when` same component, mutated with renderWhen eq condition; `ConditionEditor.tsx:58:morph` new condition with the requested op, carrying operands
- unknown op: `tree.ts:185:inCondition` copy keeping the op; `builders.ts:96:when` not applicable (op fixed to 'eq'); `ConditionEditor.tsx:58:morph` current returned unchanged
- empty or zero value: `tree.ts:185:inCondition` '' or 0 condition returned unchanged; `builders.ts:96:when` stored as the literal comparison value; `ConditionEditor.tsx:58:morph` op '' returns current unchanged
- nesting beyond MAX_CONDITION_DEPTH: `tree.ts:185:inCondition` left unchanged; `builders.ts:96:when` not applicable; `ConditionEditor.tsx:58:morph` no depth limit; only the top level and first child are read

### G0037.R.R.R (residual): condition tree -> record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:58:morph`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:96:when`

Predicted table (sonnet):

- empty op / empty dataKey: `ConditionEditor.tsx:58:morph` current unchanged; `builders.ts:96:when` component with eq condition referencing ''
- null first argument: `ConditionEditor.tsx:58:morph` TypeError; `builders.ts:96:when` TypeError
- unknown op / unknown dataKey: `ConditionEditor.tsx:58:morph` current unchanged; `builders.ts:96:when` dataKey stored unchecked
- missing operands / null comparison value: `ConditionEditor.tsx:58:morph` comparison op gets literal('') operands; `builders.ts:96:when` literal null stored
- existing condition: `ConditionEditor.tsx:58:morph` returns condition under new known op, carrying operands where applicable; `builders.ts:96:when` existing renderWhen replaced; same component returned

### G0038 (group): component node -> boolean

Anchor `packages/core/src/visibility.ts:22:isVisible`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:38:isRowScope`
- DIFFERENT `packages/core/src/validation.ts:340:isRequired`
- DIFFERENT `packages/renderer/src/index.tsx:153:readsData`

Predicted table (sonnet):

- null or undefined node: `visibility.ts:22:isVisible` true; `validation.ts:340:isRequired` TypeError; `tree.ts:38:isRowScope` false; `index.tsx:153:readsData` TypeError
- empty node {}: `visibility.ts:22:isVisible` true; `validation.ts:340:isRequired` false; `tree.ts:38:isRowScope` false; `index.tsx:153:readsData` false
- unguarded required rule, no data passed: `visibility.ts:22:isVisible` true (no renderWhen); `validation.ts:340:isRequired` true; `tree.ts:38:isRowScope` false unless array schema with children; `index.tsx:153:readsData` false (no props)
- array schema with children array: `visibility.ts:22:isVisible` true; `validation.ts:340:isRequired` false; `tree.ts:38:isRowScope` true; `index.tsx:153:readsData` false
- renderWhen static false: `visibility.ts:22:isVisible` false; `validation.ts:340:isRequired` false; `tree.ts:38:isRowScope` false; `index.tsx:153:readsData` false
- renderWhen computed, no evaluator: `visibility.ts:22:isVisible` false; `validation.ts:340:isRequired` false; `tree.ts:38:isRowScope` false; `index.tsx:153:readsData` false
- computed prop binding: `visibility.ts:22:isVisible` true; `validation.ts:340:isRequired` false; `tree.ts:38:isRowScope` false; `index.tsx:153:readsData` true

### G0038.R (residual): component node -> boolean

Anchor `packages/core/src/tree.ts:38:isRowScope`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:340:isRequired`
- DIFFERENT `packages/renderer/src/index.tsx:153:readsData`

Predicted table (sonnet):

- null or undefined node: `tree.ts:38:isRowScope` false; `validation.ts:340:isRequired` TypeError; `index.tsx:153:readsData` TypeError
- node with no rules, schema or props: `tree.ts:38:isRowScope` false; `validation.ts:340:isRequired` false; `index.tsx:153:readsData` false
- array schema with children array: `tree.ts:38:isRowScope` true; `validation.ts:340:isRequired` false without a required rule; `index.tsx:153:readsData` false without data-reading props
- unguarded required rule, no data: `tree.ts:38:isRowScope` depends only on schema type and children; `validation.ts:340:isRequired` true; `index.tsx:153:readsData` depends only on props
- object prop of kind other than static or i18n: `tree.ts:38:isRowScope` depends only on schema type and children; `validation.ts:340:isRequired` depends only on rules; `index.tsx:153:readsData` true

### G0038.R.R (residual): component node -> boolean

Anchor `packages/renderer/src/index.tsx:153:readsData`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:340:isRequired`

Predicted table (sonnet):

- null node: `index.tsx:153:readsData` TypeError; `validation.ts:340:isRequired` TypeError (via validationsOf)
- empty props or rules: `index.tsx:153:readsData` false; `validation.ts:340:isRequired` false
- invalid entries: `index.tsx:153:readsData` non-object and array values ignored; unknown kind true; `validation.ts:340:isRequired` null rules ignored
- data-bound prop, no required rule: `index.tsx:153:readsData` true; `validation.ts:340:isRequired` false
- guarded required rule, no data, static props: `index.tsx:153:readsData` false; `validation.ts:340:isRequired` false
- unguarded required rule, static props: `index.tsx:153:readsData` false; `validation.ts:340:isRequired` true

### G0039 (group, counted): component node -> collection

Anchor `packages/core/src/tree.ts:42:childNodesOf`. 0 SAME, 1 VARIANT, 4 DIFFERENT.

- VARIANT `packages/renderer/src/index.tsx:342:childrenOf`
- DIFFERENT `packages/core/src/rows.ts:110:rowKeysOf`
- DIFFERENT `packages/core/src/tree.ts:423:validationsOf`
- DIFFERENT `packages/core/src/tree.ts:71:search`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:200:choicesFor`

Predicted table (sonnet):

- null or undefined node: `tree.ts:42:childNodesOf` TypeError; `ActionFields.tsx:200:choicesFor` TypeError; `tree.ts:423:validationsOf` TypeError; `rows.ts:110:rowKeysOf` TypeError; `tree.ts:71:search` undefined; `index.tsx:342:childrenOf` TypeError
- missing children (props {}, no schema or options): `tree.ts:42:childNodesOf` []; `ActionFields.tsx:200:choicesFor` []; `tree.ts:423:validationsOf` []; `rows.ts:110:rowKeysOf` empty Set; `tree.ts:71:search` key path if node matches, else undefined; `index.tsx:342:childrenOf` []
- empty children array: `tree.ts:42:childNodesOf` []; `ActionFields.tsx:200:choicesFor` [] without options; `tree.ts:423:validationsOf` unaffected by children; `rows.ts:110:rowKeysOf` empty Set; `tree.ts:71:search` key path if node matches, else undefined; `index.tsx:342:childrenOf` []
- non-array children (string): `tree.ts:42:childNodesOf` []; `ActionFields.tsx:200:choicesFor` RadioGroup without options: TypeError; other types: options or []; `tree.ts:423:validationsOf` unaffected by children; `rows.ts:110:rowKeysOf` empty Set; `tree.ts:71:search` key path if node matches, else undefined; `index.tsx:342:childrenOf` []
- null or primitive child entries: `tree.ts:42:childNodesOf` dropped; `ActionFields.tsx:200:choicesFor` RadioGroup without options: TypeError; other types: not read; `tree.ts:423:validationsOf` unaffected by children; `rows.ts:110:rowKeysOf` contribute nothing; `tree.ts:71:search` skipped; `index.tsx:342:childrenOf` dropped
- object child without string key: `tree.ts:42:childNodesOf` kept; `ActionFields.tsx:200:choicesFor` RadioGroup fallback: included if RadioItem with static value (needs props); `tree.ts:423:validationsOf` unaffected by children; `rows.ts:110:rowKeysOf` depends on gatherKeys (not shown); `tree.ts:71:search` visited; no match for a string target unless a descendant matches; `index.tsx:342:childrenOf` dropped
- array as a child entry: `tree.ts:42:childNodesOf` kept; `ActionFields.tsx:200:choicesFor` RadioGroup fallback: TypeError; `tree.ts:423:validationsOf` unaffected by children; `rows.ts:110:rowKeysOf` depends on gatherKeys (not shown); `tree.ts:71:search` visited; no match for a string target; `index.tsx:342:childrenOf` dropped
- non-array validations: `tree.ts:42:childNodesOf` not read; `ActionFields.tsx:200:choicesFor` not read; `tree.ts:423:validationsOf` []; `rows.ts:110:rowKeysOf` depends on gatherKeys (not shown); `tree.ts:71:search` not read; `index.tsx:342:childrenOf` not read
- nesting depth: `tree.ts:42:childNodesOf` direct children only; `ActionFields.tsx:200:choicesFor` direct children only; `tree.ts:423:validationsOf` node only; `rows.ts:110:rowKeysOf` recurses via gatherKeys from depth 1; `tree.ts:71:search` recursive; undefined beyond depth 500; `index.tsx:342:childrenOf` direct children only

### G0039.R (residual): component node -> collection

Anchor `packages/core/src/tree.ts:423:validationsOf`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:110:rowKeysOf`
- DIFFERENT `packages/core/src/tree.ts:71:search`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:200:choicesFor`

Predicted table (sonnet):

- null or undefined node: `tree.ts:423:validationsOf` TypeError; `ActionFields.tsx:200:choicesFor` TypeError; `tree.ts:71:search` undefined; `rows.ts:110:rowKeysOf` depends on childNodesOf
- bare node (empty props, no schema or children): `tree.ts:423:validationsOf` []; `ActionFields.tsx:200:choicesFor` kit default options filtered, else []; `tree.ts:71:search` [key] if it matches, else undefined; `rows.ts:110:rowKeysOf` empty Set
- non-array validations or options: `tree.ts:423:validationsOf` []; `ActionFields.tsx:200:choicesFor` [] (RadioGroup with static or absent options: RadioItem fallback); `tree.ts:71:search` unaffected; `rows.ts:110:rowKeysOf` unaffected by this function
- depth beyond limit: `tree.ts:423:validationsOf` n/a (no recursion); `ActionFields.tsx:200:choicesFor` n/a (direct children only); `tree.ts:71:search` undefined past depth 500; `rows.ts:110:rowKeysOf` bounded by gatherKeys, starting at depth 1

### G0039.R.R (residual): component node -> collection

Anchor `packages/core/src/tree.ts:71:search`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:110:rowKeysOf`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:200:choicesFor`

Predicted table (sonnet):

- null node: `tree.ts:71:search` undefined; `ActionFields.tsx:200:choicesFor` TypeError; `rows.ts:110:rowKeysOf` depends on childNodesOf
- no children or options: `tree.ts:71:search` [key] if node matches, else undefined; `ActionFields.tsx:200:choicesFor` [] when neither node nor kit supplies options; `rows.ts:110:rowKeysOf` empty Set
- invalid content: `tree.ts:71:search` no match: undefined; `ActionFields.tsx:200:choicesFor` malformed options dropped; non-static options prop gives []; `rows.ts:110:rowKeysOf` non-object children add nothing
- depth boundary: `tree.ts:71:search` undefined beyond MAX_TREE_DEPTH; `ActionFields.tsx:200:choicesFor` reads direct children only; `rows.ts:110:rowKeysOf` children start at depth 1; gatherKeys applies the bound

### G0039.R.R.R (residual): component node -> collection

Anchor `packages/designer/src/panels/ActionFields.tsx:200:choicesFor`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/rows.ts:110:rowKeysOf`

Predicted table (sonnet):

- no children, no options: `ActionFields.tsx:200:choicesFor` [] (when the kit has no default options); `rows.ts:110:rowKeysOf` empty Set
- null node: `ActionFields.tsx:200:choicesFor` TypeError; `rows.ts:110:rowKeysOf` depends on childNodesOf
- static options with valid entries: `ActionFields.tsx:200:choicesFor` the valid {label,value} entries; `rows.ts:110:rowKeysOf` options ignored; keys gathered from children
- non-static options prop: `ActionFields.tsx:200:choicesFor` []; `rows.ts:110:rowKeysOf` unaffected; keys gathered from children
- RadioGroup with RadioItem children, no options: `ActionFields.tsx:200:choicesFor` choices from static-valued RadioItems (if no kit default options); `rows.ts:110:rowKeysOf` Set of names gathered by gatherKeys
- null child: `ActionFields.tsx:200:choicesFor` TypeError if the RadioGroup fallback runs; otherwise ignored; `rows.ts:110:rowKeysOf` contributes nothing (per manifest)

### G0040 (group): component node -> none

Anchor `packages/core/src/context.ts:175:walkNode`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:83:walkNode`
- DIFFERENT `packages/core/src/tree.ts:722:visitShape`
- DIFFERENT `packages/core/src/validation.ts:477:collect`

Predicted table (sonnet):

- null or undefined node (within depth): `context.ts:175:walkNode` returns; nothing visited; `context.ts:83:walkNode` returns; nothing added; `validation.ts:477:collect` TypeError, per manifest (depends on unseen isVisible and helpers); `tree.ts:722:visitShape` throws TypeError at node['props']
- non-object node, e.g. a number: `context.ts:175:walkNode` returns; nothing visited; `context.ts:83:walkNode` returns; nothing added; `validation.ts:477:collect` not determined by shown source (depends on isVisible, isRowScope, childNodesOf); `tree.ts:722:visitShape` records '<path>.props must be an object.'
- empty object node {}: `context.ts:175:walkNode` nothing visited (assuming validationsOf returns no rules); `context.ts:83:walkNode` nothing added (assuming validationsOf returns no rules); `validation.ts:477:collect` nothing written if helpers treat it as a visible, childless non-repeater; `tree.ts:722:visitShape` records '<path>.props must be an object.'
- node depth over MAX_TREE_DEPTH: `context.ts:175:walkNode` returns; nothing visited; `context.ts:83:walkNode` returns; nothing added; `validation.ts:477:collect` returns; nothing written; `tree.ts:722:visitShape` no node depth parameter or check; validates the node (MAX_CONDITION_DEPTH limits only conditions)
- props is an array or non-object: `context.ts:175:walkNode` props skipped; renderWhen, rules and children still processed; `context.ts:83:walkNode` props skipped; renderWhen, rules and children still checked; `validation.ts:477:collect` props not read directly; `tree.ts:722:visitShape` records props error if isRecord rejects it; continues
- non-array children: `context.ts:175:walkNode` children skipped; `context.ts:83:walkNode` children skipped; `validation.ts:477:collect` depends on unseen childNodesOf; `tree.ts:722:visitShape` children not read
- well-formed condition renderWhen: `context.ts:175:walkNode` visit(condition); `context.ts:83:walkNode` renderWhen adds nothing; `validation.ts:477:collect` isVisible decides whether the subtree is kept; `tree.ts:722:visitShape` condition validated; no error
- well-formed computed prop: `context.ts:175:walkNode` prop ignored; `context.ts:83:walkNode` adds node key, or '(a node with no key)'; `validation.ts:477:collect` prop not read directly; `tree.ts:722:visitShape` no error
- well-formed custom rule without `when`: `context.ts:175:walkNode` rule adds no visit; `context.ts:83:walkNode` adds node key; `validation.ts:477:collect` rule not read directly; `tree.ts:722:visitShape` no error
- visible, well-formed schema field with an answer, no conditions or expressions: `context.ts:175:walkNode` nothing visited; `context.ts:83:walkNode` nothing added; `validation.ts:477:collect` into[dataKey] = value; `tree.ts:722:visitShape` no error
- hidden node: `context.ts:175:walkNode` still processes node and children; `context.ts:83:walkNode` still processes node and children; `validation.ts:477:collect` returns; node and subtree omitted; `tree.ts:722:visitShape` validates the node regardless of visibility
- visible repeater with more than 5000 stored rows (MAX_ROWS per manifest): `context.ts:175:walkNode` no row handling; walks the node tree once; `context.ts:83:walkNode` no row handling; walks the node tree once; `validation.ts:477:collect` returns; repeater key not written; `tree.ts:722:visitShape` stored rows not read

### G0040.R (residual): component node -> none

Anchor `packages/core/src/context.ts:83:walkNode`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:722:visitShape`
- DIFFERENT `packages/core/src/validation.ts:477:collect`

Predicted table (sonnet):

- null or undefined node: `context.ts:83:walkNode` returns; adds nothing; `tree.ts:722:visitShape` throws TypeError reading 'props'; `validation.ts:477:collect` within depth: TypeError expected (depends on isVisible, not shown); past depth 500: returns
- non-object node (e.g. number 5): `context.ts:83:walkNode` returns; adds nothing; `tree.ts:722:visitShape` records '<path>.props must be an object.'; `validation.ts:477:collect` depends on isVisible, isRowScope and childNodesOf (not shown); no own type guard
- empty node {}: `context.ts:83:walkNode` adds nothing (assuming validationsOf returns []); `tree.ts:722:visitShape` records '<path>.props must be an object.'; `validation.ts:477:collect` copies nothing (assuming visible, not a row scope, no children)
- props is an array or non-object: `context.ts:83:walkNode` props ignored; still checks renderWhen, rules and children; `tree.ts:722:visitShape` records '<path>.props must be an object.' (assuming isRecord rejects arrays); continues checking; `validation.ts:477:collect` props not read directly; copies by schema and visibility
- well-formed computed binding in props or renderWhen: `context.ts:83:walkNode` adds node key; `tree.ts:722:visitShape` no error for the binding; `validation.ts:477:collect` adds no key; renderWhen may affect visibility through isVisible
- computed binding on node with no string key: `context.ts:83:walkNode` adds '(a node with no key)'; `tree.ts:722:visitShape` no error for the binding; uses the passed key argument; `validation.ts:477:collect` no expression tracking
- unknown binding kind: `context.ts:83:walkNode` not counted as an expression; `tree.ts:722:visitShape` records 'not one of' error; `validation.ts:477:collect` not validated
- custom validation rule with no expression: `context.ts:83:walkNode` adds node key (assuming validationsOf returns the rule); `tree.ts:722:visitShape` records that the rule's expression must be text (given a valid schema and 'custom' in RULE_KEYS); `validation.ts:477:collect` rules not read directly
- non-array children: `context.ts:83:walkNode` children skipped; `tree.ts:722:visitShape` children never read; `validation.ts:477:collect` depends on childNodesOf (not shown)
- node depth exactly MAX_TREE_DEPTH: `context.ts:83:walkNode` processed; children return at depth+1; `tree.ts:722:visitShape` processed; takes no node depth; `validation.ts:477:collect` processed if visible; children return at depth+1
- node depth over MAX_TREE_DEPTH: `context.ts:83:walkNode` returns; adds nothing; `tree.ts:722:visitShape` processed; takes no node depth; `validation.ts:477:collect` returns; copies nothing
- condition nested over MAX_CONDITION_DEPTH: `context.ts:83:walkNode` condition not traversed; a condition binding is not counted; `tree.ts:722:visitShape` records 'nested deeper than this library will walk' (if the over-depth value is an object); `validation.ts:477:collect` not traversed directly; depends on isVisible
- hidden node: `context.ts:83:walkNode` still inspected and recursed; `tree.ts:722:visitShape` still validated; `validation.ts:477:collect` returns; node and descendants not copied
- field with schema and undefined answer: `context.ts:83:walkNode` answer not read; `tree.ts:722:visitShape` validates schema shape only; `validation.ts:477:collect` key not copied; children still walked
- repeater whose stored value is not an array: `context.ts:83:walkNode` walks template children as usual; `tree.ts:722:visitShape` stored data not read; `validation.ts:477:collect` returns; nothing copied
- repeater with empty array: `context.ts:83:walkNode` walks template children as usual; `tree.ts:722:visitShape` stored data not read; `validation.ts:477:collect` into[key] = []
- repeater with more than MAX_ROWS (5000) rows: `context.ts:83:walkNode` rows not read; `tree.ts:722:visitShape` rows not read; `validation.ts:477:collect` returns; key omitted (assuming rowsOf does not truncate)
- time zone or units: `context.ts:83:walkNode` no time zone; tree depth only; `tree.ts:722:visitShape` no time zone; condition depth only; `validation.ts:477:collect` no time zone; tree depth and row count

### G0040.R.R (residual): component node -> none

Anchor `packages/core/src/tree.ts:722:visitShape`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:477:collect`

Predicted table (sonnet):

- empty: node null or undefined (depth 0): `tree.ts:722:visitShape` throws TypeError reading node['props']; `validation.ts:477:collect` throws TypeError (per manifest; isVisible source not shown)
- empty: node {}: `tree.ts:722:visitShape` records '<path>.props must be an object.'; returns void; `validation.ts:477:collect` nothing written, assuming the unshown helpers treat it as a visible, non-repeater node with no children
- valid visible node with props {} and no schema or children: `tree.ts:722:visitShape` no errors; `validation.ts:477:collect` nothing written
- invalid: props is not an object: `tree.ts:722:visitShape` records a props error and continues checking; `validation.ts:477:collect` no error recorded; does not check props itself (isVisible source not shown)
- invalid: schema is a non-object truthy value, visible non-repeater: `tree.ts:722:visitShape` records '<path>.schema must be an object.'; `validation.ts:477:collect` no error; treats it as a field and copies the answer under dataKeyOf(node) if defined, then walks children
- valid field with a defined answer, visible non-repeater: `tree.ts:722:visitShape` no errors; answer not read; `validation.ts:477:collect` into[key] = answer
- valid field with an undefined answer, visible non-repeater: `tree.ts:722:visitShape` no errors; answer not read; `validation.ts:477:collect` key not written; children still walked
- hidden node (renderWhen evaluates false): `tree.ts:722:visitShape` validates the node as usual; `validation.ts:477:collect` returns; nothing written for the node or its descendants
- visible repeater whose stored value is not an array: `tree.ts:722:visitShape` stored value not read; shape checks only; `validation.ts:477:collect` returns; nothing written
- visible repeater with an empty array: `tree.ts:722:visitShape` stored value not read; shape checks only; `validation.ts:477:collect` into[key] = []
- boundary: visible repeater with exactly MAX_ROWS rows (5000 per manifest): `tree.ts:722:visitShape` rows not read; `validation.ts:477:collect` into[key] = 5000 projected rows
- boundary: visible repeater with MAX_ROWS + 1 rows: `tree.ts:722:visitShape` rows not read; `validation.ts:477:collect` returns; key not written
- boundary: tree depth greater than MAX_TREE_DEPTH: `tree.ts:722:visitShape` takes no tree depth; checks the node given; `validation.ts:477:collect` returns; nothing written
- boundary: condition nested past MAX_CONDITION_DEPTH, on a record at that depth: `tree.ts:722:visitShape` records 'nested deeper than this library will walk'; `validation.ts:477:collect` depends on isVisible (source not shown); records no error itself
- time zone or units: `tree.ts:722:visitShape` no time zone handling; limit is counted in condition nesting levels; `validation.ts:477:collect` no time zone handling in this body; limits are counted in tree levels and rows

### G0041 (group, counted): component node -> record

Anchor `apps/playground/src/examples/builders.ts:71:section`. 0 SAME, 1 VARIANT, 13 DIFFERENT.

- VARIANT `apps/playground/src/examples/character-layout.ts:39:section`
- DIFFERENT `apps/playground/src/examples/builders.ts:104:step`
- DIFFERENT `apps/playground/src/examples/builders.ts:65:grid`
- DIFFERENT `apps/playground/src/examples/builders.ts:81:repeat`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:26:grid`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:52:repeat`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:73:step`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:83:folioStep`
- DIFFERENT `apps/playground/src/examples/character-play.ts:15:inline`
- DIFFERENT `packages/core/src/tree.ts:288:copy`
- DIFFERENT `packages/core/src/validation.ts:353:itemLimits`
- DIFFERENT `packages/designer/src/dnd.ts:293:spanOf`
- DIFFERENT `packages/designer/src/store.ts:250:repointNodeData`
- DIFFERENT `packages/renderer/src/index.tsx:210:resolveProps`

Predicted table (sonnet):

- empty children / collection: `builders.ts:71:section` outlined Card > empty Stack; `store.ts:250:repointNodeData` empty props, no renderWhen or schema: original node; `builders.ts:81:repeat` Repeater > Card > empty Stack; `tree.ts:288:copy` node copy with new key and children []; `character-layout.ts:73:step` Step with only the styled h2 heading; `character-play.ts:15:inline` same node with inlineLabel true, inputWidth 56; `character-layout.ts:26:grid` empty Grid; `character-layout.ts:39:section` styled Stack with only the h3 heading; `index.tsx:210:resolveProps` empty props: {}; `dnd.ts:293:spanOf` parent.rect; `character-layout.ts:52:repeat` section > heading + Repeater > empty Stack; `builders.ts:104:step` Step with only the heading, plus renderWhen; `character-layout.ts:83:folioStep` Step > heading + empty Grid; `validation.ts:353:itemLimits` no rules: {min:0,max:Infinity}; `builders.ts:65:grid` empty Grid
- null / undefined primary input (children, node or parent): `builders.ts:71:section` Card > Stack keeping default children (undefined or null children skipped); `store.ts:250:repointNodeData` TypeError; `builders.ts:81:repeat` Repeater > Card > Stack with default children; `tree.ts:288:copy` TypeError; `character-layout.ts:73:step` TypeError (spread in base step); `character-play.ts:15:inline` TypeError; `character-layout.ts:26:grid` Grid with default children; `character-layout.ts:39:section` TypeError (spread of children); `index.tsx:210:resolveProps` TypeError; `dnd.ts:293:spanOf` null parent with empty children: TypeError; `character-layout.ts:52:repeat` section > Repeater > Stack with default children; `builders.ts:104:step` TypeError (spread of children); `character-layout.ts:83:folioStep` Step > heading + Grid with default children; `validation.ts:353:itemLimits` TypeError; `builders.ts:65:grid` Grid with default children
- empty key / title / name strings: `builders.ts:71:section` Card key '', title '', Stack key 'Content'; `store.ts:250:repointNodeData` from '': repoints matching '' references, else original node; `builders.ts:81:repeat` dataKey '', key 'List', row title ' details'; `tree.ts:288:copy` key from copyKey(taken,''); `character-layout.ts:73:step` accepted; heading text ''; `character-play.ts:15:inline` field key not read; `character-layout.ts:26:grid` Grid key ''; `character-layout.ts:39:section` Stack key '', heading key 'Title', text ''; `index.tsx:210:resolveProps` node key not read; `dnd.ts:293:spanOf` no string input; `character-layout.ts:52:repeat` section key 'Section', title RECORD_TITLES[''] ?? label; `builders.ts:104:step` heading '', visible when context step equals ''; `character-layout.ts:83:folioStep` heading '', Grid key 'Columns'; `validation.ts:353:itemLimits` node key not read; `builders.ts:65:grid` Grid key ''
- invalid values: `builders.ts:71:section` keys and titles stored unchecked; `store.ts:250:repointNodeData` non-array validations skipped; `builders.ts:81:repeat` keys and children unchecked; `tree.ts:288:copy` non-array validations, actions, children kept; `character-layout.ts:73:step` titles and children unchecked; `character-play.ts:15:inline` negative width stored; `character-layout.ts:26:grid` zero or negative columns/width stored; `character-layout.ts:39:section` keys and titles unchecked; `index.tsx:210:resolveProps` non-object or array props: {}; `dnd.ts:293:spanOf` first child row equals parent row: parent.rect; `character-layout.ts:52:repeat` unlisted key: label used as title; `builders.ts:104:step` arbitrary or duplicate titles accepted; `character-layout.ts:83:folioStep` titles and children unchecked; `validation.ts:353:itemLimits` non-finite bounds ignored; `builders.ts:65:grid` zero or negative columns/width stored
- defaults / units: `builders.ts:71:section` subtitle '', variant outlined, gap 20; `store.ts:250:repointNodeData` rule scope defaults to 'form'; `builders.ts:81:repeat` maxItems 30, gap 20; `tree.ts:288:copy` none; `character-layout.ts:73:step` gap 18, heading 22px; `character-play.ts:15:inline` width 56; `character-layout.ts:26:grid` 2 columns, min 160, gap 12, fillWidth; `character-layout.ts:39:section` gap 12, heading 20px, padding 8px; `index.tsx:210:resolveProps` uses supplied translations; `dnd.ts:293:spanOf` rect units; `character-layout.ts:52:repeat` maxItems 30, gap 12; `builders.ts:104:step` gap 24, h2 24px; `character-layout.ts:83:folioStep` 2 columns, min 480, grid gap 28, step gap 18; `validation.ts:353:itemLimits` min ceil, max floor and at least 0; `builders.ts:65:grid` 2 columns, min 200, gap 20
- subtitle 'Sub' passed as extra fourth argument: `builders.ts:71:section` Card subtitle 'Sub'; `store.ts:250:repointNodeData` n/a (fourth argument is scope); `builders.ts:81:repeat` fourth argument becomes helperText 'Sub'; `tree.ts:288:copy` n/a; `character-layout.ts:73:step` ignored; `character-play.ts:15:inline` n/a; `character-layout.ts:26:grid` fourth argument stored as minColumnWidth 'Sub' (type error); `character-layout.ts:39:section` ignored; no subtitle; `index.tsx:210:resolveProps` n/a (fourth argument is options); `dnd.ts:293:spanOf` n/a; `character-layout.ts:52:repeat` fourth argument passed as help; `builders.ts:104:step` ignored; `character-layout.ts:83:folioStep` ignored; `validation.ts:353:itemLimits` n/a; `builders.ts:65:grid` fourth argument stored as minColumnWidth 'Sub' (type error)

### G0041.R (residual, counted): component node -> record

Anchor `apps/playground/src/examples/builders.ts:104:step`. 0 SAME, 2 VARIANT, 10 DIFFERENT.

- VARIANT `apps/playground/src/examples/character-layout.ts:73:step`
- VARIANT `apps/playground/src/examples/character-layout.ts:83:folioStep`
- DIFFERENT `apps/playground/src/examples/builders.ts:65:grid`
- DIFFERENT `apps/playground/src/examples/builders.ts:81:repeat`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:26:grid`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:52:repeat`
- DIFFERENT `apps/playground/src/examples/character-play.ts:15:inline`
- DIFFERENT `packages/core/src/tree.ts:288:copy`
- DIFFERENT `packages/core/src/validation.ts:353:itemLimits`
- DIFFERENT `packages/designer/src/dnd.ts:293:spanOf`
- DIFFERENT `packages/designer/src/store.ts:250:repointNodeData`
- DIFFERENT `packages/renderer/src/index.tsx:210:resolveProps`

Predicted table (sonnet):

- empty children (or empty node collections): `builders.ts:104:step` Step gap 24 with only h2 heading; renderWhen step==title; `character-layout.ts:73:step` Step gap 18 with only styled heading; `character-layout.ts:83:folioStep` Step gap 18 with styled heading and empty 2-column Grid; `character-layout.ts:26:grid` empty Grid: columns 2, min 160, gap 12, fillWidth; `character-play.ts:15:inline` n/a: field with no children still gets inlineLabel true, inputWidth 56; `dnd.ts:293:spanOf` parent.rect; `builders.ts:81:repeat` Repeater (maxItems 30, gap 20) with empty row section; `builders.ts:65:grid` empty Grid: columns 2, min 200, gap 20; `store.ts:250:repointNodeData` node with empty props and no renderWhen or validations: original node; `index.tsx:210:resolveProps` empty props: {}; `character-layout.ts:52:repeat` section holding Repeater (gap 12) with empty row Stack; `validation.ts:353:itemLimits` no rules: {min:0,max:Infinity}; `tree.ts:288:copy` copy with new key and empty children
- empty key or title/label: `builders.ts:104:step` accepted; matches step ''; `character-layout.ts:73:step` accepted; `character-layout.ts:83:folioStep` accepted; Grid key 'Columns'; `character-layout.ts:26:grid` key passed unchecked; `character-play.ts:15:inline` n/a; `dnd.ts:293:spanOf` n/a; `builders.ts:81:repeat` dataKey ''; accepted; `builders.ts:65:grid` key passed unchecked; `store.ts:250:repointNodeData` empty from/to compared and substituted unchecked at this level; `index.tsx:210:resolveProps` n/a; `character-layout.ts:52:repeat` section title RECORD_TITLES[key] or label; `validation.ts:353:itemLimits` n/a; `tree.ts:288:copy` key derived by copyKey
- null primary object or children: `builders.ts:104:step` null children: TypeError on spread; `character-layout.ts:73:step` TypeError via baseStep; `character-layout.ts:83:folioStep` null children passed to node; depends on node; `character-layout.ts:26:grid` passed to node; depends on node; `character-play.ts:15:inline` TypeError; `dnd.ts:293:spanOf` null children: TypeError; `builders.ts:81:repeat` passed to section; depends on section; `builders.ts:65:grid` passed to node; depends on node; `store.ts:250:repointNodeData` TypeError; `index.tsx:210:resolveProps` TypeError; `character-layout.ts:52:repeat` passed to baseRepeat and node; depends on them; `validation.ts:353:itemLimits` TypeError; `tree.ts:288:copy` TypeError
- out-of-range or invalid values: `builders.ts:104:step` titles unchecked; `character-layout.ts:73:step` titles unchecked; `character-layout.ts:83:folioStep` titles unchecked; `character-layout.ts:26:grid` negative columns/width stored; `character-play.ts:15:inline` negative width stored; `dnd.ts:293:spanOf` first child on parent's row: parent.rect; `builders.ts:81:repeat` unchecked; `builders.ts:65:grid` negative columns/width stored; `store.ts:250:repointNodeData` non-array validations skipped; `index.tsx:210:resolveProps` non-object or array props: {}; `character-layout.ts:52:repeat` unknown key: label used as title; `validation.ts:353:itemLimits` non-finite bounds ignored; min may exceed max; `tree.ts:288:copy` non-array validations/children kept
- units / defaults: `builders.ts:104:step` gap 24, h2; `character-layout.ts:73:step` gap 18, 22px heading; `character-layout.ts:83:folioStep` step gap 18, grid gap 28, min 480; `character-layout.ts:26:grid` gap 12, min 160; `character-play.ts:15:inline` width 56; `dnd.ts:293:spanOf` rect units; `builders.ts:81:repeat` max 30, gap 20; `builders.ts:65:grid` gap 20, min 200; `store.ts:250:repointNodeData` rule scope defaults to 'form'; `index.tsx:210:resolveProps` i18n via translations; `character-layout.ts:52:repeat` gap 12, max 30; `validation.ts:353:itemLimits` min ceil; max floor, at least 0; `tree.ts:288:copy` none

### G0041.R.R (residual, counted): component node -> record

Anchor `apps/playground/src/examples/builders.ts:65:grid`. 0 SAME, 1 VARIANT, 8 DIFFERENT.

- VARIANT `apps/playground/src/examples/character-layout.ts:26:grid`
- DIFFERENT `apps/playground/src/examples/builders.ts:81:repeat`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:52:repeat`
- DIFFERENT `apps/playground/src/examples/character-play.ts:15:inline`
- DIFFERENT `packages/core/src/tree.ts:288:copy`
- DIFFERENT `packages/core/src/validation.ts:353:itemLimits`
- DIFFERENT `packages/designer/src/dnd.ts:293:spanOf`
- DIFFERENT `packages/designer/src/store.ts:250:repointNodeData`
- DIFFERENT `packages/renderer/src/index.tsx:210:resolveProps`

Predicted table (sonnet):

- empty primary input (empty children, rules or props): `builders.ts:65:grid` Grid node with no children; `character-layout.ts:26:grid` Grid node with no children; `validation.ts:353:itemLimits` {min:0,max:Infinity}; `character-layout.ts:52:repeat` section wrapping the repeater, whose row Stack is empty; `character-play.ts:15:inline` field with empty props gains inlineLabel true and inputWidth 56; `dnd.ts:293:spanOf` parent.rect; `store.ts:250:repointNodeData` original node if same() finds nothing changed; `tree.ts:288:copy` copy with new key and empty props; `builders.ts:81:repeat` Repeater whose row section has no children; `index.tsx:210:resolveProps` {}
- null primary input: `builders.ts:65:grid` null children passed to node(); result depends on node(); `character-layout.ts:26:grid` null children passed to node(); result depends on node(); `validation.ts:353:itemLimits` null node: TypeError (via validationsOf); `character-layout.ts:52:repeat` null children passed to baseRepeat and node(); result depends on them; `character-play.ts:15:inline` TypeError; `dnd.ts:293:spanOf` null children: TypeError; `store.ts:250:repointNodeData` TypeError; `tree.ts:288:copy` TypeError; `builders.ts:81:repeat` null children passed to section(); result depends on it; `index.tsx:210:resolveProps` TypeError
- invalid or unusual input: `builders.ts:65:grid` negative columns or width stored unchanged; `character-layout.ts:26:grid` negative columns or width stored unchanged; `validation.ts:353:itemLimits` non-finite bounds ignored; negative max becomes 0; min may exceed max; `character-layout.ts:52:repeat` key not in RECORD_TITLES: section title is label; `character-play.ts:15:inline` negative width stored; input mutated; `dnd.ts:293:spanOf` first child in parent's row: parent.rect; `store.ts:250:repointNodeData` non-array validations leave schema untouched; `tree.ts:288:copy` non-array children, validations or actions kept as is; `builders.ts:81:repeat` empty key gives dataKey ''; `index.tsx:210:resolveProps` array or non-object props give {}
- optional arguments omitted: `builders.ts:65:grid` columns 2, minColumnWidth 200; `character-layout.ts:26:grid` columns 2, minColumnWidth 160; `validation.ts:353:itemLimits` no data: guarded rules ignored; `character-layout.ts:52:repeat` no optional arguments; `character-play.ts:15:inline` width 56; `dnd.ts:293:spanOf` no optional arguments; `store.ts:250:repointNodeData` no optional arguments; `tree.ts:288:copy` no optional arguments; `builders.ts:81:repeat` no optional arguments; `index.tsx:210:resolveProps` no optional arguments
- units and fixed values: `builders.ts:65:grid` gap 20, no fillWidth; `character-layout.ts:26:grid` gap 12, fillWidth true; `validation.ts:353:itemLimits` item counts; min ceil, max floor; `character-layout.ts:52:repeat` gap 12; other limits come from baseRepeat; `character-play.ts:15:inline` width 56 default; `dnd.ts:293:spanOf` same units as input rects; `store.ts:250:repointNodeData` rule scope defaults to 'form'; `tree.ts:288:copy` none; `builders.ts:81:repeat` maxItems 30, gap 20; `index.tsx:210:resolveProps` none

### G0041.R.R.R (residual, counted): component node -> record

Anchor `apps/playground/src/examples/builders.ts:81:repeat`. 0 SAME, 1 VARIANT, 6 DIFFERENT.

- VARIANT `apps/playground/src/examples/character-layout.ts:52:repeat`
- DIFFERENT `apps/playground/src/examples/character-play.ts:15:inline`
- DIFFERENT `packages/core/src/tree.ts:288:copy`
- DIFFERENT `packages/core/src/validation.ts:353:itemLimits`
- DIFFERENT `packages/designer/src/dnd.ts:293:spanOf`
- DIFFERENT `packages/designer/src/store.ts:250:repointNodeData`
- DIFFERENT `packages/renderer/src/index.tsx:210:resolveProps`

Predicted table (sonnet):

- typical input: `builders.ts:81:repeat` Repeater key+'List', dataKey=key, maxItems 30, gap 20, child section key+'Row' holding children; `character-layout.ts:52:repeat` section key+'Section' holding the Repeater with gap 12, whose child is Stack key+'Row' (gap 12) holding children; `tree.ts:288:copy` cloned node with new key, children copied recursively; `character-play.ts:15:inline` same field mutated: inlineLabel true, inputWidth width; `index.tsx:210:resolveProps` record of resolved prop values; `dnd.ts:293:spanOf` children's bounding box if first child's row differs from parent's; `validation.ts:353:itemLimits` {min,max} from item rules; `store.ts:250:repointNodeData` node with matching data references repointed, or original if unchanged
- empty (no children, props or rules): `builders.ts:81:repeat` Repeater with row section over []; `character-layout.ts:52:repeat` section > Repeater > empty Stack; `tree.ts:288:copy` clone with new key and props {}; `character-play.ts:15:inline` props {} gains inlineLabel true, inputWidth 56; `index.tsx:210:resolveProps` {}; `dnd.ts:293:spanOf` parent.rect; `validation.ts:353:itemLimits` {min:0,max:Infinity}; `store.ts:250:repointNodeData` original node
- null primary argument: `builders.ts:81:repeat` null key: builds 'nullList' with dataKey null, unless a helper rejects it; `character-layout.ts:52:repeat` null key: builds 'nullSection'/'nullRow', title is label, unless a helper rejects it; `tree.ts:288:copy` TypeError; `character-play.ts:15:inline` TypeError; `index.tsx:210:resolveProps` TypeError; `dnd.ts:293:spanOf` null parent: TypeError; `validation.ts:353:itemLimits` TypeError (per manifest; via validationsOf); `store.ts:250:repointNodeData` TypeError
- invalid (node props missing, or unknown key): `builders.ts:81:repeat` unknown key accepted unchecked; `character-layout.ts:52:repeat` key not in RECORD_TITLES: section titled with label; `tree.ts:288:copy` missing props become {}; `character-play.ts:15:inline` TypeError; `index.tsx:210:resolveProps` {}; `dnd.ts:293:spanOf` props not read; `validation.ts:353:itemLimits` props not read; `store.ts:250:repointNodeData` TypeError
- numeric boundaries and units: `builders.ts:81:repeat` maxItems 30, gap 20; `character-layout.ts:52:repeat` gap 12; maximum from baseRepeat (30 per manifest); `tree.ts:288:copy` no numeric handling; `character-play.ts:15:inline` width 0 or negative stored as is; `index.tsx:210:resolveProps` values delegated to resolveProp; `dnd.ts:293:spanOf` same units as rects; first child on parent's row gives parent.rect; `validation.ts:353:itemLimits` min ceiled, max floored and clamped to >=0; non-finite ignored; `store.ts:250:repointNodeData` no numeric handling; rule scope defaults to 'form'

### G0041.R.R.R.R (residual): component node -> record

Unjudged: `apps/playground/src/examples/character-play.ts:15:inline`, `packages/core/src/tree.ts:288:copy`, `packages/core/src/validation.ts:353:itemLimits`, `packages/designer/src/dnd.ts:293:spanOf`, `packages/designer/src/store.ts:250:repointNodeData`, `packages/renderer/src/index.tsx:210:resolveProps`

### G0042 (group): component node -> text

Anchor `packages/core/src/schema.ts:187:titleOf`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:419:dataKeyOf`
- DIFFERENT `packages/core/src/validation.ts:370:validateField`
- DIFFERENT `packages/renderer/src/index.tsx:164:signatureOf`

Predicted table (sonnet):

- null node: `schema.ts:187:titleOf` TypeError; `validation.ts:370:validateField` TypeError; `index.tsx:164:signatureOf` 'null'; `tree.ts:419:dataKeyOf` TypeError
- undefined node: `schema.ts:187:titleOf` TypeError; `validation.ts:370:validateField` TypeError; `index.tsx:164:signatureOf` ''; `tree.ts:419:dataKeyOf` TypeError
- empty node {}: `schema.ts:187:titleOf` undefined; `validation.ts:370:validateField` undefined; `index.tsx:164:signatureOf` '{}'; `tree.ts:419:dataKeyOf` undefined
- node {key:'k', dataKey:''}: `schema.ts:187:titleOf` undefined; `validation.ts:370:validateField` undefined; `index.tsx:164:signatureOf` '{"key":"k","dataKey":""}'; `tree.ts:419:dataKeyOf` ''
- node {key:'k'} with static label 'Name': `schema.ts:187:titleOf` 'Name'; `validation.ts:370:validateField` undefined (no schema); `index.tsx:164:signatureOf` JSON of the node; `tree.ts:419:dataKeyOf` 'k'
- cyclic node {key:'k'}: `schema.ts:187:titleOf` undefined (no props); `validation.ts:370:validateField` undefined (no schema); `index.tsx:164:signatureOf` ''; `tree.ts:419:dataKeyOf` 'k'
- schema field with wrong answer type: `schema.ts:187:titleOf` static label or undefined; `validation.ts:370:validateField` INVALID_TYPE; `index.tsx:164:signatureOf` JSON of the node; `tree.ts:419:dataKeyOf` dataKey ?? key

### G0042.R (residual): component node -> text

Anchor `packages/renderer/src/index.tsx:164:signatureOf`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:419:dataKeyOf`
- DIFFERENT `packages/core/src/validation.ts:370:validateField`

Predicted table (sonnet):

- undefined node: `index.tsx:164:signatureOf` ''; `tree.ts:419:dataKeyOf` TypeError; `validation.ts:370:validateField` TypeError
- null node: `index.tsx:164:signatureOf` 'null'; `tree.ts:419:dataKeyOf` TypeError; `validation.ts:370:validateField` TypeError
- node without schema or dataKey: `index.tsx:164:signatureOf` JSON text of the node; `tree.ts:419:dataKeyOf` node.key; `validation.ts:370:validateField` undefined
- empty dataKey: `index.tsx:164:signatureOf` JSON text including "dataKey":""; `tree.ts:419:dataKeyOf` ''; `validation.ts:370:validateField` result of checking the value under key ''
- cyclic node: `index.tsx:164:signatureOf` ''; `tree.ts:419:dataKeyOf` dataKey or key; `validation.ts:370:validateField` depends only on schema and answer
- answer of wrong type: `index.tsx:164:signatureOf` answers not read; `tree.ts:419:dataKeyOf` answers not read; `validation.ts:370:validateField` INVALID_TYPE

### G0042.R.R (residual): component node -> text

Anchor `packages/core/src/tree.ts:419:dataKeyOf`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:370:validateField`

Predicted table (sonnet):

- null node: `tree.ts:419:dataKeyOf` TypeError; `validation.ts:370:validateField` TypeError
- node without schema or dataKey: `tree.ts:419:dataKeyOf` node.key; `validation.ts:370:validateField` undefined
- empty-string dataKey: `tree.ts:419:dataKeyOf` ''; `validation.ts:370:validateField` no schema: undefined; else validates the value at ''
- type mismatch: `tree.ts:419:dataKeyOf` dataKey or key; `validation.ts:370:validateField` INVALID_TYPE

### G0043 (group): component node key -> collection

Anchor `packages/designer/src/dnd.ts:52:closure`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:51:nodeElements`

Predicted table (sonnet):

- undefined key: `dnd.ts:52:closure` empty set; `geometry.ts:51:nodeElements` elements with data-fs-key="undefined", usually []
- empty key: `dnd.ts:52:closure` empty set; `geometry.ts:51:nodeElements` elements with empty data-fs-key, usually []
- unknown key: `dnd.ts:52:closure` set of the key plus any nodes descending from it; `geometry.ts:51:nodeElements` []
- key with descendants: `dnd.ts:52:closure` set of the key and all descendant keys; `geometry.ts:51:nodeElements` elements carrying that key only
- null first argument with a non-empty key: `dnd.ts:52:closure` throws TypeError; `geometry.ts:51:nodeElements` throws TypeError
- time zone or units: `dnd.ts:52:closure` none; `geometry.ts:51:nodeElements` none

### G0044 (group, counted): component node key -> none

Anchor `packages/designer/src/panels/Tree.tsx:116:focusRow`. 0 SAME, 1 VARIANT, 4 DIFFERENT.

- VARIANT `packages/designer/src/panels/Tree.tsx:127:focusRowSoon`
- DIFFERENT `packages/designer/src/Designer.tsx:119:selectFromCanvas`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:193:commit`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:79:remeasure`
- DIFFERENT `packages/designer/src/store.ts:551:removeComponent`

Predicted table (sonnet):

- empty key: `Tree.tsx:116:focusRow` onSelect(''); focuses a matching row if any; `Tree.tsx:127:focusRowSoon` next frame: same as focusRow(''); `SelectionLayer.tsx:79:remeasure` measures with key ''; hidden flag false; `Designer.tsx:119:selectFromCanvas` select(''); announces 'Selection cleared.'; `store.ts:551:removeComponent` unchanged unless a node matches; `Properties.tsx:193:commit` empty draft: returns if equal to value, otherwise onRename('')
- undefined key: `Tree.tsx:116:focusRow` onSelect(undefined); queries row "undefined"; `Tree.tsx:127:focusRowSoon` next frame: same as focusRow(undefined); `SelectionLayer.tsx:79:remeasure` selected frame from measure(undefined); hidden flag false; `Designer.tsx:119:selectFromCanvas` select(undefined); announces 'Selection cleared.'; `store.ts:551:removeComponent` document unchanged; `Properties.tsx:193:commit` undefined draft: throws TypeError
- unknown or new key: `Tree.tsx:116:focusRow` onSelect(key); nothing focused; `Tree.tsx:127:focusRowSoon` next frame: onSelect(key); nothing focused; `SelectionLayer.tsx:79:remeasure` undefined rectangle; hidden flag false; `Designer.tsx:119:selectFromCanvas` select(key); announces '<key> selected.'; `store.ts:551:removeComponent` document unchanged; selection cleared if equal to key; `Properties.tsx:193:commit` onRename(key); commits, or shows reason and restores
- known key: `Tree.tsx:116:focusRow` selects and focuses its row; `Tree.tsx:127:focusRowSoon` selects and focuses on the next frame; `SelectionLayer.tsx:79:remeasure` updates frames and hidden flag; `Designer.tsx:119:selectFromCanvas` selects and announces; `store.ts:551:removeComponent` node removed; selection cleared if it was selected; `Properties.tsx:193:commit` returns if equal to the current key
- no DOM container: `Tree.tsx:116:focusRow` onSelect only; `Tree.tsx:127:focusRowSoon` onSelect only, next frame; `SelectionLayer.tsx:79:remeasure` returns early; `Designer.tsx:119:selectFromCanvas` unaffected; `store.ts:551:removeComponent` unaffected; `Properties.tsx:193:commit` unaffected
- two calls within one frame: `Tree.tsx:116:focusRow` both run; `Tree.tsx:127:focusRowSoon` only the last runs; `SelectionLayer.tsx:79:remeasure` both run; `Designer.tsx:119:selectFromCanvas` both run; `store.ts:551:removeComponent` both run; `Properties.tsx:193:commit` both run
- time zone or units: `Tree.tsx:116:focusRow` immediate; `Tree.tsx:127:focusRowSoon` next animation frame; `SelectionLayer.tsx:79:remeasure` surface-relative layout units; `Designer.tsx:119:selectFromCanvas` none; `store.ts:551:removeComponent` none; `Properties.tsx:193:commit` whitespace trimmed

### G0044.R (residual): component node key -> none

Anchor `packages/designer/src/store.ts:551:removeComponent`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:119:selectFromCanvas`
- DIFFERENT `packages/designer/src/panels/Properties.tsx:193:commit`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:79:remeasure`

Predicted table (sonnet):

- empty-string key: `store.ts:551:removeComponent` document unchanged unless a node matches ''; selection cleared if it is ''; `SelectionLayer.tsx:79:remeasure` selected rect undefined, hidden false; `Properties.tsx:193:commit` if current key differs, onRename(''); refusal shows reason and restores; `Designer.tsx:119:selectFromCanvas` select(''); announces 'Selection cleared.'
- undefined key: `store.ts:551:removeComponent` document unchanged, assuming removeNode matches nothing; `SelectionLayer.tsx:79:remeasure` selected rect undefined, hidden false; `Properties.tsx:193:commit` undefined draft: TypeError; `Designer.tsx:119:selectFromCanvas` select(undefined); announces 'Selection cleared.'
- unknown key: `store.ts:551:removeComponent` document unchanged; selection cleared only if equal; `SelectionLayer.tsx:79:remeasure` selected rect undefined, hidden false; `Properties.tsx:193:commit` as a new draft: onRename decides; `Designer.tsx:119:selectFromCanvas` select(key); announces '<key> selected.'
- existing current key: `store.ts:551:removeComponent` node removed if removable; selection cleared if equal; `SelectionLayer.tsx:79:remeasure` selected rect measured; hidden flag from ancestors; `Properties.tsx:193:commit` returns without renaming; `Designer.tsx:119:selectFromCanvas` select(key); announces '<key> selected.'
- whitespace-padded key: `store.ts:551:removeComponent` used untrimmed; `SelectionLayer.tsx:79:remeasure` used untrimmed; `Properties.tsx:193:commit` trimmed before compare and rename; `Designer.tsx:119:selectFromCanvas` used untrimmed
- no surface element: `store.ts:551:removeComponent` not read; `SelectionLayer.tsx:79:remeasure` returns early; `Properties.tsx:193:commit` not read; `Designer.tsx:119:selectFromCanvas` not read

### G0044.R.R (residual): component node key -> none

Anchor `packages/designer/src/panels/Properties.tsx:193:commit`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:119:selectFromCanvas`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:79:remeasure`

Predicted table (sonnet):

- empty key or draft: `Properties.tsx:193:commit` draft '': returns if value is ''; otherwise calls onRename(''), then commits it or shows the reason and restores value; `Designer.tsx:119:selectFromCanvas` api.select(''); announces 'Selection cleared.'; `SelectionLayer.tsx:79:remeasure` with a surface: measures with the empty key; hidden flag false
- undefined key / no surface: `Properties.tsx:193:commit` takes no argument; an undefined draft state would throw TypeError; `Designer.tsx:119:selectFromCanvas` api.select(undefined); announces 'Selection cleared.'; `SelectionLayer.tsx:79:remeasure` no surface: returns with no state updates
- unknown or refused key: `Properties.tsx:193:commit` if onRename refuses: sets the error to its reason and restores the draft to value; `Designer.tsx:119:selectFromCanvas` selects it unchecked; announces '<key> selected.'; `SelectionLayer.tsx:79:remeasure` stores whatever measure returns for it; hidden false if no element is found
- surrounding whitespace: `Properties.tsx:193:commit` sets the trimmed draft; renames only if it differs from value; `Designer.tsx:119:selectFromCanvas` selects and announces the key untrimmed; `SelectionLayer.tsx:79:remeasure` uses the key untrimmed
- unchanged key: `Properties.tsx:193:commit` returns without renaming; `Designer.tsx:119:selectFromCanvas` selects and announces again; `SelectionLayer.tsx:79:remeasure` measures again; keepIfSame decides whether the previous rectangle is kept

### G0044.R.R.R (residual): component node key -> none

Anchor `packages/designer/src/panels/SelectionLayer.tsx:79:remeasure`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:119:selectFromCanvas`

Predicted table (sonnet):

- undefined key: `SelectionLayer.tsx:79:remeasure` with a surface: selected rectangle undefined, hidden false; `Designer.tsx:119:selectFromCanvas` select(undefined); announces 'Selection cleared.'
- empty string key: `SelectionLayer.tsx:79:remeasure` with a surface: hidden false; rectangle undefined (assuming measure finds nothing); `Designer.tsx:119:selectFromCanvas` select(''); announces 'Selection cleared.'
- unknown key: `SelectionLayer.tsx:79:remeasure` selected rectangle undefined, hidden false; `Designer.tsx:119:selectFromCanvas` select(key); announces '<key> selected.'
- valid key: `SelectionLayer.tsx:79:remeasure` sets selected rectangle and hidden flag; keeps previous object if unchanged; `Designer.tsx:119:selectFromCanvas` select(key); announces '<key> selected.'
- no surface element: `SelectionLayer.tsx:79:remeasure` returns early, no state changes; `Designer.tsx:119:selectFromCanvas` selects and announces regardless
- hovered key and row equal the selection: `SelectionLayer.tsx:79:remeasure` no hover frame (assuming measure of undefined gives undefined); `Designer.tsx:119:selectFromCanvas` not applicable

### G0046 (group): component node key -> record

Anchor `packages/designer/src/store.ts:472:renameKey`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:282:duplicateNode`
- DIFFERENT `packages/designer/src/panels/SelectionLayer.tsx:19:measure`

Predicted table (sonnet):

- empty key ('' as the key acted on; new key 'n' for renameKey): `store.ts:472:renameKey` {ok:false, reason:'There is no component keyed any more.'} if 'n' is valid and unused; `tree.ts:282:duplicateNode` undefined (no node keyed ''); `SelectionLayer.tsx:19:measure` undefined
- blank new key (renameKey only; others given ' '): `store.ts:472:renameKey` trimmed to ''; {ok:false, reason from keyProblem} if old key is not ''; `tree.ts:282:duplicateNode` undefined if no node has that key; `SelectionLayer.tsx:19:measure` Rect if an element matches, else undefined
- unknown key: `store.ts:472:renameKey` {ok:false, reason:'There is no component keyed <key> any more.'} if the new key is valid and unused; `tree.ts:282:duplicateNode` undefined; `SelectionLayer.tsx:19:measure` undefined
- existing key (new key equal to it for renameKey): `store.ts:472:renameKey` {ok:true}, no change; `tree.ts:282:duplicateNode` copy of the subtree with fresh keys; `SelectionLayer.tsx:19:measure` Rect of its element, or undefined if not rendered
- new key already used: `store.ts:472:renameKey` {ok:false, reason:'<new> is already used by another component.'}; `tree.ts:282:duplicateNode` takes no new key; mints untaken keys; `SelectionLayer.tsx:19:measure` takes no new key
- units / zone: `store.ts:472:renameKey` new key whitespace-trimmed; `tree.ts:282:duplicateNode` numbered keys capped at MAX_KEY_LENGTH; `SelectionLayer.tsx:19:measure` geometry from measureIn relative to surface

### G0046.R (residual): component node key -> record

Anchor `packages/designer/src/panels/SelectionLayer.tsx:19:measure`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:282:duplicateNode`

Predicted table (sonnet):

- empty-string key: `SelectionLayer.tsx:19:measure` undefined; `tree.ts:282:duplicateNode` undefined if no node has key ''; otherwise a re-keyed copy of that node
- undefined key: `SelectionLayer.tsx:19:measure` undefined; `tree.ts:282:duplicateNode` undefined, assuming findNode matches nothing
- unknown key: `SelectionLayer.tsx:19:measure` undefined; `tree.ts:282:duplicateNode` undefined
- matching key: `SelectionLayer.tsx:19:measure` Rect from measureIn relative to the surface; `tree.ts:282:duplicateNode` ComponentNode copy of the subtree with new keys
- matching display:none element or hidden node: `SelectionLayer.tsx:19:measure` zero-sized measurement from measureIn; `tree.ts:282:duplicateNode` normal copy; DOM visibility is not read

### G0047 (group): component node key -> text

Anchor `packages/designer/src/keyboard.ts:18:focusTarget`. 0 SAME, 0 VARIANT, 8 DIFFERENT.

- DIFFERENT `packages/core/src/css.ts:86:escapeKey`
- DIFFERENT `packages/core/src/css.ts:99:selectorFor`
- DIFFERENT `packages/core/src/tree.ts:129:freeKey`
- DIFFERENT `packages/core/src/tree.ts:138:numberedKey`
- DIFFERENT `packages/core/src/tree.ts:156:baseOf`
- DIFFERENT `packages/core/src/tree.ts:160:copyKey`
- DIFFERENT `packages/designer/src/store.ts:178:containerFor`
- DIFFERENT `packages/designer/src/store.ts:562:duplicateComponent`

No table line for this job.

### G0047.R (residual): component node key -> text

Anchor `packages/core/src/css.ts:86:escapeKey`. 0 SAME, 0 VARIANT, 7 DIFFERENT.

- DIFFERENT `packages/core/src/css.ts:99:selectorFor`
- DIFFERENT `packages/core/src/tree.ts:129:freeKey`
- DIFFERENT `packages/core/src/tree.ts:138:numberedKey`
- DIFFERENT `packages/core/src/tree.ts:156:baseOf`
- DIFFERENT `packages/core/src/tree.ts:160:copyKey`
- DIFFERENT `packages/designer/src/store.ts:178:containerFor`
- DIFFERENT `packages/designer/src/store.ts:562:duplicateComponent`

No table line for this job.

### G0047.R.R (residual): component node key -> text

Anchor `packages/core/src/css.ts:99:selectorFor`. 0 SAME, 0 VARIANT, 6 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:129:freeKey`
- DIFFERENT `packages/core/src/tree.ts:138:numberedKey`
- DIFFERENT `packages/core/src/tree.ts:156:baseOf`
- DIFFERENT `packages/core/src/tree.ts:160:copyKey`
- DIFFERENT `packages/designer/src/store.ts:178:containerFor`
- DIFFERENT `packages/designer/src/store.ts:562:duplicateComponent`

No table line for this job.

### G0047.R.R.R (residual, counted): component node key -> text

Anchor `packages/core/src/tree.ts:129:freeKey`. 0 SAME, 2 VARIANT, 3 DIFFERENT.

- VARIANT `packages/core/src/tree.ts:138:numberedKey`
- VARIANT `packages/core/src/tree.ts:160:copyKey`
- DIFFERENT `packages/core/src/tree.ts:156:baseOf`
- DIFFERENT `packages/designer/src/store.ts:178:containerFor`
- DIFFERENT `packages/designer/src/store.ts:562:duplicateComponent`

No table line for this job.

### G0047.R.R.R.R (residual): component node key -> text

Anchor `packages/core/src/tree.ts:156:baseOf`. 0 SAME, 0 VARIANT, 0 DIFFERENT, 2 unjudged.

- unjudged `packages/designer/src/store.ts:178:containerFor`
- unjudged `packages/designer/src/store.ts:562:duplicateComponent`

No table line for this job.

### G0048 (group): component tree / form document -> collection

Anchor `packages/core/src/tree.ts:92:flatten`. 0 SAME, 0 VARIANT, 17 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:116:missingContext`
- DIFFERENT `packages/core/src/context.ts:136:contextValues`
- DIFFERENT `packages/core/src/context.ts:45:contextKeys`
- DIFFERENT `packages/core/src/context.ts:80:evaluatorKeys`
- DIFFERENT `packages/core/src/rows.ts:104:formKeysOf`
- DIFFERENT `packages/core/src/rows.ts:150:rowScopeProblems`
- DIFFERENT `packages/core/src/schema.ts:46:conditionalKeys`
- DIFFERENT `packages/core/src/schema.ts:62:unexportableRules`
- DIFFERENT `packages/core/src/tree.ts:1051:validateDocument`
- DIFFERENT `packages/core/src/tree.ts:109:collectKeys`
- DIFFERENT `packages/core/src/tree.ts:574:inspectDocument`
- DIFFERENT `packages/core/src/tree.ts:70:pathTo`
- DIFFERENT `packages/core/src/validation.ts:460:autoValidateKeys`
- DIFFERENT `packages/designer/src/geometry.ts:87:measureTree`
- DIFFERENT `packages/designer/src/language.ts:22:languagesOf`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`
- DIFFERENT `packages/designer/src/store.ts:242:rowOwners`

Predicted table (sonnet):

- null as root or document: `tree.ts:92:flatten` []; `store.ts:242:rowOwners` empty Map (assumes walk skips null); `tree.ts:1051:validateDocument` [malformed: 'A form document must be an object.']; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [malformed: 'A form document must be an object.']; `geometry.ts:87:measureTree` throws TypeError; `schema.ts:62:unexportableRules` throws TypeError; `tree.ts:70:pathTo` []; `rows.ts:104:formKeysOf` empty Set (assumes gatherKeys skips null); `context.ts:136:contextValues` []; `context.ts:80:evaluatorKeys` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` [] (assumes walk skips null); `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` throws TypeError; `rows.ts:150:rowScopeProblems` []
- invalid: number 5 as root or document: `tree.ts:92:flatten` []; `store.ts:242:rowOwners` empty Map (assumes walk skips non-objects); `tree.ts:1051:validateDocument` [malformed: 'A form document must be an object.']; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [malformed: 'A form document must be an object.']; `geometry.ts:87:measureTree` [] (assumes nodeElements finds nothing for an undefined key); `schema.ts:62:unexportableRules` [] (assumes walk skips undefined); `tree.ts:70:pathTo` []; `rows.ts:104:formKeysOf` empty Set (assumes gatherKeys skips non-objects); `context.ts:136:contextValues` []; `context.ts:80:evaluatorKeys` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` [] (assumes walk skips non-objects); `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` []; `rows.ts:150:rowScopeProblems` []
- one plain childless node 'a' (document functions: valid document with this root; measureTree: drawn once; pathTo: key 'a'; contextValues: path 'p'): `tree.ts:92:flatten` [{node:a,parentKey:undefined,index:0,depth:0}]; `store.ts:242:rowOwners` Map{a=>undefined}; `tree.ts:1051:validateDocument` []; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` []; `geometry.ts:87:measureTree` one Candidate for a (index 0, depth 0, with rect); `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['a']; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `context.ts:80:evaluatorKeys` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` ['a']; `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` the document's valid languages; `rows.ts:150:rowScopeProblems` []
- duplicate keys: plain non-row root 'a' with two children both 'd' (measureTree: two 'd' elements; pathTo: key 'd'): `tree.ts:92:flatten` 3 entries: a, d(index 0), d(index 1); `store.ts:242:rowOwners` Map{a=>undefined,d=>undefined}; `tree.ts:1051:validateDocument` [duplicate-key d]; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [duplicate-key d]; `geometry.ts:87:measureTree` 5 Candidates: a, d twice at index 0, d twice at index 1; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['a','d']; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `context.ts:80:evaluatorKeys` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` ['a','d','d']; `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` the document's valid languages; `rows.ts:150:rowScopeProblems` []
- depth boundary: plain chain k0..k501, depths 0..501, MAX_TREE_DEPTH=500 (pathTo: key 'k501'; measureTree: all drawn once): `tree.ts:92:flatten` 501 entries, k0..k500; `store.ts:242:rowOwners` 501 entries mapped to undefined (assumes walk has the same bound); `tree.ts:1051:validateDocument` [malformed: nested deeper than this library will walk]; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [malformed: nested deeper than this library will walk]; `geometry.ts:87:measureTree` 502 Candidates (no depth bound); `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` []; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `context.ts:80:evaluatorKeys` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` 501 keys, k0..k500 (assumes walk has the same bound); `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` the document's valid languages; `rows.ts:150:rowScopeProblems` []

### G0048.R (residual): component tree / form document -> collection

Anchor `packages/core/src/context.ts:80:evaluatorKeys`. 0 SAME, 0 VARIANT, 16 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:116:missingContext`
- DIFFERENT `packages/core/src/context.ts:136:contextValues`
- DIFFERENT `packages/core/src/context.ts:45:contextKeys`
- DIFFERENT `packages/core/src/rows.ts:104:formKeysOf`
- DIFFERENT `packages/core/src/rows.ts:150:rowScopeProblems`
- DIFFERENT `packages/core/src/schema.ts:46:conditionalKeys`
- DIFFERENT `packages/core/src/schema.ts:62:unexportableRules`
- DIFFERENT `packages/core/src/tree.ts:1051:validateDocument`
- DIFFERENT `packages/core/src/tree.ts:109:collectKeys`
- DIFFERENT `packages/core/src/tree.ts:574:inspectDocument`
- DIFFERENT `packages/core/src/tree.ts:70:pathTo`
- DIFFERENT `packages/core/src/validation.ts:460:autoValidateKeys`
- DIFFERENT `packages/designer/src/geometry.ts:87:measureTree`
- DIFFERENT `packages/designer/src/language.ts:22:languagesOf`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`
- DIFFERENT `packages/designer/src/store.ts:242:rowOwners`

Predicted table (sonnet):

- null root or document (other arguments valid): `context.ts:80:evaluatorKeys` []; `store.ts:242:rowOwners` depends on walk (not shown); `tree.ts:1051:validateDocument` [malformed: must be an object]; `schema.ts:46:conditionalKeys` depends on flatten (not shown); `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [malformed: must be an object]; `geometry.ts:87:measureTree` throws TypeError; `schema.ts:62:unexportableRules` throws TypeError; `tree.ts:70:pathTo` []; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` depends on flatten (not shown); `tree.ts:109:collectKeys` depends on walk (not shown); `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` depends on flatten (not shown); `language.ts:22:languagesOf` throws TypeError; `rows.ts:150:rowScopeProblems` [] if gatherKeys accepts null (not shown)
- invalid: the root or document argument is the number 5: `context.ts:80:evaluatorKeys` []; `store.ts:242:rowOwners` depends on walk (not shown); `tree.ts:1051:validateDocument` [malformed: must be an object]; `schema.ts:46:conditionalKeys` depends on flatten (not shown); `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [malformed: must be an object]; `geometry.ts:87:measureTree` [] if nodeElements finds nothing for an undefined key (not shown); `schema.ts:62:unexportableRules` depends on flatten and walk given an undefined root (not shown); `tree.ts:70:pathTo` []; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` depends on flatten (not shown); `tree.ts:109:collectKeys` depends on walk (not shown); `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` depends on flatten (not shown); `language.ts:22:languagesOf` []; `rows.ts:150:rowScopeProblems` [] if gatherKeys accepts a number (not shown)
- empty: childless plain root 'a' (no schema, conditions or rules; empty props; otherwise valid document; context path 'p'; pathTo key 'a'; drawn once): `context.ts:80:evaluatorKeys` []; `store.ts:242:rowOwners` Map{a: undefined}; `tree.ts:1051:validateDocument` []; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` []; `geometry.ts:87:measureTree` one Candidate for 'a', index 0, depth 0; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['a']; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` ['a']; `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` the document's valid languages; `rows.ts:150:rowScopeProblems` []
- root 'a' with a computed renderWhen: `context.ts:80:evaluatorKeys` ['a']; `store.ts:242:rowOwners` Map{a: undefined}; `tree.ts:1051:validateDocument` []; `schema.ts:46:conditionalKeys` Set{a}; `context.ts:116:missingContext` [] (assumes fromPropValue finds no context path); `tree.ts:574:inspectDocument` []; `geometry.ts:87:measureTree` one Candidate for 'a' if drawn; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['a']; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` ['a']; `context.ts:45:contextKeys` empty Set (assumes fromPropValue finds no context path); `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` the document's valid languages; `rows.ts:150:rowScopeProblems` []
- duplicate keys: plain root 'a' with plain child 'a' (one drawn element each): `context.ts:80:evaluatorKeys` []; `store.ts:242:rowOwners` Map{a: undefined} if root is not a row scope; `tree.ts:1051:validateDocument` [duplicate-key a]; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [duplicate-key a]; `geometry.ts:87:measureTree` four Candidates if nodeElements returns both elements for 'a' on each visit; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['a']; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` ['a','a']; `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` the document's valid languages; `rows.ts:150:rowScopeProblems` []
- depth boundary: plain chain k0..k501, so k501 is at depth 501 (limit 500; pathTo key 'k501'; all drawn once): `context.ts:80:evaluatorKeys` []; `store.ts:242:rowOwners` depends on walk's depth limit (not shown); `tree.ts:1051:validateDocument` [malformed: nested too deeply]; `schema.ts:46:conditionalKeys` empty Set; `context.ts:116:missingContext` []; `tree.ts:574:inspectDocument` [malformed: nested too deeply]; `geometry.ts:87:measureTree` 502 Candidates (no depth limit); `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` []; `rows.ts:104:formKeysOf` depends on gatherKeys (not shown); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:109:collectKeys` depends on walk's depth limit (not shown); `context.ts:45:contextKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `language.ts:22:languagesOf` the document's valid languages; `rows.ts:150:rowScopeProblems` []

### G0048.R.R (residual): component tree / form document -> collection

Anchor `packages/core/src/tree.ts:109:collectKeys`. 0 SAME, 0 VARIANT, 15 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:116:missingContext`
- DIFFERENT `packages/core/src/context.ts:136:contextValues`
- DIFFERENT `packages/core/src/context.ts:45:contextKeys`
- DIFFERENT `packages/core/src/rows.ts:104:formKeysOf`
- DIFFERENT `packages/core/src/rows.ts:150:rowScopeProblems`
- DIFFERENT `packages/core/src/schema.ts:46:conditionalKeys`
- DIFFERENT `packages/core/src/schema.ts:62:unexportableRules`
- DIFFERENT `packages/core/src/tree.ts:1051:validateDocument`
- DIFFERENT `packages/core/src/tree.ts:574:inspectDocument`
- DIFFERENT `packages/core/src/tree.ts:70:pathTo`
- DIFFERENT `packages/core/src/validation.ts:460:autoValidateKeys`
- DIFFERENT `packages/designer/src/geometry.ts:87:measureTree`
- DIFFERENT `packages/designer/src/language.ts:22:languagesOf`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`
- DIFFERENT `packages/designer/src/store.ts:242:rowOwners`

Predicted table (sonnet):

- null tree or document: `tree.ts:109:collectKeys` []; `context.ts:116:missingContext` []; `geometry.ts:87:measureTree` throws TypeError; `schema.ts:46:conditionalKeys` empty Set (assumes flatten(null) yields nothing); `validation.ts:460:autoValidateKeys` empty Set; `schema.ts:62:unexportableRules` throws TypeError; `rows.ts:150:rowScopeProblems` []; `ActionFields.tsx:19:targetsFor` [] (assumes flatten(null) yields nothing); `language.ts:22:languagesOf` throws TypeError; `tree.ts:70:pathTo` []; `store.ts:242:rowOwners` empty Map (assumes walk skips null); `rows.ts:104:formKeysOf` empty Set; `context.ts:45:contextKeys` empty Set; `context.ts:136:contextValues` []; `tree.ts:574:inspectDocument` one malformed error; `tree.ts:1051:validateDocument` one malformed error
- empty object {} as tree or document (path/key argument 'x'): `tree.ts:109:collectKeys` [undefined]; `context.ts:116:missingContext` []; `geometry.ts:87:measureTree` [] (assumes no element matches an undefined key); `schema.ts:46:conditionalKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `schema.ts:62:unexportableRules` []; `rows.ts:150:rowScopeProblems` []; `ActionFields.tsx:19:targetsFor` []; `language.ts:22:languagesOf` []; `tree.ts:70:pathTo` []; `store.ts:242:rowOwners` Map{undefined→undefined}; `rows.ts:104:formKeysOf` unknown (gatherKeys not shown); `context.ts:45:contextKeys` empty Set; `context.ts:136:contextValues` []; `tree.ts:574:inspectDocument` 6 malformed errors (version, id, name, translations, root, languages); `tree.ts:1051:validateDocument` same 6 malformed errors
- valid single node 'a', props {}, no schema (in a valid English document; path 'x', key 'a'; drawn once): `tree.ts:109:collectKeys` ['a']; `context.ts:116:missingContext` []; `geometry.ts:87:measureTree` one Candidate for 'a', index 0, depth 0; `schema.ts:46:conditionalKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `schema.ts:62:unexportableRules` []; `rows.ts:150:rowScopeProblems` []; `ActionFields.tsx:19:targetsFor` []; `language.ts:22:languagesOf` [English]; `tree.ts:70:pathTo` ['a']; `store.ts:242:rowOwners` Map{'a'→undefined}; `rows.ts:104:formKeysOf` unknown (gatherKeys not shown); `context.ts:45:contextKeys` empty Set; `context.ts:136:contextValues` []; `tree.ts:574:inspectDocument` []; `tree.ts:1051:validateDocument` []
- duplicate key: 'a' with child 'a', no schema (both drawn): `tree.ts:109:collectKeys` ['a','a']; `context.ts:116:missingContext` []; `geometry.ts:87:measureTree` 4 Candidates (2 elements at each of 2 visits); `schema.ts:46:conditionalKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `schema.ts:62:unexportableRules` []; `rows.ts:150:rowScopeProblems` []; `ActionFields.tsx:19:targetsFor` []; `language.ts:22:languagesOf` [English]; `tree.ts:70:pathTo` ['a']; `store.ts:242:rowOwners` Map{'a'→undefined}; `rows.ts:104:formKeysOf` unknown (gatherKeys not shown); `context.ts:45:contextKeys` empty Set; `context.ts:136:contextValues` []; `tree.ts:574:inspectDocument` one duplicate-key error; `tree.ts:1051:validateDocument` one duplicate-key error
- plain chain deeper than 500 (all drawn; target key at the bottom): `tree.ts:109:collectKeys` keys through depth 500 only; `context.ts:116:missingContext` []; `geometry.ts:87:measureTree` Candidates for every node, unless the stack overflows; `schema.ts:46:conditionalKeys` empty Set; `validation.ts:460:autoValidateKeys` empty Set; `schema.ts:62:unexportableRules` []; `rows.ts:150:rowScopeProblems` []; `ActionFields.tsx:19:targetsFor` []; `language.ts:22:languagesOf` [English]; `tree.ts:70:pathTo` []; `store.ts:242:rowOwners` Map of nodes reached by walk, each →undefined (assumes walk stops at depth 500); `rows.ts:104:formKeysOf` names within MAX_TREE_DEPTH (gatherKeys not shown); `context.ts:45:contextKeys` empty Set; `context.ts:136:contextValues` []; `tree.ts:574:inspectDocument` one malformed 'nested deeper' error; `tree.ts:1051:validateDocument` one malformed 'nested deeper' error
- node 'a' with renderWhen context 'u' eq 'x' (empty context; path 'u'): `tree.ts:109:collectKeys` ['a']; `context.ts:116:missingContext` ['u']; `geometry.ts:87:measureTree` one Candidate if drawn, else []; `schema.ts:46:conditionalKeys` Set{'a'}; `validation.ts:460:autoValidateKeys` empty Set; `schema.ts:62:unexportableRules` []; `rows.ts:150:rowScopeProblems` []; `ActionFields.tsx:19:targetsFor` []; `language.ts:22:languagesOf` [English]; `tree.ts:70:pathTo` ['a']; `store.ts:242:rowOwners` Map{'a'→undefined}; `rows.ts:104:formKeysOf` unknown (gatherKeys not shown); `context.ts:45:contextKeys` Set{'u'}; `context.ts:136:contextValues` ['x']; `tree.ts:574:inspectDocument` []; `tree.ts:1051:validateDocument` []

### G0048.R.R.R (residual): component tree / form document -> collection

Anchor `packages/core/src/context.ts:45:contextKeys`. 0 SAME, 0 VARIANT, 14 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:116:missingContext`
- DIFFERENT `packages/core/src/context.ts:136:contextValues`
- DIFFERENT `packages/core/src/rows.ts:104:formKeysOf`
- DIFFERENT `packages/core/src/rows.ts:150:rowScopeProblems`
- DIFFERENT `packages/core/src/schema.ts:46:conditionalKeys`
- DIFFERENT `packages/core/src/schema.ts:62:unexportableRules`
- DIFFERENT `packages/core/src/tree.ts:1051:validateDocument`
- DIFFERENT `packages/core/src/tree.ts:574:inspectDocument`
- DIFFERENT `packages/core/src/tree.ts:70:pathTo`
- DIFFERENT `packages/core/src/validation.ts:460:autoValidateKeys`
- DIFFERENT `packages/designer/src/geometry.ts:87:measureTree`
- DIFFERENT `packages/designer/src/language.ts:22:languagesOf`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`
- DIFFERENT `packages/designer/src/store.ts:242:rowOwners`

Predicted table (sonnet):

- null or undefined primary input: `context.ts:45:contextKeys` empty Set; `rows.ts:104:formKeysOf` depends on unseen gatherKeys (row says empty Set); `language.ts:22:languagesOf` throws TypeError; `geometry.ts:87:measureTree` throws TypeError; `schema.ts:46:conditionalKeys` depends on unseen flatten; `tree.ts:1051:validateDocument` one malformed error; `schema.ts:62:unexportableRules` throws TypeError; `store.ts:242:rowOwners` depends on unseen walk; `validation.ts:460:autoValidateKeys` depends on unseen flatten (row says empty Set); `context.ts:116:missingContext` []; `rows.ts:150:rowScopeProblems` [] (given gatherKeys tolerates it); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` depends on unseen flatten; `tree.ts:574:inspectDocument` one malformed error; `tree.ts:70:pathTo` []
- invalid: primary input is the number 42: `context.ts:45:contextKeys` empty Set; `rows.ts:104:formKeysOf` depends on unseen gatherKeys (row says empty Set); `language.ts:22:languagesOf` []; `geometry.ts:87:measureTree` depends on unseen nodeElements with an undefined key; `schema.ts:46:conditionalKeys` depends on unseen flatten; `tree.ts:1051:validateDocument` one malformed error; `schema.ts:62:unexportableRules` depends on unseen flatten and walk with an undefined root; `store.ts:242:rowOwners` depends on unseen walk; `validation.ts:460:autoValidateKeys` depends on unseen flatten; `context.ts:116:missingContext` []; `rows.ts:150:rowScopeProblems` [] (given gatherKeys tolerates it); `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` depends on unseen flatten; `tree.ts:574:inspectDocument` one malformed error; `tree.ts:70:pathTo` []
- minimal valid: leaf root 'a' with empty props, no schema (document functions: valid document around it with one language 'en'); key='a', path='x', context={}: `context.ts:45:contextKeys` empty Set; `rows.ts:104:formKeysOf` depends on unseen gatherKeys; `language.ts:22:languagesOf` [en] (given isLanguage accepts it); `geometry.ts:87:measureTree` one Candidate per drawn element of 'a'; [] if undrawn; `schema.ts:46:conditionalKeys` empty Set; `tree.ts:1051:validateDocument` []; `schema.ts:62:unexportableRules` []; `store.ts:242:rowOwners` Map{a: undefined}; `validation.ts:460:autoValidateKeys` empty Set; `context.ts:116:missingContext` []; `rows.ts:150:rowScopeProblems` []; `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` []; `tree.ts:574:inspectDocument` []; `tree.ts:70:pathTo` ['a']
- root renderWhen tests context 'x' eq literal 1; context={}, path='x': `context.ts:45:contextKeys` Set{'x'}; `rows.ts:104:formKeysOf` depends on unseen gatherKeys; `language.ts:22:languagesOf` [en]; `geometry.ts:87:measureTree` one Candidate per drawn element of 'a'; [] if undrawn; `schema.ts:46:conditionalKeys` Set{'a'}; `tree.ts:1051:validateDocument` []; `schema.ts:62:unexportableRules` []; `store.ts:242:rowOwners` Map{a: undefined}; `validation.ts:460:autoValidateKeys` empty Set; `context.ts:116:missingContext` ['x']; `rows.ts:150:rowScopeProblems` []; `context.ts:136:contextValues` [1]; `ActionFields.tsx:19:targetsFor` []; `tree.ts:574:inspectDocument` []; `tree.ts:70:pathTo` ['a']
- empty string as key or path argument: `context.ts:45:contextKeys` n/a; `rows.ts:104:formKeysOf` n/a; `language.ts:22:languagesOf` n/a; `geometry.ts:87:measureTree` n/a; `schema.ts:46:conditionalKeys` n/a; `tree.ts:1051:validateDocument` n/a; `schema.ts:62:unexportableRules` n/a; `store.ts:242:rowOwners` n/a; `validation.ts:460:autoValidateKeys` n/a; `context.ts:116:missingContext` n/a; `rows.ts:150:rowScopeProblems` n/a; `context.ts:136:contextValues` []; `ActionFields.tsx:19:targetsFor` n/a; `tree.ts:574:inspectDocument` n/a; `tree.ts:70:pathTo` [] for leaf 'a'
- null entry in root.children: `context.ts:45:contextKeys` null child skipped; `rows.ts:104:formKeysOf` depends on unseen gatherKeys; `language.ts:22:languagesOf` unaffected; `geometry.ts:87:measureTree` throws TypeError if root is drawn; [] otherwise; `schema.ts:46:conditionalKeys` depends on unseen flatten; `tree.ts:1051:validateDocument` includes malformed 'not a component node' error; `schema.ts:62:unexportableRules` depends on unseen flatten and walk; `store.ts:242:rowOwners` depends on unseen walk; `validation.ts:460:autoValidateKeys` depends on unseen flatten; `context.ts:116:missingContext` null child contributes nothing; `rows.ts:150:rowScopeProblems` null child contributes nothing (given unseen helpers tolerate it); `context.ts:136:contextValues` null child skipped; `ActionFields.tsx:19:targetsFor` depends on unseen flatten; `tree.ts:574:inspectDocument` includes malformed 'not a component node' error; `tree.ts:70:pathTo` null child never matches
- boundary: tree deeper than 500: `context.ts:45:contextKeys` nodes past MAX_TREE_DEPTH ignored; `rows.ts:104:formKeysOf` depends on unseen gatherKeys (row says bounded); `language.ts:22:languagesOf` unaffected; `geometry.ts:87:measureTree` no depth bound; measures every drawn node, extreme depth may overflow the stack; `schema.ts:46:conditionalKeys` depends on unseen flatten; `tree.ts:1051:validateDocument` includes malformed 'nested deeper' error; `schema.ts:62:unexportableRules` depends on unseen flatten and walk; `store.ts:242:rowOwners` depends on unseen walk; `validation.ts:460:autoValidateKeys` depends on unseen flatten (row says bounded at 500); `context.ts:116:missingContext` references past the bound not listed; `rows.ts:150:rowScopeProblems` nodes past the bound not checked; `context.ts:136:contextValues` values past the bound ignored; `ActionFields.tsx:19:targetsFor` depends on unseen flatten; `tree.ts:574:inspectDocument` includes malformed 'nested deeper' error; `tree.ts:70:pathTo` [] if the target is past the bound
- time zone or units: `context.ts:45:contextKeys` none; `rows.ts:104:formKeysOf` none; `language.ts:22:languagesOf` none; `geometry.ts:87:measureTree` rects from unseen measureIn (row says surface padding-box pixels); `schema.ts:46:conditionalKeys` none; `tree.ts:1051:validateDocument` none; `schema.ts:62:unexportableRules` none; `store.ts:242:rowOwners` none; `validation.ts:460:autoValidateKeys` none; `context.ts:116:missingContext` default code-unit sort; `rows.ts:150:rowScopeProblems` none; `context.ts:136:contextValues` at most MAX_CONTEXT_VALUES values; `ActionFields.tsx:19:targetsFor` none; repeater descendants use '[].' addresses; `tree.ts:574:inspectDocument` none; `tree.ts:70:pathTo` none

### G0048.R.R.R.R (residual): component tree / form document -> collection

Anchor `packages/core/src/rows.ts:104:formKeysOf`. 0 SAME, 0 VARIANT, 13 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:116:missingContext`
- DIFFERENT `packages/core/src/context.ts:136:contextValues`
- DIFFERENT `packages/core/src/rows.ts:150:rowScopeProblems`
- DIFFERENT `packages/core/src/schema.ts:46:conditionalKeys`
- DIFFERENT `packages/core/src/schema.ts:62:unexportableRules`
- DIFFERENT `packages/core/src/tree.ts:1051:validateDocument`
- DIFFERENT `packages/core/src/tree.ts:574:inspectDocument`
- DIFFERENT `packages/core/src/tree.ts:70:pathTo`
- DIFFERENT `packages/core/src/validation.ts:460:autoValidateKeys`
- DIFFERENT `packages/designer/src/geometry.ts:87:measureTree`
- DIFFERENT `packages/designer/src/language.ts:22:languagesOf`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`
- DIFFERENT `packages/designer/src/store.ts:242:rowOwners`

Predicted table (sonnet):

- null or undefined primary input (root or document): `rows.ts:104:formKeysOf` empty Set (per manifest; gatherKeys not shown); `tree.ts:70:pathTo` []; `schema.ts:62:unexportableRules` throws TypeError; `context.ts:116:missingContext` unknown (depends on contextKeys, not shown); `language.ts:22:languagesOf` throws TypeError; `context.ts:136:contextValues` []; `tree.ts:1051:validateDocument` one 'malformed' error; `validation.ts:460:autoValidateKeys` depends on flatten (manifest: empty Set); `store.ts:242:rowOwners` unknown (depends on walk, not shown); `schema.ts:46:conditionalKeys` unknown (depends on flatten, not shown); `rows.ts:150:rowScopeProblems` [] (given formKeysOf returns an empty Set); `tree.ts:574:inspectDocument` one 'malformed' error; `ActionFields.tsx:19:targetsFor` unknown (depends on flatten, not shown); `geometry.ts:87:measureTree` throws TypeError
- empty: childless root with no schema, conditions or context references (in a valid document where one is taken): `rows.ts:104:formKeysOf` unknown whether the root's name is included (gatherKeys not shown); `tree.ts:70:pathTo` [root.key] if key matches, else []; `schema.ts:62:unexportableRules` []; `context.ts:116:missingContext` []; `language.ts:22:languagesOf` the document's valid languages; [] if none; `context.ts:136:contextValues` []; `tree.ts:1051:validateDocument` []; `validation.ts:460:autoValidateKeys` empty Set; `store.ts:242:rowOwners` Map {root.key -> undefined}; `schema.ts:46:conditionalKeys` empty Set; `rows.ts:150:rowScopeProblems` []; `tree.ts:574:inspectDocument` []; `ActionFields.tsx:19:targetsFor` []; `geometry.ts:87:measureTree` one Candidate per drawn root element; [] if not drawn
- invalid: primary input is a non-object such as 5: `rows.ts:104:formKeysOf` empty Set (per manifest; gatherKeys not shown); `tree.ts:70:pathTo` []; `schema.ts:62:unexportableRules` unknown (document.root is undefined; depends on flatten and walk); `context.ts:116:missingContext` unknown (depends on contextKeys); `language.ts:22:languagesOf` []; `context.ts:136:contextValues` []; `tree.ts:1051:validateDocument` one 'malformed' error; `validation.ts:460:autoValidateKeys` unknown (depends on flatten); `store.ts:242:rowOwners` unknown (depends on walk); `schema.ts:46:conditionalKeys` unknown (depends on flatten); `rows.ts:150:rowScopeProblems` [] (given formKeysOf returns an empty Set); `tree.ts:574:inspectDocument` one 'malformed' error; `ActionFields.tsx:19:targetsFor` unknown (depends on flatten); `geometry.ts:87:measureTree` unknown (nodeElements called with undefined key)
- boundary: nodes deeper than 500: `rows.ts:104:formKeysOf` deep names omitted (per manifest; gatherKeys not shown); `tree.ts:70:pathTo` [] if the target is beyond the limit; `schema.ts:62:unexportableRules` unknown (depends on walk and flatten); `context.ts:116:missingContext` unknown (depends on contextKeys); `language.ts:22:languagesOf` unaffected; tree not read; `context.ts:136:contextValues` values from deep nodes omitted; `tree.ts:1051:validateDocument` includes a 'malformed' nested-too-deep error; `validation.ts:460:autoValidateKeys` depends on flatten; `store.ts:242:rowOwners` depends on walk; `schema.ts:46:conditionalKeys` depends on flatten; `rows.ts:150:rowScopeProblems` deep nodes are not checked and add no entry; `tree.ts:574:inspectDocument` includes a 'malformed' nested-too-deep error; `ActionFields.tsx:19:targetsFor` depends on flatten; `geometry.ts:87:measureTree` no depth limit; drawn deep nodes included
- boundary: duplicate keys or repeated values: `rows.ts:104:formKeysOf` each name once (Set); `tree.ts:70:pathTo` path to the first match in pre-order; `schema.ts:62:unexportableRules` later schema nodes sharing a data key are listed; `context.ts:116:missingContext` depends on whether contextKeys repeats paths; `language.ts:22:languagesOf` duplicate valid languages kept; `context.ts:136:contextValues` duplicate values removed using same(); `tree.ts:1051:validateDocument` 'duplicate-key' error for repeated component keys; `validation.ts:460:autoValidateKeys` each key once; `store.ts:242:rowOwners` later entry overwrites earlier; `schema.ts:46:conditionalKeys` each key once; `rows.ts:150:rowScopeProblems` no duplicate-key report; too-deep condition reported once per key; `tree.ts:574:inspectDocument` 'duplicate-key' error for repeated component keys; `ActionFields.tsx:19:targetsFor` only the first target per address; `geometry.ts:87:measureTree` an entry for every drawn element, repeats included
- boundary: descendants inside a row scope: `rows.ts:104:formKeysOf` excluded (per manifest; gatherKeys not shown); `tree.ts:70:pathTo` searched like other children (as childNodesOf yields them); `schema.ts:62:unexportableRules` checked like other nodes if walk visits them; `context.ts:116:missingContext` depends on contextKeys; `language.ts:22:languagesOf` unaffected; `context.ts:136:contextValues` included; `tree.ts:1051:validateDocument` validated, including row-scope reference errors; `validation.ts:460:autoValidateKeys` included if flatten yields them and autoValidate is true; `store.ts:242:rowOwners` mapped to the nearest row-scope ancestor's key; `schema.ts:46:conditionalKeys` included if conditional itself or through an ancestor; `rows.ts:150:rowScopeProblems` references checked against row and form scope; `tree.ts:574:inspectDocument` validated, including row-scope reference errors; `ActionFields.tsx:19:targetsFor` addressed with '[].' prefix; `geometry.ts:87:measureTree` measured, one entry per drawn copy
- time zone, units or ordering: `rows.ts:104:formKeysOf` unordered-use Set; depth limit per manifest; `tree.ts:70:pathTo` root-to-target order; `schema.ts:62:unexportableRules` visit order; no units; `context.ts:116:missingContext` default code-unit sort; `language.ts:22:languagesOf` source order; `context.ts:136:contextValues` first-seen order, capped at MAX_CONTEXT_VALUES; `tree.ts:1051:validateDocument` discovery order; no units; `validation.ts:460:autoValidateKeys` flatten order; no units; `store.ts:242:rowOwners` walk order; no units; `schema.ts:46:conditionalKeys` flatten order; no units; `rows.ts:150:rowScopeProblems` discovery order; no units; `tree.ts:574:inspectDocument` discovery order; no units; `ActionFields.tsx:19:targetsFor` flatten order; no units; `geometry.ts:87:measureTree` pre-order; rect from measureIn (manifest: surface pixels)

### G0048.R.R.R.R.R (residual): component tree / form document -> collection

Anchor `packages/core/src/validation.ts:460:autoValidateKeys`. 0 SAME, 0 VARIANT, 12 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:116:missingContext`
- DIFFERENT `packages/core/src/context.ts:136:contextValues`
- DIFFERENT `packages/core/src/rows.ts:150:rowScopeProblems`
- DIFFERENT `packages/core/src/schema.ts:46:conditionalKeys`
- DIFFERENT `packages/core/src/schema.ts:62:unexportableRules`
- DIFFERENT `packages/core/src/tree.ts:1051:validateDocument`
- DIFFERENT `packages/core/src/tree.ts:574:inspectDocument`
- DIFFERENT `packages/core/src/tree.ts:70:pathTo`
- DIFFERENT `packages/designer/src/geometry.ts:87:measureTree`
- DIFFERENT `packages/designer/src/language.ts:22:languagesOf`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`
- DIFFERENT `packages/designer/src/store.ts:242:rowOwners`

Predicted table (sonnet):

- null first input (tree or document; other arguments normal): `validation.ts:460:autoValidateKeys` empty Set (per row; flatten not shown); `context.ts:136:contextValues` []; `context.ts:116:missingContext` [] (assumed; contextKeys not shown); `language.ts:22:languagesOf` throws TypeError; `schema.ts:46:conditionalKeys` empty Set (assumed; flatten not shown); `tree.ts:1051:validateDocument` [malformed: must be an object]; `geometry.ts:87:measureTree` throws TypeError; `store.ts:242:rowOwners` undetermined (walk not shown); `ActionFields.tsx:19:targetsFor` [] (assumed; flatten not shown); `rows.ts:150:rowScopeProblems` [] (assumes formKeysOf accepts null); `schema.ts:62:unexportableRules` throws TypeError; `tree.ts:70:pathTo` []; `tree.ts:574:inspectDocument` [malformed: must be an object]
- childless root 'r', no schema or conditions (valid wrapping document with one language; context {}; path 'a'; key 'r'; drawn once): `validation.ts:460:autoValidateKeys` empty Set; `context.ts:136:contextValues` []; `context.ts:116:missingContext` []; `language.ts:22:languagesOf` [the language]; `schema.ts:46:conditionalKeys` empty Set; `tree.ts:1051:validateDocument` []; `geometry.ts:87:measureTree` one Candidate for r; `store.ts:242:rowOwners` Map{r: undefined}; `ActionFields.tsx:19:targetsFor` []; `rows.ts:150:rowScopeProblems` []; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['r']; `tree.ts:574:inspectDocument` []
- empty path or key argument ('') on that root: `validation.ts:460:autoValidateKeys` empty Set (no such argument); `context.ts:136:contextValues` []; `context.ts:116:missingContext` [] (no such argument); `language.ts:22:languagesOf` [the language] (no such argument); `schema.ts:46:conditionalKeys` empty Set (no such argument); `tree.ts:1051:validateDocument` [] (no such argument); `geometry.ts:87:measureTree` one Candidate (no such argument); `store.ts:242:rowOwners` Map{r: undefined} (no such argument); `ActionFields.tsx:19:targetsFor` [] (no such argument); `rows.ts:150:rowScopeProblems` [] (no such argument); `schema.ts:62:unexportableRules` [] (no such argument); `tree.ts:70:pathTo` []; `tree.ts:574:inspectDocument` [] (no such argument)
- root has schema {type:'string', autoValidate:true}: `validation.ts:460:autoValidateKeys` Set{r}; `context.ts:136:contextValues` []; `context.ts:116:missingContext` []; `language.ts:22:languagesOf` [the language]; `schema.ts:46:conditionalKeys` empty Set; `tree.ts:1051:validateDocument` []; `geometry.ts:87:measureTree` one Candidate; `store.ts:242:rowOwners` Map{r: undefined}; `ActionFields.tsx:19:targetsFor` one target, address and label from dataKeyOf(r); `rows.ts:150:rowScopeProblems` []; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['r']; `tree.ts:574:inspectDocument` []
- invalid: schema {type:'string', autoValidate:'yes'}: `validation.ts:460:autoValidateKeys` empty Set; `context.ts:136:contextValues` []; `context.ts:116:missingContext` []; `language.ts:22:languagesOf` [the language]; `schema.ts:46:conditionalKeys` empty Set; `tree.ts:1051:validateDocument` [malformed: autoValidate must be true or false]; `geometry.ts:87:measureTree` one Candidate; `store.ts:242:rowOwners` Map{r: undefined}; `ActionFields.tsx:19:targetsFor` one target; `rows.ts:150:rowScopeProblems` []; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['r']; `tree.ts:574:inspectDocument` [malformed: autoValidate must be true or false]
- root renderWhen: context 'a' eq literal 1 (context {}): `validation.ts:460:autoValidateKeys` empty Set; `context.ts:136:contextValues` [1]; `context.ts:116:missingContext` ['a']; `language.ts:22:languagesOf` [the language]; `schema.ts:46:conditionalKeys` Set{r}; `tree.ts:1051:validateDocument` []; `geometry.ts:87:measureTree` one Candidate; `store.ts:242:rowOwners` Map{r: undefined}; `ActionFields.tsx:19:targetsFor` []; `rows.ts:150:rowScopeProblems` []; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['r']; `tree.ts:574:inspectDocument` []
- duplicate keys: root 'r' with two children 'c' (each drawn once; key 'c'): `validation.ts:460:autoValidateKeys` empty Set; `context.ts:136:contextValues` []; `context.ts:116:missingContext` []; `language.ts:22:languagesOf` [the language]; `schema.ts:46:conditionalKeys` empty Set; `tree.ts:1051:validateDocument` [duplicate-key c]; `geometry.ts:87:measureTree` 5 Candidates (r once, each c visit matches both elements); `store.ts:242:rowOwners` Map{r: undefined, c: undefined} if r is not a row scope; `ActionFields.tsx:19:targetsFor` []; `rows.ts:150:rowScopeProblems` []; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` ['r','c']; `tree.ts:574:inspectDocument` [duplicate-key c]
- depth boundary: only the node at depth 501 has autoValidate schema and context renderWhen (all drawn; key is that node; limit taken as 500): `validation.ts:460:autoValidateKeys` empty Set (per row; flatten not shown); `context.ts:136:contextValues` []; `context.ts:116:missingContext` undetermined (contextKeys not shown); `language.ts:22:languagesOf` [the language]; `schema.ts:46:conditionalKeys` empty Set (assumes flatten stops at 500); `tree.ts:1051:validateDocument` [malformed: nested too deep]; `geometry.ts:87:measureTree` 502 Candidates (no depth limit); `store.ts:242:rowOwners` undetermined (walk not shown); `ActionFields.tsx:19:targetsFor` [] (assumes flatten stops at 500); `rows.ts:150:rowScopeProblems` []; `schema.ts:62:unexportableRules` []; `tree.ts:70:pathTo` []; `tree.ts:574:inspectDocument` [malformed: nested too deep]

### G0048.R.R.R.R.R.R (residual): component tree / form document -> collection

Unjudged: `packages/core/src/context.ts:116:missingContext`, `packages/core/src/context.ts:136:contextValues`, `packages/core/src/rows.ts:150:rowScopeProblems`, `packages/core/src/schema.ts:46:conditionalKeys`, `packages/core/src/schema.ts:62:unexportableRules`, `packages/core/src/tree.ts:1051:validateDocument`, `packages/core/src/tree.ts:574:inspectDocument`, `packages/core/src/tree.ts:70:pathTo`, `packages/designer/src/geometry.ts:87:measureTree`, `packages/designer/src/language.ts:22:languagesOf`, `packages/designer/src/panels/ActionFields.tsx:19:targetsFor`, `packages/designer/src/store.ts:242:rowOwners`

### G0049 (group): component tree / form document -> none

Anchor `packages/core/src/tree.ts:25:walk`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:110:persist`
- DIFFERENT `apps/playground/src/examples/everyday.ts:405:localize`
- DIFFERENT `packages/core/src/rows.ts:97:gatherKeys`
- DIFFERENT `packages/designer/src/store.ts:693:replaceDocument`

Predicted table (sonnet):

- null or undefined input: `tree.ts:25:walk` void; callback never called; `rows.ts:97:gatherKeys` void; set unchanged; `everyday.ts:405:localize` takes no input; localizes workshopEnrollment root; `store.ts:693:replaceDocument` commits it and clears selection; `App.tsx:110:persist` records draft; unless session.error, attempts to store its JSON
- non-object input (e.g. 5): `tree.ts:25:walk` void; callback never called; `rows.ts:97:gatherKeys` void; set unchanged; `everyday.ts:405:localize` input ignored; `store.ts:693:replaceDocument` commits it and clears selection; `App.tsx:110:persist` records draft; unless session.error, stores '5'
- valid nested tree or document: `tree.ts:25:walk` void; callback called for each node with its parent; `rows.ts:97:gatherKeys` void; data keys of schema nodes added to set; `everyday.ts:405:localize` input ignored; mutates workshopEnrollment props and messages; `store.ts:693:replaceDocument` void; document replaced in history; `App.tsx:110:persist` void; draft recorded and stored
- row scope node with children: `tree.ts:25:walk` visits node and children; `rows.ts:97:gatherKeys` adds own key if it has schema; children skipped; `everyday.ts:405:localize` input ignored; `store.ts:693:replaceDocument` no tree handling; stored as given; `App.tsx:110:persist` no tree handling; serialized as given
- beyond maximum depth: `tree.ts:25:walk` deeper nodes skipped; `rows.ts:97:gatherKeys` deeper nodes skipped; `everyday.ts:405:localize` no depth limit; input ignored; `store.ts:693:replaceDocument` no depth check; stored; `App.tsx:110:persist` no depth check; stored, or save error message if serialization or storage fails

### G0049.R (residual): component tree / form document -> none

Anchor `apps/playground/src/App.tsx:110:persist`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/everyday.ts:405:localize`
- DIFFERENT `packages/core/src/rows.ts:97:gatherKeys`
- DIFFERENT `packages/designer/src/store.ts:693:replaceDocument`

Predicted table (sonnet):

- null or undefined input: `App.tsx:110:persist` recorded; stored via JSON.stringify unless session.error; `rows.ts:97:gatherKeys` returns, adds nothing; `store.ts:693:replaceDocument` committed; selection cleared; next render throws TypeError; `everyday.ts:405:localize` takes no arguments
- valid input: `App.tsx:110:persist` draft saved to memory and localStorage; save error cleared; `rows.ts:97:gatherKeys` data keys added to the set; `store.ts:693:replaceDocument` document committed to history; selection cleared; `everyday.ts:405:localize` workshopEnrollment props and messages mutated to i18n
- invalid or failing input: `App.tsx:110:persist` serialization or storage failure: saving-unavailable message; `rows.ts:97:gatherKeys` non-object node: returns; `store.ts:693:replaceDocument` stored unvalidated; `everyday.ts:405:localize` missing translation: props kept, rule messages still replaced
- boundary: `App.tsx:110:persist` session.error: memory draft only, no storage; `rows.ts:97:gatherKeys` beyond max depth or below a row scope: not collected; `store.ts:693:replaceDocument` same document: no new history, selection cleared; `everyday.ts:405:localize` node without children: recursion over []

### G0049.R.R (residual): component tree / form document -> none

Anchor `packages/core/src/rows.ts:97:gatherKeys`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/everyday.ts:405:localize`
- DIFFERENT `packages/designer/src/store.ts:693:replaceDocument`

Predicted table (sonnet):

- null input: `rows.ts:97:gatherKeys` returns, set unchanged; `store.ts:693:replaceDocument` null committed to history via commit; selection cleared; `everyday.ts:405:localize` takes no arguments
- empty tree: `rows.ts:97:gatherKeys` adds own data key only if it has a schema; `store.ts:693:replaceDocument` stored without validation; selection cleared; `everyday.ts:405:localize` always walks workshopEnrollment.root
- invalid or missing entries: `rows.ts:97:gatherKeys` non-object node ignored; `store.ts:693:replaceDocument` stored without validation; `everyday.ts:405:localize` no en-US entry: props kept, rule messages still replaced
- depth or row-scope boundary: `rows.ts:97:gatherKeys` stops beyond MAX_TREE_DEPTH; does not descend into row scopes; `store.ts:693:replaceDocument` no tree walk; `everyday.ts:405:localize` recurses all children with no bound

### G0049.R.R.R (residual): component tree / form document -> none

Anchor `packages/designer/src/store.ts:693:replaceDocument`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/everyday.ts:405:localize`

Predicted table (sonnet):

- no argument: `store.ts:693:replaceDocument` commits undefined, clears selection; next render throws TypeError (per manifest); `everyday.ts:405:localize` mutates workshopEnrollment tree; returns void
- null document: `store.ts:693:replaceDocument` commits null, clears selection; next render throws TypeError (per manifest); `everyday.ts:405:localize` argument ignored; localizes workshopEnrollment
- same document again: `store.ts:693:replaceDocument` no new history (per manifest), selection cleared; `everyday.ts:405:localize` reassigns the same i18n bindings and messages
- missing en-US translation: `store.ts:693:replaceDocument` stored without checking; `everyday.ts:405:localize` props kept; validation messages still replaced

### G0050 (group, counted): component tree / form document -> record

Anchor `packages/core/src/tree.ts:319:updateNode`. 0 SAME, 1 VARIANT, 14 DIFFERENT.

- VARIANT `packages/designer/src/store.ts:204:writeNode`
- DIFFERENT `apps/playground/src/examples/builders.ts:120:form`
- DIFFERENT `packages/core/src/rows.ts:122:keyScopesFor`
- DIFFERENT `packages/core/src/schema.ts:201:toJsonSchema`
- DIFFERENT `packages/core/src/schema.ts:231:objectFor`
- DIFFERENT `packages/core/src/tree.ts:344:insertNode`
- DIFFERENT `packages/core/src/tree.ts:367:removeNode`
- DIFFERENT `packages/core/src/tree.ts:399:moveNode`
- DIFFERENT `packages/core/src/tree.ts:49:findNode`
- DIFFERENT `packages/core/src/tree.ts:59:findParent`
- DIFFERENT `packages/core/src/validation.ts:389:validateForm`
- DIFFERENT `packages/designer/src/store.ts:222:retainActionRefs`
- DIFFERENT `packages/designer/src/store.ts:238:withRoot`
- DIFFERENT `packages/designer/src/store.ts:295:useDesigner`
- DIFFERENT `packages/designer/src/store.ts:55:commit`

Predicted table (sonnet):

- null primary input (root, document, history or children): `tree.ts:319:updateNode` null; `builders.ts:120:form` TypeError (null children); `tree.ts:49:findNode` undefined; `store.ts:222:retainActionRefs` TypeError; `validation.ts:389:validateForm` TypeError (per manifest; isVisible not shown); `store.ts:204:writeNode` TypeError (null document); `store.ts:238:withRoot` TypeError (null document); `tree.ts:367:removeNode` null; `schema.ts:231:objectFor` TypeError; `store.ts:295:useDesigner` TypeError (null document); `schema.ts:201:toJsonSchema` TypeError (null document); `rows.ts:122:keyScopesFor` {form:[]}; `tree.ts:59:findParent` undefined; `tree.ts:399:moveNode` TypeError; `store.ts:55:commit` TypeError (null history); `tree.ts:344:insertNode` null
- non-object root, string 'x' (document functions: doc.root; form: children; commit: next): `tree.ts:319:updateNode` 'x'; `builders.ts:120:form` TypeError (filter is not a function); `tree.ts:49:findNode` undefined; `store.ts:222:retainActionRefs` {'0':'x'}; `validation.ts:389:validateForm` empty errors (assuming unshown helpers accept it); `store.ts:204:writeNode` same document; `store.ts:238:withRoot` same doc if doc.root is 'x', else {...doc, root:'x'}; `tree.ts:367:removeNode` 'x'; `schema.ts:231:objectFor` {properties:{}, required:[]} (assuming unshown helpers accept it); `store.ts:295:useDesigner` API holding the document; warns if validation reports problems; `schema.ts:201:toJsonSchema` {$schema, type:'object', properties:{}}; `rows.ts:122:keyScopesFor` {form:[]} (assuming formKeysOf accepts it); `tree.ts:59:findParent` undefined; `tree.ts:399:moveNode` 'x'; `store.ts:55:commit` history with 'x' as present; `tree.ts:344:insertNode` 'x'
- unknown key (form: unknown id): `tree.ts:319:updateNode` same root; `builders.ts:120:form` document with button 'Submit'; `tree.ts:49:findNode` undefined; `store.ts:222:retainActionRefs` n/a (no key); rebuilt copy of every node; `validation.ts:389:validateForm` n/a (no key); errors map; `store.ts:204:writeNode` same document; `store.ts:238:withRoot` n/a (no key); `tree.ts:367:removeNode` same root; `schema.ts:231:objectFor` n/a (no key); {properties, required}; `store.ts:295:useDesigner` n/a (no key); API; `schema.ts:201:toJsonSchema` n/a (no key); JSON Schema; `rows.ts:122:keyScopesFor` {form}; `tree.ts:59:findParent` undefined; `tree.ts:399:moveNode` same root; `store.ts:55:commit` n/a (no key); `tree.ts:344:insertNode` same root
- key equals root key (unique): `tree.ts:319:updateNode` update(root); `builders.ts:120:form` n/a; `tree.ts:49:findNode` root; `store.ts:222:retainActionRefs` n/a; `validation.ts:389:validateForm` n/a; `store.ts:204:writeNode` {...doc, root:update(root)}, or same doc if structurally equal; `store.ts:238:withRoot` n/a; `tree.ts:367:removeNode` same root; `schema.ts:231:objectFor` n/a; `store.ts:295:useDesigner` n/a; `schema.ts:201:toJsonSchema` n/a; `rows.ts:122:keyScopesFor` {form}; `tree.ts:59:findParent` undefined; `tree.ts:399:moveNode` same root; `store.ts:55:commit` n/a; `tree.ts:344:insertNode` root with node inserted, or same root if leaf
- duplicate keys below root: `tree.ts:319:updateNode` only first depth-first match updated; `builders.ts:120:form` n/a (children kept as given); `tree.ts:49:findNode` first depth-first match; `store.ts:222:retainActionRefs` every node processed; `validation.ts:389:validateForm` all visible nodes checked; same-address errors share one entry; `store.ts:204:writeNode` only first match updated in a document copy; `store.ts:238:withRoot` n/a; `tree.ts:367:removeNode` only first match removed; `schema.ts:231:objectFor` later duplicate data key overwrites; `store.ts:295:useDesigner` API; warns if validation reports problems; `schema.ts:201:toJsonSchema` later duplicate data key overwrites; `rows.ts:122:keyScopesFor` first match decides row; `tree.ts:59:findParent` parent of first match; `tree.ts:399:moveNode` first match moved; `store.ts:55:commit` n/a; `tree.ts:344:insertNode` inserted into first matching parent only
- depth boundary: target node at depth 501 (root is 0): `tree.ts:319:updateNode` same root; `builders.ts:120:form` no bound; subtree kept as given; `tree.ts:49:findNode` undefined; `store.ts:222:retainActionRefs` processed (no bound; stack limit only); `validation.ts:389:validateForm` TOO_DEEP at that node if visible and reached; `store.ts:204:writeNode` same document; `store.ts:238:withRoot` no depth check; `tree.ts:367:removeNode` node removed (child key checked from depth 500); `schema.ts:231:objectFor` included (root's children start at depth 0); `store.ts:295:useDesigner` API; selection of that key reads as undefined; `schema.ts:201:toJsonSchema` included for a non-row-scope path (root's children start at depth 0); `rows.ts:122:keyScopesFor` {form}; `tree.ts:59:findParent` its parent; `tree.ts:399:moveNode` same root; `store.ts:55:commit` n/a; `tree.ts:344:insertNode` same root
- update returns a new but structurally equal node (commit: equal but new document): `tree.ts:319:updateNode` new tree (matched node replaced, ancestors copied); `builders.ts:120:form` n/a; `tree.ts:49:findNode` n/a; `store.ts:222:retainActionRefs` n/a; always returns new objects; `validation.ts:389:validateForm` n/a; `store.ts:204:writeNode` same document; `store.ts:238:withRoot` new root identity gives {...doc, root}; `tree.ts:367:removeNode` n/a; `schema.ts:231:objectFor` n/a; `store.ts:295:useDesigner` n/a at initial call; `schema.ts:201:toJsonSchema` n/a; `rows.ts:122:keyScopesFor` n/a; `tree.ts:59:findParent` n/a; `tree.ts:399:moveNode` n/a; `store.ts:55:commit` treated as a change: present replaced, future cleared; `tree.ts:344:insertNode` n/a (update is fixed)

### G0050.R (residual): component tree / form document -> record

Anchor `packages/core/src/tree.ts:367:removeNode`. 0 SAME, 0 VARIANT, 13 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:120:form`
- DIFFERENT `packages/core/src/rows.ts:122:keyScopesFor`
- DIFFERENT `packages/core/src/schema.ts:201:toJsonSchema`
- DIFFERENT `packages/core/src/schema.ts:231:objectFor`
- DIFFERENT `packages/core/src/tree.ts:344:insertNode`
- DIFFERENT `packages/core/src/tree.ts:399:moveNode`
- DIFFERENT `packages/core/src/tree.ts:49:findNode`
- DIFFERENT `packages/core/src/tree.ts:59:findParent`
- DIFFERENT `packages/core/src/validation.ts:389:validateForm`
- DIFFERENT `packages/designer/src/store.ts:222:retainActionRefs`
- DIFFERENT `packages/designer/src/store.ts:238:withRoot`
- DIFFERENT `packages/designer/src/store.ts:295:useDesigner`
- DIFFERENT `packages/designer/src/store.ts:55:commit`

Predicted table (sonnet):

- null primary input (root, document, history, children or node): `tree.ts:367:removeNode` null; `tree.ts:399:moveNode` throws TypeError; `tree.ts:49:findNode` undefined; `tree.ts:59:findParent` undefined; `rows.ts:122:keyScopesFor` {form:[]} (assumes formKeysOf(null) is empty); `store.ts:238:withRoot` null doc: throws TypeError; `store.ts:55:commit` null history: throws TypeError; `builders.ts:120:form` null children: throws TypeError; `schema.ts:201:toJsonSchema` null document: throws TypeError; `validation.ts:389:validateForm` throws TypeError (per manifest; depends on isVisible); `store.ts:222:retainActionRefs` throws TypeError; `tree.ts:344:insertNode` null (depends on updateNode); `store.ts:295:useDesigner` null document: throws TypeError; `schema.ts:231:objectFor` throws TypeError
- empty tree or collection (root with children [], no fields or events): `tree.ts:367:removeNode` non-root key: same root; `tree.ts:399:moveNode` non-root key: same root; `tree.ts:49:findNode` non-root key: undefined; `tree.ts:59:findParent` undefined; `rows.ts:122:keyScopesFor` {form: keys from formKeysOf(root)}, no row; `store.ts:238:withRoot` same root: same doc; different root: shallow copy; `store.ts:55:commit` next is present: same history; `builders.ts:120:form` document with heading, introduction, always-visible actions; `schema.ts:201:toJsonSchema` object schema with properties {}; title if name non-empty; `validation.ts:389:validateForm` empty prototype-less object if the root has no failure; `store.ts:222:retainActionRefs` new copy with children [] and no events; `tree.ts:344:insertNode` parent is root: root copy with children [node]; `store.ts:295:useDesigner` DesignerApi with canUndo false, canRedo false; `schema.ts:231:objectFor` {properties:{},required:[]}
- unknown key: `tree.ts:367:removeNode` same root; `tree.ts:399:moveNode` same root; `tree.ts:49:findNode` undefined; `tree.ts:59:findParent` undefined; `rows.ts:122:keyScopesFor` {form}, no row; `store.ts:238:withRoot` n/a; `store.ts:55:commit` n/a; `builders.ts:120:form` unknown id: submit button reads 'Submit'; `schema.ts:201:toJsonSchema` n/a; `validation.ts:389:validateForm` n/a; `store.ts:222:retainActionRefs` missing non-builtin action name: ref removed; `tree.ts:344:insertNode` unknown parent: same root (depends on updateNode); `store.ts:295:useDesigner` unknown selected key: selectedKey undefined; `schema.ts:231:objectFor` n/a
- invalid value specific to the job: `tree.ts:367:removeNode` non-array root.children: same root; `tree.ts:399:moveNode` move into own subtree: same root; `tree.ts:49:findNode` non-object root: undefined; `tree.ts:59:findParent` non-object root: undefined; `rows.ts:122:keyScopesFor` non-object node: skipped by visit; `store.ts:238:withRoot` invalid different root: copied in without validation; `store.ts:55:commit` label equal to history.label: present replaced, past kept, future []; `builders.ts:120:form` last Step has renderWhen: copied to actions unless id is 'dnd-character-sheet'; `schema.ts:201:toJsonSchema` missing or non-object root: properties {}, no title; `validation.ts:389:validateForm` non-list repeater value: NOT_A_LIST unless another non-INVALID_TYPE error is already there; `store.ts:222:retainActionRefs` event with undefined refs: entry removed; `tree.ts:344:insertNode` leaf parent: same root (depends on updateNode); `store.ts:295:useDesigner` document failing validation: used, console warning; `schema.ts:231:objectFor` non-object child: skipped
- key is the root's own key: `tree.ts:367:removeNode` same root; `tree.ts:399:moveNode` same root; `tree.ts:49:findNode` root; `tree.ts:59:findParent` undefined if no descendant shares the key; `rows.ts:122:keyScopesFor` {form}, no row; `store.ts:238:withRoot` n/a; `store.ts:55:commit` n/a; `builders.ts:120:form` n/a; `schema.ts:201:toJsonSchema` n/a; `validation.ts:389:validateForm` n/a; `store.ts:222:retainActionRefs` n/a; `tree.ts:344:insertNode` as parentKey: node appended to root if it has a children array; `store.ts:295:useDesigner` selecting it: selectedNode is root; `schema.ts:231:objectFor` n/a
- duplicate keys: `tree.ts:367:removeNode` first depth-first non-root match removed; `tree.ts:399:moveNode` first match moved, if the other guards pass; `tree.ts:49:findNode` first depth-first match; `tree.ts:59:findParent` parent of first depth-first non-root match; `rows.ts:122:keyScopesFor` first match decides row; `store.ts:238:withRoot` n/a; `store.ts:55:commit` n/a; `builders.ts:120:form` kept as given; `schema.ts:201:toJsonSchema` duplicate data key in one scope: later property overwrites; `validation.ts:389:validateForm` errors at the same address share one entry; `store.ts:222:retainActionRefs` every node processed; `tree.ts:344:insertNode` first matching parent (depends on updateNode); `store.ts:295:useDesigner` selection resolves to first match; `schema.ts:231:objectFor` later property overwrites; required name listed once
- target or node at depth 502 or more: `tree.ts:367:removeNode` same root; `tree.ts:399:moveNode` same root; `tree.ts:49:findNode` undefined; `tree.ts:59:findParent` undefined; `rows.ts:122:keyScopesFor` {form}, no row; `store.ts:238:withRoot` no depth check; `store.ts:55:commit` no depth check; `builders.ts:120:form` no depth check; `schema.ts:201:toJsonSchema` node omitted; `validation.ts:389:validateForm` TOO_DEEP at the first visible node past depth 500; `store.ts:222:retainActionRefs` processed; recursion unbounded; `tree.ts:344:insertNode` same root (depends on updateNode); `store.ts:295:useDesigner` selecting it: selectedKey undefined; `schema.ts:231:objectFor` node skipped
- units, indexes and limits (no time zone handling): `tree.ts:367:removeNode` depth limit MAX_TREE_DEPTH; `tree.ts:399:moveNode` index passed to insertNode; omitted appends; `tree.ts:49:findNode` depth limit MAX_TREE_DEPTH; `tree.ts:59:findParent` depth limit MAX_TREE_DEPTH; `rows.ts:122:keyScopesFor` depth limit MAX_TREE_DEPTH; `store.ts:238:withRoot` none; `store.ts:55:commit` past trimmed to MAX_HISTORY; `builders.ts:120:form` maxWidth 880, gap 24, action gap 12; `schema.ts:201:toJsonSchema` schema dialect DRAFT; `validation.ts:389:validateForm` over MAX_ROWS: TOO_MANY_ROWS unless an error is already there; `store.ts:222:retainActionRefs` none; `tree.ts:344:insertNode` zero-based, clamped; omitted or non-finite appends; `store.ts:295:useDesigner` history limit through commit; `schema.ts:231:objectFor` depth counted from `from`, limit MAX_TREE_DEPTH

### G0050.R.R (residual): component tree / form document -> record

Anchor `packages/core/src/tree.ts:49:findNode`. 0 SAME, 0 VARIANT, 12 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:120:form`
- DIFFERENT `packages/core/src/rows.ts:122:keyScopesFor`
- DIFFERENT `packages/core/src/schema.ts:201:toJsonSchema`
- DIFFERENT `packages/core/src/schema.ts:231:objectFor`
- DIFFERENT `packages/core/src/tree.ts:344:insertNode`
- DIFFERENT `packages/core/src/tree.ts:399:moveNode`
- DIFFERENT `packages/core/src/tree.ts:59:findParent`
- DIFFERENT `packages/core/src/validation.ts:389:validateForm`
- DIFFERENT `packages/designer/src/store.ts:222:retainActionRefs`
- DIFFERENT `packages/designer/src/store.ts:238:withRoot`
- DIFFERENT `packages/designer/src/store.ts:295:useDesigner`
- DIFFERENT `packages/designer/src/store.ts:55:commit`

Predicted table (sonnet):

- null or undefined primary input (root, node, document, history; children for form): `tree.ts:49:findNode` undefined; `tree.ts:59:findParent` undefined; `store.ts:295:useDesigner` render reads no property of the document; the effect passes it to validateDocument (not shown), which decides whether it throws; `schema.ts:231:objectFor` throws TypeError (conditionalKeys, not shown, runs first); `schema.ts:201:toJsonSchema` throws TypeError; `builders.ts:120:form` throws TypeError at children.filter; `rows.ts:122:keyScopesFor` {form: from formKeysOf (not shown)}, no row, if formKeysOf accepts it; `tree.ts:399:moveNode` throws TypeError; `store.ts:238:withRoot` throws TypeError for a null doc; `validation.ts:389:validateForm` depends on isVisible and validateField (not shown); `store.ts:222:retainActionRefs` throws TypeError; `tree.ts:344:insertNode` depends on updateNode (not shown); `store.ts:55:commit` throws TypeError for a null history
- childless plain root (no schema, events or row scope); unknown key; empty children or actions: `tree.ts:49:findNode` undefined; `tree.ts:59:findParent` undefined; `store.ts:295:useDesigner` DesignerApi with document=initial, no selection, canUndo=false, canRedo=false; `schema.ts:231:objectFor` {properties:{}, required:[]}; `schema.ts:201:toJsonSchema` {$schema, type:'object', properties:{}}, plus title if name is non-empty; `builders.ts:120:form` document with heading, introduction and formActions without renderWhen; `rows.ts:122:keyScopesFor` {form}, no row; `tree.ts:399:moveNode` same root; `store.ts:238:withRoot` same doc if root is identical, else shallow copy with the new root; `validation.ts:389:validateForm` empty prototype-less object; `store.ts:222:retainActionRefs` new copy of the node without children or events; `tree.ts:344:insertNode` unchanged for an unknown parent (via updateNode, not shown); `store.ts:55:commit` same history if next is present; otherwise present=next, present pushed to past unless labels match, future=[]
- key equals the root's key (unique): `tree.ts:49:findNode` root; `tree.ts:59:findParent` undefined; `store.ts:295:useDesigner` no key argument; selecting it later gives selectedKey=root key; `schema.ts:231:objectFor` no key argument; shape of the tree; `schema.ts:201:toJsonSchema` no key argument; schema of the document; `builders.ts:120:form` no key argument; built document; `rows.ts:122:keyScopesFor` {form}, no row; `tree.ts:399:moveNode` same root; `store.ts:238:withRoot` no key argument; identity check only; `validation.ts:389:validateForm` no key argument; errors for the tree; `store.ts:222:retainActionRefs` no key argument; filtered copy; `tree.ts:344:insertNode` as parentKey: node inserted if root has a children array, else unchanged; `store.ts:55:commit` no key argument; history update
- key names a direct child (unique): `tree.ts:49:findNode` the child; `tree.ts:59:findParent` root; `store.ts:295:useDesigner` no key argument; selecting it later gives selectedNode=child; `schema.ts:231:objectFor` no key argument; includes the child if it is a field; `schema.ts:201:toJsonSchema` no key argument; includes the child if it is a field; `builders.ts:120:form` no key argument; child placed between introduction and actions; `rows.ts:122:keyScopesFor` {form,row} if root is a row scope, else {form}; `tree.ts:399:moveNode` child moved if the new parent exists, has a children array and is outside the child's subtree; else same root; `store.ts:238:withRoot` no key argument; identity check only; `validation.ts:389:validateForm` no key argument; child validated if visible; `store.ts:222:retainActionRefs` no key argument; child filtered recursively; `tree.ts:344:insertNode` as parentKey: inserted if the child has a children array, else unchanged; `store.ts:55:commit` no key argument; history update
- duplicate keys: `tree.ts:49:findNode` first depth-first preorder match; `tree.ts:59:findParent` parent of the first preorder descendant match; `store.ts:295:useDesigner` accepted; warns if validateDocument (not shown) reports it; `schema.ts:231:objectFor` later duplicate data key overwrites the property; `schema.ts:201:toJsonSchema` later duplicate data key overwrites the property; `builders.ts:120:form` duplicates kept unchanged; `rows.ts:122:keyScopesFor` scope of the first preorder match; `tree.ts:399:moveNode` selects first matches via findNode; result also depends on removeNode and updateNode (not shown); `store.ts:238:withRoot` no effect; `validation.ts:389:validateForm` errors at the same address share one entry; `store.ts:222:retainActionRefs` no effect; every node filtered; `tree.ts:344:insertNode` depends on updateNode (not shown); `store.ts:55:commit` no effect
- depth boundary: target or node at depth 501: `tree.ts:49:findNode` undefined; `tree.ts:59:findParent` returns its depth-500 parent; `store.ts:295:useDesigner` no bound of its own; selecting that key yields no selection via findNode; `schema.ts:231:objectFor` with a non-field root and from=0, included because root's children start at depth 0; `schema.ts:201:toJsonSchema` as objectFor: included for a non-field, non-row root; `builders.ts:120:form` children kept without traversal; `rows.ts:122:keyScopesFor` not matched; no row; `tree.ts:399:moveNode` same root; `store.ts:238:withRoot` no traversal; `validation.ts:389:validateForm` TOO_DEEP at that node if reached and visible; `store.ts:222:retainActionRefs` processed; recursion is unbounded; `tree.ts:344:insertNode` depends on updateNode (not shown); `store.ts:55:commit` no traversal
- time zone or units: `tree.ts:49:findNode` MAX_TREE_DEPTH; no time zone; `tree.ts:59:findParent` MAX_TREE_DEPTH; no time zone; `store.ts:295:useDesigner` history limit applied through commit; `schema.ts:231:objectFor` MAX_TREE_DEPTH; `schema.ts:201:toJsonSchema` DRAFT schema identifier; `builders.ts:120:form` maxWidth 880, gap 24, action gap 12; `rows.ts:122:keyScopesFor` MAX_TREE_DEPTH; `tree.ts:399:moveNode` index passed to insertNode, zero-based; `store.ts:238:withRoot` none; `validation.ts:389:validateForm` MAX_TREE_DEPTH and MAX_ROWS; `store.ts:222:retainActionRefs` none; `tree.ts:344:insertNode` zero-based index, clamped; non-finite appends; `store.ts:55:commit` past capped at MAX_HISTORY

### G0050.R.R.R (residual): component tree / form document -> record

Anchor `packages/core/src/tree.ts:344:insertNode`. 0 SAME, 0 VARIANT, 11 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:120:form`
- DIFFERENT `packages/core/src/rows.ts:122:keyScopesFor`
- DIFFERENT `packages/core/src/schema.ts:201:toJsonSchema`
- DIFFERENT `packages/core/src/schema.ts:231:objectFor`
- DIFFERENT `packages/core/src/tree.ts:399:moveNode`
- DIFFERENT `packages/core/src/tree.ts:59:findParent`
- DIFFERENT `packages/core/src/validation.ts:389:validateForm`
- DIFFERENT `packages/designer/src/store.ts:222:retainActionRefs`
- DIFFERENT `packages/designer/src/store.ts:238:withRoot`
- DIFFERENT `packages/designer/src/store.ts:295:useDesigner`
- DIFFERENT `packages/designer/src/store.ts:55:commit`

Predicted table (sonnet):

- null or undefined primary input: `tree.ts:344:insertNode` root returned unchanged per manifest (updateNode not shown); `tree.ts:59:findParent` undefined; `store.ts:55:commit` null history: throws TypeError; `rows.ts:122:keyScopesFor` {form:[]} per manifest (formKeysOf not shown); `store.ts:238:withRoot` null doc: throws TypeError; `builders.ts:120:form` null children: throws TypeError; `validation.ts:389:validateForm` throws TypeError per manifest (isVisible not shown); `schema.ts:231:objectFor` throws TypeError (possibly first inside conditionalKeys, not shown); `store.ts:295:useDesigner` throws TypeError; `store.ts:222:retainActionRefs` null node: throws TypeError; `schema.ts:201:toJsonSchema` null document: throws TypeError; `tree.ts:399:moveNode` throws TypeError
- empty or minimal valid input: `tree.ts:344:insertNode` parent with children [] gets [node]; `tree.ts:59:findParent` childless root: undefined; `store.ts:55:commit` new next with no label: present appended to past, future [], no label; `rows.ts:122:keyScopesFor` childless root: {form:formKeysOf(root)}, no row; `store.ts:238:withRoot` identical root: same document; `builders.ts:120:form` children []: heading, introduction, actions with no renderWhen; `validation.ts:389:validateForm` childless root with no failure: empty prototype-less object; `schema.ts:231:objectFor` childless non-field root: {properties:{},required:[]}; `store.ts:295:useDesigner` valid minimal document: API with canUndo false, canRedo false, no selection; `store.ts:222:retainActionRefs` no children or events: shallow copy without events; `schema.ts:201:toJsonSchema` fieldless non-repeater root: object schema with properties {}, title if name non-empty, no required; `tree.ts:399:moveNode` childless root, other key: root unchanged
- invalid or unknown reference: `tree.ts:344:insertNode` unknown parent: unchanged (via updateNode); leaf parent: unchanged; `tree.ts:59:findParent` unknown key or root's own key: undefined (assuming unique keys); `store.ts:55:commit` next identical to present: same history; `rows.ts:122:keyScopesFor` unknown node key: {form}, no row; `store.ts:238:withRoot` any different root: shallow copy with it, unvalidated; `builders.ts:120:form` unknown ordinary id: submit button text 'Submit'; `validation.ts:389:validateForm` visible repeater with non-list value: NOT_A_LIST at its address unless a non-INVALID_TYPE error is already there; `schema.ts:231:objectFor` non-object child skipped; `store.ts:295:useDesigner` document failing validation: used anyway, console warning; `store.ts:222:retainActionRefs` missing non-builtin action ref removed; emptied events omitted; `schema.ts:201:toJsonSchema` missing or non-object root: {$schema:DRAFT,type:'object',properties:{}}, no title; `tree.ts:399:moveNode` root key, unknown node or parent, leaf parent, or own subtree: root unchanged
- tree depth beyond MAX_TREE_DEPTH: `tree.ts:344:insertNode` depends on updateNode (not shown); `tree.ts:59:findParent` nodes past the bound not searched; undefined if no earlier hit; `store.ts:55:commit` not applicable: tree not walked; `rows.ts:122:keyScopesFor` over-deep nodes not visited by this walk; `store.ts:238:withRoot` not applicable: tree not walked; `builders.ts:120:form` not applicable: only direct children filtered; `validation.ts:389:validateForm` visible over-deep node: TOO_DEEP unless address already has an error; `schema.ts:231:objectFor` over-deep nodes skipped; `store.ts:295:useDesigner` depends on tree helpers (not shown); `store.ts:222:retainActionRefs` no bound: recurses all levels; extreme depth can overflow the stack; `schema.ts:201:toJsonSchema` over-deep nodes omitted via objectFor; `tree.ts:399:moveNode` depends on findNode, pathTo, removeNode, updateNode (not shown)
- index or count limits: `tree.ts:344:insertNode` omitted or non-finite index appends; negative becomes 0; too large appends; `tree.ts:59:findParent` no count limit; `store.ts:55:commit` past trimmed to newest MAX_HISTORY entries on push; `rows.ts:122:keyScopesFor` no count limit; first matching key wins; `store.ts:238:withRoot` none; `builders.ts:120:form` last Step child supplies actions.renderWhen, except for id 'dnd-character-sheet'; `validation.ts:389:validateForm` more than MAX_ROWS rows: TOO_MANY_ROWS unless address already has an error; rows not visited; `schema.ts:231:objectFor` later duplicate data key overwrites; required names not duplicated; `store.ts:295:useDesigner` history capped through commit at MAX_HISTORY; `store.ts:222:retainActionRefs` no count limit; `schema.ts:201:toJsonSchema` no count limit; `tree.ts:399:moveNode` index passed to insertNode, applied after removal; omitted or non-finite appends
- time zone or units: `tree.ts:344:insertNode` zero-based index; no time zone; `tree.ts:59:findParent` depth in tree levels; no time zone; `store.ts:55:commit` history entries; no time zone; `rows.ts:122:keyScopesFor` depth in tree levels; no time zone; `store.ts:238:withRoot` none; `builders.ts:120:form` maxWidth 880, gap 24, action gap 12; no time zone; `validation.ts:389:validateForm` row count and tree depth; any time handling is in unshown helpers; `schema.ts:231:objectFor` depth in tree levels; no time zone; `store.ts:295:useDesigner` history entries; no time zone; `store.ts:222:retainActionRefs` none; `schema.ts:201:toJsonSchema` $schema is DRAFT (2020-12 per manifest); no time zone; `tree.ts:399:moveNode` zero-based index; no time zone

### G0050.R.R.R.R (residual): component tree / form document -> record

Anchor `packages/core/src/tree.ts:59:findParent`. 0 SAME, 0 VARIANT, 10 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:120:form`
- DIFFERENT `packages/core/src/rows.ts:122:keyScopesFor`
- DIFFERENT `packages/core/src/schema.ts:201:toJsonSchema`
- DIFFERENT `packages/core/src/schema.ts:231:objectFor`
- DIFFERENT `packages/core/src/tree.ts:399:moveNode`
- DIFFERENT `packages/core/src/validation.ts:389:validateForm`
- DIFFERENT `packages/designer/src/store.ts:222:retainActionRefs`
- DIFFERENT `packages/designer/src/store.ts:238:withRoot`
- DIFFERENT `packages/designer/src/store.ts:295:useDesigner`
- DIFFERENT `packages/designer/src/store.ts:55:commit`

Predicted table (sonnet):

- null primary input (document, root, node or history; children for form): `tree.ts:59:findParent` undefined; `store.ts:238:withRoot` throws TypeError; `schema.ts:201:toJsonSchema` throws TypeError; `tree.ts:399:moveNode` throws TypeError; `store.ts:222:retainActionRefs` throws TypeError; `builders.ts:120:form` throws TypeError at children.filter; `store.ts:295:useDesigner` render does not dereference it and returns an API with document null; the mount effect's result depends on validateDocument(null); `validation.ts:389:validateForm` throws TypeError (expected from isVisible or node.key; helper not shown); `rows.ts:122:keyScopesFor` {form:[]} (assumes formKeysOf accepts null); `store.ts:55:commit` throws TypeError; `schema.ts:231:objectFor` throws TypeError
- minimal input (childless non-field root with no events, or empty children): `tree.ts:59:findParent` undefined; `store.ts:238:withRoot` same document if root is identical; `schema.ts:201:toJsonSchema` draft 2020-12 object schema with properties {}, title if name is non-empty; `tree.ts:399:moveNode` root unchanged for an unknown key; `store.ts:222:retainActionRefs` new shallow copy of the node without events; `builders.ts:120:form` document with heading, introduction and action buttons; `store.ts:295:useDesigner` API with that document, no selection, canUndo false, canRedo false; `validation.ts:389:validateForm` empty prototype-less object; `rows.ts:122:keyScopesFor` {form:[]}; `store.ts:55:commit` same history if next is present; `schema.ts:231:objectFor` {properties:{},required:[]}
- invalid or unmatched input (case stated in each cell): `tree.ts:59:findParent` unknown key: undefined; `store.ts:238:withRoot` different unvalidated root: shallow document copy holding it; `schema.ts:201:toJsonSchema` non-object root: schema with properties {} and no title; `tree.ts:399:moveNode` unknown node or parent: root unchanged; `store.ts:222:retainActionRefs` ref to missing non-builtin action: removed; `builders.ts:120:form` unknown id: button text 'Submit'; `store.ts:295:useDesigner` document failing validation: used, with console warning from the mount effect; `validation.ts:389:validateForm` non-list repeater value on a visible node: NOT_A_LIST at its address; `rows.ts:122:keyScopesFor` unmatched key: {form} only; `store.ts:55:commit` new document with matching label: present replaced, past kept, future cleared; `schema.ts:231:objectFor` duplicate data key: later property overwrites
- root's own key (key-taking functions) or the same root/document: `tree.ts:59:findParent` undefined, assuming keys are unique; `store.ts:238:withRoot` same document; `schema.ts:201:toJsonSchema` not applicable: no key input; `tree.ts:399:moveNode` root unchanged; `store.ts:222:retainActionRefs` not applicable: no key input; `builders.ts:120:form` not applicable: no key input; `store.ts:295:useDesigner` not applicable: no key input; `validation.ts:389:validateForm` not applicable: no key input; `rows.ts:122:keyScopesFor` {form} without row; `store.ts:55:commit` same history when next is present; `schema.ts:231:objectFor` not applicable: no key input
- tree deeper than 500 levels: `tree.ts:59:findParent` does not search past the bound; a match only there gives undefined; `store.ts:238:withRoot` no walk; same document or shallow copy; `schema.ts:201:toJsonSchema` over-deep nodes omitted through objectFor; `tree.ts:399:moveNode` depends on findNode, pathTo, removeNode and insertNode (not shown); `store.ts:222:retainActionRefs` no bound; recurses all levels and can overflow the stack if deep enough; `builders.ts:120:form` no deep walk; children placed as given; `store.ts:295:useDesigner` no depth check in render; depends on helpers; `validation.ts:389:validateForm` TOO_DEEP at the first visible over-deep node; `rows.ts:122:keyScopesFor` over-deep nodes not matched; no row for them; `store.ts:55:commit` no walk; history updated as usual; `schema.ts:231:objectFor` over-deep nodes skipped
- units and limits (no function handles time zones): `tree.ts:59:findParent` depth limit 500; `store.ts:238:withRoot` none; `schema.ts:201:toJsonSchema` JSON Schema draft 2020-12; `tree.ts:399:moveNode` zero-based index; omitted appends; `store.ts:222:retainActionRefs` none; `builders.ts:120:form` max width 880, gap 24, action gap 12; `store.ts:295:useDesigner` history cap applied by commit (100 per manifest); `validation.ts:389:validateForm` row cap MAX_ROWS (5000 per manifest), depth 500; `rows.ts:122:keyScopesFor` depth limit MAX_TREE_DEPTH; `store.ts:55:commit` past capped at MAX_HISTORY (100 per manifest); `schema.ts:231:objectFor` depth limit MAX_TREE_DEPTH

### G0050.R.R.R.R.R (residual): component tree / form document -> record

Unjudged: `apps/playground/src/examples/builders.ts:120:form`, `packages/core/src/rows.ts:122:keyScopesFor`, `packages/core/src/schema.ts:201:toJsonSchema`, `packages/core/src/schema.ts:231:objectFor`, `packages/core/src/tree.ts:399:moveNode`, `packages/core/src/validation.ts:389:validateForm`, `packages/designer/src/store.ts:222:retainActionRefs`, `packages/designer/src/store.ts:238:withRoot`, `packages/designer/src/store.ts:295:useDesigner`, `packages/designer/src/store.ts:55:commit`

### G0051 (group): component type definition -> boolean

Anchor `packages/designer/src/presets.ts:72:supports`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:350:addComponent`

Predicted table (sonnet):

- empty props, children or optional arguments: `presets.ts:72:supports` true if type is known and data type rule passes; `store.ts:350:addComponent` no parentKey or index: inserts via containerFor; true if the root changes
- null primary input: `presets.ts:72:supports` throws TypeError; `store.ts:350:addComponent` depends on instantiate (source not shown)
- unknown type or failed instantiation: `presets.ts:72:supports` false; `store.ts:350:addComponent` false if instantiate returns nothing
- children under a non-container or leaf parent: `presets.ts:72:supports` false; `store.ts:350:addComponent` containerFor picks the parent used; true if the root changes
- valid input: `presets.ts:72:supports` true, no side effects; `store.ts:350:addComponent` true; commits and selects the new node
- time zone or units: `presets.ts:72:supports` none; `store.ts:350:addComponent` none

### G0052 (group): component type definition -> collection

Anchor `packages/core/src/kit.ts:104:componentsOf`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `packages/core/src/kit.ts:117:indexKit`
- DIFFERENT `packages/core/src/kit.ts:126:groupKit`
- DIFFERENT `packages/designer/src/panels/Binding.tsx:29:modesFor`
- DIFFERENT `packages/designer/src/presets.ts:89:availablePresets`

Predicted table (sonnet):

- null or undefined input: `kit.ts:104:componentsOf` []; `kit.ts:117:indexKit` empty Map; `kit.ts:126:groupKit` []; `presets.ts:89:availablePresets` presets supported by an empty Map; `Binding.tsx:29:modesFor` throws TypeError
- empty object, or kit with empty components: `kit.ts:104:componentsOf` []; `kit.ts:117:indexKit` empty Map; `kit.ts:126:groupKit` []; `presets.ts:89:availablePresets` presets supported by an empty Map; `Binding.tsx:29:modesFor` ['static','computed']
- unusable entries (null, empty type): `kit.ts:104:componentsOf` dropped; `kit.ts:117:indexKit` not indexed; `kit.ts:126:groupKit` not grouped; `presets.ts:89:availablePresets` entries do not count toward support; `Binding.tsx:29:modesFor` ['static','computed']
- duplicate types: `kit.ts:104:componentsOf` both kept; `kit.ts:117:indexKit` first only; `kit.ts:126:groupKit` first only, if not root; `presets.ts:89:availablePresets` support judged on first; `Binding.tsx:29:modesFor` ['static','computed']
- root component: `kit.ts:104:componentsOf` kept; `kit.ts:117:indexKit` indexed; `kit.ts:126:groupKit` skipped; `presets.ts:89:availablePresets` present in definitions; result depends on supports; `Binding.tsx:29:modesFor` ['static','computed']
- schema {computable:false,localizable:true,conditional:true}: `kit.ts:104:componentsOf` []; `kit.ts:117:indexKit` empty Map; `kit.ts:126:groupKit` []; `presets.ts:89:availablePresets` presets supported by an empty Map; `Binding.tsx:29:modesFor` ['static','i18n','condition']

### G0052.R (residual): component type definition -> collection

Anchor `packages/core/src/kit.ts:117:indexKit`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/kit.ts:126:groupKit`
- DIFFERENT `packages/designer/src/panels/Binding.tsx:29:modesFor`
- DIFFERENT `packages/designer/src/presets.ts:89:availablePresets`

Predicted table (sonnet):

- null or undefined input: `kit.ts:117:indexKit` depends on componentsOf (not shown); `Binding.tsx:29:modesFor` throws TypeError; `kit.ts:126:groupKit` depends on indexKit/componentsOf (not shown); `presets.ts:89:availablePresets` depends on indexKit/componentsOf (not shown)
- empty input (kit with no components; for modesFor, schema {}): `kit.ts:117:indexKit` empty Map; `Binding.tsx:29:modesFor` ['static','computed']; `kit.ts:126:groupKit` []; `presets.ts:89:availablePresets` [] (per manifest; supports not shown)
- duplicate component type (kit): `kit.ts:117:indexKit` Map keeps the first; `Binding.tsx:29:modesFor` ['static','computed'] (kit has no schema flags); `kit.ts:126:groupKit` only the first is grouped; `presets.ts:89:availablePresets` presets judged against the first definition
- root component (kit): `kit.ts:117:indexKit` included; `Binding.tsx:29:modesFor` ['static','computed']; `kit.ts:126:groupKit` excluded; `presets.ts:89:availablePresets` present in definitions; result depends on supports
- schema {computable:false, localizable:true, conditional:true}: `kit.ts:117:indexKit` not a kit; depends on componentsOf; `Binding.tsx:29:modesFor` ['static','i18n','condition']; `kit.ts:126:groupKit` not a kit; depends on componentsOf; `presets.ts:89:availablePresets` not a kit; depends on componentsOf

### G0052.R.R (residual): component type definition -> collection

Anchor `packages/core/src/kit.ts:126:groupKit`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:29:modesFor`
- DIFFERENT `packages/designer/src/presets.ts:89:availablePresets`

Predicted table (sonnet):

- empty (kit with no components / schema {}): `kit.ts:126:groupKit` []; `Binding.tsx:29:modesFor` ['static','computed']; `presets.ts:89:availablePresets` presets that supports() accepts against an empty index, expected [] (supports not shown)
- null or undefined argument: `kit.ts:126:groupKit` depends on indexKit/componentsOf (not shown); `Binding.tsx:29:modesFor` throws TypeError; `presets.ts:89:availablePresets` depends on indexKit (not shown)
- unusable, root or duplicate components / non-boolean schema flags: `kit.ts:126:groupKit` root skipped; components not resolved by indexKit skipped; `Binding.tsx:29:modesFor` computed omitted only if computable === false; i18n and condition added if truthy; `presets.ts:89:availablePresets` unsupported presets omitted
- time zone or units: `kit.ts:126:groupKit` none; `Binding.tsx:29:modesFor` none; `presets.ts:89:availablePresets` none

### G0052.R.R.R (residual): component type definition -> collection

Anchor `packages/designer/src/presets.ts:89:availablePresets`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:29:modesFor`

Predicted table (sonnet):

- empty kit or schema: `presets.ts:89:availablePresets` [] (per manifest); `Binding.tsx:29:modesFor` ['static','computed']
- null or undefined: `presets.ts:89:availablePresets` depends on indexKit; `Binding.tsx:29:modesFor` TypeError
- unsupported preset / computable false: `presets.ts:89:availablePresets` unsupported preset omitted; `Binding.tsx:29:modesFor` 'computed' omitted
- full support / all flags truthy: `presets.ts:89:availablePresets` all PRESETS; `Binding.tsx:29:modesFor` ['static','computed','i18n','condition'] when computable is not false

### G0053 (group, counted): component type definition -> record

Anchor `packages/core/src/factory.ts:28:instantiate`. 0 SAME, 3 VARIANT, 1 DIFFERENT.

- VARIANT `apps/playground/src/examples/builders.ts:27:field`
- VARIANT `apps/playground/src/examples/builders.ts:5:node`
- VARIANT `packages/designer/src/presets.ts:107:build`
- DIFFERENT `apps/playground/src/examples/builders.ts:51:number`

Predicted table (sonnet):

- empty type: `factory.ts:28:instantiate` undefined; `builders.ts:27:field` throws Error (unknown component); `builders.ts:5:node` throws Error (unknown component); `presets.ts:107:build` undefined; `builders.ts:51:number` n/a (type fixed to NumberField)
- unknown type: `factory.ts:28:instantiate` builds a node from any supplied definition with a non-empty string type; `builders.ts:27:field` throws Error; `builders.ts:5:node` throws Error; `presets.ts:107:build` undefined; `builders.ts:51:number` n/a
- null first argument: `factory.ts:28:instantiate` TypeError; `builders.ts:27:field` throws Error (unknown component); `builders.ts:5:node` throws Error (unknown component); `presets.ts:107:build` TypeError; `builders.ts:51:number` key null stored unchecked
- component without data schema: `factory.ts:28:instantiate` node without schema; `builders.ts:27:field` throws 'Not a field'; `builders.ts:5:node` node without schema; `presets.ts:107:build` node without schema; `builders.ts:51:number` n/a (NumberField)
- throwing defaultRenderWhen: `factory.ts:28:instantiate` node without renderWhen; `builders.ts:27:field` field without renderWhen; `builders.ts:5:node` node without renderWhen; `presets.ts:107:build` node without renderWhen; `builders.ts:51:number` field without renderWhen
- no overrides: `factory.ts:28:instantiate` generated key, default props, validations [] if data-bound; `builders.ts:27:field` given key and label, validations []; `builders.ts:5:node` given key, default props; `presets.ts:107:build` generated key, default props plus recipe.props; `builders.ts:51:number` given key and label, [min 0]
- caller values {label:'X'}: `factory.ts:28:instantiate` cannot pass; default props only; `builders.ts:27:field` label 'X' overrides the label argument; `builders.ts:5:node` label 'X'; `presets.ts:107:build` label 'X' via recipe.props; `builders.ts:51:number` cannot pass arbitrary values; label from argument
- rules or min/max supplied: `factory.ts:28:instantiate` cannot pass; validations []; `builders.ts:27:field` copies of supplied rules; `builders.ts:5:node` cannot pass; validations [] if data-bound; `presets.ts:107:build` cannot pass; validations [] if data-bound; `builders.ts:51:number` min and max rules; min>max accepted, max 0 kept
- a child fails to build: `factory.ts:28:instantiate` no child input; `builders.ts:27:field` no child input; `builders.ts:5:node` children are prebuilt and stored as given; `presets.ts:107:build` undefined; `builders.ts:51:number` no child input
- Heading units: `factory.ts:28:instantiate` no CSS added; `builders.ts:27:field` throws if Heading has no schema; `builders.ts:5:node` CSS 32px for h1, otherwise 24px; `presets.ts:107:build` no CSS added; `builders.ts:51:number` n/a

### G0054 (group): free text entry -> text

Anchor `packages/designer/src/clipboard.ts:8:copyText`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:309:coerce`

Predicted table (sonnet):

- empty string: `clipboard.ts:8:copyText` 'copied', 'refused' or 'unavailable' depending on the clipboard; `ConditionEditor.tsx:309:coerce` ''
- null or undefined: `clipboard.ts:8:copyText` passed to writeText; 'copied', 'refused' or 'unavailable'; `ConditionEditor.tsx:309:coerce` throws TypeError
- '0': `clipboard.ts:8:copyText` writes '0'; resolves an outcome; `ConditionEditor.tsx:309:coerce` number 0
- '007': `clipboard.ts:8:copyText` writes '007'; resolves an outcome; `ConditionEditor.tsx:309:coerce` '007'
- malformed JSON '{a': `clipboard.ts:8:copyText` writes '{a'; resolves an outcome; `ConditionEditor.tsx:309:coerce` '{a'
- no clipboard API, text 'true': `clipboard.ts:8:copyText` 'unavailable'; `ConditionEditor.tsx:309:coerce` true

### G0055 (group, counted): error / message text -> none

Anchor `packages/core/src/tree.ts:578:malformed`. 1 SAME, 0 VARIANT, 3 DIFFERENT.

- SAME `apps/demo-server/src/index.ts:123:fault`
- DIFFERENT `packages/designer/src/announce.ts:19:announce`
- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:69:refuse`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:486:setMessage`

Predicted table (sonnet):

- empty string: `tree.ts:578:malformed` pushes {code:'malformed',message:''}; `index.ts:123:fault` pushes {code:'malformed',message:''}; `Rules.tsx:486:setMessage` onChange(rule with message:''); `DocumentDialog.tsx:69:refuse` setErrors(''); counter+1; `announce.ts:19:announce` setText('')
- undefined: `tree.ts:578:malformed` pushes {code:'malformed',message:undefined}; `index.ts:123:fault` pushes {code:'malformed',message:undefined}; `Rules.tsx:486:setMessage` onChange(rule without message); `DocumentDialog.tsx:69:refuse` setErrors(undefined); counter+1; `announce.ts:19:announce` setText(undefined)
- null: `tree.ts:578:malformed` pushes {code:'malformed',message:null}; `index.ts:123:fault` pushes {code:'malformed',message:null}; `Rules.tsx:486:setMessage` onChange(rule with message:null); `DocumentDialog.tsx:69:refuse` setErrors(null); counter+1; `announce.ts:19:announce` setText(null)
- ordinary string 'x': `tree.ts:578:malformed` pushes {code:'malformed',message:'x'}; `index.ts:123:fault` pushes {code:'malformed',message:'x'}; `Rules.tsx:486:setMessage` onChange(rule with message:'x'); `DocumentDialog.tsx:69:refuse` setErrors('x'); counter+1; `announce.ts:19:announce` setText('x')
- same non-empty message as the one already current: `tree.ts:578:malformed` pushes a second entry; `index.ts:123:fault` pushes a second entry; `Rules.tsx:486:setMessage` onChange(new rule object, same message); `DocumentDialog.tsx:69:refuse` setErrors(same); counter+1; `announce.ts:19:announce` setText(message + zero-width space)
- empty array []: `tree.ts:578:malformed` pushes {code:'malformed',message:[]}; `index.ts:123:fault` pushes {code:'malformed',message:[]}; `Rules.tsx:486:setMessage` onChange(rule with message:[]); `DocumentDialog.tsx:69:refuse` clears errors; counter+1; `announce.ts:19:announce` setText([])

### G0055.R (residual): error / message text -> none

Anchor `packages/designer/src/announce.ts:19:announce`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:69:refuse`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:486:setMessage`

Predicted table (sonnet):

- empty string: `announce.ts:19:announce` setText(''); `Rules.tsx:486:setMessage` onChange({...rule, message: ''}); `DocumentDialog.tsx:69:refuse` setErrors(''); refusals +1
- empty array: `announce.ts:19:announce` setText([]); `Rules.tsx:486:setMessage` onChange({...rule, message: []}); `DocumentDialog.tsx:69:refuse` setErrors([]); refusals +1
- undefined: `announce.ts:19:announce` setText(undefined), assuming the shown text is a string; `Rules.tsx:486:setMessage` onChange(rule without message); `DocumentDialog.tsx:69:refuse` setErrors(undefined); refusals +1
- null: `announce.ts:19:announce` setText(null), assuming the shown text is a string; `Rules.tsx:486:setMessage` onChange({...rule, message: null}); `DocumentDialog.tsx:69:refuse` setErrors(null); refusals +1
- same value as last time: `announce.ts:19:announce` non-empty text equal to shown text: setText(message + U+200B); `Rules.tsx:486:setMessage` onChange with a new rule object holding the same message; `DocumentDialog.tsx:69:refuse` setErrors(same list); refusals +1
- time zone or units: `announce.ts:19:announce` none; `Rules.tsx:486:setMessage` none; `DocumentDialog.tsx:69:refuse` none

### G0055.R.R (residual): error / message text -> none

Anchor `packages/designer/src/panels/Rules.tsx:486:setMessage`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:69:refuse`

Predicted table (sonnet):

- undefined: `Rules.tsx:486:setMessage` onChange(rule without message); `DocumentDialog.tsx:69:refuse` errors set to undefined; refusal count +1
- null: `Rules.tsx:486:setMessage` onChange({...rule, message: null}); `DocumentDialog.tsx:69:refuse` errors set to null; refusal count +1
- empty string or empty list: `Rules.tsx:486:setMessage` onChange({...rule, message: ''}) or message: []; `DocumentDialog.tsx:69:refuse` errors set to '' or []; refusal count +1
- non-empty value: `Rules.tsx:486:setMessage` onChange({...rule, message: value}); `DocumentDialog.tsx:69:refuse` errors set to the value; refusal count +1

### G0056 (group): error / message text -> record

Anchor `packages/kit-mui/src/renderers.tsx:55:alertWhenError`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/renderer/src/index.tsx:268:getDerivedStateFromError`

Predicted table (sonnet):

- no argument / undefined: `renderers.tsx:55:alertWhenError` {}; `index.tsx:268:getDerivedStateFromError` {failed:true}
- null: `renderers.tsx:55:alertWhenError` {}; `index.tsx:268:getDerivedStateFromError` {failed:true}
- empty string: `renderers.tsx:55:alertWhenError` {}; `index.tsx:268:getDerivedStateFromError` {failed:true}
- whitespace string: `renderers.tsx:55:alertWhenError` {role:'alert'}; `index.tsx:268:getDerivedStateFromError` {failed:true}
- non-empty string: `renderers.tsx:55:alertWhenError` {role:'alert'}; `index.tsx:268:getDerivedStateFromError` {failed:true}
- Error object: `renderers.tsx:55:alertWhenError` {role:'alert'}; `index.tsx:268:getDerivedStateFromError` {failed:true}

### G0057 (group, counted): event handler wiring -> none

Anchor `packages/designer/src/store.ts:604:setNodeEvents`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- VARIANT `packages/designer/src/panels/Actions.tsx:160:write`
- DIFFERENT `packages/core/src/tree.ts:933:visitEvents`
- DIFFERENT `packages/renderer/src/index.tsx:685:dispatch`

Predicted table (sonnet):

- events/refs undefined: `store.ts:604:setNodeEvents` removes events from node; `Actions.tsx:160:write` that event is dropped; other populated events kept; `tree.ts:933:visitEvents` returns, no error; `index.tsx:685:dispatch` returns, nothing run
- null events/refs: `store.ts:604:setNodeEvents` removes events from node; `Actions.tsx:160:write` that event is dropped; others kept; `tree.ts:933:visitEvents` records 'events must be an object'; `index.tsx:685:dispatch` returns, nothing run
- empty map or empty list: `store.ts:604:setNodeEvents` {} removes events; `Actions.tsx:160:write` [] drops that event only; others kept; `tree.ts:933:visitEvents` no error; `index.tsx:685:dispatch` returns, nothing run
- non-array refs: `store.ts:604:setNodeEvents` entry dropped; `Actions.tsx:160:write` entry dropped; others kept; `tree.ts:933:visitEvents` records 'must map each event to an array'; `index.tsx:685:dispatch` returns, nothing run
- one valid event while node has another: `store.ts:604:setNodeEvents` stores only the supplied map; the other is removed; `Actions.tsx:160:write` stores both; `tree.ts:933:visitEvents` no error, nothing stored; `index.tsx:685:dispatch` runs the dispatched event's actions; reports error or effects
- unknown event name with non-empty refs: `store.ts:604:setNodeEvents` stored; `Actions.tsx:160:write` stored; `tree.ts:933:visitEvents` records unknown-event error; `index.tsx:685:dispatch` runs the refs
- a node key other than the current node: `store.ts:604:setNodeEvents` writes to that node; `Actions.tsx:160:write` cannot; always writes node.key; `tree.ts:933:visitEvents` key used only in error messages; `index.tsx:685:dispatch` takes the node itself; invocation carries its key

### G0057.R (residual): event handler wiring -> none

Anchor `packages/core/src/tree.ts:933:visitEvents`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/renderer/src/index.tsx:685:dispatch`

Predicted table (sonnet):

- events undefined: `tree.ts:933:visitEvents` returns; no error; `index.tsx:685:dispatch` returns; no action
- events null: `tree.ts:933:visitEvents` malformed: events must be an object; `index.tsx:685:dispatch` returns; no action
- events empty object: `tree.ts:933:visitEvents` no error; `index.tsx:685:dispatch` returns; no action
- event refs empty array: `tree.ts:933:visitEvents` no error for a known event; `index.tsx:685:dispatch` returns; no action
- event refs not an array: `tree.ts:933:visitEvents` malformed: must map each event to an array (unknown event reports that instead); `index.tsx:685:dispatch` returns; no action
- unknown event name: `tree.ts:933:visitEvents` malformed: not an event this library raises; `index.tsx:685:dispatch` no name check; runs that event's refs if a non-empty array
- ref not an object: `tree.ts:933:visitEvents` malformed: not an action reference; `index.tsx:685:dispatch` passed to runActions; outcome decided there
- code ref to undefined action: `tree.ts:933:visitEvents` pushes unknown-action error; `index.tsx:685:dispatch` passed to runActions; onActionError if result not ok
- valid refs: `tree.ts:933:visitEvents` no error; nothing executed; `index.tsx:685:dispatch` runs actions; onEffects if effects non-empty
- time zone or units: `tree.ts:933:visitEvents` none; `index.tsx:685:dispatch` none

### G0058 (group): validation rule -> boolean

Anchor `packages/designer/src/panels/Rules.tsx:83:usable`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:190:guardPasses`
- DIFFERENT `packages/core/src/validation.ts:264:measurable`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:244:isNumeric`

Predicted table (sonnet):

- 0: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false; `validation.ts:264:measurable` true
- 5: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` unreadableTag fallback (true); `Rules.tsx:244:isNumeric` false; `validation.ts:264:measurable` true
- null or undefined: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` TypeError; `validation.ts:264:measurable` false
- empty string: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false; `validation.ts:264:measurable` false
- NaN: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false; `validation.ts:264:measurable` false
- {key:'min'}: `Rules.tsx:83:usable` true (if 'min' is in KNOWN_RULES); `validation.ts:190:guardPasses` unreadableTag fallback (true); `Rules.tsx:244:isNumeric` true; `validation.ts:264:measurable` false
- {key:'pattern',value:5}: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` unreadableTag fallback (true); `Rules.tsx:244:isNumeric` false; `validation.ts:264:measurable` false
- {key:'bogus'}: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` unreadableTag fallback (true); `Rules.tsx:244:isNumeric` false; `validation.ts:264:measurable` false
- {kind:'static',value:false}: `Rules.tsx:83:usable` false; `validation.ts:190:guardPasses` false; `Rules.tsx:244:isNumeric` false; `validation.ts:264:measurable` false

### G0058.R (residual): validation rule -> boolean

Anchor `packages/core/src/validation.ts:264:measurable`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:190:guardPasses`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:244:isNumeric`

Predicted table (sonnet):

- undefined: `validation.ts:264:measurable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` TypeError
- null: `validation.ts:264:measurable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` TypeError
- empty string: `validation.ts:264:measurable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false
- zero: `validation.ts:264:measurable` true; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false
- NaN: `validation.ts:264:measurable` false; `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false
- Infinity: `validation.ts:264:measurable` false; `validation.ts:190:guardPasses` unreadableTag(Infinity, true), expected true; `Rules.tsx:244:isNumeric` false
- {key:'min'}: `validation.ts:264:measurable` false; `validation.ts:190:guardPasses` unreadableTag(when, true), expected true; `Rules.tsx:244:isNumeric` true
- {kind:'static', value:false}: `validation.ts:264:measurable` false; `validation.ts:190:guardPasses` false; `Rules.tsx:244:isNumeric` false
- time zone or units: `validation.ts:264:measurable` none; `validation.ts:190:guardPasses` none; `Rules.tsx:244:isNumeric` none

### G0058.R.R (residual): validation rule -> boolean

Anchor `packages/core/src/validation.ts:190:guardPasses`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:244:isNumeric`

Predicted table (sonnet):

- null or undefined: `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` throws TypeError
- empty string or 0: `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false
- {kind:'static', value:false}: `validation.ts:190:guardPasses` false; `Rules.tsx:244:isNumeric` false
- {key:'min'}, no kind: `validation.ts:190:guardPasses` unreadableTag(when, true); `Rules.tsx:244:isNumeric` true
- computed, no evaluator: `validation.ts:190:guardPasses` false; `Rules.tsx:244:isNumeric` false
- computed, evaluator throws: `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false
- {kind:'i18n'}: `validation.ts:190:guardPasses` true; `Rules.tsx:244:isNumeric` false

### G0059 (group): validation rule -> none

Anchor `packages/designer/src/store.ts:398:setFieldSchema`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Rules.tsx:580:setWhen`

Predicted table (sonnet):

- undefined: `store.ts:398:setFieldSchema` removes node.schema; `Rules.tsx:580:setWhen` onChange(rule without when)
- null: `store.ts:398:setFieldSchema` removes node.schema; `Rules.tsx:580:setWhen` onChange(rule with when:null)
- empty object: `store.ts:398:setFieldSchema` node.schema={}; `Rules.tsx:580:setWhen` onChange(rule with when:{})
- defined value: `store.ts:398:setFieldSchema` node.schema=value, committed with a schema undo label; `Rules.tsx:580:setWhen` onChange(rule with when=value)
- target key matching no node: `store.ts:398:setFieldSchema` document unchanged (per writeNode); `Rules.tsx:580:setWhen` takes no key; always updates the current rule

### G0060 (group): validation rule -> record

Anchor `packages/designer/src/panels/Rules.tsx:55:makeRule`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/schema.ts:141:withRule`
- DIFFERENT `packages/renderer/src/kit-props.ts:11:requiredProps`

Predicted table (sonnet):

- null/undefined key, flag or rule: `Rules.tsx:55:makeRule` {key: null/undefined}; `kit-props.ts:11:requiredProps` {}; `schema.ts:141:withRule` TypeError
- empty string: `Rules.tsx:55:makeRule` {key:''}; `kit-props.ts:11:requiredProps` {}; `schema.ts:141:withRule` rule {key:''}: property unchanged
- unknown key 'zzz': `Rules.tsx:55:makeRule` {key:'zzz'}; `kit-props.ts:11:requiredProps` {'aria-required':true}; `schema.ts:141:withRule` rule {key:'zzz'}: property unchanged
- 'required': `Rules.tsx:55:makeRule` {key:'required'}; `kit-props.ts:11:requiredProps` {'aria-required':true}; `schema.ts:141:withRule` property unchanged
- 'min' (value 0, string property): `Rules.tsx:55:makeRule` {key:'min', value:0}; `kit-props.ts:11:requiredProps` {'aria-required':true}; `schema.ts:141:withRule` property unchanged
- 'minLength' (value 0, array property): `Rules.tsx:55:makeRule` {key:'minLength', value:0}; `kit-props.ts:11:requiredProps` {'aria-required':true}; `schema.ts:141:withRule` {...property, minItems:0}

### G0060.R (residual): validation rule -> record

Anchor `packages/renderer/src/kit-props.ts:11:requiredProps`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/schema.ts:141:withRule`

Predicted table (sonnet):

- false / empty: `kit-props.ts:11:requiredProps` {}; `schema.ts:141:withRule` rule false: property unchanged
- null or undefined: `kit-props.ts:11:requiredProps` {}; `schema.ts:141:withRule` TypeError for null or undefined rule
- true / required rule: `kit-props.ts:11:requiredProps` {'aria-required': true}; `schema.ts:141:withRule` rule {key:'required'}: property unchanged
- unknown truthy value: `kit-props.ts:11:requiredProps` {'aria-required': true}; `schema.ts:141:withRule` property unchanged
- zero: `kit-props.ts:11:requiredProps` {}; `schema.ts:141:withRule` {key:'min',value:0} on a number: property plus minimum 0
- length rule on array: `kit-props.ts:11:requiredProps` {'aria-required': true} (truthy object); `schema.ts:141:withRule` property plus minItems or maxItems

### G0061 (group, counted): regex pattern -> record

Anchor `packages/core/src/validation.ts:94:compilePattern`. 1 SAME, 0 VARIANT, 0 DIFFERENT.

- SAME `packages/core/src/validation.ts:115:compiledPattern`

Predicted table (sonnet):

- null or undefined: `validation.ts:94:compilePattern` throws TypeError; `validation.ts:115:compiledPattern` throws TypeError
- empty string: `validation.ts:94:compilePattern` {regex}; `validation.ts:115:compiledPattern` {regex}
- over 1024 characters: `validation.ts:94:compilePattern` {problem: too long}; `validation.ts:115:compiledPattern` {problem: too long}
- uncompilable, within length limit: `validation.ts:94:compilePattern` {problem: invalid or unsupported}; `validation.ts:115:compiledPattern` {problem: invalid or unsupported}
- program size over 512: `validation.ts:94:compilePattern` {problem: too complex}; `validation.ts:115:compiledPattern` {problem: too complex}
- same pattern repeated: `validation.ts:94:compilePattern` equivalent record; `validation.ts:115:compiledPattern` equivalent record

### G0062 (group, counted): drag and drop state -> collection

Anchor `packages/designer/src/dnd.ts:48:forbiddenKeys`. 1 SAME, 0 VARIANT, 0 DIFFERENT.

- SAME `packages/designer/src/dnd.ts:406:treeForbidden`

Predicted table (sonnet):

- undefined key: `dnd.ts:48:forbiddenKeys` empty Set; `dnd.ts:406:treeForbidden` empty Set
- empty-string key: `dnd.ts:48:forbiddenKeys` empty Set; `dnd.ts:406:treeForbidden` empty Set
- empty list, key 'k': `dnd.ts:48:forbiddenKeys` closure([], 'k'), expected {'k'}; `dnd.ts:406:treeForbidden` closure([], 'k'), expected {'k'}
- unknown key: `dnd.ts:48:forbiddenKeys` closure result: key plus any descendants; `dnd.ts:406:treeForbidden` closure result: key plus any descendants
- known key with nested descendants: `dnd.ts:48:forbiddenKeys` closure result: key and all descendants; `dnd.ts:406:treeForbidden` closure result: key and all descendants

### G0063 (group, counted): drag and drop state -> none

Anchor `packages/designer/src/snapshot.ts:18:takeSnapshot`. 0 SAME, 1 VARIANT, 4 DIFFERENT.

- VARIANT `packages/designer/src/panels/Canvas.tsx:322:refresh`
- DIFFERENT `packages/designer/src/Designer.tsx:102:commitDrop`
- DIFFERENT `packages/designer/src/drag.ts:112:cancel`
- DIFFERENT `packages/designer/src/drag.ts:171:abandon`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:163:remove`

Predicted table (sonnet):

- no arguments, no pending press: `snapshot.ts:18:takeSnapshot` measureNow(undefined); sets snapshot if truthy; `Canvas.tsx:322:refresh` takeSnapshot(captured dragId); `FormSettings.tsx:163:remove` nothing if one language; else writes unchanged copy; `Designer.tsx:102:commitDrop` TypeError; `drag.ts:171:abandon` nothing; `drag.ts:112:cancel` pending cleared, moved=false, state undefined
- first argument 0 (others omitted): `snapshot.ts:18:takeSnapshot` measureNow(0); sets if truthy; `Canvas.tsx:322:refresh` argument ignored; uses captured dragId; `FormSettings.tsx:163:remove` removes first language if more than one; `Designer.tsx:102:commitDrop` TypeError (target undefined); `drag.ts:171:abandon` argument ignored; acts on pending press; `drag.ts:112:cancel` argument ignored; clears drag
- drag id 7 differing from captured id: `snapshot.ts:18:takeSnapshot` snapshots drag 7; `Canvas.tsx:322:refresh` snapshots captured id, not 7; `FormSettings.tsx:163:remove` position 7: removes it if present and more than one language; `Designer.tsx:102:commitDrop` TypeError (target undefined); `drag.ts:171:abandon` argument ignored; `drag.ts:112:cancel` argument ignored
- measurement fails: `snapshot.ts:18:takeSnapshot` previous snapshot kept; `Canvas.tsx:322:refresh` previous snapshot kept; `FormSettings.tsx:163:remove` does not measure; `Designer.tsx:102:commitDrop` does not measure; `drag.ts:171:abandon` does not measure; `drag.ts:112:cancel` does not measure
- pending press that never moved: `snapshot.ts:18:takeSnapshot` press state not read; `Canvas.tsx:322:refresh` press state not read; `FormSettings.tsx:163:remove` press state not read; `Designer.tsx:102:commitDrop` press state not read; `drag.ts:171:abandon` swallowClick=false, abandoned=false, then cancel; `drag.ts:112:cancel` clears drag; flags untouched
- pending press that moved: `snapshot.ts:18:takeSnapshot` press state not read; `Canvas.tsx:322:refresh` press state not read; `FormSettings.tsx:163:remove` press state not read; `Designer.tsx:102:commitDrop` press state not read; `drag.ts:171:abandon` swallowClick=true, abandoned=true, then cancel; `drag.ts:112:cancel` clears drag; flags untouched

### G0063.R (residual, counted): drag and drop state -> none

Anchor `packages/designer/src/drag.ts:171:abandon`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- VARIANT `packages/designer/src/drag.ts:112:cancel`
- DIFFERENT `packages/designer/src/Designer.tsx:102:commitDrop`
- DIFFERENT `packages/designer/src/panels/FormSettings.tsx:163:remove`

Predicted table (sonnet):

- no argument, no pending press: `drag.ts:171:abandon` nothing; `drag.ts:112:cancel` pending=undefined; moved=false; setState(undefined); `FormSettings.tsx:163:remove` one language: nothing; otherwise writes unchanged copy; `Designer.tsx:102:commitDrop` TypeError
- pending press, not moved: `drag.ts:171:abandon` swallowClick=false; abandoned=false; cancels; `drag.ts:112:cancel` clears pending and state; click flags untouched; `FormSettings.tsx:163:remove` not read; `Designer.tsx:102:commitDrop` not read
- pending press, moved: `drag.ts:171:abandon` swallowClick=true; abandoned=true; cancels; `drag.ts:112:cancel` clears pending, moved and state; click flags untouched; `FormSettings.tsx:163:remove` not read; `Designer.tsx:102:commitDrop` not read
- position 0, two or more languages (argument): `drag.ts:171:abandon` argument ignored; `drag.ts:112:cancel` argument ignored; `FormSettings.tsx:163:remove` removes first language; `Designer.tsx:102:commitDrop` TypeError (no target)
- out-of-range position, two or more languages: `drag.ts:171:abandon` argument ignored; `drag.ts:112:cancel` argument ignored; `FormSettings.tsx:163:remove` writes unchanged copy; `Designer.tsx:102:commitDrop` TypeError (no target)
- accepted new-component drop (arguments): `drag.ts:171:abandon` arguments ignored; `drag.ts:112:cancel` arguments ignored; `FormSettings.tsx:163:remove` one language: nothing; otherwise unchanged copy; `Designer.tsx:102:commitDrop` adds component and announces
- time zone or units: `drag.ts:171:abandon` none; `drag.ts:112:cancel` none; `FormSettings.tsx:163:remove` zero-based position; `Designer.tsx:102:commitDrop` index passed through

### G0063.R.R (residual): drag and drop state -> none

Anchor `packages/designer/src/panels/FormSettings.tsx:163:remove`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:102:commitDrop`

Predicted table (sonnet):

- undefined input: `FormSettings.tsx:163:remove` one language: nothing; otherwise writes an unchanged copy of the list; `Designer.tsx:102:commitDrop` undefined source: throws TypeError
- position or index 0: `FormSettings.tsx:163:remove` removes the first language if length is not 1; `Designer.tsx:102:commitDrop` passes 0 to addComponent or moveComponent
- single language: `FormSettings.tsx:163:remove` returns without writing; `Designer.tsx:102:commitDrop` not affected by the language count
- empty language list: `FormSettings.tsx:163:remove` api.setLanguages([]); `Designer.tsx:102:commitDrop` not affected by the language count
- out of range or refused operation: `FormSettings.tsx:163:remove` writes an unchanged copy if length is not 1; `Designer.tsx:102:commitDrop` falsy add or move result: no announcement

### G0064 (group, counted): drag and drop state -> number

Anchor `packages/designer/src/dnd.ts:271:documentIndex`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/designer/src/dnd.ts:287:indexInParent`

Predicted table (sonnet):

- empty filtered, slot 0: `dnd.ts:271:documentIndex` 0; `dnd.ts:287:indexInParent` 0
- slot 0, non-empty filtered: `dnd.ts:271:documentIndex` 0; `dnd.ts:287:indexInParent` 0
- negative slot, or slot > length: `dnd.ts:271:documentIndex` 0; `dnd.ts:287:indexInParent` 0
- preceding index 2, draggedKey undefined or '': `dnd.ts:271:documentIndex` 3; `dnd.ts:287:indexInParent` 3
- preceding index 2, dragged key not under this parent: `dnd.ts:271:documentIndex` 3; `dnd.ts:287:indexInParent` 3
- preceding index 2, dragged sibling at index 3 or later: `dnd.ts:271:documentIndex` 3; `dnd.ts:287:indexInParent` 3
- preceding index 2, draggedKey names a sibling at index 0: `dnd.ts:271:documentIndex` 2; `dnd.ts:287:indexInParent` 3 (cannot take draggedKey)
- null filtered: `dnd.ts:271:documentIndex` TypeError; `dnd.ts:287:indexInParent` TypeError

### G0065 (group, counted): drag and drop state -> record

Anchor `packages/designer/src/panels/Tree.tsx:63:measureNow`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- VARIANT `packages/designer/src/panels/Canvas.tsx:298:measureNow`
- DIFFERENT `packages/designer/src/dnd.ts:317:barFor`
- DIFFERENT `packages/designer/src/drag.ts:56:useDrag`

Predicted table (sonnet):

- empty (element unmounted; no children; undefined callback): `Tree.tsx:63:measureNow` undefined; `Canvas.tsx:298:measureNow` undefined; `dnd.ts:317:barFor` 2-thick bar centred on parent's leading edge; `drag.ts:56:useDrag` returns controller; a landed drop throws asynchronously
- dragId 0 / slot 0: `Tree.tsx:63:measureNow` {dragId:0, rows, origin}; `Canvas.tsx:298:measureNow` {dragId:0, candidates, origin}; `dnd.ts:317:barFor` bar centred on first child's leading edge; `drag.ts:56:useDrag` takes no id; ids start at 1 on first drag
- invalid (NaN id; out-of-range slot; non-function callback): `Tree.tsx:63:measureNow` {dragId:NaN, rows, origin}; `Canvas.tsx:298:measureNow` {dragId:NaN, candidates, origin}; `dnd.ts:317:barFor` bar at last child's trailing edge; `drag.ts:56:useDrag` returns controller; error rethrown asynchronously at commit
- node with no matching element: `Tree.tsx:63:measureNow` omitted from rows; its children still visited; `Canvas.tsx:298:measureNow` decided by measureTree (not shown); `dnd.ts:317:barFor` not applicable: takes measured candidates; `drag.ts:56:useDrag` not applicable: does not measure
- units: `Tree.tsx:63:measureNow` CSS px relative to list origin; `Canvas.tsx:298:measureNow` canvas geometry from measureTree and originOf; `dnd.ts:317:barFor` input rect units; thickness BAR (2); `drag.ts:56:useDrag` client px; threshold THRESHOLD (4)

### G0065.R (residual): drag and drop state -> record

Anchor `packages/designer/src/dnd.ts:317:barFor`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:56:useDrag`

Predicted table (sonnet):

- empty / undefined input: `dnd.ts:317:barFor` no children: 2-unit bar centred on the parent's leading edge; `drag.ts:56:useDrag` undefined callback: controller returned; a landed drop throws, rethrown asynchronously
- out-of-range slot / invalid callback: `dnd.ts:317:barFor` bar at the last child's trailing edge for a slot past the end or negative; `drag.ts:56:useDrag` non-function callback: TypeError at commit, rethrown asynchronously
- boundary between two items / movement under 4 px: `dnd.ts:317:barFor` 2-unit bar centred midway between previous end and next start; `drag.ts:56:useDrag` movement under 4 px: no drag state and no commit
- non-finite coordinate: `dnd.ts:317:barFor` NaN in a used rect propagates to the bar position; `drag.ts:56:useDrag` release uses the last recorded coordinate for the non-finite axis
- units: `dnd.ts:317:barFor` same units as the input rects; `drag.ts:56:useDrag` client pixels

### G0066 (group): document store / persistence -> record

Anchor `apps/demo-server/src/index.ts:43:readStore`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/demo-server/src/index.ts:88:withStore`

Predicted table (sonnet):

- missing store file: `index.ts:43:readStore` resolves {}; `index.ts:88:withStore` passes {} to change; writes next if truthy; resolves result
- empty file, bad JSON, null, array or scalar: `index.ts:43:readStore` rejects 'Refusing to read ...'; `index.ts:88:withStore` rejects with the same error; change not called
- read error other than ENOENT: `index.ts:43:readStore` rethrows; `index.ts:88:withStore` rejects with it; later queued calls still run
- valid object store: `index.ts:43:readStore` resolves the parsed object; `index.ts:88:withStore` resolves change's result; writes next if present
- null or undefined callback: `index.ts:43:readStore` n/a (no parameters); `index.ts:88:withStore` rejects TypeError if the read succeeds

### G0067 (group, counted): edit history -> none

Anchor `packages/designer/src/store.ts:327:commitDecided`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/designer/src/store.ts:340:apply`

Predicted table (sonnet):

- new document differs from latest: `store.ts:327:commitDecided` sets latest to next; commits to history; `store.ts:340:apply` sets latest to next; commits to history
- new document is the same object as latest: `store.ts:327:commitDecided` sets latest; still calls commit(h, doc, label); `store.ts:340:apply` does nothing
- undefined label, changed document: `store.ts:327:commitDecided` commit(h, next, undefined); `store.ts:340:apply` commit(h, next, undefined)
- caller supplies a stale source document: `store.ts:327:commitDecided` throws Error (stale read); `store.ts:340:apply` cannot be passed; reads latest.current
- missing next value or mutation function: `store.ts:327:commitDecided` undefined next is committed unchecked; `store.ts:340:apply` missing mutate throws TypeError
- mutation throws: `store.ts:327:commitDecided` n/a (no mutation); `store.ts:340:apply` error propagates; nothing committed

### G0068 (group): edit history -> record

Anchor `packages/designer/src/store.ts:72:undo`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:84:redo`

Predicted table (sonnet):

- empty past and future: `store.ts:72:undo` same history; `store.ts:84:redo` same history
- past non-empty, future empty: `store.ts:72:undo` steps back one; present moves to future; no label; `store.ts:84:redo` same history
- past empty, future non-empty: `store.ts:72:undo` same history; `store.ts:84:redo` steps forward one; present moves to past; no label
- past and future non-empty: `store.ts:72:undo` present = last of past; `store.ts:84:redo` present = first of future
- null history: `store.ts:72:undo` TypeError; `store.ts:84:redo` TypeError

### G0069 (group): language / locale -> none

Anchor `packages/designer/src/panels/FormSettings.tsx:128:add`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:201:commit`
- DIFFERENT `packages/designer/src/store.ts:432:setTranslation`
- DIFFERENT `packages/designer/src/store.ts:451:setLanguages`

Predicted table (sonnet):

- empty (code, draft, list or text): `FormSettings.tsx:128:add` error 'Enter a language code, such as fr or pt-BR.'; `Binding.tsx:201:commit` draft reverts; no rename; `store.ts:451:setLanguages` [] leaves document unchanged; `store.ts:432:setTranslation` deletes the entry; commits new document
- whitespace only (code, draft, text): `FormSettings.tsx:128:add` error 'Enter a language code...'; `Binding.tsx:201:commit` draft reverts; `store.ts:451:setLanguages` as defaultLanguage not in tags: first tag used; `store.ts:432:setTranslation` stores the whitespace
- invalid '123' (code, draft, default language, language): `FormSettings.tsx:128:add` error 'Enter a language code...'; `Binding.tsx:201:commit` renames to '123' if it differs from current; `store.ts:451:setLanguages` as default not in tags: first tag used; `store.ts:432:setTranslation` creates bundle '123' when text non-empty
- script subtag 'zh-Hans-CN': `FormSettings.tsx:128:add` script-subtag error; `Binding.tsx:201:commit` renames to it; `store.ts:451:setLanguages` as default: kept if among tags, else first tag; `store.ts:432:setTranslation` writes into bundle 'zh-Hans-CN'
- duplicate or unchanged value: `FormSettings.tsx:128:add` error '<tag> is already in the list.'; `Binding.tsx:201:commit` draft reverts; `store.ts:451:setLanguages` duplicate entries stored as given; `store.ts:432:setTranslation` same text rewritten; new document object
- ' pt-br ' (new): `FormSettings.tsx:128:add` appends code 'pt', dialect 'BR', bidi 'ltr'; `Binding.tsx:201:commit` renames to 'pt-br', carrying non-empty translations; `store.ts:451:setLanguages` as default: no trim; first tag used unless exactly listed; `store.ts:432:setTranslation` as language: bundle keyed ' pt-br ' untrimmed

### G0069.R (residual): language / locale -> none

Anchor `packages/designer/src/store.ts:432:setTranslation`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:201:commit`
- DIFFERENT `packages/designer/src/store.ts:451:setLanguages`

Predicted table (sonnet):

- empty (draft / text / list): `store.ts:432:setTranslation` deletes the entry; new document; `Binding.tsx:201:commit` draft reverts; no rename; `store.ts:451:setLanguages` document unchanged
- whitespace-only string: `store.ts:432:setTranslation` stored as text; `Binding.tsx:201:commit` draft reverts; no rename; `store.ts:451:setLanguages` TypeError (string has no map)
- undefined (draft / text / list): `store.ts:432:setTranslation` deletes the entry; new document; `Binding.tsx:201:commit` TypeError; `store.ts:451:setLanguages` TypeError
- unchanged value: `store.ts:432:setTranslation` new document with same text; `Binding.tsx:201:commit` draft reverts; no rename; `store.ts:451:setLanguages` new document with same list
- padded string ' a ': `store.ts:432:setTranslation` stored untrimmed; `Binding.tsx:201:commit` renames to 'a' unless current key is 'a'; `store.ts:451:setLanguages` TypeError (string has no map)
- non-object stored translations: `store.ts:432:setTranslation` replaced with an object; `Binding.tsx:201:commit` depends on bundleFor; `store.ts:451:setLanguages` left as is
- language not known / default not in list: `store.ts:432:setTranslation` creates a bundle for that language; `Binding.tsx:201:commit` not applicable: no language argument; `store.ts:451:setLanguages` default becomes first language's tag
- time zone or units: `store.ts:432:setTranslation` keyed by given language string; `Binding.tsx:201:commit` trims; reads by language tag; `store.ts:451:setLanguages` compares language tags

### G0069.R.R (residual): language / locale -> none

Anchor `packages/designer/src/store.ts:451:setLanguages`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Binding.tsx:201:commit`

Predicted table (sonnet):

- empty list or draft: `store.ts:451:setLanguages` document unchanged; `Binding.tsx:201:commit` draft reset to value; no rename
- undefined list or draft: `store.ts:451:setLanguages` throws TypeError when the updater runs; `Binding.tsx:201:commit` undefined draft: throws TypeError
- whitespace: `store.ts:451:setLanguages` preferred default is not trimmed; if not among the tags, the first tag is used; `Binding.tsx:201:commit` whitespace only: reverts; surrounding whitespace is trimmed
- unmatched default or new key: `store.ts:451:setLanguages` stores the languages with defaultLanguage = first language's tag; `Binding.tsx:201:commit` calls onRename(trimmed, non-empty translations)
- same as current: `store.ts:451:setLanguages` returns a new document object with the same values; `Binding.tsx:201:commit` draft reset to value; no rename

### G0070 (group): language / locale -> record

Anchor `packages/designer/src/panels/Binding.tsx:165:bundleFor`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/language.ts:9:findLanguage`

Predicted table (sonnet):

- empty collection, empty tag: `Binding.tsx:165:bundleFor` {}; `language.ts:9:findLanguage` undefined
- null/undefined collection: `Binding.tsx:165:bundleFor` {}; `language.ts:9:findLanguage` TypeError
- non-collection (number): `Binding.tsx:165:bundleFor` {}; `language.ts:9:findLanguage` TypeError
- unmatched or wrong-case tag: `Binding.tsx:165:bundleFor` {} (exact property name); `language.ts:9:findLanguage` undefined
- matching tag: `Binding.tsx:165:bundleFor` the string bundle object; `language.ts:9:findLanguage` the Language record
- inherited name 'toString': `Binding.tsx:165:bundleFor` {}; `language.ts:9:findLanguage` undefined unless a language's tag equals it

### G0071 (group): language / locale -> text

Anchor `packages/designer/src/language.ts:28:nameOf`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/language.ts:3:languageTag`
- DIFFERENT `packages/designer/src/panels/Binding.tsx:174:textFor`

Predicted table (sonnet):

- null or undefined first argument: `language.ts:28:nameOf` throws TypeError; `Binding.tsx:174:textFor` throws TypeError; `language.ts:3:languageTag` throws TypeError
- empty object (textFor key 'name'): `language.ts:28:nameOf` ''; `Binding.tsx:174:textFor` ''; `language.ts:3:languageTag` undefined
- {name:' English ',code:'en',dialect:'US'} (key 'name'): `language.ts:28:nameOf` 'English'; `Binding.tsx:174:textFor` ' English '; `language.ts:3:languageTag` 'en-US'
- {name:5,code:'en',dialect:''} (key 'name'): `language.ts:28:nameOf` ''; `Binding.tsx:174:textFor` ''; `language.ts:3:languageTag` 'en'

### G0071.R (residual): language / locale -> text

Anchor `packages/designer/src/panels/Binding.tsx:174:textFor`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/language.ts:3:languageTag`

Predicted table (sonnet):

- null or undefined first argument: `Binding.tsx:174:textFor` throws TypeError; `language.ts:3:languageTag` throws TypeError
- empty object: `Binding.tsx:174:textFor` ''; `language.ts:3:languageTag` undefined
- {code:'en', dialect:'US'} (textFor key 'code'): `Binding.tsx:174:textFor` 'en'; `language.ts:3:languageTag` 'en-US'
- {code:'en', dialect:''} (textFor key 'dialect'): `Binding.tsx:174:textFor` ''; `language.ts:3:languageTag` 'en'
- {code:5} (textFor key 'code'): `Binding.tsx:174:textFor` ''; `language.ts:3:languageTag` 5

### G0072 (group, counted): label / help text -> record

Anchor `apps/playground/src/examples/builders.ts:42:text`. 0 SAME, 5 VARIANT, 0 DIFFERENT.

- VARIANT `apps/playground/src/examples/builders.ts:44:notes`
- VARIANT `apps/playground/src/examples/builders.ts:46:check`
- VARIANT `apps/playground/src/examples/builders.ts:47:date`
- VARIANT `apps/playground/src/examples/builders.ts:49:email`
- VARIANT `apps/playground/src/examples/character-layout.ts:64:notes`

Predicted table (sonnet):

- empty key and label: `builders.ts:42:text` TextField, '' key and label, validations []; `builders.ts:44:notes` TextArea, '', helperText '', rows 3, []; `builders.ts:46:check` Checkbox, '', []; `builders.ts:47:date` DatePicker, '', []; `character-layout.ts:64:notes` TextArea, '', helperText '', rows 2, []; `builders.ts:49:email` TextField, '', [required, email]
- label omitted: `builders.ts:42:text` label prop(undefined); `builders.ts:44:notes` label prop(undefined); `builders.ts:46:check` label prop(undefined); `builders.ts:47:date` label prop(undefined); `character-layout.ts:64:notes` label prop(undefined); `builders.ts:49:email` label 'Email'
- third argument null: `builders.ts:42:text` TypeError (null.map); `builders.ts:44:notes` helperText prop(null); `builders.ts:46:check` ignored; Checkbox, []; `builders.ts:47:date` TypeError (null.map); `character-layout.ts:64:notes` helperText prop(null), rows 2; `builders.ts:49:email` ignored; [required, email]
- rules [{key:'minLength',value:2}] as third argument: `builders.ts:42:text` TextField with that rule; `builders.ts:44:notes` array stored as helperText (type error); validations []; `builders.ts:46:check` ignored; []; `builders.ts:47:date` DatePicker with that rule; `character-layout.ts:64:notes` array stored as helperText (type error); validations []; `builders.ts:49:email` ignored; [required, email]
- help 'H' as third argument: `builders.ts:42:text` TypeError ('H'.map is not a function); `builders.ts:44:notes` helperText 'H'; `builders.ts:46:check` ignored; `builders.ts:47:date` TypeError; `character-layout.ts:64:notes` helperText 'H'; `builders.ts:49:email` ignored
- invalid key or label content: `builders.ts:42:text` stored unchecked; `builders.ts:44:notes` stored unchecked; `builders.ts:46:check` stored unchecked; `builders.ts:47:date` stored unchecked; `character-layout.ts:64:notes` stored unchecked; `builders.ts:49:email` stored unchecked
- units (rows): `builders.ts:42:text` not set by this function; `builders.ts:44:notes` 3; `builders.ts:46:check` not set by this function; `builders.ts:47:date` not set by this function; `character-layout.ts:64:notes` 2; `builders.ts:49:email` not set by this function

### G0073 (group, counted): choice option -> collection

Anchor `packages/core/src/json.ts:26:optionValues`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/core/src/json.ts:80:valuesFor`

Predicted table (sonnet):

- empty array: `json.ts:26:optionValues` []; `json.ts:80:valuesFor` []
- null or undefined: `json.ts:26:optionValues` throws TypeError; `json.ts:80:valuesFor` throws TypeError
- two undeclared options: `json.ts:26:optionValues` ["0","1"]; `json.ts:80:valuesFor` ["0","1"]
- undeclared option, then one declaring '0': `json.ts:26:optionValues` ["0.","0"]; `json.ts:80:valuesFor` ["0.","0"]
- same array again after an undeclared option is appended to [undeclared]: `json.ts:26:optionValues` ["0","1"]; `json.ts:80:valuesFor` ["0"] (stale)
- repeat call on an unchanged array: `json.ts:26:optionValues` new array with equal contents; `json.ts:80:valuesFor` the same array instance as before

### G0074 (group): choice option -> record

Anchor `packages/core/src/json.ts:89:optionEntry`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:56:choices`
- DIFFERENT `packages/core/src/json.ts:14:declaredOf`

Predicted table (sonnet):

- null or undefined option (choices: as an array element; optionEntry: index 2, no list): `json.ts:89:optionEntry` {value:'2',label:'2'}; `json.ts:14:declaredOf` undefined; `builders.ts:56:choices` Select node with option {label:x,value:x}, x being the null or undefined
- empty string option: `json.ts:89:optionEntry` {value:'',label:''}; `json.ts:14:declaredOf` {declared:''}; `builders.ts:56:choices` Select node with option {label:'',value:''}
- empty options array (passed as the input): `json.ts:89:optionEntry` value is jsonToString([]); label equals value; `json.ts:14:declaredOf` undefined; `builders.ts:56:choices` Select node with options [] and no validations
- record {value:'x',label:'X'} (index 0, no list): `json.ts:89:optionEntry` {value:'x',label:'X'}; `json.ts:14:declaredOf` {declared:'x'}; `builders.ts:56:choices` Select node with option {label:record,value:record}
- record without value {label:'L'} (index 2, no list): `json.ts:89:optionEntry` {value:'2',label:'L'}; `json.ts:14:declaredOf` undefined; `builders.ts:56:choices` Select node with option {label:record,value:record}
- number 0 (index 1, no list): `json.ts:89:optionEntry` {value:jsonToString(0),label:same}; `json.ts:14:declaredOf` {declared:0}; `builders.ts:56:choices` Select node with option {label:0,value:0}
- duplicate options ['a','a'] (as an array): `json.ts:89:optionEntry` value is jsonToString(['a','a']); label equals value; `json.ts:14:declaredOf` undefined; `builders.ts:56:choices` Select node with two identical {label:'a',value:'a'} options

### G0074.R (residual): choice option -> record

Anchor `packages/core/src/json.ts:14:declaredOf`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:56:choices`

Predicted table (sonnet):

- null or undefined option input: `json.ts:14:declaredOf` undefined; `builders.ts:56:choices` null or undefined options: TypeError
- empty input: `json.ts:14:declaredOf` '': {declared: ''}; `builders.ts:56:choices` options []: Select node with no options
- array of strings: `json.ts:14:declaredOf` undefined; `builders.ts:56:choices` Select node with {label, value} per string
- object without own value: `json.ts:14:declaredOf` undefined; `builders.ts:56:choices` non-array options: TypeError from map

### G0075 (group): keyboard event -> none

Anchor `packages/designer/src/Designer.tsx:544:onKeyDown`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/drag.ts:178:onKeyDown`

Predicted table (sonnet):

- null event: `Designer.tsx:544:onKeyDown` TypeError; `drag.ts:178:onKeyDown` TypeError
- non-Element target, Escape, pending press: `Designer.tsx:544:onKeyDown` nothing; `drag.ts:178:onKeyDown` abandons the press
- Escape, selection, no drag: `Designer.tsx:544:onKeyDown` clears selection and announces; `drag.ts:178:onKeyDown` nothing
- Escape during drag: `Designer.tsx:544:onKeyDown` nothing; `drag.ts:178:onKeyDown` abandons the drag
- Escape in a text input, pending press: `Designer.tsx:544:onKeyDown` nothing; `drag.ts:178:onKeyDown` abandons the press
- Delete with selection: `Designer.tsx:544:onKeyDown` removes component and announces; `drag.ts:178:onKeyDown` nothing
- Ctrl+Z: `Designer.tsx:544:onKeyDown` undo; `drag.ts:178:onKeyDown` nothing
- unmapped key: `Designer.tsx:544:onKeyDown` nothing; `drag.ts:178:onKeyDown` nothing

### G0076 (group): designer pane size -> none

Anchor `packages/designer/src/PanelResize.tsx:37:resize`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:153:toggle`
- DIFFERENT `packages/designer/src/PanelResize.tsx:106:update`
- DIFFERENT `packages/designer/src/PanelResize.tsx:128:cancel`

Predicted table (sonnet):

- no arguments: `PanelResize.tsx:37:resize` width undefined: copies widths without an 'undefined' side; no save; `PanelResize.tsx:128:cancel` restores original width if dragging, else nothing; `PanelResize.tsx:106:update` sets size if measurable; `Designer.tsx:153:toggle` adds 'undefined':true to collapsed
- side 'left' only: `PanelResize.tsx:37:resize` removes left width; `PanelResize.tsx:128:cancel` argument ignored; `PanelResize.tsx:106:update` argument ignored; `Designer.tsx:153:toggle` flips collapsed.left
- width 0 or null: `PanelResize.tsx:37:resize` stores 240; `PanelResize.tsx:128:cancel` takes no width; `PanelResize.tsx:106:update` takes no width; `Designer.tsx:153:toggle` takes no width
- width 1000 or NaN: `PanelResize.tsx:37:resize` 1000 stored as 560; NaN as NaN; `PanelResize.tsx:128:cancel` takes no width; `PanelResize.tsx:106:update` takes no width; `Designer.tsx:153:toggle` takes no width
- no active drag / unmeasurable layout: `PanelResize.tsx:37:resize` not consulted; applies the width; `PanelResize.tsx:128:cancel` no drag: nothing; `PanelResize.tsx:106:update` unmeasurable: size unchanged; `Designer.tsx:153:toggle` not consulted; flips side
- unknown side 'top': `PanelResize.tsx:37:resize` with a width, adds clamped 'top' entry; `PanelResize.tsx:128:cancel` argument ignored; `PanelResize.tsx:106:update` argument ignored; `Designer.tsx:153:toggle` adds top:true
- storage write throws: `PanelResize.tsx:37:resize` swallowed; widths still set; `PanelResize.tsx:128:cancel` calls onResize with save=false; `PanelResize.tsx:106:update` no storage access; `Designer.tsx:153:toggle` no storage access

### G0076.R (residual): designer pane size -> none

Anchor `packages/designer/src/PanelResize.tsx:128:cancel`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:153:toggle`
- DIFFERENT `packages/designer/src/PanelResize.tsx:106:update`

Predicted table (sonnet):

- no argument, no active drag: `PanelResize.tsx:128:cancel` nothing; `Designer.tsx:153:toggle` sets collapsed['undefined']=true; `PanelResize.tsx:106:update` sets size if measure returns a value
- active drag, capture held: `PanelResize.tsx:128:cancel` clears drag; restores original width unsaved; releases capture; `Designer.tsx:153:toggle` drag not read; `PanelResize.tsx:106:update` drag not read
- active drag, capture not held: `PanelResize.tsx:128:cancel` clears drag; restores original width unsaved; `Designer.tsx:153:toggle` drag not read; `PanelResize.tsx:106:update` drag not read
- unmeasurable panel: `PanelResize.tsx:128:cancel` not measured; `Designer.tsx:153:toggle` not measured; `PanelResize.tsx:106:update` size unchanged
- argument 'left': `PanelResize.tsx:128:cancel` argument ignored; `Designer.tsx:153:toggle` flips collapsed.left; `PanelResize.tsx:106:update` argument ignored
- unknown side argument: `PanelResize.tsx:128:cancel` argument ignored; `Designer.tsx:153:toggle` adds and flips that property; `PanelResize.tsx:106:update` argument ignored
- time zone or units: `PanelResize.tsx:128:cancel` width passed back unchanged; `Designer.tsx:153:toggle` none; `PanelResize.tsx:106:update` whatever measure returns (pixels per manifest)

### G0076.R.R (residual): designer pane size -> none

Anchor `packages/designer/src/PanelResize.tsx:106:update`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/Designer.tsx:153:toggle`

Predicted table (sonnet):

- no argument or undefined: `PanelResize.tsx:106:update` sets size to measure(parts) if truthy; `Designer.tsx:153:toggle` flips an 'undefined' property (true when first added)
- unmeasurable layout: `PanelResize.tsx:106:update` size unchanged if measure returns falsy; `Designer.tsx:153:toggle` layout not read
- 'left' or 'right': `PanelResize.tsx:106:update` argument ignored; measures; `Designer.tsx:153:toggle` flips that side's flag
- unknown side: `PanelResize.tsx:106:update` argument ignored; measures; `Designer.tsx:153:toggle` adds that property as true, or flips it

### G0077 (group, counted): designer pane size -> record

Anchor `packages/designer/src/PanelResize.tsx:118:currentSize`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- VARIANT `packages/designer/src/PanelResize.tsx:73:measure`
- DIFFERENT `packages/designer/src/FixedCanvas.tsx:26:fixedDimensions`
- DIFFERENT `packages/designer/src/PanelResize.tsx:13:readWidths`
- DIFFERENT `packages/designer/src/PanelResize.tsx:32:usePanelWidths`

Predicted table (sonnet):

- no argument / parts missing: `PanelResize.tsx:118:currentSize` stored size state; `PanelResize.tsx:73:measure` TypeError; `PanelResize.tsx:32:usePanelWidths` {widths from storage, resize}; `FixedCanvas.tsx:26:fixedDimensions` TypeError; `PanelResize.tsx:13:readWidths` stored widths or {}
- zero panel width: `PanelResize.tsx:118:currentSize` stored size state; `PanelResize.tsx:73:measure` undefined; `PanelResize.tsx:32:usePanelWidths` layout not read; `FixedCanvas.tsx:26:fixedDimensions` layout not read; `PanelResize.tsx:13:readWidths` layout not read
- panel 300.4px, canvas 500px: `PanelResize.tsx:118:currentSize` {width:300,max:480}; `PanelResize.tsx:73:measure` {width:300,max:480}; `PanelResize.tsx:32:usePanelWidths` layout not read; `FixedCanvas.tsx:26:fixedDimensions` layout not read; `PanelResize.tsx:13:readWidths` layout not read
- panel 300px, canvas 0px: `PanelResize.tsx:118:currentSize` {width:300,max:240}; `PanelResize.tsx:73:measure` {width:300,max:240}; `PanelResize.tsx:32:usePanelWidths` layout not read; `FixedCanvas.tsx:26:fixedDimensions` layout not read; `PanelResize.tsx:13:readWidths` layout not read
- caller passes other measurable parts: `PanelResize.tsx:118:currentSize` ignores them; measures its own or returns stored size; `PanelResize.tsx:73:measure` size of the passed parts; `PanelResize.tsx:32:usePanelWidths` argument ignored; `FixedCanvas.tsx:26:fixedDimensions` TypeError (no known preset); `PanelResize.tsx:13:readWidths` argument ignored
- nothing stored: `PanelResize.tsx:118:currentSize` storage not read; `PanelResize.tsx:73:measure` storage not read; `PanelResize.tsx:32:usePanelWidths` {widths:{},resize}; `FixedCanvas.tsx:26:fixedDimensions` storage not read; `PanelResize.tsx:13:readWidths` {}
- stored {left:100,right:300}: `PanelResize.tsx:118:currentSize` storage not read; `PanelResize.tsx:73:measure` storage not read; `PanelResize.tsx:32:usePanelWidths` {widths:{right:300},resize}; `FixedCanvas.tsx:26:fixedDimensions` storage not read; `PanelResize.tsx:13:readWidths` {right:300}
- custom canvas size 0x0: `PanelResize.tsx:118:currentSize` argument ignored; `PanelResize.tsx:73:measure` TypeError (no panel); `PanelResize.tsx:32:usePanelWidths` argument ignored; `FixedCanvas.tsx:26:fixedDimensions` {width:0,height:0}; `PanelResize.tsx:13:readWidths` argument ignored

### G0077.R (residual): designer pane size -> record

Anchor `packages/designer/src/PanelResize.tsx:13:readWidths`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/FixedCanvas.tsx:26:fixedDimensions`
- DIFFERENT `packages/designer/src/PanelResize.tsx:32:usePanelWidths`

Predicted table (sonnet):

- no argument, nothing stored: `PanelResize.tsx:13:readWidths` {}; `PanelResize.tsx:32:usePanelWidths` {widths:{}, resize}; `FixedCanvas.tsx:26:fixedDimensions` TypeError
- stored empty string or bad JSON: `PanelResize.tsx:13:readWidths` {}; `PanelResize.tsx:32:usePanelWidths` {widths:{}, resize}; `FixedCanvas.tsx:26:fixedDimensions` storage not read
- stored array or non-object: `PanelResize.tsx:13:readWidths` {}; `PanelResize.tsx:32:usePanelWidths` {widths:{}, resize}; `FixedCanvas.tsx:26:fixedDimensions` storage not read
- stored {left:240,right:560}: `PanelResize.tsx:13:readWidths` {left:240,right:560}; `PanelResize.tsx:32:usePanelWidths` {widths:{left:240,right:560}, resize}; `FixedCanvas.tsx:26:fixedDimensions` storage not read
- stored {left:239,right:561}: `PanelResize.tsx:13:readWidths` {}, given limits 240 and 560; `PanelResize.tsx:32:usePanelWidths` {widths:{}, resize}; `FixedCanvas.tsx:26:fixedDimensions` storage not read
- custom size 0 by 0 (argument): `PanelResize.tsx:13:readWidths` argument ignored; `PanelResize.tsx:32:usePanelWidths` argument ignored; `FixedCanvas.tsx:26:fixedDimensions` {width:0,height:0}
- unknown preset (argument): `PanelResize.tsx:13:readWidths` argument ignored; `PanelResize.tsx:32:usePanelWidths` argument ignored; `FixedCanvas.tsx:26:fixedDimensions` TypeError
- time zone or units: `PanelResize.tsx:13:readWidths` pixels, no rounding; `PanelResize.tsx:32:usePanelWidths` pixels; resize applies clamp; `FixedCanvas.tsx:26:fixedDimensions` preset dimensions swapped in landscape; custom not swapped

### G0077.R.R (residual): designer pane size -> record

Anchor `packages/designer/src/PanelResize.tsx:32:usePanelWidths`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/FixedCanvas.tsx:26:fixedDimensions`

Predicted table (sonnet):

- no argument: `PanelResize.tsx:32:usePanelWidths` {widths from readWidths, resize}; `FixedCanvas.tsx:26:fixedDimensions` throws TypeError
- unknown preset: `PanelResize.tsx:32:usePanelWidths` argument ignored; {widths, resize}; `FixedCanvas.tsx:26:fixedDimensions` throws TypeError
- custom width 0: `PanelResize.tsx:32:usePanelWidths` argument ignored; resize(side, 0, save) stores clamp(0); `FixedCanvas.tsx:26:fixedDimensions` {width: 0, height: size.height}
- landscape preset: `PanelResize.tsx:32:usePanelWidths` argument ignored; {widths, resize}; `FixedCanvas.tsx:26:fixedDimensions` {width: paper.height, height: paper.width}
- storage write fails: `PanelResize.tsx:32:usePanelWidths` resize still updates widths; error swallowed; `FixedCanvas.tsx:26:fixedDimensions` storage not used

### G0078 (group): designer pane size -> text

Anchor `packages/kit-mui/src/renderers.tsx:47:px`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/FixedCanvas.tsx:34:deviceAtWidth`

Predicted table (sonnet):

- 767: `renderers.tsx:47:px` '767px'; `FixedCanvas.tsx:34:deviceAtWidth` 'mobile'
- 768: `renderers.tsx:47:px` '768px'; `FixedCanvas.tsx:34:deviceAtWidth` 'tablet'
- 1023: `renderers.tsx:47:px` '1023px'; `FixedCanvas.tsx:34:deviceAtWidth` 'tablet'
- 1024: `renderers.tsx:47:px` '1024px'; `FixedCanvas.tsx:34:deviceAtWidth` 'desktop'
- zero: `renderers.tsx:47:px` '0px'; `FixedCanvas.tsx:34:deviceAtWidth` 'mobile'
- null: `renderers.tsx:47:px` 'nullpx'; `FixedCanvas.tsx:34:deviceAtWidth` 'mobile'
- undefined: `renderers.tsx:47:px` 'undefinedpx'; `FixedCanvas.tsx:34:deviceAtWidth` 'desktop'
- negative (-5): `renderers.tsx:47:px` '-5px'; `FixedCanvas.tsx:34:deviceAtWidth` 'mobile'
- NaN: `renderers.tsx:47:px` 'NaNpx'; `FixedCanvas.tsx:34:deviceAtWidth` 'desktop'
- Infinity: `renderers.tsx:47:px` 'Infinitypx'; `FixedCanvas.tsx:34:deviceAtWidth` 'desktop'

### G0079 (group, counted): image settings -> record

Anchor `packages/kit-html/src/renderers.tsx:468:boxBackground`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/core/src/background.ts:64:backgroundImageStyle`

Predicted table (sonnet):

- empty props {}: `renderers.tsx:468:boxBackground` {}; `background.ts:64:backgroundImageStyle` {}
- null/undefined props: `renderers.tsx:468:boxBackground` TypeError; `background.ts:64:backgroundImageStyle` TypeError
- rejected image source, no background: `renderers.tsx:468:boxBackground` {}; `background.ts:64:backgroundImageStyle` {}
- safe image only: `renderers.tsx:468:boxBackground` {backgroundImage:url, backgroundSize:'cover', backgroundRepeat:'no-repeat', backgroundPosition:'center'}; `background.ts:64:backgroundImageStyle` {backgroundImage:url, backgroundSize:'cover', backgroundRepeat:'no-repeat', backgroundPosition:'center'}
- background 'red', no image: `renderers.tsx:468:boxBackground` {background:'red'}; `background.ts:64:backgroundImageStyle` {}
- background 'red' with image: `renderers.tsx:468:boxBackground` {backgroundColor:'red', ...image style}; `background.ts:64:backgroundImageStyle` image style only
- gradient or 'none' with image: `renderers.tsx:468:boxBackground` image style only; `background.ts:64:backgroundImageStyle` image style only
- safe gradient, no image: `renderers.tsx:468:boxBackground` {background:<gradient>}; `background.ts:64:backgroundImageStyle` {}
- unsafe background with image: `renderers.tsx:468:boxBackground` image style only; `background.ts:64:backgroundImageStyle` image style only
- units: image with dark overlay, tile, unknown position: `renderers.tsx:468:boxBackground` 60% black gradient + url, size 'auto', 'repeat', 'center'; `background.ts:64:backgroundImageStyle` 60% black gradient + url, size 'auto', 'repeat', 'center'

### G0080 (group): grid layout -> record

Anchor `apps/playground/src/examples/character-play.ts:25:columns`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/character-layout.ts:70:wide`

Predicted table (sonnet):

- empty (no tracks or children; no component): `character-play.ts:25:columns` empty Box with 'grid-template-columns:;' in its CSS; `character-layout.ts:70:wide` undefined component: TypeError (inside styled, not shown)
- ordinary input: `character-play.ts:25:columns` new Box, padding 0, grid CSS with given tracks; `character-layout.ts:70:wide` the component with 'grid-column:1 / -1;' applied
- malformed input: `character-play.ts:25:columns` track text inserted unchecked; `character-layout.ts:70:wide` rule applied to any component, even outside a grid
- units: `character-play.ts:25:columns` gap 16px, padding 0; `character-layout.ts:70:wide` grid lines 1 to -1

### G0081 (group): identifier / name -> none

Anchor `apps/playground/src/App.tsx:125:chooseExample`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:141:chooseKit`
- DIFFERENT `apps/playground/src/App.tsx:151:resetExample`
- DIFFERENT `apps/playground/src/ExampleGallery.tsx:24:choose`
- DIFFERENT `packages/designer/src/store.ts:425:renameDocument`

Predicted table (sonnet):

- empty string (differs from current): `App.tsx:125:chooseExample` switches to the '' draft; removes the example URL parameter; `App.tsx:151:resetExample` takes no argument; if session.id is '' and no example matches, nothing; `store.ts:425:renameDocument` commits name ''; `App.tsx:141:chooseKit` sets and stores kit id ''; `ExampleGallery.tsx:24:choose` onChoose(''); closes dialog
- same as current value: `App.tsx:125:chooseExample` nothing; `App.tsx:151:resetExample` restores the current example if found; `store.ts:425:renameDocument` mutation returns same doc; no commit expected; `App.tsx:141:chooseKit` sets initial and kit id again; stores it; `ExampleGallery.tsx:24:choose` onChoose(id); closes dialog
- unknown id or arbitrary string: `App.tsx:125:chooseExample` loads cached draft or loadDraft(id); writes id to URL; `App.tsx:151:resetExample` nothing when session.id matches no example; `store.ts:425:renameDocument` commits it as the name; `App.tsx:141:chooseKit` sets and stores it; `ExampleGallery.tsx:24:choose` onChoose(id); closes dialog
- storage unavailable: `App.tsx:125:chooseExample` no direct storage write; depends on loadDraft; `App.tsx:151:resetExample` no direct storage write; `store.ts:425:renameDocument` no direct storage write; `App.tsx:141:chooseKit` setItem error swallowed; choice still set; `ExampleGallery.tsx:24:choose` no direct storage write
- absent dialog ref: `App.tsx:125:chooseExample` not used; `App.tsx:151:resetExample` not used; `store.ts:425:renameDocument` not used; `App.tsx:141:chooseKit` not used; `ExampleGallery.tsx:24:choose` onChoose(id); close skipped

### G0081.R (residual): identifier / name -> none

Anchor `apps/playground/src/App.tsx:151:resetExample`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:141:chooseKit`
- DIFFERENT `apps/playground/src/ExampleGallery.tsx:24:choose`
- DIFFERENT `packages/designer/src/store.ts:425:renameDocument`

Predicted table (sonnet):

- empty id or name: `App.tsx:151:resetExample` session.id '': nothing, assuming no example has that id; `ExampleGallery.tsx:24:choose` onChoose(''); closes dialog; `store.ts:425:renameDocument` name set to ''; unchanged if already ''; `App.tsx:141:chooseKit` sets and stores ''
- unknown id: `App.tsx:151:resetExample` nothing; `ExampleGallery.tsx:24:choose` onChoose(id); closes dialog; `store.ts:425:renameDocument` stored as name; `App.tsx:141:chooseKit` sets and stores id
- known or current value: `App.tsx:151:resetExample` restores example, clears errors, remounts; `ExampleGallery.tsx:24:choose` onChoose(id); closes dialog; `store.ts:425:renameDocument` current name: document unchanged; `App.tsx:141:chooseKit` resets initial, sets and stores id
- storage unavailable: `App.tsx:151:resetExample` no direct storage access; `ExampleGallery.tsx:24:choose` no direct storage access; `store.ts:425:renameDocument` no direct storage access; `App.tsx:141:chooseKit` error ignored; state still set
- time zone or units: `App.tsx:151:resetExample` none; `ExampleGallery.tsx:24:choose` none; `store.ts:425:renameDocument` none; `App.tsx:141:chooseKit` none

### G0081.R.R (residual): identifier / name -> none

Anchor `apps/playground/src/App.tsx:141:chooseKit`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/ExampleGallery.tsx:24:choose`
- DIFFERENT `packages/designer/src/store.ts:425:renameDocument`

Predicted table (sonnet):

- empty string: `App.tsx:141:chooseKit` sets initial from latest; kit id ''; stores ''; `ExampleGallery.tsx:24:choose` onChoose(''); closes dialog; `store.ts:425:renameDocument` name '' (document unchanged if already '')
- unknown or arbitrary string: `App.tsx:141:chooseKit` sets and stores it unchecked; `ExampleGallery.tsx:24:choose` onChoose(it); closes dialog; `store.ts:425:renameDocument` stores it as the name
- same as current: `App.tsx:141:chooseKit` sets initial, sets the id and stores it again; `ExampleGallery.tsx:24:choose` onChoose(it); closes dialog; `store.ts:425:renameDocument` updater returns the same document
- storage unavailable: `App.tsx:141:chooseKit` state set; error swallowed; `ExampleGallery.tsx:24:choose` storage not used directly; `store.ts:425:renameDocument` storage not used directly
- absent dialog ref: `App.tsx:141:chooseKit` no dialog used; `ExampleGallery.tsx:24:choose` onChoose runs; close skipped; `store.ts:425:renameDocument` no dialog used

### G0081.R.R.R (residual): identifier / name -> none

Anchor `packages/designer/src/store.ts:425:renameDocument`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/ExampleGallery.tsx:24:choose`

Predicted table (sonnet):

- empty string: `store.ts:425:renameDocument` stores '' as name; no change if already ''; `ExampleGallery.tsx:24:choose` onChoose(''), then closes dialog
- new non-empty string: `store.ts:425:renameDocument` stores it as the document name; `ExampleGallery.tsx:24:choose` onChoose(value), then closes dialog
- value equal to the current name: `store.ts:425:renameDocument` returns the same document, no change; `ExampleGallery.tsx:24:choose` onChoose(value), then closes dialog
- null or undefined: `store.ts:425:renameDocument` stored as name unless identical to current; `ExampleGallery.tsx:24:choose` passed to onChoose, then closes dialog
- absent dialog ref: `store.ts:425:renameDocument` not applicable; `ExampleGallery.tsx:24:choose` onChoose called, close skipped

### G0082 (group): identifier / name -> record

Anchor `apps/demo-server/src/index.ts:168:held`. 0 SAME, 0 VARIANT, 4 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:67:loadDraft`
- DIFFERENT `packages/core/src/factory.ts:14:createDocument`
- DIFFERENT `packages/designer/src/presets.ts:94:buildPreset`
- DIFFERENT `packages/designer/src/store.ts:665:setDataKey`

Predicted table (sonnet):

- empty string identifier or name: `index.ts:168:held` valid document stored under own key '', else undefined; `store.ts:665:setDataKey` dataKey '': override removed, {ok:true}; `factory.ts:14:createDocument` new document with the empty name and id; `App.tsx:67:loadDraft` with no saved draft: {id:'',document:sample,error:''}; `presets.ts:94:buildPreset` undefined
- undefined identifier or name: `index.ts:168:held` undefined unless own key 'undefined' holds a valid document; `store.ts:665:setDataKey` throws TypeError; `factory.ts:14:createDocument` document with undefined name and id; `App.tsx:67:loadDraft` sample document or saved draft for the resulting storage key; `presets.ts:94:buildPreset` undefined
- unknown or malformed identifier: `index.ts:168:held` undefined; `store.ts:665:setDataKey` dataKey breaking the key grammar: {ok:false,reason}; `factory.ts:14:createDocument` stored as given; `App.tsx:67:loadDraft` with no saved draft: sample document, error ''; `presets.ts:94:buildPreset` undefined
- inherited name 'toString': `index.ts:168:held` undefined unless an own key; `store.ts:665:setDataKey` depends on keyProblem; `factory.ts:14:createDocument` stored as given; `App.tsx:67:loadDraft` with no saved draft: sample document, error ''; `presets.ts:94:buildPreset` undefined
- stored data corrupt: `index.ts:168:held` undefined; `store.ts:665:setDataKey` n/a; `factory.ts:14:createDocument` n/a; `App.tsx:67:loadDraft` default document with saving-paused error; `presets.ts:94:buildPreset` n/a

### G0082.R (residual): identifier / name -> record

Anchor `apps/playground/src/App.tsx:67:loadDraft`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/factory.ts:14:createDocument`
- DIFFERENT `packages/designer/src/presets.ts:94:buildPreset`
- DIFFERENT `packages/designer/src/store.ts:665:setDataKey`

Predicted table (sonnet):

- empty string (id; for setDataKey the dataKey; for createDocument name and id): `App.tsx:67:loadDraft` no saved draft: {id:'',document:SAMPLE_DOCUMENT,error:''}; `factory.ts:14:createDocument` new document with name '' and id ''; `store.ts:665:setDataKey` removes override; {ok:true}; `presets.ts:94:buildPreset` undefined
- undefined: `App.tsx:67:loadDraft` no saved draft: sample document, error ''; `factory.ts:14:createDocument` document with undefined name and id; `store.ts:665:setDataKey` throws TypeError; `presets.ts:94:buildPreset` undefined
- unknown or invalid string: `App.tsx:67:loadDraft` no saved draft: sample document, error ''; `factory.ts:14:createDocument` stored as given; `store.ts:665:setDataKey` grammar violation: {ok:false,reason}, no write; `presets.ts:94:buildPreset` undefined
- whitespace only: `App.tsx:67:loadDraft` treated as an id; no saved draft: sample document unless an example matches; `factory.ts:14:createDocument` stored as given; `store.ts:665:setDataKey` removes override; {ok:true}; `presets.ts:94:buildPreset` undefined
- corrupt saved draft in storage: `App.tsx:67:loadDraft` default document with saving-paused error; `factory.ts:14:createDocument` storage not read; `store.ts:665:setDataKey` storage not read; `presets.ts:94:buildPreset` storage not read

### G0082.R.R (residual): identifier / name -> record

Anchor `packages/designer/src/store.ts:665:setDataKey`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/factory.ts:14:createDocument`
- DIFFERENT `packages/designer/src/presets.ts:94:buildPreset`

Predicted table (sonnet):

- empty string (dataKey / name and id / preset id): `store.ts:665:setDataKey` removes override; {ok:true}; `factory.ts:14:createDocument` new document with empty name and id; `presets.ts:94:buildPreset` undefined
- null or undefined: `store.ts:665:setDataKey` throws TypeError on dataKey.trim(); `factory.ts:14:createDocument` new document storing them as given; `presets.ts:94:buildPreset` null or undefined id gives undefined
- invalid or unknown value: `store.ts:665:setDataKey` {ok:false,reason}, nothing written (key grammar failure); `factory.ts:14:createDocument` stored unchecked; `presets.ts:94:buildPreset` undefined
- surrounding whitespace: `store.ts:665:setDataKey` trimmed; `factory.ts:14:createDocument` kept as given; `presets.ts:94:buildPreset` no match; undefined
- ordinary input: `store.ts:665:setDataKey` writes override (removes it if equal to key); {ok:true}; `factory.ts:14:createDocument` version '1' document; `presets.ts:94:buildPreset` ComponentNode, or undefined if a node cannot be instantiated
- time zone, language or units: `store.ts:665:setDataKey` none; `factory.ts:14:createDocument` en-US, ltr; `presets.ts:94:buildPreset` none

### G0082.R.R.R (residual): identifier / name -> record

Anchor `packages/designer/src/presets.ts:94:buildPreset`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/factory.ts:14:createDocument`

Predicted table (sonnet):

- empty string identifier: `presets.ts:94:buildPreset` undefined (assuming no preset has id ''); `factory.ts:14:createDocument` new version '1' document with id ''
- undefined identifier: `presets.ts:94:buildPreset` undefined; `factory.ts:14:createDocument` new document with id undefined
- unknown identifier: `presets.ts:94:buildPreset` undefined; `factory.ts:14:createDocument` new document storing that id
- valid identifier: `presets.ts:94:buildPreset` component tree built from the preset recipe, if all nodes instantiate; `factory.ts:14:createDocument` new document with empty root, actions, translations and settings, language en-US ltr
- a node cannot be instantiated: `presets.ts:94:buildPreset` undefined; `factory.ts:14:createDocument` not applicable: instantiates no recipe

### G0083 (group, counted): identifier / name -> text

Anchor `packages/designer/src/panels/Tabs.tsx:32:panelId`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- VARIANT `packages/designer/src/panels/Tabs.tsx:31:tabId`
- DIFFERENT `apps/playground/src/App.tsx:58:draftKey`
- DIFFERENT `eslint.config.js:50:declares`
- DIFFERENT `packages/designer/src/panels/DocumentDialog.tsx:284:slugify`

Predicted table (sonnet):

- empty string: `Tabs.tsx:32:panelId` '<base>-panel-'; `Tabs.tsx:31:tabId` '<base>-tab-'; `App.tsx:58:draftKey` 'willowforms.playground.document'; `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` throws TypeError
- null: `Tabs.tsx:32:panelId` '<base>-panel-null'; `Tabs.tsx:31:tabId` '<base>-tab-null'; `App.tsx:58:draftKey` 'willowforms.playground.document'; `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` throws TypeError
- undefined: `Tabs.tsx:32:panelId` '<base>-panel-undefined'; `Tabs.tsx:31:tabId` '<base>-tab-undefined'; `App.tsx:58:draftKey` 'willowforms.playground.document'; `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` throws TypeError
- 'My Form': `Tabs.tsx:32:panelId` '<base>-panel-My Form'; `Tabs.tsx:31:tabId` '<base>-tab-My Form'; `App.tsx:58:draftKey` 'willowforms.playground.document.My Form'; `DocumentDialog.tsx:284:slugify` 'my-form'; `eslint.config.js:50:declares` throws TypeError
- empty array: `Tabs.tsx:32:panelId` '<base>-panel-'; `Tabs.tsx:31:tabId` '<base>-tab-'; `App.tsx:58:draftKey` 'willowforms.playground.document.'; `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` ':matches(FunctionDeclaration, VariableDeclarator)[id.name=/^()$/]'
- ['a','b']: `Tabs.tsx:32:panelId` '<base>-panel-a,b'; `Tabs.tsx:31:tabId` '<base>-tab-a,b'; `App.tsx:58:draftKey` 'willowforms.playground.document.a,b'; `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` ':matches(FunctionDeclaration, VariableDeclarator)[id.name=/^(a/b)$/]'

### G0083.R (residual): identifier / name -> text

Anchor `packages/designer/src/panels/DocumentDialog.tsx:284:slugify`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:58:draftKey`
- DIFFERENT `eslint.config.js:50:declares`

Predicted table (sonnet):

- empty string: `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` TypeError; `App.tsx:58:draftKey` STORAGE_KEY
- empty array: `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` ':matches(FunctionDeclaration, VariableDeclarator)[id.name=/^()$/]'; `App.tsx:58:draftKey` STORAGE_KEY + '.'
- null or undefined: `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` TypeError; `App.tsx:58:draftKey` STORAGE_KEY
- zero: `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` TypeError; `App.tsx:58:draftKey` STORAGE_KEY
- 'My Form': `DocumentDialog.tsx:284:slugify` 'my-form'; `eslint.config.js:50:declares` TypeError; `App.tsx:58:draftKey` STORAGE_KEY + '.My Form'
- ['a','b']: `DocumentDialog.tsx:284:slugify` 'form'; `eslint.config.js:50:declares` ':matches(FunctionDeclaration, VariableDeclarator)[id.name=/^(a/b)$/]'; `App.tsx:58:draftKey` STORAGE_KEY + '.a,b'
- time zone or units: `DocumentDialog.tsx:284:slugify` locale-independent lowercase; `eslint.config.js:50:declares` none; `App.tsx:58:draftKey` none

### G0083.R.R (residual): identifier / name -> text

Anchor `apps/playground/src/App.tsx:58:draftKey`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `eslint.config.js:50:declares`

Predicted table (sonnet):

- empty string: `App.tsx:58:draftKey` STORAGE_KEY; `eslint.config.js:50:declares` throws TypeError (no join method)
- empty array: `App.tsx:58:draftKey` STORAGE_KEY + '.' (an empty array is truthy); `eslint.config.js:50:declares` :matches(FunctionDeclaration, VariableDeclarator)[id.name=/^()$/]
- null or undefined: `App.tsx:58:draftKey` STORAGE_KEY; `eslint.config.js:50:declares` throws TypeError
- ['a','b']: `App.tsx:58:draftKey` STORAGE_KEY + '.a,b'; `eslint.config.js:50:declares` :matches(FunctionDeclaration, VariableDeclarator)[id.name=/^(a/b)$/]
- string 'a.b': `App.tsx:58:draftKey` STORAGE_KEY + '.a.b'; `eslint.config.js:50:declares` throws TypeError

### G0084 (group): untrusted document input -> record

Anchor `packages/core/src/document.ts:53:loadDocument`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `packages/core/src/document.ts:24:migrate`
- DIFFERENT `packages/core/src/document.ts:42:normalize`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:101:asCondition`

Predicted table (sonnet):

- empty (null, undefined, '', 0): `document.ts:53:loadDocument` {ok:false, errors}; `document.ts:42:normalize` unchanged; `document.ts:24:migrate` unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value:literal('')}
- non-record (5): `document.ts:53:loadDocument` {ok:false, errors}; `document.ts:42:normalize` 5; `document.ts:24:migrate` 5; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value:literal('')}
- version '1' without actions or settings: `document.ts:53:loadDocument` {ok:true, document with {} defaults} if otherwise valid, else {ok:false, errors}; `document.ts:42:normalize` copy with actions:{} and settings:{}; `document.ts:24:migrate` same object; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value:literal('')}
- unknown version '0': `document.ts:53:loadDocument` {ok:false, errors}; `document.ts:42:normalize` unchanged; `document.ts:24:migrate` unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value:literal('')}
- known condition op, no operands: `document.ts:53:loadDocument` {ok:false, errors}; `document.ts:42:normalize` unchanged; `document.ts:24:migrate` unchanged; `ConditionEditor.tsx:101:asCondition` returned as is
- over 1,000,000 JSON values (version '1', no op): `document.ts:53:loadDocument` {ok:false, 'cannot contain more than 1,000,000 JSON values'}; `document.ts:42:normalize` copy with defaults; `document.ts:24:migrate` unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value:literal('')}
- getter that throws on 'version' and 'op': `document.ts:53:loadDocument` {ok:false, 'could not be read safely'}; `document.ts:42:normalize` throws; `document.ts:24:migrate` throws; `ConditionEditor.tsx:101:asCondition` throws

### G0084.R (residual): untrusted document input -> record

Anchor `packages/core/src/document.ts:42:normalize`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/document.ts:24:migrate`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:101:asCondition`

Predicted table (sonnet):

- null or undefined: `document.ts:42:normalize` input unchanged; `document.ts:24:migrate` input unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value: literal('')}
- '' or 0: `document.ts:42:normalize` input unchanged; `document.ts:24:migrate` input unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value: literal('')}
- array []: `document.ts:42:normalize` input unchanged; `document.ts:24:migrate` input unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value: literal('')}
- {version:'1'} without actions or settings: `document.ts:42:normalize` {version:'1', actions:{}, settings:{}}; `document.ts:24:migrate` input unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value: literal('')}
- unknown version {version:'2'}: `document.ts:42:normalize` input unchanged; `document.ts:24:migrate` input unchanged; `ConditionEditor.tsx:101:asCondition` {op:'truthy', value: literal('')}
- {op:'truthy'} without operands: `document.ts:42:normalize` input unchanged; `document.ts:24:migrate` input unchanged; `ConditionEditor.tsx:101:asCondition` input unchanged

### G0084.R.R (residual): untrusted document input -> record

Anchor `packages/designer/src/panels/ConditionEditor.tsx:101:asCondition`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/document.ts:24:migrate`

Predicted table (sonnet):

- null, undefined, '' or 0: `ConditionEditor.tsx:101:asCondition` {op:'truthy',value:literal('')}; `document.ts:24:migrate` returned unchanged
- non-object truthy value: `ConditionEditor.tsx:101:asCondition` default truthy condition; `document.ts:24:migrate` returned unchanged
- object with unknown op and no version: `ConditionEditor.tsx:101:asCondition` default truthy condition; `document.ts:24:migrate` returned unchanged
- object with known op, bad operands: `ConditionEditor.tsx:101:asCondition` returned unchanged; `document.ts:24:migrate` returned unchanged
- current or unknown document version: `ConditionEditor.tsx:101:asCondition` default truthy condition (no known op); `document.ts:24:migrate` returned unchanged
- time zone or units: `ConditionEditor.tsx:101:asCondition` none; `document.ts:24:migrate` none

### G0085 (group): designer theme mode -> none

Anchor `packages/designer/src/Designer.tsx:141:chooseTheme`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:88:ThemeModeSync`

Predicted table (sonnet):

- valid theme, uncontrolled: `Designer.tsx:141:chooseTheme` stores it; calls onThemeChange if provided; `App.tsx:88:ThemeModeSync` calls setMode(mode) in an effect; returns null
- valid theme, controlled: `Designer.tsx:141:chooseTheme` only calls onThemeChange if provided; `App.tsx:88:ThemeModeSync` calls setMode(mode); returns null
- undefined or null: `Designer.tsx:141:chooseTheme` stored if uncontrolled; passed to onThemeChange; `App.tsx:88:ThemeModeSync` passed to setMode; returns null
- unrecognised string: `Designer.tsx:141:chooseTheme` stored if uncontrolled; passed to onThemeChange; `App.tsx:88:ThemeModeSync` passed to setMode; returns null

### G0086 (group, counted): property binding -> none

Anchor `packages/core/src/context.ts:179:collect`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/core/src/context.ts:38:fromPropValue`
- DIFFERENT `packages/core/src/tree.ts:742:binding`

Predicted table (sonnet):

- undefined: `context.ts:179:collect` nothing; `context.ts:38:fromPropValue` nothing; `tree.ts:742:binding` accepted, no error
- null: `context.ts:179:collect` nothing; `context.ts:38:fromPropValue` nothing; `tree.ts:742:binding` error: must be an object
- empty string or 0: `context.ts:179:collect` nothing; `context.ts:38:fromPropValue` nothing; `tree.ts:742:binding` error: must be an object
- unknown or missing kind: `context.ts:179:collect` nothing; `context.ts:38:fromPropValue` nothing; `tree.ts:742:binding` kind error via oneOf
- static without value: `context.ts:179:collect` nothing; `context.ts:38:fromPropValue` nothing; `tree.ts:742:binding` error: static with no value
- computed or i18n binding: `context.ts:179:collect` nothing; `context.ts:38:fromPropValue` nothing; `tree.ts:742:binding` checks expression or key with text()
- condition binding: `context.ts:179:collect` visit(condition); `context.ts:38:fromPropValue` fromCondition(condition, out); `tree.ts:742:binding` validates with condition()
- caller-supplied output set with condition binding: `context.ts:179:collect` set argument ignored; visit(condition); `context.ts:38:fromPropValue` results go into the supplied set via fromCondition; `tree.ts:742:binding` second argument is treated as the label 'what', not an output set

### G0087 (group, counted): property binding -> record

Anchor `packages/core/src/tree.ts:226:repointDataKey`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- VARIANT `packages/designer/src/store.ts:256:binding`
- DIFFERENT `packages/core/src/tree.ts:182:repointBinding`
- DIFFERENT `packages/renderer/src/index.tsx:178:resolveProp`

Predicted table (sonnet):

- null or undefined: `tree.ts:226:repointDataKey` returned unchanged; `index.tsx:178:resolveProp` null; `store.ts:256:binding` returned unchanged; `tree.ts:182:repointBinding` throws TypeError
- empty string or 0: `tree.ts:226:repointDataKey` returned unchanged; `index.tsx:178:resolveProp` null; `store.ts:256:binding` returned unchanged; `tree.ts:182:repointBinding` returned unchanged
- static binding: `tree.ts:226:repointDataKey` same binding; `index.tsx:178:resolveProp` value.value; `store.ts:256:binding` same binding; `tree.ts:182:repointBinding` same binding
- unknown kind: `tree.ts:226:repointDataKey` same binding; `index.tsx:178:resolveProp` unreadableTag(value,null); `store.ts:256:binding` same binding; `tree.ts:182:repointBinding` same binding
- condition eq(ref a, literal 'a'); from a, to b, form scope: `tree.ts:226:repointDataKey` eq(ref b, literal 'a'), other binding fields kept; `index.tsx:178:resolveProp` result of evaluateCondition; `store.ts:256:binding` eq(ref b, literal 'a'), other binding fields kept; `tree.ts:182:repointBinding` eq(ref a, literal 'a'), only kind and condition kept
- condition eq(context, literal 'a'); from a, to b: `tree.ts:226:repointDataKey` unchanged copy; `index.tsx:178:resolveProp` result of evaluateCondition; `store.ts:256:binding` unchanged copy; `tree.ts:182:repointBinding` eq(context, literal 'b')
- caller passes from x, to y, scope 'row' while binding's closure holds a, b, 'form'; value is ref x in row scope: `tree.ts:226:repointDataKey` ref y in row scope; `index.tsx:178:resolveProp` n/a (no rename parameters); `store.ts:256:binding` cannot be passed; ref x unchanged; `tree.ts:182:repointBinding` n/a (no scope parameter); ref x unchanged

### G0087.R (residual): property binding -> record

Anchor `packages/renderer/src/index.tsx:178:resolveProp`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/tree.ts:182:repointBinding`

Predicted table (sonnet):

- null or undefined: `index.tsx:178:resolveProp` null; `tree.ts:182:repointBinding` throws TypeError
- '' or 0: `index.tsx:178:resolveProp` null; `tree.ts:182:repointBinding` returned unchanged
- array: `index.tsx:178:resolveProp` null; `tree.ts:182:repointBinding` same array
- static binding: `index.tsx:178:resolveProp` value.value; `tree.ts:182:repointBinding` same binding
- i18n key missing from translations: `index.tsx:178:resolveProp` the key; `tree.ts:182:repointBinding` same binding
- condition binding: `index.tsx:178:resolveProp` result of evaluateCondition; `tree.ts:182:repointBinding` {kind:'condition',condition: with context-compared literals and options equal to from replaced by to}
- computed without evaluator: `index.tsx:178:resolveProp` null; `tree.ts:182:repointBinding` same binding
- unknown kind: `index.tsx:178:resolveProp` unreadableTag(value,null); `tree.ts:182:repointBinding` same binding

### G0088 (group): property binding -> text

Anchor `packages/designer/src/store.ts:287:bindingKind`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:196:conditionShape`

Predicted table (sonnet):

- undefined: `store.ts:287:bindingKind` 'none'; `store.ts:196:conditionShape` ''
- null, '' or 0: `store.ts:287:bindingKind` 'static'; `store.ts:196:conditionShape` ''
- object without kind: `store.ts:287:bindingKind` 'static'; `store.ts:196:conditionShape` ''
- {kind:'data'}: `store.ts:287:bindingKind` 'data'; `store.ts:196:conditionShape` ''
- condition with op 'and' and 2 conditions: `store.ts:287:bindingKind` 'condition'; `store.ts:196:conditionShape` 'and:2'
- {kind:'condition'} with no condition: `store.ts:287:bindingKind` 'condition'; `store.ts:196:conditionShape` '?:0'

### G0089 (group): render surface / zone -> record

Anchor `packages/designer/src/geometry.ts:59:measureIn`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/geometry.ts:75:originOf`

Predicted table (sonnet):

- null or undefined element: `geometry.ts:59:measureIn` TypeError; `geometry.ts:75:originOf` TypeError
- element without layout: `geometry.ts:59:measureIn` zero size, offsets relative to surface; `geometry.ts:75:originOf` {x: clientLeft - scrollLeft, y: clientTop - scrollTop}
- laid-out, scrolled, bordered (px): `geometry.ts:59:measureIn` {top,left,width,height} in surface space; `geometry.ts:75:originOf` {x,y} in client pixels

### G0090 (group, counted): filesystem path -> text + name stem "at"

Anchor `scripts/check-dist.mjs:15:at`. 0 SAME, 2 VARIANT, 2 DIFFERENT.

- VARIANT `aliases.ts:8:at`
- VARIANT `scripts/serve-playground.mjs:34:at`
- DIFFERENT `packages/designer/src/keyboard.ts:16:at`
- DIFFERENT `scripts/copy-assets.mjs:7:slashes`

Predicted table (sonnet):

- empty string: `check-dist.mjs:15:at` repository root path; `aliases.ts:8:at` path of aliases.ts itself; `serve-playground.mjs:34:at` repository root path; `copy-assets.mjs:7:slashes` ''; `keyboard.ts:16:at` as key: -1
- null as the first argument: `check-dist.mjs:15:at` <root>/null; `aliases.ts:8:at` <root>/null; `serve-playground.mjs:34:at` <root>/null; `copy-assets.mjs:7:slashes` throws TypeError; `keyboard.ts:16:at` throws TypeError
- relative 'a/b': `check-dist.mjs:15:at` <root>/a/b (platform separators); `aliases.ts:8:at` <root>/a/b (platform separators); `serve-playground.mjs:34:at` <root>/a/b (platform separators); `copy-assets.mjs:7:slashes` 'a/b'; `keyboard.ts:16:at` as key with matching row: its zero-based index; otherwise -1
- leading slash '/x': `check-dist.mjs:15:at` x at filesystem or drive root; `aliases.ts:8:at` x at filesystem or drive root; `serve-playground.mjs:34:at` path under <root> (doubled separator before x); `copy-assets.mjs:7:slashes` '/x'; `keyboard.ts:16:at` as key: -1 unless a row has that key
- non-file absolute URL 'https://h/x': `check-dist.mjs:15:at` throws TypeError; `aliases.ts:8:at` throws TypeError; `serve-playground.mjs:34:at` path under <root> containing 'https:'; `copy-assets.mjs:7:slashes` 'https://h/x'; `keyboard.ts:16:at` as key: -1 unless a row has that key
- empty rows array with a key: `check-dist.mjs:15:at` array stringified to '': repository root path; `aliases.ts:8:at` array stringified to '': path of aliases.ts; `serve-playground.mjs:34:at` repository root path; `copy-assets.mjs:7:slashes` throws TypeError (no split); `keyboard.ts:16:at` -1

### G0090.R (residual): filesystem path -> text + name stem "at"

Anchor `packages/designer/src/keyboard.ts:16:at`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `scripts/copy-assets.mjs:7:slashes`

Predicted table (sonnet):

- empty (rows [] / path ''): `keyboard.ts:16:at` -1; `copy-assets.mjs:7:slashes` ''
- null or undefined first argument: `keyboard.ts:16:at` TypeError; `copy-assets.mjs:7:slashes` TypeError
- zero as first argument: `keyboard.ts:16:at` TypeError; `copy-assets.mjs:7:slashes` TypeError
- string 'a\b' as first argument: `keyboard.ts:16:at` TypeError; `copy-assets.mjs:7:slashes` 'a/b' on win32; unchanged on POSIX
- rows containing the key: `keyboard.ts:16:at` zero-based index of first match; `copy-assets.mjs:7:slashes` TypeError (array has no split)
- rows without the key: `keyboard.ts:16:at` -1; `copy-assets.mjs:7:slashes` TypeError (array has no split)
- time zone or units: `keyboard.ts:16:at` zero-based index; `copy-assets.mjs:7:slashes` platform path separator to '/'

### G0091 (group, counted): module name -> text

Anchor `eslint.config.js:30:dynamicImportOf`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `eslint.config.js:35:dynamicImportUnder`

Predicted table (sonnet):

- one name 'a/b' (list form for Of): `eslint.config.js:30:dynamicImportOf` ImportExpression[source.value=/^(a[/]b)([/]/$)/]; `eslint.config.js:35:dynamicImportUnder` ImportExpression[source.value=/^a[/]b/]
- name 'react', import 'react-dom': `eslint.config.js:30:dynamicImportOf` selector does not match; `eslint.config.js:35:dynamicImportUnder` selector matches
- empty array / empty string: `eslint.config.js:30:dynamicImportOf` ImportExpression[source.value=/^()([/]/$)/]; `eslint.config.js:35:dynamicImportUnder` ImportExpression[source.value=/^/]
- null or undefined: `eslint.config.js:30:dynamicImportOf` TypeError; `eslint.config.js:35:dynamicImportUnder` TypeError
- regex metacharacter such as '.': `eslint.config.js:30:dynamicImportOf` left unescaped; `eslint.config.js:35:dynamicImportUnder` left unescaped

### G0092 (group): name stem "add"

Anchor `packages/designer/src/panels/FormSettings.tsx:128:add`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/core/src/context.ts:141:add`
- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`

Predicted table (sonnet):

- empty string (code, choice or value): `FormSettings.tsx:128:add` error 'Enter a language code, such as fr or pt-BR.'; `Actions.tsx:164:add` nothing; `context.ts:141:add` '' added if new and under cap
- undefined or no choice: `FormSettings.tsx:128:add` takes no argument; reads code state; `Actions.tsx:164:add` nothing; `context.ts:141:add` ignored
- malformed 'zz:top': `FormSettings.tsx:128:add` error 'Enter a language code, such as fr or pt-BR.'; `Actions.tsx:164:add` appends code action named 'top' with empty params; `context.ts:141:add` added if new and under cap
- 'zh-Hans-CN': `FormSettings.tsx:128:add` script-subtag error; `Actions.tsx:164:add` appends code action with name ''; `context.ts:141:add` added if new and under cap
- duplicate: `FormSettings.tsx:128:add` '<tag> is already in the list.'; `Actions.tsx:164:add` appends the action again; `context.ts:141:add` ignored
- 1000 values already held: `FormSettings.tsx:128:add` no cap; `Actions.tsx:164:add` no cap; `context.ts:141:add` ignored

### G0092.R (residual): name stem "add"

Anchor `packages/core/src/context.ts:141:add`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Actions.tsx:164:add`

Predicted table (sonnet):

- undefined argument: `context.ts:141:add` ignored; `Actions.tsx:164:add` returns if choices[undefined] is unset
- empty string (value, or stored choice): `context.ts:141:add` '' pushed unless already held; `Actions.tsx:164:add` returns, no write
- null (value, or stored choice): `context.ts:141:add` null pushed unless already held; `Actions.tsx:164:add` ?? gives '', returns
- duplicate (held value, or action already listed): `context.ts:141:add` ignored; `Actions.tsx:164:add` appended again, choice cleared
- unknown or malformed text 'xyz': `context.ts:141:add` 'xyz' pushed unless held; `Actions.tsx:164:add` appends {type:'code',name:'',params:{}}, choice cleared
- 'builtin:unknown': `context.ts:141:add` string pushed unless held; `Actions.tsx:164:add` appends {type:'builtin',name:'unknown',params:{}}, choice cleared
- cap boundary: 1000 items already present: `context.ts:141:add` ignored; `Actions.tsx:164:add` still appends if a choice is set
- time zone / units: `context.ts:141:add` cap of 1000 values; `Actions.tsx:164:add` none

### G0093 (group): name stem "apply"

Anchor `packages/designer/src/panels/DocumentDialog.tsx:82:apply`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:340:apply`

Predicted table (sonnet):

- empty (empty draft or no function): `DocumentDialog.tsx:82:apply` refuses with the parser's message; `store.ts:340:apply` throws TypeError
- invalid (bad JSON or throwing mutation): `DocumentDialog.tsx:82:apply` refuses with errors; no replace or close; `store.ts:340:apply` error propagates
- document rejected by validation: `DocumentDialog.tsx:82:apply` refuses with loadDocument errors; `store.ts:340:apply` changed result committed with no validation here
- unchanged document: `DocumentDialog.tsx:82:apply` if valid, still replaces and closes; `store.ts:340:apply` same reference returned: nothing
- valid change: `DocumentDialog.tsx:82:apply` clears errors, onReplace, onClose; `store.ts:340:apply` commitDecided(doc, next, label)

### G0095 (group): name stem "binding"

Anchor `packages/core/src/tree.ts:742:binding`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/store.ts:256:binding`

Predicted table (sonnet):

- undefined: `tree.ts:742:binding` accepted, returns void; `store.ts:256:binding` returns repointDataKey(undefined, from, to, scope)
- null, '' or 0: `tree.ts:742:binding` error: must be an object; `store.ts:256:binding` returns whatever repointDataKey returns
- unknown kind: `tree.ts:742:binding` kind error; `store.ts:256:binding` returns whatever repointDataKey returns
- valid binding: `tree.ts:742:binding` no error, returns void; `store.ts:256:binding` returns the repointDataKey result for the binding

### G0096 (group, counted): name stem "cancel"

Anchor `packages/designer/src/drag.ts:183:onCancel`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/designer/src/drag.ts:112:cancel`
- DIFFERENT `packages/designer/src/PanelResize.tsx:128:cancel`

Predicted table (sonnet):

- no active drag or press: `drag.ts:183:onCancel` calls abandon(); `drag.ts:112:cancel` clears refs; state set undefined; `PanelResize.tsx:128:cancel` nothing
- active, matching pointer: `drag.ts:183:onCancel` calls abandon(); `drag.ts:112:cancel` clears refs; state set undefined; `PanelResize.tsx:128:cancel` clears drag, restores original width unsaved, releases capture if held
- active, different pointer id: `drag.ts:183:onCancel` ignored; `drag.ts:112:cancel` takes no event; clears anyway; `PanelResize.tsx:128:cancel` takes no event; cancels anyway
- capture already lost: `drag.ts:183:onCancel` no capture check; calls abandon() if pointer matches; `drag.ts:112:cancel` no capture check; clears; `PanelResize.tsx:128:cancel` restores width; no release

### G0097 (group): name stem "check"

Anchor `apps/playground/src/examples/builders.ts:46:check`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `examples/usage.tsx:66:check`

Predicted table (sonnet):

- empty input (key and label ''; empty form answers): `builders.ts:46:check` Checkbox node with empty key and label, no validations; `usage.tsx:66:check` true if validation finds no errors, else false with errors and status set
- invalid input (unchecked key; invalid answers): `builders.ts:46:check` Checkbox node using the key as given; `usage.tsx:66:check` false; sets errors, moves to first invalid step if found, sets status
- valid input: `builders.ts:46:check` Checkbox node; `usage.tsx:66:check` true; errors set to empty result

### G0098 (group): name stem "collect"

Anchor `packages/core/src/context.ts:179:collect`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/core/src/validation.ts:477:collect`

Predicted table (sonnet):

- null or undefined: `context.ts:179:collect` nothing; `validation.ts:477:collect` throws TypeError within depth
- non-condition binding: `context.ts:179:collect` nothing; `validation.ts:477:collect` not its input type
- condition binding: `context.ts:179:collect` visit(condition); `validation.ts:477:collect` not its input type
- visible node with schema and answer: `context.ts:179:collect` nothing; `validation.ts:477:collect` copies answer into target and recurses into children
- hidden node or depth over 500: `context.ts:179:collect` nothing; `validation.ts:477:collect` returns without copying
- repeater non-array or over 5000 rows: `context.ts:179:collect` nothing; `validation.ts:477:collect` returns without copying

### G0099 (group, counted): name stem "commit"

Anchor `packages/designer/src/panels/Properties.tsx:118:commit`. 1 SAME, 1 VARIANT, 11 DIFFERENT.

- SAME `packages/designer/src/panels/Properties.tsx:193:commit`
- VARIANT `packages/designer/src/panels/Binding.tsx:201:commit`
- DIFFERENT `packages/designer/src/FixedCanvas.tsx:46:commit`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:387:commit`
- DIFFERENT `packages/designer/src/panels/Actions.tsx:65:commit`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:271:commit`
- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:349:commit`
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:275:commit`
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:368:commit`
- DIFFERENT `packages/designer/src/panels/ImageSource.tsx:47:commit`
- DIFFERENT `packages/designer/src/panels/Rules.tsx:292:commit`
- DIFFERENT `packages/designer/src/panels/StyleTab.tsx:172:commit`
- DIFFERENT `packages/designer/src/store.ts:55:commit`

Predicted table (sonnet):

- unchanged draft: `Properties.tsx:118:commit` no commit (trims draft if padded); `Properties.tsx:193:commit` no rename (trims draft if padded); `Binding.tsx:201:commit` setDraft(value); no rename; `ConditionEditor.tsx:349:commit` nothing; `ConditionEditor.tsx:271:commit` nothing; `Rules.tsx:292:commit` finite number: onCommit(number) again; blank or non-finite: restore; `FixedCanvas.tsx:46:commit` valid size: onChange with same size; `FriendlyStyle.tsx:368:commit` nothing; `store.ts:55:commit` same document object: returns history; `FriendlyStyle.tsx:275:commit` nothing; `ImageSource.tsx:47:commit` if not edited: clears error only, or sets error if draft is unsafe; `StyleTab.tsx:172:commit` clears refusal only; `Actions.tsx:65:commit` clears error only; `ActionFields.tsx:387:commit` nothing (badInput: 'Enter a valid number.')
- empty draft (changed): `Properties.tsx:118:commit` onCommit(''); refusal shows reason and restores; `Properties.tsx:193:commit` onRename(''); refusal shows reason and restores; `Binding.tsx:201:commit` revert; no rename; `ConditionEditor.tsx:349:commit` onCommit([]); `ConditionEditor.tsx:271:commit` onCommit(coerce('')), i.e. ''; `Rules.tsx:292:commit` restore; no commit; `FixedCanvas.tsx:46:commit` reset field; no onChange; `FriendlyStyle.tsx:368:commit` onChange('') if valid; `store.ts:55:commit` n/a (takes a document); `FriendlyStyle.tsx:275:commit` onChange('') unless invalid; `ImageSource.tsx:47:commit` clears error; onChange('') if edited; `StyleTab.tsx:172:commit` onCommit(''); false sets refusal; `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `ActionFields.tsx:387:commit` text: onChange(''); number: onChange(null), error if integer; JSON: parse error
- whitespace-only ' ' (changed): `Properties.tsx:118:commit` setDraft(''); onCommit('') unless value is ''; `Properties.tsx:193:commit` setDraft(''); onRename('') unless value is ''; `Binding.tsx:201:commit` revert; no rename; `ConditionEditor.tsx:349:commit` onCommit([]); `ConditionEditor.tsx:271:commit` onCommit(coerce(' ')); `Rules.tsx:292:commit` restore; no commit; `FixedCanvas.tsx:46:commit` NaN: reset field; no onChange; `FriendlyStyle.tsx:368:commit` onChange(' ') only if valid; `store.ts:55:commit` n/a; `FriendlyStyle.tsx:275:commit` onChange(' ' + unit) unless invalid; `ImageSource.tsx:47:commit` clears error; onChange('') if edited; `StyleTab.tsx:172:commit` onCommit(' '); false sets refusal; `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `ActionFields.tsx:387:commit` text: onChange(' '); number: Number gives 0, bounds applied; JSON: parse error
- padded ' a ' (new value): `Properties.tsx:118:commit` onCommit('a') unless value is 'a'; `Properties.tsx:193:commit` onRename('a') unless value is 'a'; `Binding.tsx:201:commit` onRename('a', carried) unless value is 'a'; `ConditionEditor.tsx:349:commit` onCommit([coerce('a')]); `ConditionEditor.tsx:271:commit` onCommit(coerce(' a ')); `Rules.tsx:292:commit` restore; no commit; `FixedCanvas.tsx:46:commit` NaN: reset; no onChange; `FriendlyStyle.tsx:368:commit` onChange(' a ') only if valid; `store.ts:55:commit` n/a; `FriendlyStyle.tsx:275:commit` nothing; `ImageSource.tsx:47:commit` error if safeImageSource rejects; else onChange('a') if edited; `StyleTab.tsx:172:commit` onCommit(' a '); `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `ActionFields.tsx:387:commit` text: onChange(' a '); number or JSON: error
- invalid or refused input: `Properties.tsx:118:commit` shows reason; restores value; `Properties.tsx:193:commit` shows reason; restores value; `Binding.tsx:201:commit` no refusal path; any non-blank new key is renamed; `ConditionEditor.tsx:349:commit` malformed line committed as text; `ConditionEditor.tsx:271:commit` committed as text; `Rules.tsx:292:commit` restore; no commit; `FixedCanvas.tsx:46:commit` reset field; no onChange; `FriendlyStyle.tsx:368:commit` nothing; `store.ts:55:commit` no validation; `FriendlyStyle.tsx:275:commit` nothing; `ImageSource.tsx:47:commit` sets error; no onChange; `StyleTab.tsx:172:commit` sets refusal; committed unchanged; `Actions.tsx:65:commit` sets JSON or object error; no onChange; `ActionFields.tsx:387:commit` sets error; no onChange
- '0' (new value): `Properties.tsx:118:commit` onCommit('0'); `Properties.tsx:193:commit` onRename('0'); `Binding.tsx:201:commit` onRename('0', carried); `ConditionEditor.tsx:349:commit` onCommit([coerce('0')]), i.e. [0]; `ConditionEditor.tsx:271:commit` onCommit(coerce('0')), i.e. 0; `Rules.tsx:292:commit` onCommit(0); `FixedCanvas.tsx:46:commit` below 100: reset; no onChange; `FriendlyStyle.tsx:368:commit` onChange('0') only if valid; `store.ts:55:commit` n/a; `FriendlyStyle.tsx:275:commit` onChange('0' + unit) unless invalid; `ImageSource.tsx:47:commit` per safeImageSource: error, or onChange('0') if edited; `StyleTab.tsx:172:commit` onCommit('0'); `Actions.tsx:65:commit` 'Parameters must be a JSON object.'; `ActionFields.tsx:387:commit` text: '0'; number: 0 within bounds; object or array kind: error

### G0099.R (residual, counted): name stem "commit"

Anchor `packages/designer/src/panels/ActionFields.tsx:387:commit`. 0 SAME, 9 VARIANT, 1 DIFFERENT.

- VARIANT `packages/designer/src/FixedCanvas.tsx:46:commit`
- VARIANT `packages/designer/src/panels/Actions.tsx:65:commit`
- VARIANT `packages/designer/src/panels/ConditionEditor.tsx:271:commit`
- VARIANT `packages/designer/src/panels/ConditionEditor.tsx:349:commit`
- VARIANT `packages/designer/src/panels/FriendlyStyle.tsx:275:commit`
- VARIANT `packages/designer/src/panels/FriendlyStyle.tsx:368:commit`
- VARIANT `packages/designer/src/panels/ImageSource.tsx:47:commit`
- VARIANT `packages/designer/src/panels/Rules.tsx:292:commit`
- VARIANT `packages/designer/src/panels/StyleTab.tsx:172:commit`
- DIFFERENT `packages/designer/src/store.ts:55:commit`

Predicted table (sonnet):

- unchanged draft / same value: `ActionFields.tsx:387:commit` nothing (error kept); badInput still sets 'Enter a valid number.'; `ConditionEditor.tsx:349:commit` nothing; `FixedCanvas.tsx:46:commit` if valid, rounds and calls onChange anyway; `ImageSource.tsx:47:commit` unsafe nonblank: error; else clears error, no onChange when !edited; `FriendlyStyle.tsx:275:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing; `ConditionEditor.tsx:271:commit` nothing; `StyleTab.tsx:172:commit` clears refusal only; `Actions.tsx:65:commit` clears error only; `Rules.tsx:292:commit` finite number: calls onCommit again; `store.ts:55:commit` next===present: returns history
- empty, changed: `ActionFields.tsx:387:commit` number: onChange(null), or error if integer; text: onChange(''); JSON: parse error; `ConditionEditor.tsx:349:commit` onCommit([]); `FixedCanvas.tsx:46:commit` resets field, no onChange; `ImageSource.tsx:47:commit` clears error; if edited, onChange(''); `FriendlyStyle.tsx:275:commit` onChange('') unless flagged invalid; `FriendlyStyle.tsx:368:commit` onChange('') if valid; `ConditionEditor.tsx:271:commit` onCommit(''); `StyleTab.tsx:172:commit` onCommit(''); refusal if false; `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `Rules.tsx:292:commit` restores current text; `store.ts:55:commit` n/a (takes a FormDocument)
- whitespace only ' ', changed: `ActionFields.tsx:387:commit` number: onChange(0) if in bounds; text: onChange(' '); JSON: parse error; `ConditionEditor.tsx:349:commit` onCommit([]); `FixedCanvas.tsx:46:commit` NaN: reset; `ImageSource.tsx:47:commit` if edited, onChange(''); `FriendlyStyle.tsx:275:commit` if not flagged invalid, onChange(' '+unit); `FriendlyStyle.tsx:368:commit` onChange(' ') only if valid; `ConditionEditor.tsx:271:commit` onCommit(coerce(' ')); `StyleTab.tsx:172:commit` onCommit(' '); `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `Rules.tsx:292:commit` restores; `store.ts:55:commit` n/a
- invalid text 'abc': `ActionFields.tsx:387:commit` number: error; text: onChange('abc'); JSON: parse error; `ConditionEditor.tsx:349:commit` onCommit(['abc']); `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` safeImageSource rejects: error; else onChange('abc') if edited; `FriendlyStyle.tsx:275:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing (invalid color); `ConditionEditor.tsx:271:commit` onCommit('abc'); `StyleTab.tsx:172:commit` onCommit('abc'); `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `Rules.tsx:292:commit` restores; `store.ts:55:commit` n/a
- boundary '0': `ActionFields.tsx:387:commit` number: onChange(0) if in bounds; text: '0'; JSON: shape error; `ConditionEditor.tsx:349:commit` onCommit([coerce('0')]), expected [0]; `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` onChange('0'+unit); `FriendlyStyle.tsx:368:commit` nothing (invalid color); `ConditionEditor.tsx:271:commit` onCommit(coerce('0')), expected 0; `StyleTab.tsx:172:commit` onCommit('0'); `Actions.tsx:65:commit` 'Parameters must be a JSON object.'; `Rules.tsx:292:commit` onCommit(0); `store.ts:55:commit` n/a
- negative '-3': `ActionFields.tsx:387:commit` number: onChange(-3) if in bounds; text: '-3'; JSON: shape error; `ConditionEditor.tsx:349:commit` onCommit([coerce('-3')]); `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` onChange('-3'+unit) only if negative allowed; `FriendlyStyle.tsx:368:commit` nothing (invalid color); `ConditionEditor.tsx:271:commit` onCommit(coerce('-3')); `StyleTab.tsx:172:commit` onCommit('-3'); `Actions.tsx:65:commit` object error; `Rules.tsx:292:commit` onCommit(-3); `store.ts:55:commit` n/a
- non-finite '1e999': `ActionFields.tsx:387:commit` number: error; text: onChange('1e999'); JSON: shape error; `ConditionEditor.tsx:349:commit` onCommit(['1e999']); `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing (invalid color); `ConditionEditor.tsx:271:commit` onCommit('1e999'); `StyleTab.tsx:172:commit` onCommit('1e999'); `Actions.tsx:65:commit` object error; `Rules.tsx:292:commit` restores; `store.ts:55:commit` n/a
- malformed JSON '{a': `ActionFields.tsx:387:commit` number: error; text: onChange('{a'); JSON: parse error; `ConditionEditor.tsx:349:commit` onCommit(['{a']); `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing; `ConditionEditor.tsx:271:commit` onCommit('{a'); `StyleTab.tsx:172:commit` onCommit('{a'); refusal if false; `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `Rules.tsx:292:commit` restores; `store.ts:55:commit` n/a
- 'null': `ActionFields.tsx:387:commit` JSON: onChange(null); number: error; text: onChange('null'); `ConditionEditor.tsx:349:commit` onCommit([coerce('null')]); `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing (invalid color); `ConditionEditor.tsx:271:commit` onCommit(coerce('null')); `StyleTab.tsx:172:commit` onCommit('null'); `Actions.tsx:65:commit` object error; `Rules.tsx:292:commit` restores; `store.ts:55:commit` n/a
- multi-line 'a\n\nb': `ActionFields.tsx:387:commit` text: onChange unchanged string; number or JSON: error; `ConditionEditor.tsx:349:commit` onCommit(['a','b']); `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing; `ConditionEditor.tsx:271:commit` onCommit(coerce('a\n\nb')); `StyleTab.tsx:172:commit` onCommit('a\n\nb'); `Actions.tsx:65:commit` 'Parameters must be valid JSON.'; `Rules.tsx:292:commit` restores; `store.ts:55:commit` n/a
- superset: number field with min=-5, max=20000, draft '15000': `ActionFields.tsx:387:commit` onChange(15000); `ConditionEditor.tsx:349:commit` onCommit([15000]) via coerce; `FixedCanvas.tsx:46:commit` above fixed 10000: reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` onChange('15000'+unit); `FriendlyStyle.tsx:368:commit` nothing; `ConditionEditor.tsx:271:commit` onCommit(15000) via coerce; `StyleTab.tsx:172:commit` onCommit('15000'); `Actions.tsx:65:commit` object error; `Rules.tsx:292:commit` onCommit(15000); `store.ts:55:commit` n/a
- superset: kind=array, draft '[1]': `ActionFields.tsx:387:commit` onChange([1]); `ConditionEditor.tsx:349:commit` onCommit([coerce('[1]')]); `FixedCanvas.tsx:46:commit` reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` nothing; `FriendlyStyle.tsx:368:commit` nothing; `ConditionEditor.tsx:271:commit` onCommit(coerce('[1]')); `StyleTab.tsx:172:commit` onCommit('[1]'); `Actions.tsx:65:commit` 'Parameters must be a JSON object.'; `Rules.tsx:292:commit` restores; `store.ts:55:commit` n/a
- superset: unit rem, draft '2': `ActionFields.tsx:387:commit` number: onChange(2), no unit; `ConditionEditor.tsx:349:commit` onCommit([2]) via coerce; `FixedCanvas.tsx:46:commit` below 100: reset; `ImageSource.tsx:47:commit` depends on safeImageSource; `FriendlyStyle.tsx:275:commit` onChange('2rem'); `FriendlyStyle.tsx:368:commit` nothing; `ConditionEditor.tsx:271:commit` onCommit(2) via coerce; `StyleTab.tsx:172:commit` onCommit('2'); `Actions.tsx:65:commit` object error; `Rules.tsx:292:commit` onCommit(2); `store.ts:55:commit` n/a
- history: new document, matching label; or past over 100: `ActionFields.tsx:387:commit` n/a; `ConditionEditor.tsx:349:commit` n/a; `FixedCanvas.tsx:46:commit` n/a; `ImageSource.tsx:47:commit` n/a; `FriendlyStyle.tsx:275:commit` n/a; `FriendlyStyle.tsx:368:commit` n/a; `ConditionEditor.tsx:271:commit` n/a; `StyleTab.tsx:172:commit` n/a; `Actions.tsx:65:commit` n/a; `Rules.tsx:292:commit` n/a; `store.ts:55:commit` matching label: replace present, keep past, clear future; otherwise push and trim past to MAX_HISTORY

### G0100 (group, counted): name stem "copy"

Anchor `packages/designer/src/panels/PreviewData.tsx:22:copy`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `packages/designer/src/panels/DocumentDialog.tsx:104:copy`
- DIFFERENT `packages/core/src/tree.ts:288:copy`

Predicted table (sonnet):

- empty input: `PreviewData.tsx:22:copy` data {} copies '{}'; `DocumentDialog.tsx:104:copy` copies ''; `tree.ts:288:copy` null node: TypeError
- copied: `PreviewData.tsx:22:copy` note 'Form data copied to the clipboard.'; `DocumentDialog.tsx:104:copy` note what + ' copied to the clipboard.'; `tree.ts:288:copy` returns cloned node with new key
- custom label what='Schema': `PreviewData.tsx:22:copy` cannot produce; always 'Form data ...'; `DocumentDialog.tsx:104:copy` 'Schema copied to the clipboard.'; `tree.ts:288:copy` n/a
- clipboard unavailable: `PreviewData.tsx:22:copy` selects editor; 'This browser offers no clipboard here. The JSON is selected; ...'; `DocumentDialog.tsx:104:copy` 'This browser offers no clipboard here. Select the text and copy it instead.'; `tree.ts:288:copy` n/a
- clipboard refused: `PreviewData.tsx:22:copy` selects editor; 'The browser refused clipboard access. The JSON is selected; ...'; `DocumentDialog.tsx:104:copy` 'The browser refused clipboard access. Select the text and copy it instead.'; `tree.ts:288:copy` n/a
- circular or BigInt data: `PreviewData.tsx:22:copy` promise rejects; `DocumentDialog.tsx:104:copy` n/a (takes a string); `tree.ts:288:copy` n/a

### G0101 (group): name stem "literal"

Anchor `packages/core/src/context.ts:152:literal`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/ConditionEditor.tsx:37:literal`

Predicted table (sonnet):

- null: `context.ts:152:literal` undefined; `ConditionEditor.tsx:37:literal` {kind:'literal',value:null}
- undefined, '' or 0: `context.ts:152:literal` undefined; `ConditionEditor.tsx:37:literal` {kind:'literal',value:input}
- literal operand {kind:'literal',value:1}: `context.ts:152:literal` 1; `ConditionEditor.tsx:37:literal` {kind:'literal',value:{kind:'literal',value:1}}
- non-literal object: `context.ts:152:literal` undefined; `ConditionEditor.tsx:37:literal` wraps the object

### G0102 (group): name stem "measure"

Anchor `packages/designer/src/panels/SelectionLayer.tsx:19:measure`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/PanelResize.tsx:73:measure`

Predicted table (sonnet):

- null or undefined first argument: `SelectionLayer.tsx:19:measure` undefined if key is empty; otherwise depends on nodeElement; `PanelResize.tsx:73:measure` TypeError
- empty key / zero panel width: `SelectionLayer.tsx:19:measure` undefined; `PanelResize.tsx:73:measure` undefined
- no matching element: `SelectionLayer.tsx:19:measure` undefined; `PanelResize.tsx:73:measure` n/a
- laid-out target: `SelectionLayer.tsx:19:measure` Rect from measureIn; `PanelResize.tsx:73:measure` {width: rounded px, max: clamp(panel + canvas - 320)}

### G0103 (group): name stem "oneof"

Anchor `packages/core/src/tree.ts:725:oneOf`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/kit-html/src/renderers.tsx:26:oneOf`

Predicted table (sonnet):

- listed string: `tree.ts:725:oneOf` true; `renderers.tsx:26:oneOf` the value
- null or undefined: `tree.ts:725:oneOf` records malformed error; false; `renderers.tsx:26:oneOf` fallback
- unlisted '' or string: `tree.ts:725:oneOf` records malformed error; false; `renderers.tsx:26:oneOf` fallback
- non-string: `tree.ts:725:oneOf` records malformed error; false; `renderers.tsx:26:oneOf` fallback

### G0105 (group): name stem "read"

Anchor `packages/core/src/condition.ts:103:read`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:33:read`

Predicted table (sonnet):

- missing or empty input: `condition.ts:103:read` UNREADABLE for a missing operand; `FriendlyStyle.tsx:33:read` ''
- unknown kind or property: `condition.ts:103:read` UNREADABLE (via operand); `FriendlyStyle.tsx:33:read` ''
- valid input: `condition.ts:103:read` operand's resolved reading; `FriendlyStyle.tsx:33:read` CSS property value

### G0106 (group): name stem "text"

Anchor `packages/core/src/tree.ts:738:text`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:42:text`
- DIFFERENT `packages/designer/src/panels/ActionFields.tsx:61:text`

Predicted table (sonnet):

- null or undefined first argument (second 'x'): `tree.ts:738:text` records malformed error; `ActionFields.tsx:61:text` DraftValue labelled 'x' reading params[name]; '' unless that is a string; `builders.ts:42:text` TextField node with that key, label 'x', no validations
- empty string first argument: `tree.ts:738:text` void; accepted; `ActionFields.tsx:61:text` DraftValue for params['']; '' unless that is a string; `builders.ts:42:text` TextField node with empty key
- non-string first argument 0: `tree.ts:738:text` records malformed error; `ActionFields.tsx:61:text` DraftValue for params[0]; '' unless that is a string; `builders.ts:42:text` TextField node with key 0
- user enters '' with optional true: `tree.ts:738:text` no input event or optional flag; `ActionFields.tsx:61:text` writes {[name]:undefined}; `builders.ts:42:text` no input event or optional flag

### G0106.R (residual): name stem "text"

Anchor `packages/designer/src/panels/ActionFields.tsx:61:text`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:42:text`

Predicted table (sonnet):

- empty name/key and label: `ActionFields.tsx:61:text` DraftValue with label '' and value params[''] if a string, else ''; `builders.ts:42:text` field('TextField','','',[])
- missing parameter / omitted third argument: `ActionFields.tsx:61:text` DraftValue value ''; optional=false; `builders.ts:42:text` field('TextField',key,label,[])
- non-string stored parameter / unchecked rules: `ActionFields.tsx:61:text` DraftValue value ''; `builders.ts:42:text` rules passed to field unchecked
- user enters '' with optional=true: `ActionFields.tsx:61:text` write({[name]: undefined}); `builders.ts:42:text` no change handler; third argument is rules

### G0108 (group, counted): name stem "write"

Anchor `packages/designer/src/panels/ActionFields.tsx:53:write`. 0 SAME, 1 VARIANT, 3 DIFFERENT.

- VARIANT `packages/designer/src/panels/Rules.tsx:120:write`
- DIFFERENT `packages/designer/src/panels/Actions.tsx:160:write`
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:34:write`
- DIFFERENT `packages/renderer/src/index.tsx:527:write`

Predicted table (sonnet):

- empty changes ({} or []): `ActionFields.tsx:53:write` onChange with copy of params; `Rules.tsx:120:write` saves schema unchanged; `index.tsx:527:write` n/a; missing path segment returns value; `FriendlyStyle.tsx:34:write` reprints declarations; onChange if empty or safe; `Actions.tsx:160:write` stores [] under the event
- undefined value for a key: `ActionFields.tsx:53:write` deletes the key; `Rules.tsx:120:write` key kept with value undefined; `index.tsx:527:write` undefined source treated as {}; `FriendlyStyle.tsx:34:write` removes the property; `Actions.tsx:160:write` event key set to undefined
- null argument: `ActionFields.tsx:53:write` TypeError; `Rules.tsx:120:write` saves schema unchanged; `index.tsx:527:write` null source treated as {}; `FriendlyStyle.tsx:34:write` TypeError; `Actions.tsx:160:write` null refs stored under the event
- empty string value: `ActionFields.tsx:53:write` stores ''; `Rules.tsx:120:write` stores ''; `index.tsx:527:write` '' source treated as {}; `FriendlyStyle.tsx:34:write` removes the property; `Actions.tsx:160:write` n/a (takes a list)

### G0108.R (residual): name stem "write"

Anchor `packages/renderer/src/index.tsx:527:write`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Actions.tsx:160:write`
- DIFFERENT `packages/designer/src/panels/FriendlyStyle.tsx:34:write`

Predicted table (sonnet):

- empty collection ([] refs, {} values, {} source): `index.tsx:527:write` builds the path into a new object; `Actions.tsx:160:write` stores [] under the event; `FriendlyStyle.tsx:34:write` reprints existing declarations; onChange if empty or safe
- missing existing state (source or node.events undefined, empty text): `index.tsx:527:write` treated as {}; `Actions.tsx:160:write` treated as {}; `FriendlyStyle.tsx:34:write` only the new non-empty values are printed
- empty key or value: `index.tsx:527:write` missing or empty segment returns value; `Actions.tsx:160:write` passed through as given; `FriendlyStyle.tsx:34:write` empty value removes the property
- invalid input: `index.tsx:527:write` non-object or array source replaced by a new object; `Actions.tsx:160:write` no checks; `FriendlyStyle.tsx:34:write` unsafe non-empty result: no onChange
- time zone / units: `index.tsx:527:write` none; `Actions.tsx:160:write` none; `FriendlyStyle.tsx:34:write` keeps !important

### G0108.R.R (residual): name stem "write"

Anchor `packages/designer/src/panels/FriendlyStyle.tsx:34:write`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/designer/src/panels/Actions.tsx:160:write`

Predicted table (sonnet):

- empty object or list: `FriendlyStyle.tsx:34:write` {}: reprints existing declarations; calls onChange if the result is empty or safe; `Actions.tsx:160:write` (event, []): setNodeEvents with [event]: []
- undefined input: `FriendlyStyle.tsx:34:write` throws TypeError; `Actions.tsx:160:write` (undefined, undefined): setNodeEvents with 'undefined': undefined added
- empty value: `FriendlyStyle.tsx:34:write` removes that property; `Actions.tsx:160:write` empty refs stored under the event, not removed
- unsafe content: `FriendlyStyle.tsx:34:write` onChange not called if safeDeclarations rejects a non-empty result; `Actions.tsx:160:write` passed through unchecked
- existing !important: `FriendlyStyle.tsx:34:write` appends ' !important' to the new non-empty value; `Actions.tsx:160:write` no priority handling

## Union lines for .gitattributes

None needed: `init` reported the union lines present.

## Closed groups

None: the catalog has no `accepted.jsonl` yet.

## Unmatched accepted.jsonl lines

None: there is no `accepted.jsonl`.

## Draft accepted.jsonl lines

One per `draft` record in `accepted.out.jsonl` (48, one per counted job). Fill `bucket` (`accepted` or `out-of-scope`) and `reason`, then paste the line into `.claude/clean-code/find-reinvention/accepted.jsonl`. Group IDs restart on every run; the label is for people.

```jsonl
{"group":"G0003","bucket":"","members":["packages/core/src/css.ts:49:safeDeclarations","packages/core/src/css.ts:76:safeStyleValue"],"hashes":["730d39fefe288e016c7e30e4700217688919a72eca59d3fe10258e754e3afef0","6d140ec71260d2a61c5b9ad0d71163922b218e6404dbdc04269e28f58ace6d29"],"reason":""}
{"group":"G0008","bucket":"","members":["packages/core/src/actions.ts:44:jsonValue","packages/core/src/actions.ts:75:isJsonValue"],"hashes":["396ef875884b8016a9f8efb05ab6b18b3893bd232fcfb21abed4e36cd590a19b","c596a8a63d3ec0f6a4b1505622003b0abedff13f1cf79719a0ae2698394cbff5"],"reason":""}
{"group":"G0010","bucket":"","members":["packages/core/src/actions.ts:36:jsonShape","packages/core/src/actions.ts:48:walkJson"],"hashes":["1ccb449365ae8409622d6279f979a3bcb6540bea25e07488e34c8995c580c32d","9ab12c884da0b6b1f0243325d0759b82a5a313e9f69063bbd4418e9e7702c7f2"],"reason":""}
{"group":"G0011","bucket":"","members":["packages/core/src/image.ts:8:safeImageSource","packages/core/src/json.ts:122:safeHref"],"hashes":["60599fd06bebe675a072333ebf0151f3b9607bc6fc8270030800f10cf2d5cb01","edbcb8cb682dc7a707269f68801cdc388e9b307e5649df0ad999e9032bdff54d"],"reason":""}
{"group":"G0012","bucket":"","members":["packages/designer/src/panels/Actions.tsx:65:commit","packages/designer/src/panels/FormSettings.tsx:35:commitParams"],"hashes":["bb47fa261be74bdb49c8654582c9e991469069b2a8e6951d532c6bbc3358ee8a","96dc643a0bddab78ca98d698475795332b4c7249642ad76041a1bf2a7b1327ab"],"reason":""}
{"group":"G0014","bucket":"","members":["packages/renderer/src/index.tsx:519:contextWith","packages/renderer/src/index.tsx:527:write"],"hashes":["7d9ec2f3e6f86d26d054dd37089c2785a071c749467b0dc1495f33165747705c","82278ab8b0f15ef3105c357f7b8a41f5e33f1ec8f7d055a4990833c75d8d1801"],"reason":""}
{"group":"G0018","bucket":"","members":["packages/core/src/json.ts:148:isEmpty","packages/core/src/validation.ts:148:isMissing"],"hashes":["57d142c0e063c9313ad9bfe79746bc584c8cb0fe99bc4802dfb4b16f1a7f5bcf","76bc74bb10557967c2a894845f5b1252b58d527b4bd92686545c1e293b32782e"],"reason":""}
{"group":"G0018.R","bucket":"","members":["apps/demo-server/src/index.ts:132:object","packages/core/src/validation.ts:160:matchesFieldType"],"hashes":["99e7a900b68f05d40be22af0dce503a100231c5288150ee84a6ae78b53e11d6e","e3ebf0c063f8a3a489282514b15773ab181d5a96cddbd4ac8568a560d8b7855b"],"reason":""}
{"group":"G0020","bucket":"","members":["packages/core/src/validation.ts:156:asNumber","packages/core/src/validation.ts:185:comparableNumber"],"hashes":["60ae58c11a1db4ae4776bc4b11ef7aa3ca51ecc9ebf3a84257bcb6676fc09930","7b9987279a483280ee04a85811c7f09ffe1dac5d00939c631a39a19f4a118dbd"],"reason":""}
{"group":"G0025","bucket":"","members":["packages/core/src/json.ts:3:jsonToString","packages/renderer/src/kit-props.ts:5:str"],"hashes":["1b179b2e42d182912ea8e75679db067062ea11ae798776d8a243e1224bfe1f40","88992f2b908a41bfb847d11c2932f873762c2f28e8a3e7fa1ca142e4740d95fa"],"reason":""}
{"group":"G0031","bucket":"","members":["packages/designer/src/dnd.ts:179:resolveDrop","packages/designer/src/dnd.ts:370:resolveTreeDrop","packages/designer/src/panels/Canvas.tsx:398:resolveRelease","packages/designer/src/panels/Tree.tsx:258:resolveRelease"],"hashes":["cf9a44f609b93ae9240ca2e89dd42252455b2281e9af9602f3872ecd4bd009a7","e33b41118d938a040a478070862e1c71b4cd7dae14bdd1418d1b3c20866b39b2","fb62bcba5e777cc6b3b666c5d259c8c47a66f783ed39822733966b218cc3cb40","4e67e40c225868056190537e3b9316220bdf2ba2a167b6fbadb29abb169a403a"],"reason":""}
{"group":"G0033.R.R","bucket":"","members":["packages/core/src/tree.ts:190:operand","packages/core/src/tree.ts:238:operand"],"hashes":["5b7c2b63a46ba44584416899d60c745939ceb3be05b6a177e22cb12fe091b16b","9b8511dfb869ce9b18defea9f7c6a8d913fb0d6dd8b26f86de2818e8aecfe516"],"reason":""}
{"group":"G0035","bucket":"","members":["packages/core/src/condition.ts:82:evaluateCondition","packages/core/src/condition.ts:91:evaluate"],"hashes":["a39ef61533692d77175aa8f2ee1cdbb46f9199beba42f2c3d83d0f0d9b5cf65a","b7d3b378245e42b1dc4511605637e1ca2db2c47d4b6da56c355c51fcc14ed2b1"],"reason":""}
{"group":"G0036","bucket":"","members":["packages/core/src/tree.ts:29:visit","packages/core/src/tree.ts:94:visit"],"hashes":["680fe16470e22a288cdc5d82f7531f897b97f729287bb084c385145d7d12a0b0","c768fd65b62ae77e3b591f964cc7c4d6dddd36934dc398a97ef79d9d3e3fc648"],"reason":""}
{"group":"G0036.R","bucket":"","members":["packages/core/src/context.ts:13:fromCondition","packages/core/src/rows.ts:354:visit"],"hashes":["03ca24ba09155d430884ffe3c1a0dab852dc68c9ec61e14722beb0faae2894bc","e05bd18d2864b7ca5fb4d0d8b75e61fe2d5a0e6aa825bd0bf389774a6f0e364e"],"reason":""}
{"group":"G0036.R.R.R.R","bucket":"","members":["packages/designer/src/geometry.ts:94:visit","packages/designer/src/panels/Tree.tsx:78:visit"],"hashes":["ba91a65bd2504dfd21c53eb7c8ac1fb7ef85e0ae8f137d59b04a64c8702bf8c0","65d5107e7e51a514a49f3d9f4e235efe3e0affcc92f1febcb0f48f72446b8ba2"],"reason":""}
{"group":"G0039","bucket":"","members":["packages/core/src/tree.ts:42:childNodesOf","packages/renderer/src/index.tsx:342:childrenOf"],"hashes":["fd59fe8f70b432b8e3b9fb8881001826d4d034c08cebcf16917f465b66f7221e","7e6aa3ff64b75ed5913ac09e599ad0bb0897b9b27227920216e4206c53cb8377"],"reason":""}
{"group":"G0041","bucket":"","members":["apps/playground/src/examples/builders.ts:71:section","apps/playground/src/examples/character-layout.ts:39:section"],"hashes":["f1fb6501ad579fb529b4ff32680a259997ca03d7521aa437f4311dc14bd1e75a","c9ae5a104a26ff9c640644111660bb960b899b409680f0bbbbaaf3f6398c31fb"],"reason":""}
{"group":"G0041.R","bucket":"","members":["apps/playground/src/examples/builders.ts:104:step","apps/playground/src/examples/character-layout.ts:73:step","apps/playground/src/examples/character-layout.ts:83:folioStep"],"hashes":["b2b51bf872da1cca342084c65c731d276094ae322de99700d63224e7fbbc5755","8ccaec016ad54e730a11e4c3c11d2f00958019659a5faeab700ad0f062e07594","a61e690fa4b53bad31637f7fadbb8ca0236eded72d2f173f71017bf57eb81c68"],"reason":""}
{"group":"G0041.R.R","bucket":"","members":["apps/playground/src/examples/builders.ts:65:grid","apps/playground/src/examples/character-layout.ts:26:grid"],"hashes":["ccf2531a4cdc01058a9ff7d7c86550bd2d8fc97185434b28f27a49e93662196c","0cf5c078ba6ffa40c02d06d8ac0a58890bf7c4a8174ddaf3eee3f32be89d46a5"],"reason":""}
{"group":"G0041.R.R.R","bucket":"","members":["apps/playground/src/examples/builders.ts:81:repeat","apps/playground/src/examples/character-layout.ts:52:repeat"],"hashes":["8145396d669031a213cfb0027e179d4326e64d58b846b5750d683f7721e07dde","345ea0a48ced2f8a889fa1174c2930a237f97a0bfa6f081a7f61698d0bfdd828"],"reason":""}
{"group":"G0044","bucket":"","members":["packages/designer/src/panels/Tree.tsx:116:focusRow","packages/designer/src/panels/Tree.tsx:127:focusRowSoon"],"hashes":["2240c39a4fed320f2e2d5ca76fe310247d0659191edca50f6007fc66c4b16d92","fa71b13dc234b9858185fe9f324c4ad0ae526103383aeabe9dc696db7279b8d2"],"reason":""}
{"group":"G0047.R.R.R","bucket":"","members":["packages/core/src/tree.ts:129:freeKey","packages/core/src/tree.ts:138:numberedKey","packages/core/src/tree.ts:160:copyKey"],"hashes":["1b4b5ac55c9a7388a20ab71f544b2be17f49c071276c67b74806de24240ac0ff","8a02b2a999f39e9717c83e7c11d17bba270021c6af70a6a7465d7e815755054d","685cafe9e3779434cf91ac84b37ec8853f2059fdca824764250d03289f6ac900"],"reason":""}
{"group":"G0050","bucket":"","members":["packages/core/src/tree.ts:319:updateNode","packages/designer/src/store.ts:204:writeNode"],"hashes":["50f98406b19be2f26ca57e986288c2463757ada4d425a0a4ffdceb27304decc3","74741406d62f2d9e85e382aba10ff22deaa1a04525052eb5d487f40a3b087fb7"],"reason":""}
{"group":"G0053","bucket":"","members":["apps/playground/src/examples/builders.ts:27:field","apps/playground/src/examples/builders.ts:5:node","packages/core/src/factory.ts:28:instantiate","packages/designer/src/presets.ts:107:build"],"hashes":["fa4557f3edaff355b2d122dffcb0331b1639a9e7aa8d61ef69dd5dbfd786d1a5","b81e32a2c99b6c2406e4962ba37cc7997183ae78f18dd04fd90a635d54a76494","03b6b4f5303a9c783b43c4025eb1794b500d642e74a24ec52b1e1df22170a383","e1d4e8ea6f494bc454d7e60b826aba3a888cd7c6c0b9e3f4f301260ff278a8aa"],"reason":""}
{"group":"G0055","bucket":"","members":["apps/demo-server/src/index.ts:123:fault","packages/core/src/tree.ts:578:malformed"],"hashes":["e40582351d42eb6250a6397fa818f68bd05084946c8d80832d7f1f325d38128a","25af251075676b0550b065f617c13069acf7cbaac00e8463e88e62db4a119d64"],"reason":""}
{"group":"G0057","bucket":"","members":["packages/designer/src/panels/Actions.tsx:160:write","packages/designer/src/store.ts:604:setNodeEvents"],"hashes":["80688702c088407820cb9240a38f6d9558000073ebba4a93db98c57be5fa9a15","8ad285874fbbcc4179f807c5647d46d6395c7a3e76214e82b4a0a99b6eb5d1fd"],"reason":""}
{"group":"G0061","bucket":"","members":["packages/core/src/validation.ts:115:compiledPattern","packages/core/src/validation.ts:94:compilePattern"],"hashes":["32ca181bfa47aaf1bfdb625f9c81727b06ddce146f28a1d436a1d691dde75a1d","b361343de6ca233c61c468b4b5125da23b3bca97be8c459f608d0a57f25e1039"],"reason":""}
{"group":"G0062","bucket":"","members":["packages/designer/src/dnd.ts:406:treeForbidden","packages/designer/src/dnd.ts:48:forbiddenKeys"],"hashes":["9384146d07aabe5547013fb2ffddce1d3d60267ec05db9379213aebb66c851fc","78afdbd3d00a53cfed73e677a54d1c30e40d965ea48c70369cc364050d1d31a5"],"reason":""}
{"group":"G0063","bucket":"","members":["packages/designer/src/panels/Canvas.tsx:322:refresh","packages/designer/src/snapshot.ts:18:takeSnapshot"],"hashes":["49fc83e22acd9f4ff5e3be2f6b888d1eba44a29d8d6163405af6c93b4f10c1f1","674dc431cee42f7deb9eab14024a70a9a551864a4ebafada1ab2fdd4b2e6685c"],"reason":""}
{"group":"G0063.R","bucket":"","members":["packages/designer/src/drag.ts:112:cancel","packages/designer/src/drag.ts:171:abandon"],"hashes":["7b128717e0cde288b738c3cd8aeadd1be121924c23b8e9c62c681765cfd80d38","0c623f6aa43ce66eb31b3ab9027d173c041bdfe1250d568b24b03fca34cc32e2"],"reason":""}
{"group":"G0064","bucket":"","members":["packages/designer/src/dnd.ts:271:documentIndex","packages/designer/src/dnd.ts:287:indexInParent"],"hashes":["6462d13214b66f32765ae1395acddf816aa2d197dd3643ca7362ebfd7b496f8a","26e7b581e795cd7892b66bbaaed6392b749c5a23157e112c4aedfecb7d195567"],"reason":""}
{"group":"G0065","bucket":"","members":["packages/designer/src/panels/Canvas.tsx:298:measureNow","packages/designer/src/panels/Tree.tsx:63:measureNow"],"hashes":["9aebff4fded11739780dc8b415c78d7519bf985a394a5ed40ccc1e9d0c81d3aa","c96c7fd621461afaea232004b3eeb5dfa6fdd0632a2948e8cb86cbada3d50862"],"reason":""}
{"group":"G0067","bucket":"","members":["packages/designer/src/store.ts:327:commitDecided","packages/designer/src/store.ts:340:apply"],"hashes":["1eb2801d8b38eee000d45ecf4946aa0e93605270ea5dd647dc742f50f4979684","cce6cc8c5ee8139cde5ff444ef6ec6dce32d76d668702c97b4d02417dc9cca61"],"reason":""}
{"group":"G0072","bucket":"","members":["apps/playground/src/examples/builders.ts:42:text","apps/playground/src/examples/builders.ts:44:notes","apps/playground/src/examples/builders.ts:46:check","apps/playground/src/examples/builders.ts:47:date","apps/playground/src/examples/builders.ts:49:email","apps/playground/src/examples/character-layout.ts:64:notes"],"hashes":["7615fde8d994ae9fb542a6400624103026fb8633b20616e47686bcd4328b5f68","1b720d8d64f9470c26ccdb266a7bc25d253898196bcdb3dae4792039ee81dc12","3e35eeb335f1b636918960eedcc8fbe4f2646e3ba730057ea52bb8345aa28b3e","ce9178bb6cdaebc433575e83aab1c7fc81e06c664b8832369204a6da2541aa69","f30565dc0e4a8bf8564b131d24fe7e430d5fae9ef5af319691b1ba94314f2daf","0e036cb3a9a6d8de1d9339879b1928111b93bce5fa63af353db91d8d7e3c607b"],"reason":""}
{"group":"G0073","bucket":"","members":["packages/core/src/json.ts:26:optionValues","packages/core/src/json.ts:80:valuesFor"],"hashes":["f43f2a950f7e368fad6e5d4f912aa8a14d7f55a57f592e0f5b0ab84326e50295","837f28f0d1a192a45ce2164f35662440c8880dbe49c399510a2e1d016aa5e59e"],"reason":""}
{"group":"G0077","bucket":"","members":["packages/designer/src/PanelResize.tsx:118:currentSize","packages/designer/src/PanelResize.tsx:73:measure"],"hashes":["055865593d70f9543e8cff6fa2d5a47c70f7992fc34296d89588d02db1c304d9","d7e62b05edd495c241441abe3de5e2dcc3d3c4336d7c6811cbb5ccc16f25dfae"],"reason":""}
{"group":"G0079","bucket":"","members":["packages/core/src/background.ts:64:backgroundImageStyle","packages/kit-html/src/renderers.tsx:468:boxBackground"],"hashes":["90436f77025d3f6cafa34c7828816c70a8d76cd6e0d5824f779cbf262067449b","f7c2bf46269093ea7ba447157cd7e15caf1ead52a19320610f916d076cf087f9"],"reason":""}
{"group":"G0083","bucket":"","members":["packages/designer/src/panels/Tabs.tsx:31:tabId","packages/designer/src/panels/Tabs.tsx:32:panelId"],"hashes":["075ec423c4f82f81f5cc32718c2f569c54389736ff73f1303a9d31d9b6b8ee09","ae9b85ffecacd4731624e299ddf317546e55b93995e5ae90729b947489c9c8a2"],"reason":""}
{"group":"G0086","bucket":"","members":["packages/core/src/context.ts:179:collect","packages/core/src/context.ts:38:fromPropValue"],"hashes":["1d0e83c042766f3a900da76d9d6920e4dc0b8f84fb7103b1481c9cad6452c4f9","43561482b16b978c21260e80c36313b1007eca4ed7500b428e3fbd06380e106c"],"reason":""}
{"group":"G0087","bucket":"","members":["packages/core/src/tree.ts:226:repointDataKey","packages/designer/src/store.ts:256:binding"],"hashes":["1cc35919bd38e34873f4fbf9592d584c5e4debb998028b93eabdb107dc9cc8aa","47c75de0ee8c5682154db728f124c7c09be7e88a7c449bd75dff18bf3495b5c1"],"reason":""}
{"group":"G0090","bucket":"","members":["aliases.ts:8:at","scripts/check-dist.mjs:15:at","scripts/serve-playground.mjs:34:at"],"hashes":["29eba06ed63cec1f7673b515ea681aac554dc1b029f0a439fdfe8c2303fb1eef","06cab480df94b3f023bb9ca910ae60c7eb79973dc41592e72b90d8ced25fb9ad","0174348af65c202cdc0f6c2f9479edccf4861f6368abe9ab82a987302f5116f2"],"reason":""}
{"group":"G0091","bucket":"","members":["eslint.config.js:30:dynamicImportOf","eslint.config.js:35:dynamicImportUnder"],"hashes":["1054387cb76a5277b309eb3f2718f4d3e6b793c31cedb4bcf16cf6ffe3c49854","80f5bcaa67f259450185b8d7b034f5281549dd7f86740dd981bc740ab7f3d1bf"],"reason":""}
{"group":"G0096","bucket":"","members":["packages/designer/src/drag.ts:112:cancel","packages/designer/src/drag.ts:183:onCancel"],"hashes":["7b128717e0cde288b738c3cd8aeadd1be121924c23b8e9c62c681765cfd80d38","026cc7bbba3740bfb6b5ee26973f6291522729e4bd09e87929061bc7d3d29797"],"reason":""}
{"group":"G0099","bucket":"","members":["packages/designer/src/panels/Binding.tsx:201:commit","packages/designer/src/panels/Properties.tsx:118:commit","packages/designer/src/panels/Properties.tsx:193:commit"],"hashes":["d7dcfb0c3b87edececb6e9f20e1d017e2034fcc845f6c354593cbc5e1ac70156","74952f70f9895d10958fb4077cce5df52548c904e9f5377bf74ad2ed4bab6c9e","a328233f2138646e8c1c1765338b5490e3c178088069b004602a1793623cb0c2"],"reason":""}
{"group":"G0099.R","bucket":"","members":["packages/designer/src/FixedCanvas.tsx:46:commit","packages/designer/src/panels/ActionFields.tsx:387:commit","packages/designer/src/panels/Actions.tsx:65:commit","packages/designer/src/panels/ConditionEditor.tsx:271:commit","packages/designer/src/panels/ConditionEditor.tsx:349:commit","packages/designer/src/panels/FriendlyStyle.tsx:275:commit","packages/designer/src/panels/FriendlyStyle.tsx:368:commit","packages/designer/src/panels/ImageSource.tsx:47:commit","packages/designer/src/panels/Rules.tsx:292:commit","packages/designer/src/panels/StyleTab.tsx:172:commit"],"hashes":["b66af8a24eb05485b6d8a9117612157b9570415051c527e0fc59fba69d9f598c","6c8cbbda3c6fa9d2ddd8e0c160fb60b55caec8d52163336400db8ba88b5473d4","bb47fa261be74bdb49c8654582c9e991469069b2a8e6951d532c6bbc3358ee8a","30f04e3068b8107612d6467e08a5e88dae5113eea1d80f6102178bf34a18054d","4aaf78907dc04917ea13d02bdd1b1c6fc85c1485d5651215fd7d700c4f165bb0","d82ca5e54a87cd06c515e5e283ef8dfe29ebdc0284e95569f716a65520bc8c43","17ab0f740eaf89e77953a75313817b565326ca6cad4849d7cb290d9dda61fbfc","925297aac13cbd1e8edb2a400fcc628fb8f70f5b6b67a7284bf4178dec59c9c0","186ed0ce411644cdb08b683d8dc36ebd38a522bc47345a53282bad112ede43c4","9fa83e4d3673c1372365603bac1c640a9f453d53dd22cfa174c36913a11e8311"],"reason":""}
{"group":"G0100","bucket":"","members":["packages/designer/src/panels/DocumentDialog.tsx:104:copy","packages/designer/src/panels/PreviewData.tsx:22:copy"],"hashes":["d1c3043c75e51148b65e453885cfec582d53826dd0ad11cba3001b09dac17d51","f9da11a684584b0e5c79288ded7d05156919311745fa3499e96303d2367080d7"],"reason":""}
{"group":"G0108","bucket":"","members":["packages/designer/src/panels/ActionFields.tsx:53:write","packages/designer/src/panels/Rules.tsx:120:write"],"hashes":["17048de1fdb016eb8f8c51f32f7ec9385315ed92a1318b2de07e488bcefc8698","b4573812b267a75c8a2074f4ee1ba2e096d87b4b89f6489b85e7abe99ad4e73a"],"reason":""}
```

## Per-key unique hits

Grouping keys from `groups.jsonl`: `job` (input domain > output kind) and `stem` (shared name stem). 3 job groups also matched a stem group and were merged (key shown as both). Confirmed groups are the 40 groups with at least one counted job (a SAME or VARIANT verdict).

| key | groups proposed | confirmed groups only this key found |
| --- | --- | --- |
| job | 88 | 33 |
| stem | 14 | 4 (G0096, G0099, G0100, G0108) |
| job + stem (merged) | 3 | 3 found by both (G0033, G0036, G0090) |

This is the first run of this tool, so no key can be called a drop candidate yet; that needs two runs.

## Domain mapping

Version 65 (the line count of `domains.jsonl`). 492 mapping strings in `mapping.jsonl`. `nojob.jsonl` marks D0035 (no input / signal) as carrying no job, so its groups rank last.

| domain | name | mapping strings |
| --- | --- | --- |
| D0001 | CSS declaration text | 13 |
| D0002 | CSS property name | 1 |
| D0003 | DOM element | 5 |
| D0004 | HTTP request body | 3 |
| D0005 | unknown JSON value | 8 |
| D0006 | URL / link address | 7 |
| D0007 | action reference | 17 |
| D0008 | evaluation scope / context | 12 |
| D0009 | data key / answer path | 22 |
| D0010 | single answer value | 16 |
| D0011 | form answers record | 15 |
| D0012 | prop value of unknown shape | 8 |
| D0013 | property / attribute name | 6 |
| D0014 | rectangle geometry | 13 |
| D0015 | pointer event / position | 18 |
| D0016 | numeric value | 5 |
| D0017 | condition operand | 12 |
| D0018 | condition tree | 13 |
| D0019 | component node | 28 |
| D0020 | component node key | 15 |
| D0021 | component tree / form document | 19 |
| D0022 | component type definition | 14 |
| D0023 | free text entry | 12 |
| D0024 | error / message text | 12 |
| D0025 | event handler wiring | 8 |
| D0026 | validation rule | 19 |
| D0027 | regex pattern | 3 |
| D0028 | drag and drop state | 19 |
| D0029 | document store / persistence | 12 |
| D0030 | edit history | 5 |
| D0031 | language / locale | 12 |
| D0032 | label / help text | 6 |
| D0033 | choice option | 8 |
| D0034 | keyboard event | 1 |
| D0035 | no input / signal | 7 |
| D0036 | designer pane size | 13 |
| D0037 | tree edit operation | 8 |
| D0038 | heading | 4 |
| D0039 | image settings | 3 |
| D0040 | grid layout | 5 |
| D0041 | unhandled union tag | 3 |
| D0042 | identifier / name | 11 |
| D0043 | untrusted document input | 8 |
| D0044 | field data type | 2 |
| D0045 | designer shell ref | 4 |
| D0046 | designer theme mode | 3 |
| D0047 | server lifecycle | 1 |
| D0048 | property binding | 2 |
| D0049 | render surface / zone | 7 |
| D0050 | error boundary state | 1 |
| D0051 | side effect | 1 |
| D0052 | click suppression flag | 2 |
| D0053 | component theme settings | 1 |
| D0054 | field layout settings | 1 |
| D0055 | field schema change set | 1 |
| D0056 | filesystem path | 4 |
| D0057 | form step flow | 1 |
| D0058 | invariant assertion | 1 |
| D0059 | tooling configuration | 1 |
| D0060 | module name | 2 |
| D0061 | package version / release | 4 |
| D0062 | optional list | 1 |
| D0063 | persisted preference | 1 |
| D0064 | ordered value pair | 1 |
| D0065 | text caret layout | 1 |
