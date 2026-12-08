# Find-reinvention appendix: apps/playground

Run at commit 56c96fc. Canary rows are left out of every list and table below. Table cells are the judge's predictions (`table` lines in `judgments.jsonl`), not run output; run output for the seven executed groups is in the report.

## Judged groups

Every line of `judged.jsonl` in file order: 13 lines less G0007, which holds one function once canary rows are left out; 12 remain (6 groups, 6 residuals). A job marked "counted" is one of the 7 counted jobs. Table cells longer than 240 characters are cut, marked with an ellipsis.

### G0001 (group, counted): field label -> record

Anchor `apps/playground/src/examples/builders.ts:42:text`. 0 SAME, 1 VARIANT, 4 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:44:notes`
- DIFFERENT `apps/playground/src/examples/builders.ts:46:check`
- DIFFERENT `apps/playground/src/examples/builders.ts:47:date`
- VARIANT `apps/playground/src/examples/builders.ts:49:email`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:64:notes`

Predicted table (sonnet):

- key 'k', label 'L', optional args omitted: `builders.ts:42:text` TextField k, label L, validations []; `builders.ts:49:email` TextField k, label L, validations required+email; `builders.ts:44:notes` TextArea k, label L, helperText '', rows 3, validations []; `character-layout.ts:64:notes` TextArea k, label L, helperText '', rows 2, validations []; `builders.ts:47:date` DatePicker k, label L, validations []; `builders.ts:46:check` Checkbox k, label L, validations []
- label omitted: `builders.ts:42:text` TextField, label prop undefined; `builders.ts:49:email` TextField, label 'Email', required+email; `builders.ts:44:notes` TextArea, label prop undefined, rows 3; `character-layout.ts:64:notes` TextArea, label prop undefined, rows 2; `builders.ts:47:date` DatePicker, label prop undefined; `builders.ts:46:check` Checkbox, label prop undefined
- empty key and label: `builders.ts:42:text` TextField, key '', label ''; `builders.ts:49:email` TextField, key '', label '', required+email; `builders.ts:44:notes` TextArea, key '', label '', rows 3; `character-layout.ts:64:notes` TextArea, key '', label '', rows 2; `builders.ts:47:date` DatePicker, key '', label ''; `builders.ts:46:check` Checkbox, key '', label ''
- third argument [{key:'minLength'}] (a rule set email cannot produce): `builders.ts:42:text` validations copy of [minLength]; `builders.ts:49:email` no rules parameter; extra argument ignored, required+email; `builders.ts:44:notes` taken as help: helperText is the array, validations []; `character-layout.ts:64:notes` taken as help: helperText is the array, validations [], rows 2; `builders.ts:47:date` validations copy of [minLength]; `builders.ts:46:check` extra argument ignored, validations []
- third argument 'H' (help text): `builders.ts:42:text` invalid rules: throws TypeError (string has no map); `builders.ts:49:email` ignored, required+email; `builders.ts:44:notes` helperText 'H', rows 3; `character-layout.ts:64:notes` helperText 'H', rows 2; `builders.ts:47:date` invalid rules: throws TypeError (string has no map); `builders.ts:46:check` ignored, validations []

### G0001.R (residual, counted): field label -> record

