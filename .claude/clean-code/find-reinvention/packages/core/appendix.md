# Appendix: find-reinvention on packages/core

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434. Every path is under `packages/core/src/`.

## Judged groups

Every judged group and residual from `judged.jsonl`, with its anchor, verdicts, the side-by-side result where one ran, and the judge's predicted behaviour table (`table` lines in `judgments.jsonl`). Cells are predictions unless the run line says otherwise.

### G0001  `job:D0002>text`

- anchor: `css.ts:222:readDeclaration`
- DIFFERENT `css.ts:195:printDeclarations`
- DIFFERENT `css.ts:199:setDeclaration`
- DIFFERENT `css.ts:49:safeDeclarations`

| input | `readDeclaration` | `printDeclarations` | `setDeclaration` | `safeDeclarations` |
| --- | --- | --- | --- | --- |
| undefined text/list (name 'color', value 'blue') | '' | TypeError | 'color: blue' | undefined |
| empty text, or [] for print | '' | '' | 'color: blue' | undefined |
| whitespace-only text | '' (assuming parser yields none) | TypeError | 'color: blue' (assuming parser yields none) | undefined |
| non-string input (42) | depends on parseDeclarations (not shown) | TypeError | depends on parseDeclarations (not shown) | undefined |
| 'color: red' ([['color','red']] for print) | 'red' | 'color: red' | 'color: blue' | 'color: red' |
| value undefined or '' on 'color: red' | n/a (no value parameter); 'red' | n/a | '' | n/a; 'color: red' |
| 'margin: 0' queried for 'color' | '' | 'margin: 0' (given pairs) | 'margin: 0;\ncolor: blue' | 'margin: 0' |
| 'color: red; color: green' | 'red' (assuming parser keeps both) | 'color: red;\ncolor: green' (given pairs) | 'color: blue;\ncolor: green' (assuming parser keeps both) | input unchanged |
| 'a: url(x)' | '' for 'color' | 'a: url(x)' (given pairs) | 'a: url(x);\ncolor: blue' (assuming parser keeps it) | undefined (assuming FETCHING matches url) |

### G0001.R (residual of G0001)  `job:D0002>text`

- anchor: `css.ts:49:safeDeclarations`
- DIFFERENT `css.ts:195:printDeclarations`
- DIFFERENT `css.ts:199:setDeclaration`

| input | `safeDeclarations` | `printDeclarations` | `setDeclaration` |
| --- | --- | --- | --- |
| undefined (setDeclaration uses name='margin', value='0') | undefined | throws TypeError | 'margin: 0' |
| null | undefined | throws TypeError | 'margin: 0' if parseDeclarations accepts null (not shown) |
| empty string | undefined | throws TypeError | 'margin: 0' |
| whitespace only | undefined | throws TypeError | 'margin: 0' |
| empty array | undefined | '' | depends on parseDeclarations (not shown) |
| 'color: red;' | 'color: red;' | throws TypeError | 'color: red;\nmargin: 0' |
| pairs [['color','red'],['margin','0']] | undefined | 'color: red;\nmargin: 0' | depends on parseDeclarations (not shown) |
| empty text with undefined value | undefined | throws TypeError | '' |
| 'a{b}' (forbidden braces) | undefined (assuming FORBIDDEN matches braces) | throws TypeError | no validation; result depends on parseDeclarations (not shown) |

### G0001.R.R (residual of G0001)  `job:D0002>text`

- anchor: `css.ts:199:setDeclaration`
- DIFFERENT `css.ts:195:printDeclarations`

| input | `setDeclaration` | `printDeclarations` |
| --- | --- | --- |
| empty (no text and no value / []) | '' | '' |
| undefined first argument with color red | 'color: red' | TypeError for an undefined list |
| two declarations | 'name: value' entries joined by ';\n' | 'name: value' entries joined by ';\n' |
| empty value for color, the only declaration | '' (removed) | 'color: ' |
| name 'COLOR', value ' red ', new list | 'color: red' | 'COLOR:  red ' |

### G0002  `job:D0004>none`

- anchor: `context.ts:38:fromPropValue`
- VARIANT `context.ts:179:collect`

| input | `fromPropValue` | `collect` |
| --- | --- | --- |
| null or undefined | nothing added | nothing done |
| primitive ('', 0, 'x') | nothing added | nothing done |
| object whose kind is not 'condition' | nothing added | nothing done |
| kind 'condition' with a condition | fromCondition(condition,out) | visit(condition) |
| kind 'condition' with no condition property | fromCondition(undefined,out) | visit(undefined) |
| caller-chosen output set | passes that set to fromCondition | cannot accept one |

### G0003  `job:D0005>text`

- anchor: `image.ts:8:safeImageSource`
- VARIANT `json.ts:120:safeHref`, run: CONFIRMED

| input | `safeImageSource` | `safeHref` |
| --- | --- | --- |
| null, undefined, object | undefined | undefined |
| empty or blank string | undefined | undefined |
| number 0 | undefined | '0' |
| boolean true | undefined | 'true' |
| relative '/a.png' | '/a.png' | '/a.png' |
| ' https://x.test/a.png ' | 'https://x.test/a.png' | 'https://x.test/a.png' |
| 'mailto:a@b.test' or 'tel:123' | undefined | the input |
| 'javascript:alert(1)' | undefined | undefined |
| '//host/a' | undefined | undefined |
| inner backslash 'a\b' | undefined | 'a\b' |
| inner control character 'a\tb' | undefined | undefined |
| valid small base64 PNG data URL | the input (assuming RASTER, not shown, accepts PNG) | undefined |
| oversized or SVG data URL | undefined | undefined |

### G0004  `job:D0007>record`

- anchor: `actions.ts:152:runActions`
- DIFFERENT `actions.ts:144:builtin`

| input | `runActions` | `builtin` |
| --- | --- | --- |
| empty array | {ok:true,effects:[]} | effectOf({kind:undefined}) (effectOf not shown; presumably undefined) |
| null or undefined input | throws TypeError | undefined (error caught) |
| null reference (as [null] for runActions) | {ok:false,error:'Unreadable action reference.'} | undefined |
| built-in reference rejected by effectOf | {ok:false,error:'Invalid built-in action.',action:name} | undefined |
| valid built-in halt reference | {ok:true,effects:[haltEffect]}, later refs skipped | haltEffect |
| valid built-in non-halt reference | {ok:true,effects:[effect]} | effect |
| params not a record | {ok:false,error:'Unreadable action parameters.',action:name} | spreads params, then returns effectOf result or undefined |
| known code action, no evaluator | skipped; {ok:true,effects:[]} | ignores type; effectOf({...params,kind:name}) or undefined |

### G0005  `job:D0010>collection`

- anchor: `kit.ts:104:componentsOf`
- DIFFERENT `kit.ts:117:indexKit`
- DIFFERENT `kit.ts:126:groupKit`

| input | `componentsOf` | `indexKit` | `groupKit` |
| --- | --- | --- | --- |
| null or undefined kit | [] | empty Map | [] |
| non-array components | [] | empty Map | [] |
| empty components | [] | empty Map | [] |
| invalid entries or empty type only | [] | empty Map | [] |
| two different definitions of one type (non-root) | both | type -> first | first only, in its group |
| same object listed twice (non-root) | both entries | one entry | listed twice in its group |
| root component | included | included | omitted |
| valid components in groups g2, g1, g2 | flat list in input order | Map by type in input order | [g2 with two, g1 with one] (distinct types) |

### G0005.R (residual of G0005)  `job:D0010>collection`

- anchor: `kit.ts:117:indexKit`
- DIFFERENT `kit.ts:126:groupKit`

| input | `indexKit` | `groupKit` |
| --- | --- | --- |
| null or undefined kit | empty Map (assuming componentsOf returns []) | [] (assuming componentsOf returns []) |
| empty kit | empty Map | [] |
| invalid entries | skipped (assuming componentsOf filters them) | skipped (assuming componentsOf filters them) |
| duplicate type | first definition kept | only the first definition listed, none if it is a root |
| root component | included | omitted |
| several groups | flat Map of type to definition | array of {group,components} in first-appearance order |

### G0006  `job:D0011>boolean`

- anchor: `visibility.ts:22:isVisible`
- DIFFERENT `tree.ts:39:isRowScope`
- DIFFERENT `validation.ts:340:isRequired`

| input | `isVisible` | `isRowScope` | `isRequired` |
| --- | --- | --- | --- |
| null or undefined node | true | false | TypeError |
| non-object node 5 | true | false | false |
| bare node {key} | true | false | false |
| schema.type 'array' with children [] | true | true | false |
| unguarded required rule | true | false | true |
| guarded required rule, no data | true | false | false |
| renderWhen static false | false | false | false |

### G0006.R (residual of G0006)  `job:D0011>boolean`

- anchor: `tree.ts:39:isRowScope`
- DIFFERENT `validation.ts:340:isRequired`

| input | `isRowScope` | `isRequired` |
| --- | --- | --- |
| null or undefined node | false | TypeError |
| node with no schema and no rules | false | false |
| array schema with children array, no rules | true | false |
| string field with unguarded required rule, no data | false | true |
| guarded required rule, no data | false unless array with children | false |
| guarded required rule, data passes guard | false unless array with children | true |
| array schema, children not an array | false | depends only on rules |

### G0007  `job:D0011>collection`

- anchor: `schema.ts:48:ruleObjectsOf`
- VARIANT `tree.ts:424:validationsOf`, run: CONFIRMED
- DIFFERENT `tree.ts:43:childNodesOf`, run: CONFIRMED

| input | `ruleObjectsOf` | `validationsOf` | `childNodesOf` |
| --- | --- | --- | --- |
| null or undefined node | TypeError | TypeError | TypeError |
| node with no schema and no children | [] | [] | [] |
| empty validations and empty children | [] (new array) | [] (stored array) | [] (new array) |
| validations and children are non-arrays | [] | [] | [] |
| validations=[null,1,'x',R], children=[C] | [R] | [null,1,'x',R] | [C] |
| validations=[[]], children=[[]] | [] | [[]] | [[]] |
| children=[C], no schema | [] | [] | [C] |

### G0008  `job:D0011>none+stem:visit`

- anchor: `context.ts:50:visit`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `context.ts:175:walkNode`
- DIFFERENT `context.ts:83:walkNode`
- DIFFERENT `rows.ts:127:visit`
- DIFFERENT `rows.ts:177:visit`
- DIFFERENT `rows.ts:354:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `schema.ts:292:visit`
- DIFFERENT `tree.ts:640:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `visit` | `visit` | `walkNode` | `walkNode` | `visit` | `visit` | `visit` | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined input | returns; nothing collected | returns; nothing added | returns; nothing collected | returns; no key added | returns; matched and row unchanged | returns; no problems | returns; truncated unchanged | returns; owner and lossy unchanged | returns; no property | records '<path> is not a component node.' | throws TypeError reading node['props'] |
| non-object input (number or string, truthy) | returns | returns | returns | returns | returns | returns | returns | returns | returns | records '<path> is not a component node.' | records '<path>.props must be an object.' |
| empty object {} (valid depth) | calls fromPropValue(undefined, keys); plus whatever validationsOf yields (expected none); no children | nothing added, assuming reads(undefined) is false | nothing collected | no key added | no match for a string nodeKey | no problems | calls operand(undefined) three times; no recursion effect | nothing recorded; walks childNodesOf (expected none) | no property; walks childNodesOf (expected none) | records missing string type, missing string key and bad props | records '<path>.props must be an object.' |
| depth past the function's limit | silently returns (> MAX_TREE_DEPTH) | silently returns (> MAX_CONDITION_DEPTH) | silently returns (> MAX_TREE_DEPTH) | silently returns (> MAX_TREE_DEPTH) | silently returns (> MAX_TREE_DEPTH) | silently returns (> MAX_TREE_DEPTH) | sets truncated = true and returns (> MAX_CONDITION_DEPTH) | silently returns (> MAX_TREE_DEPTH) | silently returns (> MAX_TREE_DEPTH) | records '<path> is nested deeper than this library will walk.' (> MAX_TREE_DEPTH) | no node depth check; a condition nested > MAX_CONDITION_DEPTH records 'nested deeper' |
| non-array children (e.g. a string) | children ignored | children not read | children ignored | children ignored | depends on childNodesOf (not shown) | depends on childNodesOf (not shown) | children not read | depends on childNodesOf (not shown); not reached for a row-scope node with schema | depends on childNodesOf (not shown); not reached for a row-scope node with schema | records '<path>.children must be an array.' | children not read |
| node with computed renderWhen | passes it to fromPropValue (result not shown) | not a condition node; renderWhen not read | ignored (kind is not condition) | adds node.key, or '(a node with no key)' | renderWhen not read | skipped; no problem from it | renderWhen not read | renderWhen not read | renderWhen not read directly; rules skipped if conditional has node.key | delegates the check to visitShape | error only if expression is not text |
| condition tree {op:'eq', left: ref, right: literal} passed as input | treated as a node; its left and right are not read | adds literal(right) if reads(left) | treated as a node; left and right not read | treated as a node; no key added | treated as a node; no match for a string nodeKey | treated as a node; left and right not read | calls operand on left, right and value (undefined) | treated as a schema-less node; nothing recorded | treated as a schema-less node; no property | records missing type, key and props | treated as a node; records bad props |
| two sibling nodes with the same key and data key, both with schema | both walked; no duplicate check | not applicable: takes conditions | both walked; no duplicate check | a qualifying key is stored once in the set | only the first key match sets row | both checked; no duplicate check | not applicable: takes conditions | pushes the earlier node's key to lossy | later property overwrites earlier; required name listed once | records duplicate-key for a nonblank string key; data key uniqueness not checked | each shape checked; no duplicate check |
| time zone or units | none | none | none | none | none | none | none | none | none | none | none |

### G0008.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `context.ts:83:walkNode`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `context.ts:175:walkNode`
- DIFFERENT `rows.ts:127:visit`
- DIFFERENT `rows.ts:177:visit`
- DIFFERENT `rows.ts:354:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `schema.ts:292:visit`
- DIFFERENT `tree.ts:640:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `walkNode` | `visit` | `walkNode` | `visit` | `visit` | `visit` | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined input | returns; no key added | returns; nothing added | returns; nothing collected | returns; no match | returns; no problem | returns; truncated unchanged | returns; nothing recorded | returns; no property added | malformed: not a component node | throws TypeError reading props |
| truthy primitive input | returns; no key added | returns; nothing added | returns; nothing collected | returns; no match | returns; no problem | returns; truncated unchanged | returns; nothing recorded | returns; no property added | malformed: not a component node | malformed: .props must be an object |
| empty object {} (string nodeKey; helpers assumed to return nothing) | no key added | nothing added (assuming reads(undefined) is false) | nothing collected | no match | no problem | calls operand(undefined) three times; truncated unchanged | nothing recorded | no property added | malformed: needs string type, needs string key, .props must be an object | malformed: .props must be an object |
| empty array [] (isRecord assumed to reject arrays) | no key added | nothing added | nothing collected | no match | no problem | calls operand(undefined) three times; truncated unchanged | nothing recorded | no property added | malformed: not a component node | malformed: .props must be an object |
| object input at depth equal to the function's limit | processed; children rejected at next depth | processed; nested condition skipped | processed; children rejected at next depth | processed; children rejected at next depth | processed; children rejected at next depth | processed; nested condition sets truncated | processed; children or row delegated at depth+1 | processed; children or row delegated at depth+1 | processed; each child records too-deep error | no node depth parameter; processed |
| object input beyond the depth limit | returns silently | returns silently | returns silently | returns silently | returns silently | sets truncated = true and returns | returns silently | returns silently | malformed: nested too deep | no node depth parameter; processed (conditions have their own limit) |
| node with non-array children | node checked; children skipped | children not read | node collected; children skipped | depends on childNodesOf (not shown) | depends on childNodesOf (not shown) | children not read | depends on childNodesOf (not shown) | depends on childNodesOf (not shown) | malformed: .children must be an array | children not read |
| node with array or primitive props | props treated as empty | props not read | props treated as empty | props not read directly | props treated as empty | props not read | props not read | props not read directly | malformed via visitShape | malformed: .props must be an object |
| valid top-level node {key:'a',type:'x',props:{},renderWhen:{kind:'computed',expression:'1'}} | adds 'a' | nothing added | nothing collected | matched if nodeKey is 'a'; row unchanged | no problem | calls operand(undefined) three times | nothing recorded | no property (no schema) | no error for a new, valid key | no error |
| time zone / units | no time zone; node depth | no time zone; condition depth | no time zone; node depth | no time zone; node depth | no time zone; node depth | no time zone; condition depth | no time zone; node depth | no time zone; node depth | no time zone; node depth | no time zone; condition depth |

### G0008.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `context.ts:175:walkNode`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `rows.ts:127:visit`
- DIFFERENT `rows.ts:177:visit`
- DIFFERENT `rows.ts:354:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `schema.ts:292:visit`
- DIFFERENT `tree.ts:640:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `walkNode` | `visit` | `visit` | `visit` | `visit` | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined input | returns, nothing collected | returns, nothing added | returns | returns, no problems | returns | returns | returns | error: path is not a component node | throws TypeError reading props |
| truthy primitive input (5) | returns | returns | returns | returns | returns | returns | returns | error: path is not a component node | error: path.props must be an object |
| empty object {} (helpers assumed to return empty; search key is a string) | nothing collected | nothing added (reads(undefined) assumed false) | no match, row unchanged | no problems | calls operand(undefined) three times; no recursion effect | no owner or lossy entry | no property added | errors: needs string type, needs string key, props must be an object | error: path.props must be an object |
| empty array [] as input (isRecord assumed to reject arrays) | nothing collected | nothing added | no match | no problems | calls operand(undefined) three times | no entry | no property added | error: path is not a component node | error: path.props must be an object |
| depth exactly at its limit | processed (MAX_TREE_DEPTH) | processed (MAX_CONDITION_DEPTH) | processed (MAX_TREE_DEPTH) | processed (MAX_TREE_DEPTH) | processed (MAX_CONDITION_DEPTH) | processed (MAX_TREE_DEPTH) | processed (MAX_TREE_DEPTH) | processed (MAX_TREE_DEPTH) | condition processed (MAX_CONDITION_DEPTH); no node depth |
| object input beyond depth limit | silently skipped | silently skipped | silently skipped | silently skipped | truncated = true, returns | silently skipped | silently skipped | error: path is nested deeper than this library will walk | error: condition nested deeper than this library will walk |
| input {props: 5} (helpers assumed to return empty) | props ignored, nothing collected | nothing added | no match | props treated as empty, no problems | props ignored; operand(undefined) three times | no entry | no property added | errors: type, key, props | error: path.props must be an object |
| input {children: 5} (childNodesOf assumed to return empty) | children skipped | nothing added | no match | no problems | children ignored; operand(undefined) three times | no entry | no property added | errors: type, key, props, children must be an array | only the props error; children not read |
| typical valid input | passes conditions from renderWhen, props and rule guards to the condition visitor; recurses into children | adds compared literals and options | sets matched and, inside a repeater, row | no problems when references are in scope | passes left, right and value to operand; recurses into nested conditions | records owner of each data key | adds schema properties and required names | no errors; records keys in seen | no errors |
| time zone or units | not applicable | not applicable | not applicable | not applicable | not applicable | not applicable | not applicable | not applicable | not applicable |

