# Find-reinvention appendix: packages/renderer

Run at commit 56c96fc. Canary rows are left out of every list below, and the canary's column is removed from the one table that held it (G0003). Table cells are the judge's predictions (`table` lines in `judgments.jsonl`), not run output; run output is in the report.

## Judged groups

Every line of `judged.jsonl` in file order: 6 lines, less 2 that hold one real function once canary rows are left out. A job marked "counted" is one of the counted jobs.

### G0002 (group): component tree -> boolean

Anchor `packages/renderer/src/index.tsx:171:readsData`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/renderer/src/index.tsx:337:callsEvaluate`

Predicted table (sonnet):

- null or undefined: `index.tsx:171:readsData` throws TypeError; `index.tsx:337:callsEvaluate` throws TypeError
- empty string: `index.tsx:171:readsData` false; `index.tsx:337:callsEvaluate` true
- string containing '"computed"': `index.tsx:171:readsData` false; `index.tsx:337:callsEvaluate` true
- other string: `index.tsx:171:readsData` false; `index.tsx:337:callsEvaluate` false
- node object without props: `index.tsx:171:readsData` false; `index.tsx:337:callsEvaluate` throws TypeError
- node with only static or i18n object props: `index.tsx:171:readsData` false; `index.tsx:337:callsEvaluate` throws TypeError
- node with a computed-kind prop: `index.tsx:171:readsData` true; `index.tsx:337:callsEvaluate` throws TypeError
- node with an object prop lacking kind: `index.tsx:171:readsData` true; `index.tsx:337:callsEvaluate` throws TypeError
- node with only null, primitive or array props: `index.tsx:171:readsData` false; `index.tsx:337:callsEvaluate` throws TypeError

### G0003 (group): component tree -> collection

Anchor `packages/renderer/src/index.tsx:451:childrenOf`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/renderer/src/index.tsx:658:navigationFor`

Predicted table (sonnet):

- node null or undefined: `index.tsx:451:childrenOf` throws TypeError; `index.tsx:658:navigationFor` depends on walk (not shown)
- children missing or not an array, no renderWhen: `index.tsx:451:childrenOf` []; `index.tsx:658:navigationFor` NO_NAVIGATION (empty map), assuming walk accepts the node
- children []: `index.tsx:451:childrenOf` []; `index.tsx:658:navigationFor` NO_NAVIGATION if root has no renderWhen
- children with non-empty string keys, no renderWhen: `index.tsx:451:childrenOf` all children; `index.tsx:658:navigationFor` NO_NAVIGATION
- child with key '', no renderWhen: `index.tsx:451:childrenOf` [that child]; `index.tsx:658:navigationFor` NO_NAVIGATION
- falsy, primitive or non-string-key children: `index.tsx:451:childrenOf` dropped; `index.tsx:658:navigationFor` depends on walk (not shown)
- conditional nodes, current context value matches a destination: `index.tsx:451:childrenOf` direct children with string keys; `index.tsx:658:navigationFor` map of matching node keys to {position, back?, next?}

### G0004 (group): component props -> record

Anchor `packages/renderer/src/index.tsx:376:getDerivedStateFromProps`. 0 SAME, 0 VARIANT, 1 DIFFERENT.

- DIFFERENT `packages/renderer/src/index.tsx:318:drawInputsOf`

Predicted table (sonnet):

- valid props, state not failed: `index.tsx:376:getDerivedStateFromProps` null; `index.tsx:318:drawInputsOf` DrawInputs record (state not read)
- valid props, failed, no stored inputs: `index.tsx:376:getDerivedStateFromProps` {failed: true, inputs}; `index.tsx:318:drawInputsOf` DrawInputs record
- valid props, failed, inputs unchanged: `index.tsx:376:getDerivedStateFromProps` null; `index.tsx:318:drawInputsOf` DrawInputs record
- valid props, failed, inputs changed: `index.tsx:376:getDerivedStateFromProps` {failed: false, inputs: null}; `index.tsx:318:drawInputsOf` DrawInputs record
- props null or undefined, failed state: `index.tsx:376:getDerivedStateFromProps` null; `index.tsx:318:drawInputsOf` throws TypeError
- missing runtime or throwing kit getter, failed state: `index.tsx:376:getDerivedStateFromProps` null; `index.tsx:318:drawInputsOf` throws
- null state: `index.tsx:376:getDerivedStateFromProps` throws TypeError; `index.tsx:318:drawInputsOf` not applicable (no state parameter)

### G0005 (group, counted): context value -> record