Anchor `apps/playground/src/examples/builders.ts:44:notes`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:46:check`
- DIFFERENT `apps/playground/src/examples/builders.ts:47:date`
- VARIANT `apps/playground/src/examples/character-layout.ts:64:notes`

Predicted table (sonnet):

- normal key and label: `builders.ts:44:notes` field TextArea, rules [], helperText '', rows 3; `builders.ts:46:check` field Checkbox with key and label, no rules or extra props passed; `builders.ts:47:date` field DatePicker with key and label, rules []; `character-layout.ts:64:notes` TextArea from baseNotes (assumed to be builders notes), helperText '', rows prop(2)
- empty key and label: `builders.ts:44:notes` TextArea with '' key and label, rows 3; `builders.ts:46:check` Checkbox with '' key and label; `builders.ts:47:date` DatePicker with '' key and label, rules []; `character-layout.ts:64:notes` TextArea with '' key and label, rows 2
- invalid or odd strings (not validated here): `builders.ts:44:notes` passed to field unchanged, rows 3; `builders.ts:46:check` passed to field unchanged; `builders.ts:47:date` passed to field unchanged; `character-layout.ts:64:notes` passed to baseNotes unchanged, rows 2
- third argument omitted: `builders.ts:44:notes` helperText ''; `builders.ts:46:check` no third parameter; no helperText passed; `builders.ts:47:date` rules []; `character-layout.ts:64:notes` helperText ''
- help text 'h' as third argument: `builders.ts:44:notes` helperText 'h', rows 3; `builders.ts:46:check` not accepted by signature; ignored at runtime; `builders.ts:47:date` not accepted by signature (third is rules); at runtime 'h' would be passed as rules; `character-layout.ts:64:notes` helperText 'h', rows 2
- non-empty validation rules: `builders.ts:44:notes` cannot be passed; rules always []; `builders.ts:46:check` cannot be passed; `builders.ts:47:date` DatePicker with the given rules; `character-layout.ts:64:notes` cannot be passed; rules from baseNotes
- units (rows): `builders.ts:44:notes` 3; `builders.ts:46:check` none set here; `builders.ts:47:date` none set here; `character-layout.ts:64:notes` 2

### G0001.R.R (residual): field label -> record

Anchor `apps/playground/src/examples/builders.ts:47:date`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:46:check`

Predicted table (sonnet):

- empty key and label, rules omitted: `builders.ts:47:date` field('DatePicker', '', '', []); `builders.ts:46:check` field('Checkbox', '', '')
- ordinary key 'k', label 'L': `builders.ts:47:date` field('DatePicker', 'k', 'L', []); `builders.ts:46:check` field('Checkbox', 'k', 'L')
- invalid or odd strings: `builders.ts:47:date` passed unchecked to a DatePicker field; `builders.ts:46:check` passed unchecked to a Checkbox field
- non-empty rules [r] supplied: `builders.ts:47:date` field('DatePicker', key, label, [r]); `builders.ts:46:check` not accepted by the signature; if forced at runtime, ignored: field('Checkbox', key, label)
- time zone or units: `builders.ts:47:date` no handling in this function; `builders.ts:46:check` no handling in this function

### G0002 (group, counted): component specification -> record

Anchor `apps/playground/src/examples/builders.ts:5:node`. 0 SAME, 1 VARIANT, 1 DIFFERENT.

- VARIANT `apps/playground/src/examples/builders.ts:27:field`
- DIFFERENT `apps/playground/src/examples/character-play.ts:15:inline`

Predicted table (sonnet):

- valid field type, key, label: `builders.ts:5:node` component with label passed in values; default validations; `character-play.ts:15:inline` not applicable: takes a component; sets inlineLabel true, inputWidth 56; `builders.ts:27:field` component with label; validations []
- empty type: `builders.ts:5:node` throws 'Unknown example component: '; `character-play.ts:15:inline` '' as component: throws TypeError; `builders.ts:27:field` throws 'Unknown example component: '
- unknown type: `builders.ts:5:node` throws 'Unknown example component: X'; `character-play.ts:15:inline` string as component: throws TypeError; `builders.ts:27:field` throws 'Unknown example component: X'
- non-field type (Heading): `builders.ts:5:node` Heading with 24px CSS (32px if level h1); `character-play.ts:15:inline` given a Heading component: adds both props, returns it; `builders.ts:27:field` throws 'Not a field: Heading'
- rules [{key:'maxItems',value:30}] (node cannot set this): `builders.ts:5:node` no rules parameter; fourth argument would be children; `character-play.ts:15:inline` no rules parameter; `builders.ts:27:field` validations copy of the rules
- children [c]: `builders.ts:5:node` result.children = [c]; `character-play.ts:15:inline` no children parameter; `builders.ts:27:field` no children parameter
- width/units (width 0 or omitted): `builders.ts:5:node` no width parameter; `character-play.ts:15:inline` inputWidth 0 if passed, 56 if omitted; `builders.ts:27:field` no width parameter