### G0008.R.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `schema.ts:292:visit`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `rows.ts:127:visit`
- DIFFERENT `rows.ts:177:visit`
- DIFFERENT `rows.ts:354:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `tree.ts:640:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `visit` | `visit` | `visit` | `visit` | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined input | returns; no change | returns; nothing added | returns; no change | returns; no problems | returns; no change | returns; no change | malformed: '<path> is not a component node.' | throws TypeError reading 'props' |
| truthy non-object (string) | returns; no change | returns; nothing added | returns; no change | returns; no problems | returns; no change | returns; no change | malformed: not a component node | malformed: '<path>.props must be an object.' |
| empty object {} (helpers not shown assumed to yield nothing for missing values) | no schema: only walks children; adds nothing | nothing added | no match for a string nodeKey; row unchanged | no problems | operand(undefined) three times; truncated unchanged | no schema: only walks children; adds nothing | malformed: needs string type; needs string key; props must be an object | malformed: props must be an object |
| depth exactly at its limit | node processed | condition processed | node processed | node processed | condition processed | node processed | node validated | condition at MAX_CONDITION_DEPTH validated; no node depth parameter |
| object input beyond its depth limit | returns silently | returns silently | returns silently | returns silently | sets truncated = true; returns | returns silently | malformed: nested deeper than this library will walk | for a condition: malformed, nested deeper than this library will walk |
| two nodes sharing a data key (distinct node keys, both with schema, same scope) | later property overwrites earlier; required name listed once | n/a (takes a condition) | no duplicate check | no duplicate check | n/a (takes a condition) | pushes the earlier node key to lossy; later node becomes owner | no error for the shared data key | no duplicate check |
| time zone or units | none | none (depth count only) | none | none | none (depth count only) | none | none (depth count only) | none (depth count only) |

### G0008.R.R.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `rows.ts:177:visit`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `rows.ts:127:visit`
- DIFFERENT `rows.ts:354:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `tree.ts:640:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `visit` | `visit` | `visit` | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined input | returns, nothing recorded | returns, nothing added | returns, no match | returns, truncated unchanged | returns, nothing recorded | records '<path> is not a component node.' | throws TypeError reading 'props' |
| non-object input (number 5) | returns, nothing recorded | returns, nothing added | returns, no match | returns, truncated unchanged | returns, nothing recorded | records '<path> is not a component node.' | records '<path>.props must be an object.' |
| empty object {} (helpers assumed to yield nothing for absent fields) | no problems | nothing added | no match for a string nodeKey; row unchanged | calls operand(undefined) three times; truncated unchanged | nothing recorded | records string type, string key and props errors | records '<path>.props must be an object.' |
| depth exactly at the function's limit, object input | processed; any child is cut off silently | processed; any nested condition is cut off silently | processed; child visits return silently | processed; a nested object condition sets truncated | processed; child visits return silently | processed; any child records a too-deep error | no node depth parameter; node processed |
| depth over the limit, object input | returns silently (MAX_TREE_DEPTH) | returns silently (MAX_CONDITION_DEPTH) | returns silently (MAX_TREE_DEPTH) | sets truncated = true and returns (MAX_CONDITION_DEPTH) | returns silently (MAX_TREE_DEPTH) | records '<path> is nested deeper than this library will walk.' (MAX_TREE_DEPTH) | no node depth limit; only its inner condition walk records a too-deep error past MAX_CONDITION_DEPTH |
| nested condition list {op:'and',conditions:[c]} passed as input | not read as a condition; no problems | recurses into c | no match, assuming no child nodes | recurses into c | nothing recorded, assuming no child nodes | treated as a node: records type, key and props errors | treated as a node: records props error |
| node whose children is not an array | depends on childNodesOf (not shown); no direct error | children ignored | depends on childNodesOf (not shown); no direct error | children ignored | depends on childNodesOf (not shown); no direct error | records '<path>.children must be an array.' | children ignored |

### G0008.R.R.R.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `tree.ts:640:visit`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `rows.ts:127:visit`
- DIFFERENT `rows.ts:354:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `visit` | `visit` | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- | --- | --- |
| null or undefined input | records '<path> is not a component node.' | returns; nothing added | returns; no match | returns; truncated unchanged | returns; nothing recorded | throws TypeError reading 'props' |
| non-object input (string) | records 'not a component node' | returns | returns; no match | returns | returns; nothing recorded | records '<path>.props must be an object.' |
| empty object {} (string target key; helpers assumed to find nothing) | records errors for missing string type, string key and props object | nothing added (assuming reads(undefined) is false) | no match; row unchanged | calls operand(undefined) three times; no recursion beyond an immediate return | nothing recorded | records '<path>.props must be an object.' |
| object at exactly the depth limit | validated normally | processed normally | processed normally | processed normally | processed normally | no node depth parameter; a condition at MAX_CONDITION_DEPTH is validated |
| object beyond the depth limit | records 'nested deeper than this library will walk' | returns silently | returns silently, even if the key would match | sets truncated = true and returns | returns silently | for a condition object past MAX_CONDITION_DEPTH, records 'nested deeper than this library will walk' |
| node with blank key, string type, props {} | records empty-key error | nothing added | matches only if nodeKey equals that blank string | nothing collected from node fields (operand receives undefined) | no key check; nothing recorded for a single schema-less leaf | no error |
| two nodes with the same node key | records duplicate-key on the second | not applicable: walks conditions only | only the first match sets matched and row | not applicable: walks conditions only | node keys not checked; only a repeated data key among schema nodes adds a lossy entry | no duplicate check |
| two schema nodes sharing a data key, distinct node keys | no duplicate error | not applicable: walks conditions only | data keys ignored | not applicable: walks conditions only | adds lossy {key: earlier node key, rule: 'a schema for <name>'} | no duplicate error |
| node whose children is not an array | records '<path>.children must be an array.' | children ignored | depends on childNodesOf; records no error itself | children ignored | depends on childNodesOf; records no error itself | children ignored |
| condition {op:'and', conditions:'x'} passed directly | records errors for missing type, key and props | non-array conditions ignored; nothing added | no match | non-array conditions ignored; operand receives undefined | nothing recorded (assuming childNodesOf finds none) | as a node, records only missing props; the condition is not examined |

### G0008.R.R.R.R.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `rows.ts:354:visit`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `rows.ts:127:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `visit` | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- | --- |
| empty: null or undefined node/condition | returns; no effect | returns; no effect | returns; no effect | returns; no effect | throws TypeError reading node['props'] |
| invalid: truthy non-object (e.g. 5) | returns; no effect | returns; no effect | returns; no effect | returns; no effect | records '<path>.props must be an object.'; returns |
| empty object {} | calls operand(undefined) three times; recursion on undefined returns | calls reads(undefined) on left, right and value; adds depend on reads; recursion on undefined returns | matches only if nodeKey is undefined; visits whatever childNodesOf({}) yields | no schema: visits whatever childNodesOf({}) yields; records nothing for this node | records '<path>.props must be an object.' |
| depth exactly at the maximum | node processed; object children at depth+1 set truncated | condition processed; children return | node processed; children return | node processed; children visited at depth+1 return (a row scope passes depth+1 to sharedDataKeys) | no depth parameter; a condition at depth MAX_CONDITION_DEPTH is validated |
| object beyond the maximum depth | sets truncated = true; returns | returns silently | returns silently, even if the key would match | returns silently | a condition record that deep records 'is nested deeper than this library will walk.' |
| comparison leaf {op:'eq', left: ref, right: literal} passed directly | operand(left), operand(right), operand(undefined) | adds literal(right) if reads(left); adds literal(left) if reads(right) | no key match for a string nodeKey; walks childNodesOf the object | no schema: only walks childNodesOf the object | read as a node: records '<path>.props must be an object.' |
| membership {op:'in', value: ref, options:['a','b']} passed directly | operand(undefined) twice, operand(value); options ignored | adds 'a' and 'b' if reads(value) | no key match for a string nodeKey; walks childNodesOf the object | no schema: only walks childNodesOf the object | read as a node: records '<path>.props must be an object.' |
| conditions is not an array | list ignored; condition field still visited | list ignored; condition field still visited | field not read directly | field not read | as an and/or condition inside a binding: records 'must hold a list of conditions.' |
| duplicate key or data key across nodes | no key tracking | no key tracking here | only the first node whose key matches is used | for schema nodes, pushes the earlier owner to lossy; later node becomes owner | no duplicate check here |
| time zone or units | none; depth bounded by MAX_CONDITION_DEPTH | none; depth bounded by MAX_CONDITION_DEPTH | none; depth bounded by MAX_TREE_DEPTH | none; depth bounded by MAX_TREE_DEPTH | none; condition depth bounded by MAX_CONDITION_DEPTH |

### G0008.R.R.R.R.R.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `rows.ts:127:visit`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `schema.ts:144:visit`
- DIFFERENT `tree.ts:719:visitShape`

| input | `visit` | `visit` | `visit` | `visitShape` |
| --- | --- | --- | --- | --- |
| undefined or null input | returns; no state change | returns; adds nothing | returns; no state change | throws TypeError reading node['props'] |
| non-object input (number or string) | returns; no state change | returns; adds nothing | returns; no state change | records '<path>.props must be an object.'; returns |
| empty object (assuming reads(undefined) is false, no children, nodeKey is a string) | no match; matched and row unchanged | adds nothing | no owner or lossy change | records '<path>.props must be an object.' |
| depth exactly at the limit | node processed; children called at limit+1 return | condition at depth 200 processed; inner calls at 201 return | node processed; ordinary children called at limit+1 return; a row scope passes limit+1 to sharedDataKeys | no node depth parameter; a condition at MAX_CONDITION_DEPTH is validated |
| depth over the limit | returns silently | returns silently | returns silently | records a condition object as 'nested deeper than this library will walk'; node depth is not checked |
| first node matching nodeKey, inside nested repeaters | matched = true; row = copy of the innermost enclosing repeater's row keys | not applicable to a condition tree; no key matching | no key matching; records data key ownership if the node has a schema | no matching or recursion into children; validates only this node |
| two nodes sharing one data key, both reached by ordinary traversal | data keys ignored | not applicable to a condition tree | pushes the earlier node's key to lossy; owner becomes the later node | duplicate not detected |
| node with non-object props, no schema | props not validated; normal key match and traversal | props ignored | props not validated; traverses children | records '<path>.props must be an object.' |
| and condition with non-array conditions | not interpreted as a condition | ignores the non-array conditions without error | not interpreted as a condition | as the node argument, not interpreted as a condition; as renderWhen of kind condition, records 'must hold a list of conditions' |
| time zone or units (depth limit) | MAX_TREE_DEPTH; no time zone | MAX_CONDITION_DEPTH (200); no time zone | MAX_TREE_DEPTH; no time zone | MAX_CONDITION_DEPTH for conditions only; no time zone |

### G0008.R.R.R.R.R.R.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `tree.ts:719:visitShape`
- DIFFERENT `context.ts:157:visit`
- DIFFERENT `schema.ts:144:visit`

| input | `visitShape` | `visit` | `visit` |
| --- | --- | --- | --- |
| null or undefined primary argument | throws TypeError reading 'props' | returns; no effect | returns; no effect |
| non-object primary argument (e.g. 5) | records '<path>.props must be an object.' | returns; no effect | returns; no effect |
| empty object {} | records '<path>.props must be an object.' | adds nothing, assuming reads(undefined) is false | visits whatever childNodesOf({}) yields; records nothing for this node |
| depth equal to the function's maximum | no node depth parameter; a condition at MAX_CONDITION_DEPTH is still validated | condition is processed; nested conditions are skipped | node is processed; its children are cut off unless isRowScope hands them to sharedDataKeys |
| depth over the function's maximum | an over-deep condition records 'is nested deeper than this library will walk.' | returns silently (limit stated as 200 in manifest) | returns silently |
| node with props {} and no renderWhen, css or schema | no error | adds nothing, assuming reads(undefined) is false | visits children only |
| node with schema: null | records '<path>.schema must be an object.' (plus a props error if props is invalid) | schema is not read; adds nothing from it | treated as no schema; visits children |
| two nodes with schemas sharing a data key | no duplicate check; validates only the node passed in | data keys are not tracked | pushes {key: earlier node key, rule: 'a schema for <name>'} and makes the later node the owner |
| {op:'and', conditions:'x'} as primary argument | read as a node: records '<path>.props must be an object.' | ignores the non-array conditions; adds nothing | read as a node without schema: visits whatever childNodesOf yields |
| {op:'in', value: matching ref, options:[1,2]} as primary argument | read as a node: records '<path>.props must be an object.' | add(1), add(2), assuming reads(value) is true | read as a node without schema: visits whatever childNodesOf yields |
| time zone or units | no time zone; condition depth limit MAX_CONDITION_DEPTH | no time zone; condition depth limit MAX_CONDITION_DEPTH | no time zone; tree depth limit MAX_TREE_DEPTH |

### G0008.R.R.R.R.R.R.R.R.R (residual of G0008)  `job:D0011>none+stem:visit`

- anchor: `context.ts:157:visit`
- DIFFERENT `schema.ts:144:visit`

| input | `visit` | `visit` |
| --- | --- | --- |
| empty: null or undefined | returns undefined; no effect | returns undefined; no effect |
| invalid: non-object (string, number, boolean, function) | returns; no effect | returns; no effect |
| empty object {} | no add if reads(undefined) is false; recursion on undefined returns | no schema: visits whatever childNodesOf({}) yields at depth+1; no owner or lossy change for this node |
| invalid: non-array options or conditions | ignores them; still visits `condition` | does not read these fields itself; traversal depends on childNodesOf |
| depth omitted | defaults to 0 and processes | signature requires depth; if forced undefined, the depth check passes and children get NaN, so the limit never triggers |
| boundary: depth equals the maximum | at MAX_CONDITION_DEPTH (200 per manifest) processes the node; children return | at MAX_TREE_DEPTH processes the node; direct visit children return |
| boundary: depth over the maximum | returns; no effect | returns; no effect |
| comparison with a read on `left` or `right` | calls add(literal(opposite side)) | no comparison handling; behaves according to node.schema and childNodesOf |
| read on `value` with an options array | calls add for each option | no option handling; behaves according to node.schema and childNodesOf |
| node with schema and a new data key | schema and key ignored; only condition fields are read | sets owner[name]=node.key, then traverses |
| node with schema and a duplicate data key | schema and key ignored; only condition fields are read | pushes {key: earlier, rule: 'a schema for '+name} to lossy and replaces the owner with node.key |
| row-scope node with schema | no row-scope handling | records ownership, calls sharedDataKeys(node, lossy, depth+1), skips direct child traversal |
| time zone or units | no time zone; depth counted in nesting levels | no time zone; depth counted in nesting levels |

### G0009  `job:D0011>record`

- anchor: `tree.ts:345:insertNode`
- DIFFERENT `json.ts:159:valueOf`
- DIFFERENT `validation.ts:353:itemLimits`

| input | `insertNode` | `valueOf` | `itemLimits` |
| --- | --- | --- | --- |
| null primary input | null (per manifest; updateNode not shown) | TypeError | TypeError |
| empty: parent children [] / node without rules / data {} | tree with parent children [node] | undefined | {min:0,max:Infinity} |
| invalid: unknown parent / NaN bound / key 'toString' not owned | tree unchanged | undefined | {min:0,max:Infinity} |
| boundary: index -1 / maxItems -1 / own value 0 | node prepended | 0 | {min:0,max:0} |
| fractional or non-finite: index NaN / minItems 1.5 / own value 1.5 | node appended | 1.5 | {min:2,max:Infinity} |

### G0009.R (residual of G0009)  `job:D0011>record`

- anchor: `validation.ts:353:itemLimits`
- DIFFERENT `json.ts:159:valueOf`

| input | `itemLimits` | `valueOf` |
| --- | --- | --- |
| empty: node with no rules; data {} with key 'k' | {min:0,max:Infinity} | undefined |
| null first argument | TypeError | TypeError |
| invalid: NaN bound; inherited key 'toString' | rule skipped: {min:0,max:Infinity} | undefined |
| boundary: minItems 1.2, maxItems -1; own key holding 0 | {min:2,max:0} | 0 |
| guarded rule without data; own key holding null | rule skipped | null |

### G0010  `job:D0011>text`

- anchor: `schema.ts:233:titleOf`
- DIFFERENT `tree.ts:420:dataKeyOf`

| input | `titleOf` | `dataKeyOf` |
| --- | --- | --- |
| null or undefined node | TypeError | TypeError |
| {key:'k'} | undefined | 'k' |
| dataKey '' | undefined (no props) | '' |
| key 'k', static label 'Name' | 'Name' | 'k' |
| key 'k', static label '' and static text 'T' | undefined | 'k' |
| key 'k', props is an array | undefined | 'k' |

### G0011  `job:D0012>collection`