Anchor `packages/renderer/src/index.tsx:636:contextWith`. 0 SAME, 1 VARIANT, 0 DIFFERENT.

- VARIANT `packages/renderer/src/index.tsx:644:write`

Predicted table (sonnet):

- current undefined, path 'a.b', value 1, at 0: `index.tsx:636:contextWith` {a:{b:1}} (if keys pass keyProblem); `index.tsx:644:write` {a:{b:1}}
- current {x:2}, path 'a', value 1, at 0: `index.tsx:636:contextWith` {x:2,a:1}; `index.tsx:644:write` {x:2,a:1}
- array or primitive current, path 'a', value 1: `index.tsx:636:contextWith` {a:1}; `index.tsx:644:write` {a:1}
- empty path '', value 1: `index.tsx:636:contextWith` undefined if keyProblem('') reports a problem (not shown), else 1; `index.tsx:644:write` 1
- empty segment 'a..b', current undefined, value 1: `index.tsx:636:contextWith` undefined if keyProblem('') reports a problem (not shown), else {a:1}; `index.tsx:644:write` {a:1}
- path '__proto__', current undefined, value 1: `index.tsx:636:contextWith` undefined if keyProblem rejects it (not shown), else object with own '__proto__': 1; `index.tsx:644:write` object with own '__proto__': 1
- path 'a.b', source {}, value 1, at 1: `index.tsx:636:contextWith` not expressible (at fixed at 0); `index.tsx:644:write` {b:1}
- path 'a', value 1, at past the end: `index.tsx:636:contextWith` not expressible (at fixed at 0); `index.tsx:644:write` 1

## Union lines for .gitattributes

None to add: `init` reported `union: present`.

## Closed groups

None: the catalog has no `accepted.jsonl`.

## Unmatched accepted.jsonl lines

None: the catalog has no `accepted.jsonl`.

## Draft accepted.jsonl lines

One per open group, ready to paste into `.claude/clean-code/find-reinvention/packages/renderer/accepted.jsonl` once `bucket` and `reason` are filled:

```
{"group":"G0005","bucket":"","members":["packages/renderer/src/index.tsx:636:contextWith","packages/renderer/src/index.tsx:644:write"],"hashes":["7d9ec2f3e6f86d26d054dd37089c2785a071c749467b0dc1495f33165747705c","82278ab8b0f15ef3105c357f7b8a41f5e33f1ec8f7d055a4990833c75d8d1801"],"reason":""}
```

## Per-key unique hits

Grouping keys from `groups.jsonl`, counting groups with two or more real members. Confirmed groups are those with a counted job (a SAME or VARIANT verdict).

| key | groups proposed | confirmed groups only this key found |
| --- | --- | --- |
| job | 4 | 1 (G0005) |
| stem | 0 | 0 |

This is the first run at this scope, so no key can be called a drop candidate yet; that needs two runs.

## Domain mapping

Version 10 (lines in `domains.jsonl`); `nojob.jsonl` is empty.

| ID | Name | Definition |
| --- | --- | --- |
| D0001 | form state | The current state of a form or wizard, including ambient context, step navigation position, and validation error mappings. |
| D0002 | component tree | A renderable component node or hierarchy of nodes, along with its identifying signature. |
| D0003 | component props | The properties or inputs passed to a component for rendering or error-boundary handling. |
| D0004 | property value | A single value assigned to or bound to a named property or form field, including changed field values. |
| D0005 | context value | A value retrieved from a shared or nested context, possibly addressed by a path. |
| D0006 | node event | An event emitted by a component node or the set of handlers that respond to such events. |
| D0007 | setting value | A scalar configuration value such as a numeric amount, boolean toggle, or required flag. |
| D0008 | list entries | An ordered collection of items to be displayed or processed. |
| D0009 | text template | A string containing text with placeholders to be filled in. |
| D0010 | render error | An error raised during the rendering of a component. |

| Input string | Domain |
| --- | --- |
| ambient form state | D0001 |
| boundary props | D0003 |
| changed field value | D0004 |
| component node | D0002 |
| context path value | D0005 |
| form component tree | D0002 |
| form error map | D0001 |
| list entries | D0008 |
| nested context value | D0005 |
| node event | D0006 |
| node event handlers | D0006 |
| node signature | D0002 |
| numeric setting | D0007 |
| property binding | D0004 |
| property value | D0004 |
| render error | D0010 |
| render inputs | D0003 |
| required flag | D0007 |
| step navigation state | D0001 |
| text template | D0009 |
| toggle setting | D0007 |