### G0003 (group, counted): component children -> record

Anchor `apps/playground/src/examples/builders.ts:65:grid`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `apps/playground/src/examples/character-layout.ts:26:grid`

Predicted table (sonnet):

- defaults, children [c]: `builders.ts:65:grid` Grid columns 2, gap 20, minColumnWidth 200 [c]; `character-layout.ts:26:grid` Grid columns 2, gap 12, minColumnWidth 160, fillWidth true [c]
- empty children: `builders.ts:65:grid` Grid with children [], gap 20, min 200; `character-layout.ts:26:grid` Grid with children [], gap 12, min 160, fillWidth true
- columns 0, minimum -1: `builders.ts:65:grid` columns 0, minColumnWidth -1, gap 20; `character-layout.ts:26:grid` columns 0, minColumnWidth -1, gap 12, fillWidth true
- empty key: `builders.ts:65:grid` Grid key ''; `character-layout.ts:26:grid` Grid key ''

### G0004 (group): example identifier -> none

Anchor `apps/playground/src/App.tsx:136:chooseExample`. 0 SAME, 0 VARIANT, 3 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:152:chooseKit`
- DIFFERENT `apps/playground/src/App.tsx:162:resetExample`
- DIFFERENT `apps/playground/src/ExampleGallery.tsx:24:choose`

Predicted table (sonnet):

- empty id (not current): `App.tsx:136:chooseExample` switches to draft '' and removes 'example' URL parameter; `App.tsx:162:resetExample` takes no id; `ExampleGallery.tsx:24:choose` onChoose(''), closes dialog; `App.tsx:152:chooseKit` kit set to '' and stored
- id equal to current: `App.tsx:136:chooseExample` no-op; `App.tsx:162:resetExample` takes no id; resets current session if it matches an example; `ExampleGallery.tsx:24:choose` onChoose(id), closes dialog; `App.tsx:152:chooseKit` sets and stores id again, resets initial to latest
- unknown id: `App.tsx:136:chooseExample` uses cached or loadDraft(id) draft, writes id to URL; `App.tsx:162:resetExample` if session id matches no example: no-op; `ExampleGallery.tsx:24:choose` onChoose(id), closes dialog; `App.tsx:152:chooseKit` sets and stores id unchecked
- known other id: `App.tsx:136:chooseExample` switches session and document, updates URL; `App.tsx:162:resetExample` takes no id; restores current example's original document; `ExampleGallery.tsx:24:choose` onChoose(id), closes dialog; `App.tsx:152:chooseKit` sets and stores it as a kit id
- storage unavailable: `App.tsx:136:chooseExample` no direct storage access; depends on loadDraft; `App.tsx:162:resetExample` no storage access; `ExampleGallery.tsx:24:choose` no direct storage access; depends on onChoose; `App.tsx:152:chooseKit` error swallowed; kit still set

### G0004.R (residual): example identifier -> none

Anchor `apps/playground/src/App.tsx:152:chooseKit`. 0 SAME, 0 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/App.tsx:162:resetExample`
- DIFFERENT `apps/playground/src/ExampleGallery.tsx:24:choose`

Predicted table (sonnet):

- known id: `App.tsx:152:chooseKit` sets initial to latest document, sets kit id, stores it under KIT_KEY; `App.tsx:162:resetExample` takes no id; if session.id matches an example, restores its draft, document and session, clears errors, increments reset count; `ExampleGallery.tsx:24:choose` calls onChoose(id), then closes dialog
- empty id: `App.tsx:152:chooseKit` sets and stores ''; `App.tsx:162:resetExample` empty session.id with no match: returns, no change; `ExampleGallery.tsx:24:choose` calls onChoose(''), then closes dialog
- unknown id: `App.tsx:152:chooseKit` sets and stores it unchecked; `App.tsx:162:resetExample` unmatched session.id: returns, no change; `ExampleGallery.tsx:24:choose` passes it to onChoose, then closes dialog
- browser storage unavailable: `App.tsx:152:chooseKit` state still updated; storage error swallowed; `App.tsx:162:resetExample` no direct storage access; `ExampleGallery.tsx:24:choose` no direct storage access; depends on onChoose
- dialog ref null: `App.tsx:152:chooseKit` no dialog involved; `App.tsx:162:resetExample` no dialog involved; `ExampleGallery.tsx:24:choose` calls onChoose; close skipped
- callee throws: `App.tsx:152:chooseKit` setItem error caught; state setter errors not caught; `App.tsx:162:resetExample` error propagates; `ExampleGallery.tsx:24:choose` onChoose error propagates; dialog not closed
- time zone or units: `App.tsx:152:chooseKit` none; `App.tsx:162:resetExample` none; `ExampleGallery.tsx:24:choose` none