- anchor: `tree.ts:110:collectKeys`
- DIFFERENT `context.ts:116:missingContext`, run: CONFIRMED
- DIFFERENT `context.ts:136:contextValues`, run: CONFIRMED
- DIFFERENT `context.ts:45:contextKeys`, run: CONFIRMED
- DIFFERENT `context.ts:80:evaluatorKeys`, run: CONFIRMED
- VARIANT `rows.ts:104:formKeysOf`, run: REFUTED (run shows formKeysOf collects only data-bound nodes' keys: Set[] for a plain node, Set["b"] for a plain root with field children, Set[] for the 502-node plain chain, where the judge predicted every node key)
- DIFFERENT `rows.ts:150:rowScopeProblems`, run: CONFIRMED
- DIFFERENT `schema.ts:52:conditionalKeys`, run: CONFIRMED
- DIFFERENT `tree.ts:72:search`, run: BLOCKED (inner closure of pathTo; reads its enclosing sought key)
- DIFFERENT `tree.ts:93:flatten`, run: CONFIRMED
- DIFFERENT `validation.ts:460:autoValidateKeys`, run: CONFIRMED

| input | `collectKeys` | `missingContext` | `contextValues` | `contextKeys` | `evaluatorKeys` | `formKeysOf` | `rowScopeProblems` | `conditionalKeys` | `search` | `flatten` | `autoValidateKeys` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined root (context={}, path='p', sought key='a') | [] | [] | [] | Set{} | [] | Set{} | [] | Set{} | undefined | [] | Set{} |
| non-object root (42) | [] | [] | [] | Set{} | [] | Set{} | [] | Set{} | undefined | [] | Set{} |
| single plain node 'a' | ['a'] | [] | [] | Set{} | [] | Set{'a'} | [] | Set{} | ['a'] | [{node:a,parentKey:undefined,index:0,depth:0}] | Set{} |
| root 'a' with two children both keyed 'b' (sought key='b') | ['a','b','b'] | [] | [] | Set{} | [] | Set{'a','b'} | [] | Set{} | ['a','b'] | 3 FlatNodes: a, b, b | Set{} |
| node 'a' with renderWhen condition: context 'p' equals literal 1; context={} | ['a'] | ['p'] | [1] | Set{'p'} | [] | Set{'a'} | [] | Set{'a'} | ['a'] | [FlatNode a] | Set{} |
| same condition; path='' for contextValues, context=null for missingContext | ['a'] | ['p'] | [] | Set{'p'} | [] | Set{'a'} | [] | Set{'a'} | ['a'] | [FlatNode a] | Set{} |
| node with no key, computed renderWhen, autoValidate true (sought key='a') | [undefined] | [] | [] | Set{} | ['(a node with no key)'] | undetermined (gatherKeys not shown) | [] | Set{undefined} | undefined | [FlatNode with no key] | Set{undefined} |
| row scope 'r' containing plain child 'c' (sought key='c') | ['r','c'] | [] | [] | Set{} | [] | Set{'r'} | [] | Set{} | ['r','c'] | [FlatNode r, FlatNode c] | Set{} |
| plain chain d0..d501, one past depth limit 500 (sought key='d501') | ['d0',...,'d500'] | [] | [] | Set{} | [] | Set{'d0',...,'d500'} | [] | Set{} | undefined | 501 FlatNodes, d0..d500 | Set{} |

### G0011.R (residual of G0011)  `job:D0012>collection`

- anchor: `context.ts:80:evaluatorKeys`
- DIFFERENT `context.ts:116:missingContext`
- DIFFERENT `context.ts:136:contextValues`
- DIFFERENT `context.ts:45:contextKeys`
- DIFFERENT `rows.ts:150:rowScopeProblems`
- DIFFERENT `schema.ts:52:conditionalKeys`
- DIFFERENT `tree.ts:72:search`
- DIFFERENT `tree.ts:93:flatten`
- DIFFERENT `validation.ts:460:autoValidateKeys`

| input | `evaluatorKeys` | `missingContext` | `contextValues` | `contextKeys` | `rowScopeProblems` | `conditionalKeys` | `search` | `flatten` | `autoValidateKeys` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined root (search key 'a'; contextValues path 'user.role'; context {}) | [] | [] | [] | Set{} | [] (assumes formKeysOf tolerates it) | Set{} | undefined | [] | Set{} |
| non-object root, e.g. 'x' | [] | [] | [] | Set{} | [] (assumes formKeysOf tolerates it) | Set{} | undefined | [] | Set{} |
| plain node {key:'a'} | [] | [] | [] | Set{} | [] | Set{} | ['a'] | [{node:a,parentKey:undefined,index:0,depth:0}] | Set{} |
| node 'a' with static renderWhen true | [] | [] | [] | Set{} | [] | Set{'a'} | ['a'] | 1 entry (a) | Set{} |
| node 'a' with computed renderWhen | ['a'] | [] (same assumption) | [] | Set{} (assumes fromPropValue ignores computed) | [] | Set{'a'} | ['a'] | 1 entry (a) | Set{} |
| node 'a', renderWhen condition: context user.role equals literal 'admin'; context {} | [] | ['user.role'] | ['admin'] | Set{'user.role'} | [] | Set{'a'} | ['a'] | 1 entry (a) | Set{} |
| same context tree; contextValues path ''; missingContext context null | [] | ['user.role'] | [] | Set{'user.role'} | [] | Set{'a'} | ['a'] | 1 entry (a) | Set{} |
| node 'a' with schema.autoValidate true | [] | [] | [] | Set{} | [] | Set{} | ['a'] | 1 entry (a) | Set{'a'} |
| node 'a' with a custom validation rule, no when | ['a'] | [] | [] | Set{} | [] | Set{} | ['a'] | 1 entry (a) | Set{} |
| node 'a' outside any repeater with rule matches, field 'b', scope 'row' | [] | [] | [] | Set{} | one {key:'a',problem:'a compares with b ... not inside a repeater.'} | Set{} | ['a'] | 1 entry (a) | Set{} |
| chain k0..k500; only depth-500 node has computed renderWhen and autoValidate true; search k500 | ['k500'] | [] | [] | Set{} | [] | Set{'k500'} | ['k0',...,'k500'] | 501 entries, depths 0..500 | Set{'k500'} |
| chain k0..k501; only depth-501 node has computed renderWhen and autoValidate true; search k501 | [] | [] | [] | Set{} | [] | Set{} | undefined | 501 entries, depths 0..500 | Set{} |
| node with numeric key 5 and computed renderWhen; search 'a' | ['(a node with no key)'] | [] | [] | Set{} | [] | Set{5} | undefined | 1 entry (key 5) | Set{} |
| node 'a' with non-array children 'x'; search 'a' | [] | [] | [] | Set{} | [] (assumes childNodesOf yields none) | Set{} | ['a'] | 1 entry (a) (assumes childNodesOf yields none) | Set{} |
| ordering: node 'a' conditions compare context 'z' to 1 then context 'b' to 2; context {}; contextValues path 'z' | [] | ['b','z'] | [1] | Set{'z','b'} | [] | Set{'a'} | ['a'] | 1 entry (a) | Set{} |

### G0011.R.R (residual of G0011)  `job:D0012>collection`

- anchor: `context.ts:45:contextKeys`
- DIFFERENT `context.ts:116:missingContext`
- DIFFERENT `context.ts:136:contextValues`
- DIFFERENT `rows.ts:150:rowScopeProblems`
- DIFFERENT `schema.ts:52:conditionalKeys`
- DIFFERENT `tree.ts:72:search`
- DIFFERENT `tree.ts:93:flatten`
- DIFFERENT `validation.ts:460:autoValidateKeys`

| input | `contextKeys` | `missingContext` | `contextValues` | `rowScopeProblems` | `conditionalKeys` | `search` | `flatten` | `autoValidateKeys` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| null or undefined root (context={}, path='user.role', search key='a') | Set{} | [] | [] | [] | Set{} | undefined | [] | Set{} |
| non-object root (42) | Set{} | [] | [] | [] | Set{} | undefined | [] | Set{} |
| bare node {key:'a'} | Set{} | [] | [] | [] | Set{} | ['a'] | [{node:a,parentKey:undefined,index:0,depth:0}] | Set{} |
| node 'a' with children [null] | Set{} | [] | [] | [] | Set{} | ['a'] | one entry, for a | Set{} |
| 'a' has static renderWhen true and child 'b' | Set{} | [] | [] | [] | Set{'a','b'} | ['a'] | entries a (depth 0), b (parentKey a, depth 1) | Set{} |
| 'a' renderWhen compares context user.role to literal 'admin'; context={} | Set{'user.role'} | ['user.role'] | ['admin'] | [] | Set{'a'} | ['a'] | one entry, for a | Set{} |
| same tree; context={user:{role:'guest'}} | Set{'user.role'} | [] | ['admin'] | [] | Set{'a'} | ['a'] | one entry, for a | Set{} |
| same tree; path='' and search key='' | Set{'user.role'} | ['user.role'] | [] | [] | Set{'a'} | undefined | one entry, for a | Set{} |
| 'a' has schema.autoValidate true | Set{} | [] | [] | [] | Set{} | ['a'] | one entry, for a | Set{'a'} |
| 'a' outside any repeater has a condition testing row ref 'x' | Set{} | [] | [] | [{key:'a',problem:"a tests x as this row's answer, and it is not inside a repeater. ..."}] | Set{'a'} | ['a'] | one entry, for a | Set{} |
| chain n0..n501; only n501 (depth 501) has the context renderWhen and autoValidate true; search key='n501'; depth limit 500 | Set{} | [] | [] | [] | Set{} | undefined | 501 entries, n0..n500 | Set{} |

### G0011.R.R.R (residual of G0011)  `job:D0012>collection`

- anchor: `tree.ts:93:flatten`
- DIFFERENT `context.ts:116:missingContext`
- DIFFERENT `context.ts:136:contextValues`
- DIFFERENT `rows.ts:150:rowScopeProblems`
- DIFFERENT `schema.ts:52:conditionalKeys`
- DIFFERENT `tree.ts:72:search`
- DIFFERENT `validation.ts:460:autoValidateKeys`

| input | `flatten` | `missingContext` | `contextValues` | `rowScopeProblems` | `conditionalKeys` | `search` | `autoValidateKeys` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| null root (search key 'a'; contextValues path 'p'; context {}) | [] | [] | [] | [] | Set{} | undefined | Set{} |
| bare leaf {key:'a'} (search 'a'; path 'p'; context {}) | [{node:a,parentKey:undefined,index:0,depth:0}] | [] | [] | [] | Set{} | ['a'] | Set{} |
| invalid child: a.children=[null] (search 'z') | [a entry only] | [] | [] | [] | Set{} | undefined | Set{} |
| a.renderWhen=true (static), child b (search 'b') | [a entry, b entry(parentKey:'a',index:0,depth:1)] | [] | [] | [] | Set{'a','b'} | ['a','b'] | Set{} |
| a.schema.autoValidate=true (search 'a') | [a entry] | [] | [] | [] | Set{} | ['a'] | Set{'a'} |
| invalid a.schema.autoValidate='true' (search 'a') | [a entry] | [] | [] | [] | Set{} | ['a'] | Set{} |
| a.renderWhen compares context 'p' with literal 'x' (search 'a'; path 'p'; context {}) | [a entry] | ['p'] | ['x'] | [] | Set{'a'} | ['a'] | Set{} |
| same tree, empty inputs (search ''; path ''; context null) | [a entry] | ['p'] | [] | [] | Set{'a'} | undefined | Set{} |
| a.renderWhen tests row ref 'f' outside a repeater (search 'a'; path 'p'; context {}) | [a entry] | [] | [] | [{key:'a',problem:"a tests f as this row's answer, and it is not inside a repeater. ..."}] | Set{'a'} | ['a'] | Set{} |
| depth boundary: bare chain k0..k501, limit 500 (search 'k501') | 501 entries, k0..k500 | [] | [] | [] | Set{} | undefined | Set{} |

### G0011.R.R.R.R (residual of G0011)  `job:D0012>collection`

- anchor: `validation.ts:460:autoValidateKeys`
- DIFFERENT `context.ts:116:missingContext`
- DIFFERENT `context.ts:136:contextValues`
- DIFFERENT `rows.ts:150:rowScopeProblems`
- DIFFERENT `schema.ts:52:conditionalKeys`
- DIFFERENT `tree.ts:72:search`

| input | `autoValidateKeys` | `missingContext` | `contextValues` | `rowScopeProblems` | `conditionalKeys` | `search` |
| --- | --- | --- | --- | --- | --- | --- |
| null or undefined root (path 'p', key 'a', context {}) | empty Set (per row; depends on unshown flatten) | [] (per row; depends on unshown contextKeys) | [] | [] (per row; depends on unshown formKeysOf) | depends on unshown flatten | undefined |
| single plain node key 'a', no schema, conditions or context refs | empty Set | [] | [] | [] | empty Set | ['a'] |
| node 'a' with schema.autoValidate === true | Set{'a'} | [] | [] | [] | empty Set | ['a'] |
| invalid: node 'a' with schema.autoValidate = 'true' | empty Set | [] | [] | [] | empty Set | ['a'] |
| root 'r' with static renderWhen true, child 'a' | empty Set | [] | [] | [] | Set{'r','a'} | ['r','a'] |
| node 'a' renderWhen condition comparing context 'p' to literal 1, context {} | empty Set | ['p'] | [1] | [] | Set{'a'} | ['a'] |
| empty string argument (path '' or search key ''), plain node 'a' | empty Set (no such argument) | [] (no such argument) | [] | [] (no such argument) | empty Set (no such argument) | undefined |
| node 'a' outside any repeater with a row-scope condition ref | empty Set | [] | [] | one {key:'a', problem} entry per ref | Set{'a'} if the condition is in renderWhen, else empty Set | ['a'] |
| target node 'a' deeper than the tree depth limit, otherwise plain | depends on unshown flatten | [] | [] (node not visited) | [] | empty Set | undefined |
| time zone or units | no time zone or units | no time zone; default code-unit sort | no time zone; result capped at MAX_CONTEXT_VALUES | no time zone; depth limited | no time zone or units | no time zone; depth limited |

### G0011.R.R.R.R.R (residual of G0011)  `job:D0012>collection`

- anchor: `context.ts:136:contextValues`
- DIFFERENT `context.ts:116:missingContext`
- DIFFERENT `rows.ts:150:rowScopeProblems`
- DIFFERENT `schema.ts:52:conditionalKeys`
- DIFFERENT `tree.ts:72:search`

| input | `contextValues` | `missingContext` | `rowScopeProblems` | `conditionalKeys` | `search` |
| --- | --- | --- | --- | --- | --- |
| null or undefined root | [] | [] if contextKeys tolerates it (not shown) | [] if formKeysOf tolerates it (not shown) | depends on flatten (not shown) | undefined |
| non-object root (e.g. number 5) | [] | depends on contextKeys (not shown) | [] if formKeysOf tolerates it (not shown) | depends on flatten (not shown) | undefined |
| single node 'a', no conditions, props or rules; search key 'a'; path 'p' | [] | [] | [] | empty Set | ['a'] |
| node 'a' with static true renderWhen; search key 'a' | [] | [] | [] | Set{'a'} | ['a'] |
| node 'a' renderWhen compares context 'p' with literal 1; context {}; search key 'a' | [1] | ['p'] | [] | Set{'a'} | ['a'] |
| same tree, context {p: 0} | [1] (takes no context) | [] | [] (takes no context) | Set{'a'} (takes no context) | ['a'] (takes no context) |
| empty string path or search key; node 'a' with no conditions | [] | [] (takes no path) | [] (takes no path) | empty Set (takes no key) | undefined |
| row-scope ref in renderWhen of 'a', outside any repeater | [] | [] | one {key:'a', problem} per row ref | Set{'a'} | ['a'] for key 'a' |
| condition nested past the depth limit in renderWhen of 'a' | omits values beyond the limit | depends on contextKeys (not shown) | one truncation problem for 'a' if refsAtScope reports truncated | Set{'a'} | ['a'] for key 'a' |
| only matching node or condition is deeper than the tree depth limit | [] | depends on contextKeys (not shown) | not visited, so no problem for that node | depends on flatten (not shown) | undefined |
| units and ordering | discovery order, deep-equality dedupe, capped at MAX_CONTEXT_VALUES; no time zone | default code-unit sort; no time zone | visit order; no time zone | Set in flatten order; no time zone | root-to-match order; no time zone |

### G0011.R.R.R.R.R.R (residual of G0011)  `job:D0012>collection`

- anchor: `context.ts:116:missingContext`
- DIFFERENT `rows.ts:150:rowScopeProblems`
- DIFFERENT `schema.ts:52:conditionalKeys`
- DIFFERENT `tree.ts:72:search`

| input | `missingContext` | `rowScopeProblems` | `conditionalKeys` | `search` |
| --- | --- | --- | --- | --- |
| null or undefined root (search called with trail [] and depth 0) | [] per manifest (contextKeys not shown) | [] per manifest (formKeysOf not shown) | unknown: depends on flatten (not shown) | undefined |
| non-object root, e.g. a number | unknown: depends on contextKeys | [] if formKeysOf accepts it | unknown: depends on flatten | undefined |
| single leaf 'a', no conditions or context paths (search target 'a') | [] | [] | empty Set | ['a'] |
| search target absent from a valid tree with no conditions | [] | [] | empty Set | undefined |
| root 'a' with static renderWhen true, child 'b' (search target 'b') | [] | [] | Set {'a','b'}, assuming flatten yields parents first | ['a','b'] |
| leaf 'a' using context path 'user.name' outside renderWhen, context lacks it or is null | ['user.name'], assuming contextKeys finds it and readPath returns undefined | [] | empty Set | ['a'] |
| same context path present with value null, 0, false or '' | [], assuming readPath returns the value unchanged | [] | empty Set | ['a'] |
| leaf 'a' outside a repeater, renderWhen condition with a row-scope ref and no context paths | [] | one {key:'a', problem: not inside a repeater} entry per ref returned by refsAtScope | Set {'a'} | ['a'] |
| leaf 'a' with an over-deep renderWhen condition and no context paths | [] if contextKeys finds no paths (not shown) | one truncation entry for 'a', plus an entry for any row ref still returned | Set {'a'} | ['a'] |
| search target at depth 501, tree with no conditions or context paths | [] (traversal limit depends on contextKeys) | []; nodes past the depth limit are skipped by visit | empty Set if flatten completes | undefined, with MAX_TREE_DEPTH 500 per manifest |
| time zone, units and output order | no time zone or units; default code-unit sort | no time zone or units; entries in discovery order | no time zone or units; Set in flatten order | no time zone; depth counted in tree levels; root-to-target order |

### G0011.R.R.R.R.R.R.R (residual of G0011)  `job:D0012>collection`

- anchor: `rows.ts:150:rowScopeProblems`
- DIFFERENT `schema.ts:52:conditionalKeys`
- DIFFERENT `tree.ts:72:search`

| input | `rowScopeProblems` | `conditionalKeys` | `search` |
| --- | --- | --- | --- |
| null or undefined root | [] (if unseen formKeysOf tolerates it) | depends on unseen flatten | undefined |
| non-object root (e.g. a number) | [] (if unseen formKeysOf tolerates it) | depends on unseen flatten | undefined |
| single node 'a', no conditions or rules; search key 'a' | [] | empty Set | ['a'] |
| search key absent from tree; tree has no conditions or rules | [] | empty Set | undefined |
| root 'a' with static renderWhen true, child 'b'; search key 'b' | [] | Set{'a','b'} (assuming flatten yields parents first) | ['a','b'] |
| single node 'a' outside any repeater, renderWhen condition with a row-scope ref; search key 'a' | one {key:'a', problem: not inside a repeater} per row ref | Set{'a'} | ['a'] |
| repeater 'r' with child 'c' whose renderWhen form-scope ref names a row-only key; search key 'c' | {key:'c', problem: only exists inside a row} | Set{'c'} (if 'r' has no renderWhen) | ['r','c'] |
| single node 'a' with over-deep renderWhen condition; search key 'a' | one 'nested deeper' entry for 'a', plus any entries for refs returned | Set{'a'} | ['a'] |
| target node below tree depth 500, only it has a row ref outside a repeater | [] (not visited, no truncation report) | depends on unseen flatten; includes the target if flatten yields it | undefined |
| time zone or units | none; tree depth limit MAX_TREE_DEPTH | none; no depth limit of its own | none; tree depth limit MAX_TREE_DEPTH |

### G0011.R.R.R.R.R.R.R.R (residual of G0011)  `job:D0012>collection`

- anchor: `tree.ts:72:search`
- DIFFERENT `schema.ts:52:conditionalKeys`

| input | `search` | `conditionalKeys` |
| --- | --- | --- |
| empty: null or undefined root | undefined | depends on flatten (source not given) |
| invalid: non-object root | undefined | depends on flatten (source not given) |
| single node, no renderWhen, key matches target | [...trail, root.key] | empty Set |
| tree with no renderWhen, target key absent | undefined | empty Set |
| root has renderWhen, has descendants, target is root | [...trail, root.key] | Set of root key and all descendant keys, assuming flatten yields parents before children |
| renderWhen is static true or false on a leaf target | path to the leaf; renderWhen ignored | Set containing the leaf key |
| duplicate keys, only the first has renderWhen | path to the first match in depth-first childNodesOf order | Set containing that key once; children whose parentKey equals it are also added, including children of the other duplicate if visited after the key is added |
| boundary: node at depth exactly 500 | checked normally; returns path if it matches | no depth check of its own; included if flatten yields it and it is conditional |
| boundary: target or conditional node only beyond depth 500 | undefined | no depth check of its own; depends on flatten |
| cyclic tree, target absent | undefined; recursion stops past depth 500, though branching cycles can be very slow | depends on flatten |
| time zone or units | no time zone; depth counted in levels, limit MAX_TREE_DEPTH (500 per manifest) | none |

### G0012  `job:D0012>none`

- anchor: `tree.ts:30:visit`
- DIFFERENT `rows.ts:97:gatherKeys`, run: BLOCKED (anchor tree.ts:30 visit is an inner closure of walk and calls the fn walk closes over; members ran alone, anchor cells predicted only)
- DIFFERENT `schema.ts:137:sharedDataKeys`, run: BLOCKED (anchor tree.ts:30 visit is an inner closure of walk and calls the fn walk closes over; members ran alone, anchor cells predicted only)
- VARIANT `tree.ts:26:walk`, run: BLOCKED (anchor tree.ts:30 visit is an inner closure of walk and calls the fn walk closes over; members ran alone, anchor cells predicted only)
- DIFFERENT `tree.ts:95:visit`, run: BLOCKED (inner closure of flatten; writes its enclosing out array)
- DIFFERENT `validation.ts:401:visit`, run: BLOCKED (inner closure of validateForm; writes its enclosing errors)
- DIFFERENT `validation.ts:477:collect`, run: BLOCKED (inner closure of submittedData; reads its enclosing data)

| input | `visit` | `gatherKeys` | `sharedDataKeys` | `walk` | `visit` | `visit` | `collect` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| null node | no callback | nothing added | nothing appended | no callback | nothing appended | TypeError | TypeError |
| non-object node 5 | no callback | nothing added | nothing appended | no callback | nothing appended | no errors | nothing written |
| visible node at depth 501 (walk: reached by nesting) | no callback | nothing added | nothing appended | no callback for that node | nothing appended | TOO_DEEP recorded | nothing written |
| single string field k, answer 'x', no rules | fn(node, undefined) at root call | adds 'k' | nothing appended | fn(node, undefined) | appends one entry for node | no errors | into.k='x' |
| container with non-array children | fn once | nothing added | nothing appended | fn once | one entry | no errors | nothing written |
| container with children [null, field c answered], no rules | fn(root), fn(c, root) | adds c's data key | nothing appended | fn(root), fn(c, root) | entries for root and c (c index 0) | no errors | c's answer written |
| repeater r with child c and one row, no rules | fn(r), fn(c, r) | adds r's key only | nothing appended | fn(r), fn(c, r) | entries for r and c | no errors; c checked per row | into.r=[{c's answer}] |
| superset: parent P and start depth 500 passed for a node with one child | fn(node, P) only; child skipped | depth 500: node's key if it has a schema; child skipped | from=500: nothing appended | cannot pass these; fn(node, undefined), fn(child, node) | one entry with parentKey P's key if passed, depth 500; child skipped | node checked; child recorded TOO_DEEP | node's answer if it has a schema; child skipped |

### G0012.R (residual of G0012)  `job:D0012>none`

- anchor: `rows.ts:97:gatherKeys`
- DIFFERENT `schema.ts:137:sharedDataKeys`
- DIFFERENT `tree.ts:95:visit`
- DIFFERENT `validation.ts:401:visit`
- DIFFERENT `validation.ts:477:collect`

| input | `gatherKeys` | `sharedDataKeys` | `visit` | `visit` | `collect` |
| --- | --- | --- | --- | --- | --- |
| null node | adds nothing | appends nothing | appends nothing | TypeError | TypeError |
| visible schema leaf with an answer | adds its data key | appends nothing | appends {node,parentKey,index,depth} | records a field error only if invalid | copies the answer into 'into' |
| visible required leaf with no answer | adds its data key | appends nothing | appends the node | records the required error | omits it |
| hidden schema leaf | adds its data key | still counts its data key | appends the node | records nothing | writes nothing |
| visible node beyond depth 500 | adds nothing | inner walk stops, appends nothing | appends nothing | records TOO_DEEP | writes nothing |
| repeater with non-list data | adds the repeater key only | ignores data; checks the row scope | appends repeater and descendants | records NOT_A_LIST unless data is null or undefined, or another non-type error exists | omits the repeater |
| boundary: repeater with over 5000 rows | adds the repeater key only | ignores data | appends repeater and descendants once | records TOO_MANY_ROWS or keeps the existing error | omits the repeater |
| two visible leaves sharing a data key, answered and valid | adds the key once per node (set holds one) | appends {key: earlier node, rule: 'a schema for <name>'} | appends each node | records nothing | writes the same key twice |

### G0012.R.R (residual of G0012)  `job:D0012>none`

- anchor: `tree.ts:95:visit`
- DIFFERENT `schema.ts:137:sharedDataKeys`
- DIFFERENT `validation.ts:401:visit`
- DIFFERENT `validation.ts:477:collect`

| input | `visit` | `sharedDataKeys` | `visit` | `collect` |
| --- | --- | --- | --- | --- |
| null node | returns; nothing appended | returns; lossy unchanged | TypeError (per manifest; isVisible source not shown) | TypeError (per manifest; isVisible source not shown) |
| visible node at depth over 500 | nothing appended | nothing appended to lossy | TOO_DEEP recorded if the address has no error | nothing written |
| hidden node | node and descendants appended | processed; visibility ignored | skipped | omitted |
| node with no children | one entry {node,parentKey,index,depth} | nothing appended | error recorded only if validation fails (assuming not a repeater) | answer copied if it has a schema and a defined value (assuming not a repeater) |
| visible repeater with non-array, non-null stored value | data ignored; node and children appended once | data ignored; row scope checked separately | NOT_A_LIST unless another non-INVALID_TYPE error is already there | key omitted |
| visible repeater with over 5000 rows | data ignored; node and children appended once | data ignored | TOO_MANY_ROWS unless the address already has an error | key omitted |
| two schema nodes sharing a data key | both appended | earlier node appended to lossy | each validated | one property under the shared key |

### G0012.R.R.R (residual of G0012)  `job:D0012>none`

- anchor: `validation.ts:401:visit`
- DIFFERENT `schema.ts:137:sharedDataKeys`
- DIFFERENT `validation.ts:477:collect`

| input | `visit` | `sharedDataKeys` | `collect` |
| --- | --- | --- | --- |
| null node (depth 0) | TypeError (assumes isVisible dereferences the node) | returns; lossy unchanged | TypeError (assumes isVisible dereferences the node) |
| hidden node | no errors; subtree skipped | visibility ignored; subtree still checked | nothing written; subtree skipped |
| depth 500 | processed normally | processed normally | processed normally |
| depth 501, visible node | TOO_DEEP at node address unless an error is already there | silently skipped | silently omitted |
| ordinary leaf with schema, value present | validateField error recorded if any | data key owner recorded; nothing appended if unique | into[dataKey] = value |
| repeater data undefined or null | repeater's own rule error if any; no row checks | data not read; schema keys checked | key omitted |
| repeater data not an array | NOT_A_LIST (replaces no error or INVALID_TYPE; other errors kept) | data not read; schema keys checked | key omitted |
| repeater data empty array | repeater's own rule error if any; no row checks | data not read; schema keys checked | into[key] = [] |
| 5000 rows | every row validated | data not read | 5000 projected rows |
| 5001 rows | TOO_MANY_ROWS unless an error is already there; rows skipped | data not read | key omitted |
| two nodes with the same data key in one scope | each validated; no collision report | appends {key: earlier node key, rule: 'a schema for <name>'} | later defined value written to the same key |
| time zone or units | 5000 rows, depth 500 | depth 500; no row cap | 5000 rows, depth 500 |

### G0012.R.R.R.R (residual of G0012)  `job:D0012>none`

- anchor: `schema.ts:137:sharedDataKeys`
- DIFFERENT `validation.ts:477:collect`

| input | `sharedDataKeys` | `collect` |
| --- | --- | --- |
| null node or scope | returns; lossy unchanged | at depth <= 500, TypeError (from isVisible per manifest, otherwise at node access); at depth > 500, returns |
| non-object node (number 1) | returns; lossy unchanged | no guard; result depends on isVisible, isRowScope and childNodesOf (not shown) |
| visible container with no schema and no children | lossy unchanged | into unchanged (if not a row scope) |
| schema leaf with undefined answer | no entry for a single leaf | key omitted from into |
| two visible non-row schema nodes sharing a data key | appends {key: earlier node.key, rule: 'a schema for <name>'} | into[name] holds the shared answer once, or is omitted if undefined |
| hidden schema node | visibility ignored; node still claims its data key | node and subtree skipped |
| starting depth 500 | nodes visited at 500 are processed; deeper nodes skipped | node processed; children at 501 skipped |
| starting depth 501 | visit returns; lossy unchanged | returns; into unchanged |
| visible row scope with non-array stored value | stored value ignored; row schema keys checked separately | key omitted; children not visited |
| visible row scope with empty array | stored value ignored; row schema keys checked separately | into[key] = [] (assuming rowsOf returns the empty list) |
| visible row scope with 5000 rows | row count ignored; tree checked once | into[key] = 5000 projected rows (assuming rowsOf keeps all) |
| visible row scope with 5001 rows | row count ignored; tree checked once | key omitted (assuming rowsOf keeps all) |
| time zone or units | not applicable | not applicable |

### G0013  `job:D0012>record`

- anchor: `rows.ts:122:keyScopesFor`
- DIFFERENT `schema.ts:277:objectFor`
- DIFFERENT `tree.ts:289:copy`

| input | `keyScopesFor` | `objectFor` | `copy` |
| --- | --- | --- | --- |
| null or undefined root | {form:[]} | throws TypeError | throws TypeError |
| root with no fields or children | {form:[]} | {properties:{},required:[]} | re-keyed copy of the node with copied props |
| unmatched or empty nodeKey | {form:[form keys]}, no row | no nodeKey input: properties and required of tree | no nodeKey input: re-keyed subtree |
| node inside a repeater | {form,row:[innermost repeater keys]} for the matched key | repeater becomes array property with items | re-keyed subtree |
| duplicate keys | first matching node decides row | later duplicate data key overwrites the property | each node given a key not already taken |
| deeper than MAX_TREE_DEPTH | visit stops at the bound | visit stops at the bound | no bound: copies all levels, may overflow the stack |
| non-array children | whatever childNodesOf yields is walked | whatever childNodesOf yields is walked | children kept as is |

### G0013.R (residual of G0013)  `job:D0012>record`

- anchor: `schema.ts:277:objectFor`
- DIFFERENT `tree.ts:289:copy`

| input | `objectFor` | `copy` |
| --- | --- | --- |
| null or undefined node | TypeError | TypeError |
| empty tree (no schema, children []) | {properties:{},required:[]} | re-keyed node clone with children [] |
| one required string field | {properties:{name: string schema},required:[name]} | node clone with a new key and copied validations |
| invalid: non-object child | child contributes nothing | child dropped from the clone |
| invalid: children not an array | no child properties | children value kept as is |
| boundary: beyond MAX_TREE_DEPTH | deeper nodes omitted | no depth bound; copies all, very deep trees may overflow the stack |

### G0014  `job:D0013>collection`

- anchor: `tree.ts:71:pathTo`
- DIFFERENT `tree.ts:274:writersOf`

| input | `pathTo` | `writersOf` |
| --- | --- | --- |
| null or non-object root | [] | [] (assuming walk is total; not shown) |
| no match | [] | [] |
| root matches (root has schema, data key equals its key) | [rootKey] | [rootKey] plus any other writers |
| matching node without schema | keys from root to node | node excluded |
| two matching schema nodes | path to first node with that key | both node keys |
| match deeper than 500 | [] | depends on walk (not shown; manifest: depth limit 500) |

### G0015  `job:D0013>record`

- anchor: `tree.ts:50:findNode`
- DIFFERENT `tree.ts:283:duplicateNode`
- DIFFERENT `tree.ts:320:updateNode`
- DIFFERENT `tree.ts:368:removeNode`
- DIFFERENT `tree.ts:60:findParent`

| input | `findNode` | `duplicateNode` | `updateNode` | `removeNode` | `findParent` |
| --- | --- | --- | --- | --- | --- |
| null or undefined root | undefined | undefined | root as is | root as is | undefined |
| non-object root | undefined | undefined | root as is | root as is | undefined |
| unknown key | undefined | undefined | same root | same root | undefined |
| root's own key (unique) | root | re-keyed copy of whole tree | update(root) | same root | undefined |
| descendant key | that node | re-keyed copy of that subtree, not inserted | new tree with update(node); same root if update returns the node itself | new tree without it | its parent |
| duplicate descendant keys | first pre-order match | copy of first match | first match updated | first match removed | parent of first match |
| empty key '' with no node keyed '' | undefined | undefined | same root | same root | undefined |
| target at depth 500 | that node | copy of subtree | new tree with updated node | new tree without it | its parent |
| target at depth 501 | undefined | undefined | same root | new tree without it | its parent |

### G0015.R (residual of G0015)  `job:D0013>record`

- anchor: `tree.ts:368:removeNode`
- DIFFERENT `tree.ts:283:duplicateNode`
- DIFFERENT `tree.ts:320:updateNode`
- DIFFERENT `tree.ts:60:findParent`

| input | `removeNode` | `duplicateNode` | `updateNode` | `findParent` |
| --- | --- | --- | --- | --- |
| null root | null | undefined (assuming findNode finds nothing) | null | undefined |
| non-object root | same value | undefined (assuming findNode finds nothing) | same value | undefined |
| unknown key | same root | undefined | same root | undefined |
| root's own key | same root | re-keyed copy of the whole tree | update(root) | undefined unless a descendant shares the key |
| nested key | new tree without the node | re-keyed copy of the subtree, not inserted | new tree with update(node), or same root if update returns the node itself | the node's parent |
| duplicate keys | removes first depth-first match | copy of the match findNode returns | updates first depth-first match | parent of first depth-first match |
| match at depth 501 | removed | depends on findNode's depth limit (not shown) | same root | parent at depth 500 |
| match at depth 502 or deeper | same root | depends on findNode's depth limit (not shown) | same root | undefined |

### G0015.R.R (residual of G0015)  `job:D0013>record`

- anchor: `tree.ts:60:findParent`
- DIFFERENT `tree.ts:283:duplicateNode`
- DIFFERENT `tree.ts:320:updateNode`

| input | `findParent` | `duplicateNode` | `updateNode` |
| --- | --- | --- | --- |
| null root | undefined | undefined (per manifest; findNode source not shown) | null |
| unknown key | undefined | undefined | same root |
| root's own key | undefined unless a descendant shares the key | re-keyed copy of the whole tree | update(root) |
| child key | its parent node | re-keyed copy of that subtree, not inserted | new root with that child updated; same root if update returns it unchanged |
| call starting at depth over 500 | undefined | no depth parameter | same root |

### G0015.R.R.R (residual of G0015)  `job:D0013>record`

- anchor: `tree.ts:320:updateNode`
- DIFFERENT `tree.ts:283:duplicateNode`

| input | `updateNode` | `duplicateNode` |
| --- | --- | --- |
| null root | null | undefined (assumes findNode returns nothing) |
| unknown key | same root | undefined |
| key is the root | update(root) | re-keyed copy of the whole tree |
| key is a descendant | new tree with that node replaced; same root if update returns the same node | re-keyed copy of that subtree only; not inserted |
| key appears twice | only the first match updated | copy of the node findNode returns |
| matched node has non-array children | update(node) | copy keeps children value as is |
| match deeper than 500 | same root | depends on findNode (not shown); copy itself has no depth limit |
| time zone or units | depth limit MAX_TREE_DEPTH | keys from copyKey; no units |

### G0016  `job:D0013>text`

- anchor: `css.ts:99:selectorFor`
- DIFFERENT `tree.ts:157:baseOf`
- DIFFERENT `tree.ts:161:copyKey`

### G0016.R (residual of G0016)  `job:D0013>text`

- anchor: `tree.ts:157:baseOf`
- DIFFERENT `tree.ts:161:copyKey`

### G0017  `job:D0014>text`

- anchor: `keys.ts:35:keyProblem`
- DIFFERENT `tree.ts:130:freeKey`
- DIFFERENT `tree.ts:139:numberedKey`

### G0017.R (residual of G0017)  `job:D0014>text`

- anchor: `tree.ts:139:numberedKey`
- VARIANT `tree.ts:130:freeKey`

| input | `numberedKey` | `freeKey` |
| --- | --- | --- |
| base 'a' free (from 2) | 'a2' | 'a' |
| base 'a' taken | 'a2' | 'a2' |
| 'a' and 'a2' taken | 'a3' | 'a3' |
| empty base, not taken | '2' | '' |
| empty base, taken | '2' | '2' |
| boundary: free base longer than MAX_KEY_LENGTH | base trimmed plus number, within the cap | base unchanged, over the cap |
| boundary: taken base at MAX_KEY_LENGTH | trimmed base plus first free number | trimmed base plus first free number |
| superset: 'a' taken, from 7 | 'a7' | 'a2' (cannot take from) |
| invalid: null taken set | TypeError | TypeError |

### G0018  `job:D0016>record`

- anchor: `tree.ts:227:repointDataKey`
- DIFFERENT `tree.ts:183:repointBinding`

| input | `repointDataKey` | `repointBinding` |
| --- | --- | --- |
| null or undefined value | returned as is | TypeError |
| non-object value such as a string | returned as is | returned as is |
| non-condition kind | same value | same value |
| condition binding with null condition | copy with condition null | {kind:'condition',condition:null} |
| ref side with dataKey==from, no scope argument | dataKey becomes to | ref unchanged |
| ref scope 'row', scope argument 'form' | ref unchanged | ref unchanged (no scope parameter) |
| context side compared with literal==from | literal unchanged | literal becomes to |
| context side with options containing from | options unchanged | matching options become to |
| literal==from with no context side | unchanged | unchanged |
| match deeper than MAX_CONDITION_DEPTH | unchanged | unchanged |
| extra fields on the binding object | preserved | dropped |

### G0019  `job:D0017>boolean`

- anchor: `condition.ts:83:evaluateCondition`
- VARIANT `condition.ts:92:evaluate`, run: CONFIRMED
- DIFFERENT `visibility.ts:8:runs`, run: CONFIRMED (run with an evaluator input that returns true; the throw branch was not run)

| input | `evaluateCondition` | `evaluate` | `runs` |
| --- | --- | --- | --- |
| null or undefined condition | false | undefined | passed as expression to evaluator: Boolean(result), false on throw |
| empty string as input | false | undefined | Boolean(evaluator result for ''), false on throw |
| unknown op or invalid expression | false | undefined | false if evaluator throws, otherwise Boolean(result) |
| {op:'and',conditions:[]} | true | true | Boolean(evaluator result), false on throw |
| {op:'or',conditions:[]} | false | false | Boolean(evaluator result), false on throw |
| not of an unreadable condition | false | undefined | Boolean(evaluator result), false on throw |
| nesting deeper than 200 | false | undefined | no depth check: Boolean(evaluator result), false on throw |
| explicit depth=201 with an otherwise true condition | cannot pass depth: true | undefined | no depth parameter: Boolean(evaluator result), false on throw |

### G0020  `job:D0017>none`

- anchor: `tree.ts:797:condition`
- DIFFERENT `context.ts:13:fromCondition`

| input | `condition` | `fromCondition` |
| --- | --- | --- |
| null or undefined | records 'must be an object' | adds nothing |
| non-object | records 'must be an object' | adds nothing |
| unknown op with context operand 'u' on left | records operator error | adds 'u' |
| empty and/or list | no error | adds nothing |
| and without a list | records 'must hold a list of conditions' | adds nothing |
| depth over 200 | records too-deep error | silently ignores deeper nodes |
| context operand with empty path | records path error | adds nothing |

### G0021  `job:D0017>record`