### G0004.R.R (residual): example identifier -> none

Anchor `apps/playground/src/App.tsx:162:resetExample`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/ExampleGallery.tsx:24:choose`

Predicted table (sonnet):

- empty id or empty session id with no matching example: `App.tsx:162:resetExample` returns undefined with no state change; `ExampleGallery.tsx:24:choose` calls onChoose(''), then closes the dialog if present
- unknown id: `App.tsx:162:resetExample` returns undefined with no state change; `ExampleGallery.tsx:24:choose` calls onChoose(id), then closes the dialog if present
- known id: `App.tsx:162:resetExample` stores a fresh draft, resets document and session, clears save error, increments reset count; `ExampleGallery.tsx:24:choose` calls onChoose(id), then closes the dialog if present
- dialog ref null: `App.tsx:162:resetExample` not used; `ExampleGallery.tsx:24:choose` calls onChoose(id); close is skipped
- time zone or units: `App.tsx:162:resetExample` none; `ExampleGallery.tsx:24:choose` none

### G0005 (group): form document -> none

Anchor `apps/playground/src/App.tsx:121:persist`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/everyday.ts:405:localize`

Predicted table (sonnet):

- valid document, no session error: `App.tsx:121:persist` records draft, writes JSON to storage, clears save error; `everyday.ts:405:localize` takes no argument; rewrites workshopEnrollment props and rule messages to i18n
- null or undefined argument: `App.tsx:121:persist` records it; stringifies and attempts to store if no session error; `everyday.ts:405:localize` argument ignored; same mutation of workshopEnrollment
- session load error: `App.tsx:121:persist` updates memory only; `everyday.ts:405:localize` no session concept; same mutation
- stringify or storage failure: `App.tsx:121:persist` sets 'Local saving is unavailable...' error; `everyday.ts:405:localize` no storage use
- component with no children or validations: `App.tsx:121:persist` stored as is; `everyday.ts:405:localize` skips those parts; prop replaced only if an en-US key exists
- no matching en-US translation: `App.tsx:121:persist` stored as is; `everyday.ts:405:localize` prop kept; rule messages still replaced

### G0006 (group, counted): section content -> record