- anchor: `tree.ts:235:inCondition`
- DIFFERENT `rows.ts:339:refsAtScope`
- DIFFERENT `tree.ts:186:inCondition`

| input | `inCondition` | `refsAtScope` | `inCondition` |
| --- | --- | --- | --- |
| null or undefined | returned as is | {refs:[],truncated:false} | returned as is |
| non-object | returned unchanged | {refs:[],truncated:false} | returned unchanged |
| depth over 200 | deep node unchanged | truncated:true | deep node unchanged |
| ref to `from` in matching scope | copy with dataKey set to `to` | refs:[from] if scope equals wanted | copy with ref unchanged |
| ref to `from` in another scope than the filter | copy unchanged | omitted if scope differs from wanted | copy unchanged |
| context operand compared with literal `from` | copy unchanged | {refs:[],truncated:false} | copy with literal set to `to` |
| literal `from` with no context operand | copy unchanged | {refs:[],truncated:false} | copy unchanged |
| context subject with options containing `from` | copy unchanged | {refs:[],truncated:false} | copy with that option set to `to` |

### G0021.R (residual of G0021)  `job:D0017>record`

- anchor: `rows.ts:339:refsAtScope`
- DIFFERENT `tree.ts:186:inCondition`

| input | `refsAtScope` | `inCondition` |
| --- | --- | --- |
| undefined | {refs:[],truncated:false} | undefined |
| null | {refs:[],truncated:false} | null |
| non-object 'x' | {refs:[],truncated:false} | 'x' |
| empty object {} | {refs:[],truncated:false} | new {} |
| empty array [] | {refs:[],truncated:false} | new {} |
| left ref 'a' with no scope (wanted='form') | {refs:['a'],truncated:false} | shallow copy, operands unchanged |
| left ref 'a' scope 'row' (wanted='form') | {refs:[],truncated:false} | shallow copy, operands unchanged |
| context operand compared with literal from (assuming SIDES covers both) | {refs:[],truncated:false} | copy with the literal replaced by to |
| literal from with no context operand | {refs:[],truncated:false} | shallow copy, literal unchanged |
| nesting at depth > MAX_CONDITION_DEPTH | refs from shallower levels, truncated:true | deep subtree returned unchanged, no flag |

### G0022  `job:D0018>boolean`

- anchor: `context.ts:146:reads`
- DIFFERENT `condition.ts:110:unreadable`

| input | `reads` | `unreadable` |
| --- | --- | --- |
| no argument | false | false |
| null, undefined, '' or 0 | false | false |
| UNREADABLE symbol | false | true |
| context operand with wanted path | true | false |
| context operand with other path | false | false |
| several readings, one UNREADABLE | only first argument read: false | true |

### G0023  `job:D0018>none+stem:operand`

- anchor: `tree.ts:770:operand`
- DIFFERENT `condition.ts:37:operand`
- DIFFERENT `context.ts:141:add`
- DIFFERENT `context.ts:17:operand`
- DIFFERENT `rows.ts:346:operand`
- DIFFERENT `tree.ts:191:operand`
- DIFFERENT `tree.ts:239:operand`

| input | `operand` | `operand` | `add` | `operand` | `operand` | `operand` | `operand` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| undefined | records 'must be an object' | UNREADABLE | ignored | adds nothing | pushes nothing | undefined | undefined |
| null | records 'must be an object' | UNREADABLE | adds null if new and under cap | adds nothing | pushes nothing | null | null |
| non-object (5) | records 'must be an object' | UNREADABLE | adds 5 if new and under cap | adds nothing | pushes nothing | 5 | 5 |
| unknown kind | records kind error | UNREADABLE | adds the object if new and under cap | adds nothing | pushes nothing | unchanged | unchanged |
| ref to `from`, no scope | no error | form data value, or undefined if absent | adds the object if new and under cap | adds nothing | pushes dataKey if wanted is 'form' | unchanged | copy with dataKey `to` if scope filter is undefined or 'form', else unchanged |
| ref with non-string dataKey | records data key error | UNREADABLE | adds the object if new and under cap | adds nothing | pushes nothing | unchanged | unchanged when `from` is a string |
| literal equal to `from` | no error | the literal value | adds the object if new and under cap | adds nothing | pushes nothing | {kind:'literal',value:to} | unchanged |
| context with non-empty path | no error | readPath(context,path) | adds the object if new and under cap | adds path to set | pushes nothing | unchanged | unchanged |
| context with empty path | records path error | undefined | adds the object if new and under cap | adds nothing | pushes nothing | unchanged | unchanged |

### G0023.R (residual of G0023)  `job:D0018>none+stem:operand`

- anchor: `rows.ts:346:operand`
- DIFFERENT `condition.ts:37:operand`
- DIFFERENT `context.ts:141:add`
- DIFFERENT `context.ts:17:operand`
- DIFFERENT `tree.ts:191:operand`
- DIFFERENT `tree.ts:239:operand`

| input | `operand` | `operand` | `add` | `operand` | `operand` | `operand` |
| --- | --- | --- | --- | --- | --- | --- |
| undefined | adds nothing | UNREADABLE | adds nothing | adds nothing | undefined | undefined |
| null | adds nothing | UNREADABLE | adds null if new and under cap | adds nothing | null | null |
| non-object 'x' | adds nothing | UNREADABLE | adds 'x' if new and under cap | adds nothing | 'x' | 'x' |
| literal value 'a' (from='a', to='b') | adds nothing | 'a' | adds the whole object if new | adds nothing | {kind:'literal',value:'b'} | unchanged |
| literal with no value | adds nothing | undefined | adds the whole object if new | adds nothing | unchanged | unchanged |
| ref 'a' with no scope (wanted='form', rename scope undefined) | pushes 'a' | valueOf(data,'a') | adds the whole object if new | adds nothing | unchanged | copy with dataKey 'b' |
| ref 'a' scope 'row' (wanted='form', rename scope undefined) | adds nothing | valueOf(row.values,'a'), or undefined without a row | adds the whole object if new | adds nothing | unchanged | copy with dataKey 'b' |
| ref with non-string dataKey | adds nothing | UNREADABLE | adds the whole object if new | adds nothing | unchanged | unchanged |
| context path 'p' | adds nothing | readPath(context,'p') | adds the whole object if new | adds 'p' | unchanged | unchanged |
| context path '' | adds nothing | readPath(context,'') | adds the whole object if new | adds nothing | unchanged | unchanged |
| value when 1000 already held | no cap | no cap | ignored | no cap shown | no cap | no cap |

### G0023.R.R (residual of G0023)  `job:D0018>none+stem:operand`

- anchor: `condition.ts:37:operand`
- DIFFERENT `context.ts:141:add`
- DIFFERENT `context.ts:17:operand`
- DIFFERENT `tree.ts:191:operand`
- DIFFERENT `tree.ts:239:operand`

| input | `operand` | `add` | `operand` | `operand` | `operand` |
| --- | --- | --- | --- | --- | --- |
| undefined | UNREADABLE | ignored | adds nothing | undefined | undefined |
| null | UNREADABLE | null added if new and under cap | adds nothing | null (assuming from is any value; side has no kind) | null |
| literal whose value equals from | the literal value | operand object added if new and under cap | adds nothing | {kind:'literal', value: to} | same operand |
| ref with dataKey from, matching scope | value of from in data or row; undefined if absent | operand object added if new and under cap | adds nothing | same operand | copy with dataKey to |
| context with non-empty string path | readPath(context, path) | operand object added if new and under cap | path added to set | same operand | same operand |
| context with non-string path | UNREADABLE | operand object added if new and under cap | adds nothing | same operand | same operand |
| unknown kind | UNREADABLE | operand object added if new and under cap | adds nothing | same operand | same operand |
| new defined input when 1000 values are already held | no cap applies | ignored | no cap applies | no cap applies | no cap applies |

### G0023.R.R.R (residual of G0023)  `job:D0018>none+stem:operand`

- anchor: `tree.ts:239:operand`
- DIFFERENT `context.ts:141:add`
- DIFFERENT `context.ts:17:operand`
- DIFFERENT `tree.ts:191:operand`

| input | `operand` | `add` | `operand` | `operand` |
| --- | --- | --- | --- | --- |
| undefined | undefined | void; ignored | void; adds nothing | undefined |
| null | null | void; pushes null if new and below cap | void; adds nothing | null |
| empty string or 0 | returned unchanged | void; pushed if new and below cap | void; adds nothing | returned unchanged |
| literal with value === from | same operand | void; pushes the object if new and below cap | void; adds nothing | {kind: 'literal', value: to} |
| ref with dataKey === from and matching scope (or no scope filter) | copy with dataKey = to | void; pushes the object if new and below cap | void; adds nothing | same operand |
| ref with dataKey === from, no side.scope, filter 'form' | copy with dataKey = to | void; pushes the object if new and below cap | void; adds nothing | same operand |
| ref with dataKey === from, other scope | same operand | void; pushes the object if new and below cap | void; adds nothing | same operand |
| context operand with non-empty string path | same operand | void; pushes the object if new and below cap | void; adds path to out | same operand |
| context operand with empty or non-string path | same operand | void; pushes the object if new and below cap | void; adds nothing | same operand |
| duplicate input | same result each call | void; not pushed again | void; path added to out (set assumed, no duplicate) | same result each call |
| 1000 values already collected | no cap | void; ignored (assumes MAX_CONTEXT_VALUES = 1000) | no cap | no cap |

### G0023.R.R.R.R (residual of G0023)  `job:D0018>none+stem:operand`

- anchor: `context.ts:17:operand`
- DIFFERENT `context.ts:141:add`
- DIFFERENT `tree.ts:191:operand`

| input | `operand` | `add` | `operand` |
| --- | --- | --- | --- |
| undefined | adds nothing | adds nothing | returns undefined |
| null | adds nothing | pushes null if not already held and under cap | returns null |
| empty string | adds nothing | pushes '' if not already held and under cap | returns '' |
| number 0 | adds nothing | pushes 0 if not already held and under cap | returns 0 |
| context operand with path 'a' | adds 'a' to out | pushes the whole object if no held value is `same` and under cap | returns the same operand |
| context operand with empty or non-string path | adds nothing | pushes the whole object if no held value is `same` and under cap | returns the same operand |
| literal operand with value === from | adds nothing | pushes the whole object if no held value is `same` and under cap | returns {kind:'literal', value: to} |
| literal operand with value !== from | adds nothing | pushes the whole object if no held value is `same` and under cap | returns the same operand |
| repeated input | set keeps one copy of a context path | ignored if `same` matches a held value | same mapping on each call |
| 1000 values already collected, new input 'x' | adds nothing, as 'x' is not a context operand | ignored because of the cap | returns 'x' |
| time zone or units | not applicable | not applicable | not applicable |

### G0023.R.R.R.R.R (residual of G0023)  `job:D0018>none+stem:operand`

- anchor: `context.ts:141:add`
- DIFFERENT `tree.ts:191:operand`

| input | `add` | `operand` |
| --- | --- | --- |
| 0 | returns undefined; pushes 0 if below cap and not already held | returns 0 unchanged |
| undefined | returns undefined; seen unchanged | returns undefined |
| null | returns undefined; pushes null if below cap and not already held | returns null |
| empty string | returns undefined; pushes "" if below cap and not already held | returns "" unchanged |
| literal operand with value === from | returns undefined; pushes the whole object if below cap and no held value is `same` | returns new {kind:'literal', value: to} |
| literal operand with value !== from | returns undefined; pushes the whole object if below cap and no held value is `same` | returns the same object |
| non-literal operand | returns undefined; pushes the whole object if below cap and no held value is `same` | returns the same object |
| value already held in seen | returns undefined; seen unchanged | unaffected by seen; returns the replacement if a matching literal, else the input |
| seen.length >= MAX_CONTEXT_VALUES | returns undefined; seen unchanged | unaffected by the cap; returns the replacement if a matching literal, else the input |

### G0024  `job:D0018>record`

- anchor: `context.ts:152:literal`
- DIFFERENT `condition.ts:104:read`

| input | `literal` | `read` |
| --- | --- | --- |
| undefined operand | undefined | result of operand(undefined,data,context,row); callee not shown (manifest: UNREADABLE) |
| null operand | undefined | delegated to operand(); not shown (manifest: UNREADABLE) |
| non-object operand | undefined | delegated to operand(); not shown (manifest: UNREADABLE) |
| literal with value 'a' | 'a' | delegated to operand(); not shown (presumably 'a') |
| literal with value 0, '' or null | the value unchanged | delegated to operand(); not shown |
| literal with no value | undefined | delegated to operand(); not shown |
| ref or context operand | undefined | resolved against data, context and row by operand(); not shown |

### G0025  `job:D0020>collection`

- anchor: `tree.ts:1043:validateDocument`
- DIFFERENT `language.ts:32:languagesOf`, run: CONFIRMED
- DIFFERENT `schema.ts:67:unexportableRules`, run: CONFIRMED (two cells the judge left undetermined (5 and {}) ran as [])
- VARIANT `tree.ts:575:inspectDocument`, run: CONFIRMED

| input | `validateDocument` | `languagesOf` | `unexportableRules` | `inspectDocument` |
| --- | --- | --- | --- | --- |
| null | [malformed: A form document must be an object.] | throws TypeError | throws TypeError | [malformed: A form document must be an object.] |
| undefined | [malformed: A form document must be an object.] | throws TypeError | throws TypeError | [malformed: A form document must be an object.] |
| non-object primitive (5) | [malformed: A form document must be an object.] | [] | undetermined: root is undefined and the helpers' source is not given (likely throws) | [malformed: A form document must be an object.] |
| empty object {} | 6 malformed errors: version, id, name, translations, root not a node, languages not an array | [] | undetermined: root is undefined and the helpers' source is not given (likely throws) | 6 malformed errors: version, id, name, translations, root not a node, languages not an array |
| minimal valid document (one valid language, no rules) | [] | [the language] | [] | [] |
| otherwise valid, languages not an array | [malformed: languages must be an array.] | [] | [] | [malformed: languages must be an array.] |
| otherwise valid, languages [] | [unknown-language] | [] | [] | [unknown-language] |
| otherwise valid, languages [null] | [malformed: every language needs a string code., unknown-language] | [] (assuming isLanguage rejects null) | [] | [malformed: every language needs a string code., unknown-language] |
| otherwise valid, version '2' | [malformed: version] | [the language] | [] | [malformed: version] |
| tree depth exactly 500 (root is 0), otherwise valid, no rules | [] (assuming MAX_TREE_DEPTH is 500 and no row-scope problems) | [the language] | [] (assuming walk and helpers handle this depth) | [] (assuming MAX_TREE_DEPTH is 500 and no row-scope problems) |
| tree depth 501, otherwise valid, no rules | [malformed: nested deeper than this library will walk] (assuming helpers handle this depth) | [the language] | [] (assuming walk and helpers handle this depth) | [malformed: nested deeper than this library will walk] (assuming helpers handle this depth) |
| valid document with an unguarded 'min' rule on a string field | [] | [the language] | [{key: field key, rule: 'min'}] | [] |
| unreadable object (revoked Proxy) | [malformed: The form document could not be read safely.] | throws TypeError | throws TypeError | throws TypeError |

### G0025.R (residual of G0025)  `job:D0020>collection`

- anchor: `language.ts:32:languagesOf`
- DIFFERENT `schema.ts:67:unexportableRules`

| input | `languagesOf` | `unexportableRules` |
| --- | --- | --- |
| null or undefined document | TypeError | TypeError |
| empty root, no rules, no languages | [] | [] |
| invalid: languages not an array, root has no rules | [] | [] |
| one valid and one invalid language, no rules | [the valid language] | [] |
| field with a custom rule, no languages | [] | [{key, rule:'custom'}] |

### G0026  `job:D0020>record`

- anchor: `document.ts:53:loadDocument`
- DIFFERENT `document.ts:24:migrate`
- DIFFERENT `document.ts:42:normalize`
- DIFFERENT `factory.ts:14:createDocument`
- DIFFERENT `schema.ts:247:toJsonSchema`

| input | `loadDocument` | `migrate` | `normalize` | `createDocument` | `toJsonSchema` |
| --- | --- | --- | --- | --- | --- |
| undefined | {ok:false,'only JSON values'} | undefined | undefined | new document with name and id undefined | throws TypeError |
| null | {ok:false, validateDocument errors} | null | null | new document with name null, id undefined | throws TypeError |
| empty string | {ok:false, validateDocument errors} | '' | '' | new document with name '', id undefined | draft 2020-12 object schema, empty properties |
| record with unknown version and no root | {ok:false, validateDocument errors} | same record unchanged | same record unchanged | new document storing the record as name | draft 2020-12 object schema, empty properties |
| valid version '1' document without actions or settings | {ok:true, document with actions:{} and settings:{}} | same record unchanged | copy with actions:{} and settings:{} | new document storing the input as name | JSON Schema of its root |
| more than 1000000 JSON values (version '1') | {ok:false, too many JSON values} | same record unchanged | shallow copy with defaults | new document storing the input as name | no size check: schema from root |
| record whose version getter throws | {ok:false,'could not be read safely'} | throws | throws | new document storing the record as name | version not read: schema from root |

### G0026.R (residual of G0026)  `job:D0020>record`

- anchor: `document.ts:42:normalize`
- DIFFERENT `document.ts:24:migrate`
- DIFFERENT `factory.ts:14:createDocument`
- DIFFERENT `schema.ts:247:toJsonSchema`

| input | `normalize` | `migrate` | `createDocument` | `toJsonSchema` |
| --- | --- | --- | --- | --- |
| null input (createDocument: null name and id) | null | null | new document with name null, id null | TypeError |
| empty string input (createDocument: '', '') | '' | '' | new document with name '', id '' | {$schema, type:'object', properties:{}} |
| {version:'1'} with no actions, settings or root | copy with actions:{}, settings:{} | same object | n/a | {$schema, type:'object', properties:{}} |
| invalid: unknown version '0', no root | same object | same object | n/a (always version '1') | {$schema, type:'object', properties:{}} |
| ordinary name and id / complete version '1' document with name and empty root | shallow copy | same object | version '1' document, empty root, language en-US | {$schema, type:'object', properties:{}, title:name} |

### G0026.R.R (residual of G0026)  `job:D0020>record`

- anchor: `document.ts:24:migrate`
- DIFFERENT `factory.ts:14:createDocument`
- DIFFERENT `schema.ts:247:toJsonSchema`

| input | `migrate` | `createDocument` | `toJsonSchema` |
| --- | --- | --- | --- |
| null or undefined input | returned unchanged | document with name and id stored as null/undefined | TypeError |
| empty string input | '' | document with name '' and id '' | {$schema, type:'object', properties:{}} |
| record with no root and unknown version | same record | not applicable; takes name and id | {$schema, type:'object', properties:{}} |
| valid version '1' document | same reference | not applicable; returns a new version '1' document | draft 2020-12 object schema of its fields, titled if named |

### G0026.R.R.R (residual of G0026)  `job:D0020>record`

- anchor: `schema.ts:247:toJsonSchema`
- DIFFERENT `factory.ts:14:createDocument`