Anchor `apps/playground/src/examples/builders.ts:104:step`. 0 SAME, 2 VARIANT, 4 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:71:section`
- DIFFERENT `apps/playground/src/examples/builders.ts:81:repeat`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:39:section`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:52:repeat`
- VARIANT `apps/playground/src/examples/character-layout.ts:73:step`
- VARIANT `apps/playground/src/examples/character-layout.ts:83:folioStep`

Predicted table (sonnet):

- key k, title T, children [c]: `builders.ts:104:step` Step gap 24 [h2 T, c]; shown when context step == T; `character-layout.ts:73:step` Step gap 18 [h2 T with serif 22px added, c]; shown when step == T; `character-layout.ts:39:section` Stack gap 12 [styled h3 T, c], min-width:0; no condition; `builders.ts:71:section` outlined Card T, subtitle '' [Stack gap 20 [c]]; `builders.ts:81:repeat` 4th arg help undefined: Repeater kList, dataKey k, maxItems 30 [Card 'T details' [Stack [c]]]; `character-layout.ts:83:folioStep` Step gap 18 [styled h2 T, Grid 2 cols [c]]; shown when step == T; `character-layout.ts:52:repeat` help undefined: section titled RECORD_TITLES[k] or T [Repeater gap 12 [Stack [c]]]
- empty children: `builders.ts:104:step` Step [heading only]; `character-layout.ts:73:step` Step [styled heading only]; `character-layout.ts:39:section` Stack [heading only]; `builders.ts:71:section` Card [empty Stack]; `builders.ts:81:repeat` Repeater [Card [empty Stack]]; `character-layout.ts:83:folioStep` Step [heading, empty Grid]; `character-layout.ts:52:repeat` section [Repeater [empty Stack]]
- empty title: `builders.ts:104:step` heading ''; condition step == ''; `character-layout.ts:73:step` heading ''; condition step == ''; `character-layout.ts:39:section` heading ''; `builders.ts:71:section` Card title ''; `builders.ts:81:repeat` label '', row title ' details'; `character-layout.ts:83:folioStep` heading ''; condition step == ''; `character-layout.ts:52:repeat` section title RECORD_TITLES[k] or ''
- fourth argument 'S': `builders.ts:104:step` ignored; `character-layout.ts:73:step` ignored; `character-layout.ts:39:section` ignored; `builders.ts:71:section` Card subtitle 'S'; `builders.ts:81:repeat` Repeater helperText 'S'; `character-layout.ts:83:folioStep` ignored; `character-layout.ts:52:repeat` Repeater helperText 'S'
- duplicate titles or keys: `builders.ts:104:step` accepted; identical conditions for equal titles; `character-layout.ts:73:step` accepted; identical conditions; `character-layout.ts:39:section` accepted unchecked; `builders.ts:71:section` accepted unchecked; `builders.ts:81:repeat` accepted; same dataKey; `character-layout.ts:83:folioStep` accepted; identical conditions; `character-layout.ts:52:repeat` accepted; same dataKey

### G0006.R (residual, counted): section content -> record

Anchor `apps/playground/src/examples/builders.ts:81:repeat`. 0 SAME, 1 VARIANT, 2 DIFFERENT.

- DIFFERENT `apps/playground/src/examples/builders.ts:71:section`
- DIFFERENT `apps/playground/src/examples/character-layout.ts:39:section`
- VARIANT `apps/playground/src/examples/character-layout.ts:52:repeat`

Predicted table (sonnet):

- normal inputs (key k, label/title L, children [c]): `builders.ts:81:repeat` Repeater kList, label L, dataKey k, maxItems 30, gap 20; child is Card kRow titled 'L details' holding Stack kRowContent [c]; `builders.ts:71:section` outlined Card k, title L, subtitle ''; Stack kContent gap 20 [c]; `character-layout.ts:52:repeat` Stack section kSection with h3 RECORD_TITLES[k] or L, then Repeater kList (dataKey k, maxItems 30, gap 12) whose child is Stack kRow gap 12 [c]; `character-layout.ts:39:section` styled Stack k gap 12: h3 Heading kTitle 'L', then c
- empty children: `builders.ts:81:repeat` Repeater with row Card holding an empty Stack; `builders.ts:71:section` Card holding an empty Stack; `character-layout.ts:52:repeat` titled section holding Repeater with empty row Stack; `character-layout.ts:39:section` Stack holding only the heading
- empty key and label/title: `builders.ts:81:repeat` keys 'List', 'Row', 'RowContent'; dataKey ''; row title ' details'; `builders.ts:71:section` Card key '', title ''; Stack key 'Content'; `character-layout.ts:52:repeat` keys 'Section', 'SectionTitle', 'List', 'Row'; dataKey ''; heading RECORD_TITLES[''] or ''; `character-layout.ts:39:section` Stack key '', Heading key 'Title' with text ''
- invalid or duplicate key: `builders.ts:81:repeat` used unchecked as dataKey and prefix; `builders.ts:71:section` used unchecked; `character-layout.ts:52:repeat` used unchecked; an inherited object name such as 'toString' may yield a non-string title if RECORD_TITLES is a plain object; `character-layout.ts:39:section` used unchecked
- key present in RECORD_TITLES: `builders.ts:81:repeat` no lookup; row title is label + ' details'; `builders.ts:71:section` no lookup; given title; `character-layout.ts:52:repeat` outer heading is RECORD_TITLES[key]; `character-layout.ts:39:section` no lookup; given title
- empty help (repeat) or omitted subtitle: `builders.ts:81:repeat` helperText ''; `builders.ts:71:section` subtitle ''; `character-layout.ts:52:repeat` helperText '' (via baseRepeat); `character-layout.ts:39:section` no subtitle or help parameter
- fourth argument 'S': `builders.ts:81:repeat` helperText 'S'; `builders.ts:71:section` subtitle 'S'; `character-layout.ts:52:repeat` helperText 'S'; `character-layout.ts:39:section` not accepted; ignored at runtime
- units and limits: `builders.ts:81:repeat` maxItems 30, Repeater gap 20, row Stack gap 20; `builders.ts:71:section` Stack gap 20; `character-layout.ts:52:repeat` maxItems 30, gaps 12, heading 20px with 8px bottom padding; `character-layout.ts:39:section` gap 12, heading 20px with 8px bottom padding

### G0006.R.R (residual, counted): section content -> record

Anchor `apps/playground/src/examples/character-layout.ts:39:section`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `apps/playground/src/examples/builders.ts:71:section`

Predicted table (sonnet):

- empty children: `character-layout.ts:39:section` styled Stack(key, gap 12) holding only the styled h3 Heading; `builders.ts:71:section` outlined Card(key) holding an empty Stack(key+'Content', gap 20)
- non-empty children: `character-layout.ts:39:section` styled Stack(key, gap 12) [styled h3 Heading(key+'Title'), ...children]; `builders.ts:71:section` outlined Card(key, title, subtitle '') [Stack(key+'Content', gap 20, children)]
- empty key and title: `character-layout.ts:39:section` Stack key '', Heading key 'Title' with text ''; `builders.ts:71:section` Card key '' with title ''; Stack key 'Content' always
- invalid or duplicate keys and titles: `character-layout.ts:39:section` used unchecked; `builders.ts:71:section` used unchecked
- subtitle 'Sub' passed: `character-layout.ts:39:section` not accepted by the signature; if forced at runtime, ignored; `builders.ts:71:section` Card with subtitle 'Sub'
- units and styling: `character-layout.ts:39:section` gap 12; heading 20px font, 8px bottom padding and 1px border; min-width 0; `builders.ts:71:section` Stack gap 20; Card variant outlined

## Union lines

`init` reported `union: present`: `.gitattributes` already holds the `judgments.jsonl` and `files.jsonl` union lines, so none are drafted.

## Closed groups

None: there is no `accepted.jsonl` in this catalog folder.

## Unmatched accepted.jsonl lines

None.

## Draft accepted.jsonl lines

One per open counted job. Fill `bucket` (`accepted` or `out-of-scope`) and `reason` before adding a line to `accepted.jsonl` in this folder.

```
{"group":"G0001","bucket":"","members":["apps/playground/src/examples/builders.ts:42:text","apps/playground/src/examples/builders.ts:49:email"],"hashes":["7615fde8d994ae9fb542a6400624103026fb8633b20616e47686bcd4328b5f68","f30565dc0e4a8bf8564b131d24fe7e430d5fae9ef5af319691b1ba94314f2daf"],"reason":""}
{"group":"G0001.R","bucket":"","members":["apps/playground/src/examples/builders.ts:44:notes","apps/playground/src/examples/character-layout.ts:64:notes"],"hashes":["1b720d8d64f9470c26ccdb266a7bc25d253898196bcdb3dae4792039ee81dc12","0e036cb3a9a6d8de1d9339879b1928111b93bce5fa63af353db91d8d7e3c607b"],"reason":""}
{"group":"G0002","bucket":"","members":["apps/playground/src/examples/builders.ts:27:field","apps/playground/src/examples/builders.ts:5:node"],"hashes":["fa4557f3edaff355b2d122dffcb0331b1639a9e7aa8d61ef69dd5dbfd786d1a5","b81e32a2c99b6c2406e4962ba37cc7997183ae78f18dd04fd90a635d54a76494"],"reason":""}
{"group":"G0003","bucket":"","members":["apps/playground/src/examples/builders.ts:65:grid","apps/playground/src/examples/character-layout.ts:26:grid"],"hashes":["ccf2531a4cdc01058a9ff7d7c86550bd2d8fc97185434b28f27a49e93662196c","0cf5c078ba6ffa40c02d06d8ac0a58890bf7c4a8174ddaf3eee3f32be89d46a5"],"reason":""}
{"group":"G0006","bucket":"","members":["apps/playground/src/examples/builders.ts:104:step","apps/playground/src/examples/character-layout.ts:73:step","apps/playground/src/examples/character-layout.ts:83:folioStep"],"hashes":["b2b51bf872da1cca342084c65c731d276094ae322de99700d63224e7fbbc5755","8ccaec016ad54e730a11e4c3c11d2f00958019659a5faeab700ad0f062e07594","a61e690fa4b53bad31637f7fadbb8ca0236eded72d2f173f71017bf57eb81c68"],"reason":""}
{"group":"G0006.R","bucket":"","members":["apps/playground/src/examples/builders.ts:81:repeat","apps/playground/src/examples/character-layout.ts:52:repeat"],"hashes":["8145396d669031a213cfb0027e179d4326e64d58b846b5750d683f7721e07dde","345ea0a48ced2f8a889fa1174c2930a237f97a0bfa6f081a7f61698d0bfdd828"],"reason":""}
{"group":"G0006.R.R","bucket":"","members":["apps/playground/src/examples/builders.ts:71:section","apps/playground/src/examples/character-layout.ts:39:section"],"hashes":["f1fb6501ad579fb529b4ff32680a259997ca03d7521aa437f4311dc14bd1e75a","c9ae5a104a26ff9c640644111660bb960b899b409680f0bbbbaaf3f6398c31fb"],"reason":""}
```

## Per-key unique hits

Job key (canonical domain plus `domain_out`): 6 groups with two or more real members, which with their residuals give all 7 counted jobs. Name-stem key: no group left in `groups.jsonl` after `group` dropped duplicate and subset groups, so it found nothing unique this run (first package-scope run).

## Domain mapping (version 16: 16 domains, 0 nojob)

- D0001 style declarations: CSS property-value declarations to apply as styling. Strings: "CSS declarations"
- D0002 URL query string: The query-parameter portion of a URL to be parsed or read. Strings: "URL query string"
- D0003 field label: The human-readable label text for a form input such as a text, date, email, checkbox, or text-area field. Strings: "checkbox label", "date field label", "email field label", "text area label", "text field label"
- D0004 theme mode: The selected color theme setting, such as light or dark. Strings: "color theme mode"
- D0005 component specification: A declarative description of a single UI or form component, including form field components and their configuration. Strings: "component specification", "form field component", "form field specification"
- D0006 component children: A collection of child component nodes nested within a container, tree, grid, or layout component. Strings: "component tree nodes", "grid child components"
- D0007 layout component: A component whose role is arranging other components on the page. Strings: "layout component"
- D0008 grid track layout: The column or row track sizing definition for a grid layout. Strings: "grid track layout"
- D0009 example identifier: A key or name identifying an example, kit, or demo session to load or reference. Strings: "current example session", "example identifier", "kit identifier"
- D0010 form document: The complete content of a form definition document describing a whole form. Strings: "form definition content", "form document", "workshop form document"
- D0011 numeric bounds: The minimum and maximum limits allowed for a numeric field. Strings: "numeric field bounds"
- D0012 page nonce: A security nonce value read from page metadata. Strings: "page nonce meta"
- D0013 section content: The body content of a grouped portion of a form, such as a section, sheet section, wizard step, two-column step, or repeating row. Strings: "repeating row content", "section content", "sheet section content", "two-column step content", "wizard step content"
- D0014 preference key: The storage key under which a user preference is saved. Strings: "saved preference key"
- D0015 option labels: The list of display labels for the choices in a select input. Strings: "select option labels"
- D0016 condition value: The value a visibility condition compares against to decide whether something is shown. Strings: "visibility condition value"