| input | `toJsonSchema` | `createDocument` |
| --- | --- | --- |
| null or undefined primary argument (document / name) | TypeError | FormDocument with name stored as null or undefined |
| empty name | schema without title | FormDocument with name '' |
| non-empty name | schema with title = name when root is an object; no title otherwise | FormDocument with that name |
| missing or non-object root | {$schema: DRAFT, type: 'object', properties: {}} | not an input; root = emptyRoot() |
| root is a repeater | object schema with one array property named by the root data key | not an input; root = emptyRoot() |
| time zone or units | $schema = DRAFT | version '1', defaultLanguage 'en-US', bidi 'ltr' |

### G0027  `job:D0023>collection`

- anchor: `json.ts:26:optionValues`
- VARIANT `json.ts:78:valuesFor`

| input | `optionValues` | `valuesFor` |
| --- | --- | --- |
| empty array | [] | [] |
| null or undefined list | throws TypeError | throws TypeError |
| ['a',{}] | ['a','1'] | ['a','1'] |
| position collides with a declared value: [{},'0'] | ['0.','0'] | ['0.','0'] |
| same array mutated after a first call: ['a'] then push('b') | ['a','b'] | ['a'] (stale cache) |
| second call on an unchanged array after the caller mutated the first result | fresh correct array | the mutated cached array |

### G0028  `job:D0023>record`

- anchor: `json.ts:87:optionEntry`
- DIFFERENT `json.ts:14:declaredOf`

| input | `optionEntry` | `declaredOf` |
| --- | --- | --- |
| null or undefined option, index 0, no list | {value:'0',label:'0'} | undefined |
| empty string | {value:'',label:''} | {declared:''} |
| 0 at index 2 | {value:'0',label:'0'} | {declared:0} |
| array option | value and label are jsonToString(array) (not shown) | undefined |
| {label:'A'} at index 1 | {value:'1',label:'A'} | undefined |
| {value:null} at index 0 | {value:'0',label:'0'} | {declared:null} |
| {value:{}} | value and label are jsonToString({}) (manifest: '') | {declared:{}} |
| {value:'a',label:'A'} | {value:'a',label:'A'} | {declared:'a'} |
| option {label:'y'}, index 1, list ['x',{label:'y'}] | {value:'1',label:'y'} | undefined (takes no index or list) |

### G0029  `job:D0024>record`

- anchor: `validation.ts:522:submittedAcross`
- DIFFERENT `rows.ts:396:applyChange`, run: CONFIRMED
- DIFFERENT `rows.ts:86:expressionData`, run: CONFIRMED
- DIFFERENT `validation.ts:389:validateForm`, run: CONFIRMED
- VARIANT `validation.ts:472:submittedData`, run: CONFIRMED
- DIFFERENT `validation.ts:547:validateAcross`, run: CONFIRMED

| input | `submittedAcross` | `applyChange` | `expressionData` | `validateForm` | `submittedData` | `validateAcross` |
| --- | --- | --- | --- | --- | --- | --- |
| no scopes / options omitted / row undefined / address ''; visible field a, data {a:'x'} | {} | data unchanged | data itself | {} (null prototype) | {a:'x'} | {} (null prototype) |
| empty data {}, one default scope; applyChange('a','') | {} | {a:''} | {} (same object) | {} (null prototype), with no rules | {} | {} (null prototype), with no rules |
| null primary input (root; data for expressionData; address for applyChange), one scope | TypeError | TypeError (per manifest; decodeAddress not shown) | null (row undefined) | TypeError | TypeError | TypeError |
| hidden required field a, data {a:''} | {} | copy with the given value written (no visibility check) | data itself (no visibility check) | {} | {} | {} |
| repeater r holds non-array 'x', no rules | {} (r omitted) | data unchanged for an address into a row of r | {r:'x'} | {r:NOT_A_LIST} | {} (r omitted) | {r:NOT_A_LIST} |
| repeater r with 5001 rows, no rules on r | {} (r omitted) | updated copy for a valid address into an existing object row (no cap) | data itself (row undefined) | {r:TOO_MANY_ROWS} | {} (r omitted) | {r:TOO_MANY_ROWS} |
| two scopes: S1 shows only a, S2 shows only b; both answered, no rules | {a,b} | n/a (takes no scopes) | n/a (takes no scopes) | {} given one scope; cannot take both | {a} given S1; cannot take both | {} (null prototype) |

### G0029.R (residual of G0029)  `job:D0024>record`

- anchor: `validation.ts:389:validateForm`
- DIFFERENT `rows.ts:396:applyChange`, run: CONFIRMED
- DIFFERENT `rows.ts:86:expressionData`, run: CONFIRMED
- VARIANT `validation.ts:547:validateAcross`, run: CONFIRMED

| input | `validateForm` | `applyChange` | `expressionData` | `validateAcross` |
| --- | --- | --- | --- | --- |
| empty: root with no fields, data {}, default scope ([{}]), no row, address '' | {} (null prototype) | data unchanged | data itself | {} (null prototype) |
| required field k unanswered, one scope; row undefined; address 'k' with value v | {k: required message} | copy of data with k = v | data itself | {k: required message} |
| required field k unanswered, scopes [] | n/a (no list; default scope gives {k: required message}) | n/a | n/a | {} (reads as valid) |
| superset: two scopes that fail different keys a and b | cannot take two; only the one scope's errors | n/a | n/a | {a: message, b: message} |
| null root (validators) | TypeError | n/a | n/a | TypeError; {} if scopes is [] |
| null data, root is a schema field, row undefined, address 'k' | TypeError if the field is visible | {k: v} | null | TypeError if visible; {} if scopes is [] |
| invalid: repeater data is not a list; address points into it | {repeater: NOT_A_LIST} (a different existing non-type error is kept) | data unchanged | data unchanged when row undefined | same per scope, merged |
| boundary: over 5000 rows | TOO_MANY_ROWS or the repeater's own rule error; rows not checked | updates the addressed row if it decodes and is an object; no cap here | data unchanged when row undefined | same per scope, merged |
| data {k:1}, row values {k:2} | errors computed with scope.row | n/a | {k:2} | errors computed per scope row |

### G0029.R.R (residual of G0029)  `job:D0024>record`

- anchor: `rows.ts:396:applyChange`
- DIFFERENT `rows.ts:86:expressionData`

| input | `applyChange` | `expressionData` |
| --- | --- | --- |
| empty second argument (row undefined / address '') | same data reference | same data reference |
| null second argument | TypeError (per manifest; decodeAddress source not shown) | same data reference |
| normal input with a key already in data | copy of data with the addressed key set to value | copy of data with row.values overriding it |
| missing list or row | same data reference | no address lookup; merged copy if row given, else data |
| null data, top-level target or defined row | {[name]: value} | copy of row.values |

### G0030  `job:D0025>boolean`

- anchor: `json.ts:146:isEmpty`
- VARIANT `validation.ts:148:isMissing`, run: CONFIRMED
- DIFFERENT `validation.ts:160:matchesFieldType`, run: CONFIRMED

| input | `isEmpty` | `isMissing` | `matchesFieldType` |
| --- | --- | --- | --- |
| 0 | false | false | true for number, false otherwise |
| undefined or null | true | true | true for any type |
| empty or blank string | true | true | true for any type |
| empty array or empty object | true | true | true for any type |
| false | false | true | true for boolean, false otherwise |
| true | false | false | true for boolean, false otherwise |
| NaN | false | false | false for any type |
| non-blank string | false | false | true for string, date, file; false otherwise |
| non-empty value with unknown field type | false | false unless value is false | false |

### G0031  `job:D0025>number`

- anchor: `validation.ts:185:comparableNumber`
- DIFFERENT `validation.ts:152:lengthOf`
- VARIANT `validation.ts:156:asNumber`

| input | `comparableNumber` | `lengthOf` | `asNumber` |
| --- | --- | --- | --- |
| undefined | undefined | jsonToString(undefined).length (not shown) | NaN |
| null | 0 | jsonToString(null).length (manifest implies 0) | 0 |
| empty string | 0 | 0 | 0 |
| whitespace '  ' | 0 | 2 | 0 |
| number 0 | 0 | 1 | 0 |
| '12' | 12 | 2 | 12 |
| non-numeric 'abc' | undefined | 3 | NaN |
| number NaN | undefined | jsonToString(NaN).length (not shown) | NaN |
| 'Infinity' | Infinity | 8 | Infinity |
| empty array | 0 | 0 | 0 |
| [1,2] | undefined | 2 | NaN |
| plain object {} | undefined | jsonToString({}).length (manifest implies 0) | NaN |
| surrogate pair '😀' | undefined | 2 | NaN |

### G0032  `job:D0025>text`

- anchor: `json.ts:3:jsonToString`
- DIFFERENT `validation.ts:218:applyRule`
- DIFFERENT `validation.ts:370:validateField`

### G0032.R (residual of G0032)  `job:D0025>text`

- anchor: `validation.ts:218:applyRule`
- VARIANT `validation.ts:370:validateField`

| input | `applyRule` | `validateField` |
| --- | --- | --- |
| empty answer, required rule | required message | required message |
| empty answer, minLength rule only | undefined | undefined |
| null rule / null node | UNREADABLE_RULE | TypeError (null node) |
| no rule / node with no schema | UNREADABLE_RULE (undefined rule) | undefined |
| unknown rule key, passing guard, type matches | UNREADABLE_RULE | UNREADABLE_RULE |
| number field holding 'abc', min rule | min message | INVALID_TYPE |
| boundary: answer 0, min 1 | min message | min message |
| rule guard fails, type matches | undefined | undefined |
| superset: two rules, first passes, second fails | given only the first: undefined | second rule's message |
| inside a row | checks the value passed in | checks the value read from row.values |

### G0033  `job:D0026>collection`

- anchor: `rows.ts:70:rowsOf`
- DIFFERENT `rows.ts:110:rowKeysOf`

| input | `rowsOf` | `rowKeysOf` |
| --- | --- | --- |
| undefined | [] | passed to childNodesOf (not shown); outcome unverified |
| null | [] | passed to childNodesOf (not shown); outcome unverified |
| empty array | the same empty array | not a repeater node; depends on childNodesOf (not shown) |
| non-empty array | the same array, elements unchecked | not a repeater node; depends on childNodesOf (not shown) |
| non-array scalar ('', 0, 'x') | [] | not a repeater node; depends on childNodesOf (not shown) |
| repeater node with no children | [] | empty Set |
| repeater node with children | [] | Set of names added by gatherKeys (not shown), starting at depth 1 |

### G0034  `job:D0027>collection`

- anchor: `rows.ts:53:decodeRow`
- DIFFERENT `rows.ts:25:pushRow`

| input | `decodeRow` | `pushRow` |
| --- | --- | --- |
| empty ('' text; [] path with frame f) | NO_ROWS | [f] |
| null or undefined first argument | TypeError | TypeError |
| valid ('a[0]'; path [x] with f) | [{key:'a',index:0}] (if keyProblem accepts) | new array [x,f] |
| malformed ('a'; frame undefined) | undefined | [...path, undefined] |
| negative index | undefined (assuming SEGMENT allows digits only) | appended unchecked |
| leading-zero index | undefined (per manifest; SEGMENT not shown) | appended unchecked |

### G0035  `job:D0027>record`

- anchor: `rows.ts:79:rowContext`
- DIFFERENT `rows.ts:29:innermost`

| input | `rowContext` | `innermost` |
| --- | --- | --- |
| empty path [] (value undefined) | {path:[],values:{}} | undefined |
| null or undefined path | {path:that value,values:per value} | TypeError |
| path [a,b] with object value v | {path:[a,b],values:v} | b |
| path [a] with null or primitive value | {path:[a],values:{}} | a |
| path [a] with array value | {path:[a],values:{}} | a |

### G0036  `job:D0027>text`

- anchor: `rows.ts:34:encodeRow`
- DIFFERENT `rows.ts:45:addressOf`

| input | `encodeRow` | `addressOf` |
| --- | --- | --- |
| empty path, name 'n' | '' | 'n' |
| empty path, name '' | '' | '' |
| path a[0], name 'n' | 'a[0]' | 'a[0].n' |
| path a[0], name '' | 'a[0]' | 'a[0].' |
| nested path a[0], b[1], name 'n' | 'a[0].b[1]' | 'a[0].b[1].n' |
| negative index a[-1], name 'n' | 'a[-1]' | 'a[-1].n' |
| null or undefined path | TypeError | TypeError |

### G0037  `job:D0030>record`

- anchor: `validation.ts:94:compilePattern`
- SAME `validation.ts:115:compiledPattern`

| input | `compilePattern` | `compiledPattern` |
| --- | --- | --- |
| empty string | {regex} | {regex} |
| null or undefined | throws TypeError | throws TypeError |
| valid pattern within limits | {regex} | {regex} |
| source length exactly 1024 | passes length check; compile and size checks decide | passes length check; compile and size checks decide |
| source length over 1024 | {problem: too long} | {problem: too long} |
| invalid or unsupported syntax | {problem: invalid or unsupported} | {problem: invalid or unsupported} |
| program size exactly 512 | {regex} | {regex} |
| program size over 512 | {problem: too complex} | {problem: too complex} |
| repeated call with the same pattern | equivalent result | equivalent result |

### G0038  `job:D0033>boolean`

- anchor: `actions.ts:75:isJsonValue`
- VARIANT `actions.ts:44:jsonValue`, run: CONFIRMED
- DIFFERENT `guards.ts:2:isRecord`, run: CONFIRMED

| input | `isJsonValue` | `jsonValue` | `isRecord` |
| --- | --- | --- | --- |
| null | true | true | false |
| undefined | false | false | false |
| '' or 0 | true | true | false |
| {} | true | true | true |
| [] | true | true | false |
| cyclic object | false | false | true |
| object holding more than 10000 values | false | false | true |
| object with a throwing getter | false | throws (per manifest; walkJson not shown) | true |

### G0040  `job:D0033>text`

- anchor: `actions.ts:36:jsonShape`
- VARIANT `actions.ts:48:walkJson`

| input | `jsonShape` | `walkJson` |
| --- | --- | --- |
| null, '' or 0, limit >= 1 | 'json' | 'json' |
| undefined, limit >= 1 | 'not-json' | 'not-json' |
| NaN, Infinity or function | 'not-json' | 'not-json' |
| empty array or object | 'json' | 'json' |
| cycle or repeated object reference, within limit | 'not-json' | 'not-json' |
| visited count exactly equals limit, all valid | 'json' | 'json' |
| visited count exceeds limit | 'too-large' | 'too-large' |
| limit 0 | 'too-large' | 'too-large' |
| object with a throwing getter | 'not-json' | throws |

### G0041  `stem:collect`

- anchor: `context.ts:179:collect`
- DIFFERENT `validation.ts:477:collect`

| input | `collect` | `collect` |
| --- | --- | --- |
| undefined first argument | no-op | TypeError (manifest; depends on isVisible, not shown) |
| null first argument | no-op | TypeError (manifest; depends on isVisible, not shown) |
| value of a non-condition kind | no-op | n/a (takes a node) |
| condition binding | calls visit(condition); returns void | n/a (takes a node) |
| hidden node | no-op (no kind 'condition') | nothing written |
| visible schema node with an answer | no-op (no kind 'condition') | into[key]=value, then children collected |
| visible schema node with undefined answer | no-op | key omitted; children still collected |
| depth over MAX_TREE_DEPTH | no depth parameter | nothing written |
| repeater with non-array stored value | no-op | nothing written |
| repeater with empty array | no-op | into[key]=[] (assuming rowsOf returns []) |
| repeater at exactly MAX_ROWS | no-op | into[key]= all rows projected |
| repeater over MAX_ROWS | no-op | nothing written |

## Side-by-side run tables

Run with the bare Node runtime, network off (`--permission` without `--allow-net`), locale en-US, in America/New_York and in UTC; every cell matched across the two zones, so one zone is shown. `<undefined>` is an undefined array entry.

### G0011: `tree.ts:110:collectKeys` vs `context.ts:116:missingContext`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | [] (run) |
| undefined root | [] (run) | [] (run) |
| non-object root 42 | [] (run) | [] (run) |
| single plain node 'a' | ["a"] (run) | [] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | [] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | ["p"] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | ["p"] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | [] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | [] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | [] (run) |

### G0011: `tree.ts:110:collectKeys` vs `context.ts:136:contextValues`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | [] (run) |
| undefined root | [] (run) | [] (run) |
| non-object root 42 | [] (run) | [] (run) |
| single plain node 'a' | ["a"] (run) | [] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | [] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | [1] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | [] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | [] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | [] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | [] (run) |

### G0011: `tree.ts:110:collectKeys` vs `context.ts:45:contextKeys`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | Set[] (run) |
| undefined root | [] (run) | Set[] (run) |
| non-object root 42 | [] (run) | Set[] (run) |
| single plain node 'a' | ["a"] (run) | Set[] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | Set[] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | Set["p"] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | Set["p"] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | Set[] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | Set[] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | Set[] (run) |

### G0011: `tree.ts:110:collectKeys` vs `context.ts:80:evaluatorKeys`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | [] (run) |
| undefined root | [] (run) | [] (run) |
| non-object root 42 | [] (run) | [] (run) |
| single plain node 'a' | ["a"] (run) | [] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | [] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | [] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | [] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | ["(a node with no key)"] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | [] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | [] (run) |

### G0011: `tree.ts:110:collectKeys` vs `rows.ts:104:formKeysOf`: REFUTED (run shows formKeysOf collects only data-bound nodes' keys: Set[] for a plain node, Set["b"] for a plain root with field children, Set[] for the 502-node plain chain, where the judge predicted every node key)

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | Set[] (run) |
| undefined root | [] (run) | Set[] (run) |
| non-object root 42 | [] (run) | Set[] (run) |
| single plain node 'a' | ["a"] (run) | Set[] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | Set["b"] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | Set[] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | Set[] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | Set["<undefined>"] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | Set["r"] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | Set[] (run) |

### G0011: `tree.ts:110:collectKeys` vs `rows.ts:150:rowScopeProblems`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | [] (run) |
| undefined root | [] (run) | [] (run) |
| non-object root 42 | [] (run) | [] (run) |
| single plain node 'a' | ["a"] (run) | [] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | [] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | [] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | [] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | [] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | [] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | [] (run) |

### G0011: `tree.ts:110:collectKeys` vs `schema.ts:52:conditionalKeys`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | Set[] (run) |
| undefined root | [] (run) | Set[] (run) |
| non-object root 42 | [] (run) | Set[] (run) |
| single plain node 'a' | ["a"] (run) | Set[] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | Set[] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | Set["a"] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | Set["a"] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | Set["<undefined>"] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | Set[] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | Set[] (run) |

### G0011: `tree.ts:110:collectKeys` vs `tree.ts:72:search`: BLOCKED (inner closure of pathTo; reads its enclosing sought key)

### G0011: `tree.ts:110:collectKeys` vs `tree.ts:93:flatten`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | [] (run) |
| undefined root | [] (run) | [] (run) |
| non-object root 42 | [] (run) | [] (run) |
| single plain node 'a' | ["a"] (run) | ["a//0/0"] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | ["a//0/0","b/a/0/1","b/a/1/1"] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | ["a//0/0"] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | ["a//0/0"] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | ["//0/0"] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | ["r//0/0","c/r/0/1"] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | ["d0//0/0","d1/d0/0/1","d2/d1/0/2","d3/d2/0/3","d4/d3/0/4","d5/d4/0/5","d6/d5/0/6","d7/d6/0/7","d8/d7/0/8","d9/d8/0/9","d10/d9/0/10","d11/d10/0/11","d12/d11/0/1... (run) |

### G0011: `tree.ts:110:collectKeys` vs `validation.ts:460:autoValidateKeys`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null root | [] (run) | Set[] (run) |
| undefined root | [] (run) | Set[] (run) |
| non-object root 42 | [] (run) | Set[] (run) |
| single plain node 'a' | ["a"] (run) | Set[] (run) |
| root 'a' with two children keyed 'b' | ["a","b","b"] (run) | Set[] (run) |
| node 'a' renderWhen context p eq 1, context {} | ["a"] (run) | Set[] (run) |
| same, path '' for contextValues, context null | ["a"] (run) | Set[] (run) |
| node with no key, computed renderWhen, autoValidate true | ["<undefined>"] (run) | Set["<undefined>"] (run) |
| row scope 'r' (array schema) containing field 'c' | ["r","c"] (run) | Set[] (run) |
| plain chain d0..d501 (502 nodes) | ["d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","d16","d17","d18","d19","d20","d21","d22","d23","d24","d25","d26","d27","... (run) | Set[] (run) |

### G0007: `schema.ts:48:ruleObjectsOf` vs `tree.ts:424:validationsOf`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null node | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'schema') (run) |
| undefined node | throws TypeError: Cannot read properties of undefined (reading 'schema') (run) | throws TypeError: Cannot read properties of undefined (reading 'schema') (run) |
| no schema, no children | [] (run) | [] (run) |
| empty validations, empty children | [] (run) | [] (run) |
| validations and children non-arrays | [] (run) | [] (run) |
| validations [null,1,'x',R], children [C] | [{"key":"required"}] (run) | [null,1,"x",{"key":"required"}] (run) |
| validations [[]], children [[]] | [] (run) | [[]] (run) |
| children [C], no schema | [] (run) | [] (run) |

### G0007: `schema.ts:48:ruleObjectsOf` vs `tree.ts:43:childNodesOf`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null node | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'children') (run) |
| undefined node | throws TypeError: Cannot read properties of undefined (reading 'schema') (run) | throws TypeError: Cannot read properties of undefined (reading 'children') (run) |
| no schema, no children | [] (run) | [] (run) |
| empty validations, empty children | [] (run) | [] (run) |
| validations and children non-arrays | [] (run) | [] (run) |
| validations [null,1,'x',R], children [C] | [{"key":"required"}] (run) | [{"key":"c","type":"Box","props":{}}] (run) |
| validations [[]], children [[]] | [] (run) | [[]] (run) |
| children [C], no schema | [] (run) | [{"key":"c","type":"Box","props":{}}] (run) |

### G0029: `validation.ts:522:submittedAcross` vs `rows.ts:396:applyChange`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | {} (run) | {"a":"x"} (run) |
| empty data {}, scopes [{}]; applyChange('a','') | {} (run) | {"a":""} (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'lastIndexOf') (run) |
| required field k unanswered, one scope; address 'k' value 'v' | {} (run) | {"k":"v"} (run) |
| required field k unanswered, scopes [] | {} (run) | {"k":"v"} (run) |
| hidden required field a, data {a:''} | {} (run) | {"a":"v"} (run) |
| repeater r holds 'x', address 'r[0].c' | {} (run) | {"r":"x"} (run) |
| repeater r with 5001 rows, address 'r[0].c' | {} (run) | {"r":[{"c":"v"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c"... (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | {"a":"x","b":"y"} (run) | {"a":"v","b":"y"} (run) |
| two scopes failing a and b (required, each shown in one scope) | {} (run) | {"a":"v"} (run) |
| data {k:1}, row values {k:2} | {"k":2} (run) | {"k":3} (run) |
| onlyA evaluator unused marker | {} (run) | {"x":1} (run) |

### G0029: `validation.ts:522:submittedAcross` vs `rows.ts:86:expressionData`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | {} (run) | "same object {\"a\":\"x\"}" (run) |
| empty data {}, scopes [{}]; applyChange('a','') | {} (run) | "same object {}" (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | "same object null" (run) |
| required field k unanswered, one scope; address 'k' value 'v' | {} (run) | "same object {}" (run) |
| required field k unanswered, scopes [] | {} (run) | "same object {}" (run) |
| hidden required field a, data {a:''} | {} (run) | "same object {\"a\":\"\"}" (run) |
| repeater r holds 'x', address 'r[0].c' | {} (run) | "same object {\"r\":\"x\"}" (run) |
| repeater r with 5001 rows, address 'r[0].c' | {} (run) | "same object {\"r\":[{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"}... (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | {"a":"x","b":"y"} (run) | "same object {\"a\":\"x\",\"b\":\"y\"}" (run) |
| two scopes failing a and b (required, each shown in one scope) | {} (run) | "same object {}" (run) |
| data {k:1}, row values {k:2} | {"k":2} (run) | "{\"k\":2}" (run) |
| onlyA evaluator unused marker | {} (run) | "same object {}" (run) |

### G0029: `validation.ts:522:submittedAcross` vs `validation.ts:389:validateForm`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | {} (run) | null-proto {} (run) |
| empty data {}, scopes [{}]; applyChange('a','') | {} (run) | null-proto {} (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'schema') (run) |
| required field k unanswered, one scope; address 'k' value 'v' | {} (run) | null-proto {"k":"This field is required."} (run) |
| required field k unanswered, scopes [] | {} (run) | null-proto {"k":"This field is required."} (run) |
| hidden required field a, data {a:''} | {} (run) | null-proto {} (run) |
| repeater r holds 'x', address 'r[0].c' | {} (run) | null-proto {"r":"This list was not sent as a list."} (run) |
| repeater r with 5001 rows, address 'r[0].c' | {} (run) | null-proto {"r":"This list has too many rows to check."} (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | {"a":"x","b":"y"} (run) | null-proto {} (run) |
| two scopes failing a and b (required, each shown in one scope) | {} (run) | null-proto {"a":"This field is required."} (run) |
| data {k:1}, row values {k:2} | {"k":2} (run) | null-proto {"k":"This value does not match the field type."} (run) |
| onlyA evaluator unused marker | {} (run) | null-proto {} (run) |

### G0029: `validation.ts:522:submittedAcross` vs `validation.ts:472:submittedData`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | {} (run) | {"a":"x"} (run) |
| empty data {}, scopes [{}]; applyChange('a','') | {} (run) | {} (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'schema') (run) |
| required field k unanswered, one scope; address 'k' value 'v' | {} (run) | {} (run) |
| required field k unanswered, scopes [] | {} (run) | {} (run) |
| hidden required field a, data {a:''} | {} (run) | {} (run) |
| repeater r holds 'x', address 'r[0].c' | {} (run) | {} (run) |
| repeater r with 5001 rows, address 'r[0].c' | {} (run) | {} (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | {"a":"x","b":"y"} (run) | {"a":"x"} (run) |
| two scopes failing a and b (required, each shown in one scope) | {} (run) | {} (run) |
| data {k:1}, row values {k:2} | {"k":2} (run) | {"k":2} (run) |
| onlyA evaluator unused marker | {} (run) | {} (run) |

### G0029: `validation.ts:522:submittedAcross` vs `validation.ts:547:validateAcross`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | {} (run) | null-proto {} (run) |
| empty data {}, scopes [{}]; applyChange('a','') | {} (run) | null-proto {} (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'schema') (run) |
| required field k unanswered, one scope; address 'k' value 'v' | {} (run) | null-proto {"k":"This field is required."} (run) |
| required field k unanswered, scopes [] | {} (run) | null-proto {} (run) |
| hidden required field a, data {a:''} | {} (run) | null-proto {} (run) |
| repeater r holds 'x', address 'r[0].c' | {} (run) | null-proto {"r":"This list was not sent as a list."} (run) |
| repeater r with 5001 rows, address 'r[0].c' | {} (run) | null-proto {"r":"This list has too many rows to check."} (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | {"a":"x","b":"y"} (run) | null-proto {} (run) |
| two scopes failing a and b (required, each shown in one scope) | {} (run) | null-proto {"a":"This field is required.","b":"This field is required."} (run) |
| data {k:1}, row values {k:2} | {"k":2} (run) | null-proto {"k":"This value does not match the field type."} (run) |
| onlyA evaluator unused marker | {} (run) | null-proto {} (run) |

### G0029.R: `validation.ts:389:validateForm` vs `rows.ts:396:applyChange`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | null-proto {} (run) | {"a":"x"} (run) |
| empty data {}, scopes [{}]; applyChange('a','') | null-proto {} (run) | {"a":""} (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'lastIndexOf') (run) |
| required field k unanswered, one scope; address 'k' value 'v' | null-proto {"k":"This field is required."} (run) | {"k":"v"} (run) |
| required field k unanswered, scopes [] | null-proto {"k":"This field is required."} (run) | {"k":"v"} (run) |
| hidden required field a, data {a:''} | null-proto {} (run) | {"a":"v"} (run) |
| repeater r holds 'x', address 'r[0].c' | null-proto {"r":"This list was not sent as a list."} (run) | {"r":"x"} (run) |
| repeater r with 5001 rows, address 'r[0].c' | null-proto {"r":"This list has too many rows to check."} (run) | {"r":[{"c":"v"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c":"x"},{"c"... (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | null-proto {} (run) | {"a":"v","b":"y"} (run) |
| two scopes failing a and b (required, each shown in one scope) | null-proto {"a":"This field is required."} (run) | {"a":"v"} (run) |
| data {k:1}, row values {k:2} | null-proto {"k":"This value does not match the field type."} (run) | {"k":3} (run) |
| onlyA evaluator unused marker | null-proto {} (run) | {"x":1} (run) |

### G0029.R: `validation.ts:389:validateForm` vs `rows.ts:86:expressionData`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | null-proto {} (run) | "same object {\"a\":\"x\"}" (run) |
| empty data {}, scopes [{}]; applyChange('a','') | null-proto {} (run) | "same object {}" (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | "same object null" (run) |
| required field k unanswered, one scope; address 'k' value 'v' | null-proto {"k":"This field is required."} (run) | "same object {}" (run) |
| required field k unanswered, scopes [] | null-proto {"k":"This field is required."} (run) | "same object {}" (run) |
| hidden required field a, data {a:''} | null-proto {} (run) | "same object {\"a\":\"\"}" (run) |
| repeater r holds 'x', address 'r[0].c' | null-proto {"r":"This list was not sent as a list."} (run) | "same object {\"r\":\"x\"}" (run) |
| repeater r with 5001 rows, address 'r[0].c' | null-proto {"r":"This list has too many rows to check."} (run) | "same object {\"r\":[{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"},{\"c\":\"x\"}... (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | null-proto {} (run) | "same object {\"a\":\"x\",\"b\":\"y\"}" (run) |
| two scopes failing a and b (required, each shown in one scope) | null-proto {"a":"This field is required."} (run) | "same object {}" (run) |
| data {k:1}, row values {k:2} | null-proto {"k":"This value does not match the field type."} (run) | "{\"k\":2}" (run) |
| onlyA evaluator unused marker | null-proto {} (run) | "same object {}" (run) |

### G0029.R: `validation.ts:389:validateForm` vs `validation.ts:547:validateAcross`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| no scopes [], options {}, row undefined, address ''; visible field a, data {a:'x'} | null-proto {} (run) | null-proto {} (run) |
| empty data {}, scopes [{}]; applyChange('a','') | null-proto {} (run) | null-proto {} (run) |
| null root, data null, address null, one scope | throws TypeError: Cannot read properties of null (reading 'schema') (run) | throws TypeError: Cannot read properties of null (reading 'schema') (run) |
| required field k unanswered, one scope; address 'k' value 'v' | null-proto {"k":"This field is required."} (run) | null-proto {"k":"This field is required."} (run) |
| required field k unanswered, scopes [] | null-proto {"k":"This field is required."} (run) | null-proto {} (run) |
| hidden required field a, data {a:''} | null-proto {} (run) | null-proto {} (run) |
| repeater r holds 'x', address 'r[0].c' | null-proto {"r":"This list was not sent as a list."} (run) | null-proto {"r":"This list was not sent as a list."} (run) |
| repeater r with 5001 rows, address 'r[0].c' | null-proto {"r":"This list has too many rows to check."} (run) | null-proto {"r":"This list has too many rows to check."} (run) |
| two scopes: S1 shows a, S2 shows b; both answered (single-scope members get S1) | null-proto {} (run) | null-proto {} (run) |
| two scopes failing a and b (required, each shown in one scope) | null-proto {"a":"This field is required."} (run) | null-proto {"a":"This field is required.","b":"This field is required."} (run) |
| data {k:1}, row values {k:2} | null-proto {"k":"This value does not match the field type."} (run) | null-proto {"k":"This value does not match the field type."} (run) |
| onlyA evaluator unused marker | null-proto {} (run) | null-proto {} (run) |

### G0003: `image.ts:8:safeImageSource` vs `json.ts:120:safeHref`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null | undefined (run) | undefined (run) |
| undefined | undefined (run) | undefined (run) |
| object {} | undefined (run) | undefined (run) |
| '' | undefined (run) | undefined (run) |
| '   ' | undefined (run) | undefined (run) |
| 0 | undefined (run) | "0" (run) |
| true | undefined (run) | "true" (run) |
| '/a.png' | "/a.png" (run) | "/a.png" (run) |
| ' https://x.test/a.png ' | "https://x.test/a.png" (run) | "https://x.test/a.png" (run) |
| 'mailto:a@b.test' | undefined (run) | "mailto:a@b.test" (run) |
| 'tel:123' | undefined (run) | "tel:123" (run) |
| 'javascript:alert(1)' | undefined (run) | undefined (run) |
| '//host/a' | undefined (run) | undefined (run) |
| 'a\\b' (backslash) | undefined (run) | "a\\b" (run) |
| 'a\tb' (tab) | undefined (run) | undefined (run) |
| small base64 PNG data URL | "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" (run) | undefined (run) |
| oversized PNG data URL | undefined (run) | undefined (run) |
| SVG data URL | undefined (run) | undefined (run) |

### G0025: `tree.ts:1043:validateDocument` vs `language.ts:32:languagesOf`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null | ["malformed:A form document must be an object."] (run) | throws TypeError: Cannot read properties of null (reading 'languages') (run) |
| undefined | ["malformed:A form document must be an object."] (run) | throws TypeError: Cannot read properties of undefined (reading 'languages') (run) |
| 5 | ["malformed:A form document must be an object."] (run) | [] (run) |
| {} | ["malformed:version is undefined, and this library writes version \"1\".","malformed:id must be text.","malformed:name must be text.","malformed:translations mu... (run) | [] (run) |
| minimal valid document | [] (run) | [{"code":"en","dialect":"US","name":"English","bidi":"ltr"}] (run) |
| languages not an array | ["malformed:languages must be an array."] (run) | [] (run) |
| languages [] | ["unknown-language:defaultLanguage en-US is not in languages."] (run) | [] (run) |
| languages [null] | ["malformed:every language needs a string code.","unknown-language:defaultLanguage en-US is not in languages."] (run) | [] (run) |
| version '2' | ["malformed:version is \"2\", and this library writes version \"1\"."] (run) | [{"code":"en","dialect":"US","name":"English","bidi":"ltr"}] (run) |
| tree depth 500 | [] (run) | [{"code":"en","dialect":"US","name":"English","bidi":"ltr"}] (run) |
| tree depth 501 | ["malformed:root.children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0]... (run) | [{"code":"en","dialect":"US","name":"English","bidi":"ltr"}] (run) |
| unguarded 'min' rule on a string field | [] (run) | [{"code":"en","dialect":"US","name":"English","bidi":"ltr"}] (run) |
| revoked Proxy | ["malformed:The form document could not be read safely."] (run) | throws TypeError: Cannot perform 'get' on a proxy that has been revoked (run) |

### G0025: `tree.ts:1043:validateDocument` vs `schema.ts:67:unexportableRules`: CONFIRMED (two cells the judge left undetermined (5 and {}) ran as [])

| input | anchor | member |
| --- | --- | --- |
| null | ["malformed:A form document must be an object."] (run) | throws TypeError: Cannot read properties of null (reading 'root') (run) |
| undefined | ["malformed:A form document must be an object."] (run) | throws TypeError: Cannot read properties of undefined (reading 'root') (run) |
| 5 | ["malformed:A form document must be an object."] (run) | [] (run) |
| {} | ["malformed:version is undefined, and this library writes version \"1\".","malformed:id must be text.","malformed:name must be text.","malformed:translations mu... (run) | [] (run) |
| minimal valid document | [] (run) | [] (run) |
| languages not an array | ["malformed:languages must be an array."] (run) | [] (run) |
| languages [] | ["unknown-language:defaultLanguage en-US is not in languages."] (run) | [] (run) |
| languages [null] | ["malformed:every language needs a string code.","unknown-language:defaultLanguage en-US is not in languages."] (run) | [] (run) |
| version '2' | ["malformed:version is \"2\", and this library writes version \"1\"."] (run) | [] (run) |
| tree depth 500 | [] (run) | [] (run) |
| tree depth 501 | ["malformed:root.children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0]... (run) | [] (run) |
| unguarded 'min' rule on a string field | [] (run) | [{"key":"f","rule":"min"}] (run) |
| revoked Proxy | ["malformed:The form document could not be read safely."] (run) | throws TypeError: Cannot perform 'get' on a proxy that has been revoked (run) |

### G0025: `tree.ts:1043:validateDocument` vs `tree.ts:575:inspectDocument`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null | ["malformed:A form document must be an object."] (run) | ["malformed:A form document must be an object."] (run) |
| undefined | ["malformed:A form document must be an object."] (run) | ["malformed:A form document must be an object."] (run) |
| 5 | ["malformed:A form document must be an object."] (run) | ["malformed:A form document must be an object."] (run) |
| {} | ["malformed:version is undefined, and this library writes version \"1\".","malformed:id must be text.","malformed:name must be text.","malformed:translations mu... (run) | ["malformed:version is undefined, and this library writes version \"1\".","malformed:id must be text.","malformed:name must be text.","malformed:translations mu... (run) |
| minimal valid document | [] (run) | [] (run) |
| languages not an array | ["malformed:languages must be an array."] (run) | ["malformed:languages must be an array."] (run) |
| languages [] | ["unknown-language:defaultLanguage en-US is not in languages."] (run) | ["unknown-language:defaultLanguage en-US is not in languages."] (run) |
| languages [null] | ["malformed:every language needs a string code.","unknown-language:defaultLanguage en-US is not in languages."] (run) | ["malformed:every language needs a string code.","unknown-language:defaultLanguage en-US is not in languages."] (run) |
| version '2' | ["malformed:version is \"2\", and this library writes version \"1\"."] (run) | ["malformed:version is \"2\", and this library writes version \"1\"."] (run) |
| tree depth 500 | [] (run) | [] (run) |
| tree depth 501 | ["malformed:root.children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0]... (run) | ["malformed:root.children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0].children[0]... (run) |
| unguarded 'min' rule on a string field | [] (run) | [] (run) |
| revoked Proxy | ["malformed:The form document could not be read safely."] (run) | throws TypeError: Cannot perform 'IsArray' on a proxy that has been revoked (run) |

### G0038: `actions.ts:75:isJsonValue` vs `actions.ts:44:jsonValue`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null | true (run) | true (run) |
| undefined | false (run) | false (run) |
| '' | true (run) | true (run) |
| 0 | true (run) | true (run) |
| NaN | false (run) | false (run) |
| {} | true (run) | true (run) |
| [] | true (run) | true (run) |
| cyclic object | false (run) | false (run) |
| object with 10001 values | false (run) | false (run) |
| object with a throwing getter | false (run) | throws Error: getter (run) |
| a function | false (run) | false (run) |
| new Date(0) | true (run) | true (run) |

### G0038: `actions.ts:75:isJsonValue` vs `guards.ts:2:isRecord`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null | true (run) | false (run) |
| undefined | false (run) | false (run) |
| '' | true (run) | false (run) |
| 0 | true (run) | false (run) |
| NaN | false (run) | false (run) |
| {} | true (run) | true (run) |
| [] | true (run) | false (run) |
| cyclic object | false (run) | true (run) |
| object with 10001 values | false (run) | true (run) |
| object with a throwing getter | false (run) | true (run) |
| a function | false (run) | false (run) |
| new Date(0) | true (run) | true (run) |

### G0012: `tree.ts:30:visit` vs `rows.ts:97:gatherKeys`: BLOCKED (anchor tree.ts:30 visit is an inner closure of walk and calls the fn walk closes over; members ran alone, anchor cells predicted only)

| input | anchor | member |
| --- | --- | --- |
| null node | not run (predicted) | Set[] (run) |
| non-object node 5 | not run (predicted) | Set[] (run) |
| single string field k | not run (predicted) | Set["k"] (run) |
| container with non-array children | not run (predicted) | Set[] (run) |
| container with children [null, field c] | not run (predicted) | Set["c"] (run) |
| repeater r with child c | not run (predicted) | Set["r"] (run) |
| chain of 502 plain nodes | not run (predicted) | Set[] (run) |

### G0012: `tree.ts:30:visit` vs `schema.ts:137:sharedDataKeys`: BLOCKED (anchor tree.ts:30 visit is an inner closure of walk and calls the fn walk closes over; members ran alone, anchor cells predicted only)

| input | anchor | member |
| --- | --- | --- |
| null node | not run (predicted) | [] (run) |
| non-object node 5 | not run (predicted) | [] (run) |
| single string field k | not run (predicted) | [] (run) |
| container with non-array children | not run (predicted) | [] (run) |
| container with children [null, field c] | not run (predicted) | [] (run) |
| repeater r with child c | not run (predicted) | [] (run) |
| chain of 502 plain nodes | not run (predicted) | [] (run) |

### G0012: `tree.ts:30:visit` vs `tree.ts:26:walk`: BLOCKED (anchor tree.ts:30 visit is an inner closure of walk and calls the fn walk closes over; members ran alone, anchor cells predicted only)

| input | anchor | member |
| --- | --- | --- |
| null node | not run (predicted) | [] (run) |
| non-object node 5 | not run (predicted) | [] (run) |
| single string field k | not run (predicted) | ["k<-"] (run) |
| container with non-array children | not run (predicted) | ["c<-"] (run) |
| container with children [null, field c] | not run (predicted) | ["c0<-","c<c0"] (run) |
| repeater r with child c | not run (predicted) | ["r<-","c<r"] (run) |
| chain of 502 plain nodes | not run (predicted) | ["d0<-","d1<d0","d2<d1","d3<d2","d4<d3","d5<d4","d6<d5","d7<d6","d8<d7","d9<d8","d10<d9","d11<d10","d12<d11","d13<d12","d14<d13","d15<d14","d16<d15","d17<d16","... (run) |

### G0012: `tree.ts:30:visit` vs `tree.ts:95:visit`: BLOCKED (inner closure of flatten; writes its enclosing out array)

### G0012: `tree.ts:30:visit` vs `validation.ts:401:visit`: BLOCKED (inner closure of validateForm; writes its enclosing errors)

### G0012: `tree.ts:30:visit` vs `validation.ts:477:collect`: BLOCKED (inner closure of submittedData; reads its enclosing data)

### G0019: `condition.ts:83:evaluateCondition` vs `condition.ts:92:evaluate`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| null | false (run) | undefined (run) |
| undefined | false (run) | undefined (run) |
| '' | false (run) | undefined (run) |
| unknown op | false (run) | undefined (run) |
| and [] | true (run) | true (run) |
| or [] | false (run) | false (run) |
| not of unreadable | false (run) | undefined (run) |
| nesting deeper than 200 | false (run) | undefined (run) |
| true condition, depth 201 (evaluate only) | true (run) | undefined (run) |
| true condition | true (run) | true (run) |

### G0019: `condition.ts:83:evaluateCondition` vs `visibility.ts:8:runs`: CONFIRMED (run with an evaluator input that returns true; the throw branch was not run)

| input | anchor | member |
| --- | --- | --- |
| null | false (run) | true (run) |
| undefined | false (run) | true (run) |
| '' | false (run) | true (run) |
| unknown op | false (run) | true (run) |
| and [] | true (run) | true (run) |
| or [] | false (run) | true (run) |
| not of unreadable | false (run) | true (run) |
| nesting deeper than 200 | false (run) | true (run) |
| true condition, depth 201 (evaluate only) | true (run) | true (run) |
| true condition | true (run) | true (run) |

### G0030: `json.ts:146:isEmpty` vs `validation.ts:148:isMissing`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| 0 | false (run) | false (run) |
| undefined | true (run) | true (run) |
| null | true (run) | true (run) |
| '' | true (run) | true (run) |
| '  ' | true (run) | true (run) |
| [] | true (run) | true (run) |
| {} | true (run) | true (run) |
| false | false (run) | true (run) |
| true | false (run) | false (run) |
| NaN | false (run) | false (run) |
| 'x' | false (run) | false (run) |

### G0030: `json.ts:146:isEmpty` vs `validation.ts:160:matchesFieldType`: CONFIRMED

| input | anchor | member |
| --- | --- | --- |
| 0 | false (run) | "string=false number=true boolean=false array=false object=false other=false" (run) |
| undefined | true (run) | "string=true number=true boolean=true array=true object=true other=true" (run) |
| null | true (run) | "string=true number=true boolean=true array=true object=true other=true" (run) |
| '' | true (run) | "string=true number=true boolean=true array=true object=true other=true" (run) |
| '  ' | true (run) | "string=true number=true boolean=true array=true object=true other=true" (run) |
| [] | true (run) | "string=true number=true boolean=true array=true object=true other=true" (run) |
| {} | true (run) | "string=true number=true boolean=true array=true object=true other=true" (run) |
| false | false (run) | "string=false number=false boolean=true array=false object=false other=false" (run) |
| true | false (run) | "string=false number=false boolean=true array=false object=false other=false" (run) |
| NaN | false (run) | "string=false number=false boolean=false array=false object=false other=false" (run) |
| 'x' | false (run) | "string=true number=false boolean=false array=false object=false other=false" (run) |

## Union lines

`init` reported `union: present`: `.gitattributes` already holds the lines. None to add.

## Closed groups and unmatched accepted lines

None: there is no `accepted.jsonl` for this scope.

## Draft accepted.jsonl lines

One per counted job. Fill `bucket` (`accepted` or `out-of-scope`) and `reason`; the decision list suggests both.

```
{"group":"G0002","bucket":"","members":["packages/core/src/context.ts:179:collect","packages/core/src/context.ts:38:fromPropValue"],"hashes":["1d0e83c042766f3a900da76d9d6920e4dc0b8f84fb7103b1481c9cad6452c4f9","43561482b16b978c21260e80c36313b1007eca4ed7500b428e3fbd06380e106c"],"reason":""}
{"group":"G0003","bucket":"","members":["packages/core/src/image.ts:8:safeImageSource","packages/core/src/json.ts:120:safeHref"],"hashes":["60599fd06bebe675a072333ebf0151f3b9607bc6fc8270030800f10cf2d5cb01","edbcb8cb682dc7a707269f68801cdc388e9b307e5649df0ad999e9032bdff54d"],"reason":""}
{"group":"G0007","bucket":"","members":["packages/core/src/schema.ts:48:ruleObjectsOf","packages/core/src/tree.ts:424:validationsOf"],"hashes":["36e8b404e6744e82458e6d2307ba836084428c6c8223036e32a64d5aaca8bd09","cff028eeafa8600f29b5031d116c02b5a8401562b2247db41296b34e81be44c1"],"reason":""}
{"group":"G0011","bucket":"","members":["packages/core/src/rows.ts:104:formKeysOf","packages/core/src/tree.ts:110:collectKeys"],"hashes":["cc98fd4ef3a84950bbbfe6e6bd35d6fe27fb6db5decc6db72acd790501165b71","0d0a322b7eea6048b4adbe2323089ff7fb360a00d5c04423f7df01c75b6d27f3"],"reason":""}
{"group":"G0012","bucket":"","members":["packages/core/src/tree.ts:26:walk","packages/core/src/tree.ts:30:visit"],"hashes":["27c3d04ff5146cc371c9443159e91f61a7f7291f7de6b64d664c4c9430ea6a31","680fe16470e22a288cdc5d82f7531f897b97f729287bb084c385145d7d12a0b0"],"reason":""}
{"group":"G0017.R","bucket":"","members":["packages/core/src/tree.ts:130:freeKey","packages/core/src/tree.ts:139:numberedKey"],"hashes":["1b4b5ac55c9a7388a20ab71f544b2be17f49c071276c67b74806de24240ac0ff","8a02b2a999f39e9717c83e7c11d17bba270021c6af70a6a7465d7e815755054d"],"reason":""}
{"group":"G0019","bucket":"","members":["packages/core/src/condition.ts:83:evaluateCondition","packages/core/src/condition.ts:92:evaluate"],"hashes":["a39ef61533692d77175aa8f2ee1cdbb46f9199beba42f2c3d83d0f0d9b5cf65a","b7d3b378245e42b1dc4511605637e1ca2db2c47d4b6da56c355c51fcc14ed2b1"],"reason":""}
{"group":"G0025","bucket":"","members":["packages/core/src/tree.ts:1043:validateDocument","packages/core/src/tree.ts:575:inspectDocument"],"hashes":["92ffe7597ca133cc4d6b88820041f693e497b78f3866e6814b1d1a89dbf2679c","f0abafd6234521b83a5f511cc906bf6fabc5b4893de2b89616f57fe67d42b8e3"],"reason":""}
{"group":"G0027","bucket":"","members":["packages/core/src/json.ts:26:optionValues","packages/core/src/json.ts:78:valuesFor"],"hashes":["f43f2a950f7e368fad6e5d4f912aa8a14d7f55a57f592e0f5b0ab84326e50295","837f28f0d1a192a45ce2164f35662440c8880dbe49c399510a2e1d016aa5e59e"],"reason":""}
{"group":"G0029","bucket":"","members":["packages/core/src/validation.ts:472:submittedData","packages/core/src/validation.ts:522:submittedAcross"],"hashes":["39c0729977ba83ce34e60b2144f067c32bbbc98d9640192c439d7e158fb76d16","ffe8ab080c30fbd2c97de78df88bc2762fd90ba3dc994da9391b631dd2da14a2"],"reason":""}
{"group":"G0029.R","bucket":"","members":["packages/core/src/validation.ts:389:validateForm","packages/core/src/validation.ts:547:validateAcross"],"hashes":["35c50f05c8d70d6b1e637809237d66500df94c5a5156e11ef6c66583b9b156e6","ab46495894025e11e3b0a34b7f55451d714354f4891a41a4508e6cad78f12a32"],"reason":""}
{"group":"G0030","bucket":"","members":["packages/core/src/json.ts:146:isEmpty","packages/core/src/validation.ts:148:isMissing"],"hashes":["57d142c0e063c9313ad9bfe79746bc584c8cb0fe99bc4802dfb4b16f1a7f5bcf","76bc74bb10557967c2a894845f5b1252b58d527b4bd92686545c1e293b32782e"],"reason":""}
{"group":"G0031","bucket":"","members":["packages/core/src/validation.ts:156:asNumber","packages/core/src/validation.ts:185:comparableNumber"],"hashes":["60ae58c11a1db4ae4776bc4b11ef7aa3ca51ecc9ebf3a84257bcb6676fc09930","7b9987279a483280ee04a85811c7f09ffe1dac5d00939c631a39a19f4a118dbd"],"reason":""}
{"group":"G0032.R","bucket":"","members":["packages/core/src/validation.ts:218:applyRule","packages/core/src/validation.ts:370:validateField"],"hashes":["e331838d78d144389bf49b16d29cabcd7b370de5323e0fe413c6672434d522ed","73d73aebda31b484eae149b7524bbff396eb2375b7534a88fd2d3172de9d2633"],"reason":""}
{"group":"G0037","bucket":"","members":["packages/core/src/validation.ts:115:compiledPattern","packages/core/src/validation.ts:94:compilePattern"],"hashes":["32ca181bfa47aaf1bfdb625f9c81727b06ddce146f28a1d436a1d691dde75a1d","b361343de6ca233c61c468b4b5125da23b3bca97be8c459f608d0a57f25e1039"],"reason":""}
{"group":"G0038","bucket":"","members":["packages/core/src/actions.ts:44:jsonValue","packages/core/src/actions.ts:75:isJsonValue"],"hashes":["396ef875884b8016a9f8efb05ab6b18b3893bd232fcfb21abed4e36cd590a19b","c596a8a63d3ec0f6a4b1505622003b0abedff13f1cf79719a0ae2698394cbff5"],"reason":""}
{"group":"G0040","bucket":"","members":["packages/core/src/actions.ts:36:jsonShape","packages/core/src/actions.ts:48:walkJson"],"hashes":["1ccb449365ae8409622d6279f979a3bcb6540bea25e07488e34c8995c580c32d","9ab12c884da0b6b1f0243325d0759b82a5a313e9f69063bbd4418e9e7702c7f2"],"reason":""}
```

## Per-key unique hits

Of the 17 counted jobs: 17 found only by the job key (domain plus `domain_out`), 0 only by a name stem, 0 by both. First run for this scope, so no key can be judged over two runs yet.

## Domain mapping

Version 38 (`domains.jsonl` has 38 lines; append-only). `nojob`: D0036.

| id | name | definition |
| --- | --- | --- |
| D0001 | CSS text | Raw or delimited CSS source text, such as a declaration block. |
| D0002 | CSS declarations | A parsed list of CSS property-value declaration pairs. |
| D0003 | style property name | The name of a CSS or component property. |
| D0004 | style property value | The value assigned to a CSS or component property. |
| D0005 | URL | A URL or address string pointing to a link or image resource. |
| D0006 | background settings | Configuration describing a background image and its display options. |
| D0007 | action reference | A reference to a built-in or named action, or a list of such references. |
| D0008 | action effect | A proposed or untrusted effect produced by an action, or one of its attributes. |
| D0009 | event handler map | A mapping from event names to their handlers. |
| D0010 | component definition | A component type's definition, kit, or type name describing how it renders. |
| D0011 | component node | A single node, candidate node, record, or new child in a component tree. |
| D0012 | component tree | A component tree or subtree, possibly with a scope or a node within it. |
| D0013 | component key | An identifier key naming a component, tree node, or data entry. |
| D0014 | proposed key | A candidate or base key name to be validated or made unique. |
| D0015 | component move request | A request to relocate a component within the tree. |
| D0016 | property binding | A binding that links a component property to data or a rule guard. |
| D0017 | condition expression | A declarative condition, visibility expression, or condition tree, optionally with a wanted scope. |
| D0018 | condition operand | An operand or literal value used within a condition, or readings of operands. |
| D0019 | evaluation scope | The context of data and answers against which expressions are evaluated. |
| D0020 | form document | A complete form definition document, possibly stored, or its name and identifier. |
| D0021 | field type | The declared type of a form field. |
| D0022 | field address | The address or path locating a field or answer within form data. |
| D0023 | choice options | A list of selectable options or a single option for a choice field. |
| D0024 | form answers | The collection of answers recorded for a form or its rows. |
| D0025 | answer value | A single field answer value, scalar, textual, or submitted option string. |
| D0026 | repeater | A repeating group node or its collected row answers. |
| D0027 | row path | An encoded path identifying a row within repeaters, optionally with a name, frame, or answers. |
| D0028 | validation rule | A validation rule, its bound, or a schema property with its rule. |
| D0029 | error message | A human-readable message describing an error or rule failure. |
| D0030 | regex pattern | A regular-expression pattern source, possibly with a string to match. |
| D0031 | language | A language definition or language tag. |
| D0032 | variant tag | A tag value from an enumeration, possibly unrecognised. |
| D0033 | JSON data | Arbitrary nested JSON data or unknown values. |
| D0034 | value pair | Two values to be compared or ordered. |
| D0035 | element description | A textual description of a UI element. |
| D0036 | no input | The function takes no input. |
| D0037 | answer holder with depth | An object holding answers, together with a nesting depth level. |
| D0038 | selector key | Textual key used to select or look up an element or entry. |

| domain_in | domain |
| --- | --- |
| CSS declaration list | D0002 |
| CSS declaration pairs | D0002 |
| CSS property name | D0003 |
| CSS property value | D0004 |
| CSS text | D0001 |
| URL string | D0005 |
| action reference list | D0007 |
| answer data key | D0013 |
| answer holder, depth | D0037 |
| answers, address, value | D0024 |
| arbitrary unknown value | D0033 |
| background image settings | D0006 |
| base key name | D0014 |
| built-in action reference | D0007 |
| candidate action effect | D0008 |
| choice list option | D0023 |
| choice option list | D0023 |
| comparison literal value | D0018 |
| component definition | D0010 |
| component key | D0013 |
| component kit | D0010 |
| component move request | D0015 |
| component node | D0011 |
| component node candidate | D0011 |
| component node record | D0011 |
| component subtree | D0012 |
| component tree | D0012 |
| component tree key | D0013 |
| component tree node | D0011 |
| component tree scope | D0012 |
| component tree, node key | D0012 |
| component type name | D0010 |
| condition expression | D0017 |
| condition operand | D0018 |
| condition tree | D0017 |
| condition, wanted scope | D0017 |
| declarative form condition | D0017 |
| delimited CSS text | D0001 |
| element description | D0035 |
| encoded row path | D0027 |
| enumerated tag value | D0032 |
| error message | D0029 |
| evaluation scope | D0019 |
| event handler map | D0009 |
| field address | D0022 |
| field answer | D0025 |
| field type | D0021 |
| form and row answers | D0024 |
| form answer value | D0025 |
| form answers | D0024 |
| form data record | D0011 |
| form document | D0020 |
| form name and identifier | D0020 |
| image source address | D0005 |
| language definition | D0031 |
| language tag | D0031 |
| link address | D0005 |
| nested JSON data | D0033 |
| new child component | D0011 |
| no input | D0036 |
| node key | D0013 |
| operand readings | D0018 |
| pattern and string | D0030 |
| property binding | D0016 |
| property name | D0003 |
| property value | D0004 |
| proposed key name | D0014 |
| referenced data key | D0013 |
| regex pattern source | D0030 |
| repeater answer | D0026 |
| repeater node | D0026 |
| row path | D0027 |
| row path, frame | D0027 |
| row path, name | D0027 |
| row path, row answers | D0027 |
| rule bound | D0028 |
| rule failure message | D0029 |
| rule guard binding | D0016 |
| schema property, validation rule | D0028 |
| selector key text | D0038 |
| stored form document | D0020 |
| stored scalar answer | D0025 |
| submitted option string | D0025 |
| textual field value | D0025 |
| two JSON values | D0034 |
| two ordered values | D0034 |
| unrecognised variant tag | D0032 |
| untrusted effect attribute | D0008 |
| visibility expression | D0017 |
| visibility or rule condition | D0017 |
