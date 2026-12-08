# find-dependency-overlap appendix

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434. Every table below is a tool output record of this run.

## Packages the repo imports (`sites`)

| Package | Files | Statements | Refs (lower bound) | Forms | Areas | Workspaces |
|---|---|---|---|---|---|---|
| `@emotion/cache` | 2 | 4 | 13 | static 2, type_only 2 | shipped 1, test 1 | packages/kit-mui |
| `@emotion/react` | 2 | 2 | 5 | static 2 | shipped 1, test 1 | packages/kit-mui |
| `@eslint-react/eslint-plugin` | 1 | 1 | 2 | static 1 | tooling 1 | . |
| `@eslint/js` | 1 | 1 | 1 | static 1 | tooling 1 | . |
| `@hono/node-server` | 1 | 1 | 1 | static 1 | shipped 1 | apps/demo-server |
| `@mui/material` | 8 | 33 | 129 | config_ref 1, static 31, type_only 1 | shipped 6, test 1, tooling 1 | ., apps/playground, packages/kit-mui |
| `@mui/stylis-plugin-rtl` | 1 | 1 | 1 | static 1 | shipped 1 | packages/kit-mui |
| `@playwright/test` | 34 | 42 | 571 | config_ref 1, static 26, type_only 15 | test 31, tooling 3 | . |
| `@testing-library/react` | 38 | 38 | 1441 | dynamic 1, static 37 | test 38 | ., packages/designer, packages/kit-mui, packages/renderer |
| `@testing-library/user-event` | 12 | 12 | 45 | static 12 | test 12 | ., packages/designer |
| `@types/node` | 3 | 3 | 0 | config_ref 3 | tooling 3 | ., apps/demo-server, packages/core |
| `@types/react` | 1 | 1 | 0 | config_ref 1 | tooling 1 | . |
| `@types/react-dom` | 1 | 1 | 0 | config_ref 1 | tooling 1 | . |
| `@vitejs/plugin-react` | 1 | 1 | 1 | static 1 | tooling 1 | apps/playground |
| `@vitest/eslint-plugin` | 1 | 1 | 2 | static 1 | tooling 1 | . |
| `axe-core` | 13 | 13 | 30 | static 13 | test 13 | . |
| `eslint` | 2 | 2 | 1 | config_ref 1, static 1 | test 1, tooling 1 | . |
| `eslint-config-prettier` | 1 | 1 | 1 | static 1 | tooling 1 | . |
| `eslint-plugin-jsx-a11y-x` | 1 | 1 | 2 | static 1 | tooling 1 | . |
| `eslint-plugin-react-hooks` | 2 | 2 | 4 | dynamic 1, static 1 | test 1, tooling 1 | . |
| `globals` | 1 | 1 | 2 | static 1 | tooling 1 | . |
| `hono` | 1 | 2 | 2 | static 2 | shipped 1 | apps/demo-server |
| `jsdom` | 41 | 41 | 0 | config_ref 41 | test 40, tooling 1 | ., apps/playground, packages/designer, packages/kit-mui, packages/renderer |
| `prettier` | 1 | 1 | 0 | config_ref 1 | tooling 1 | . |
| `re2js` | 2 | 2 | 4 | static 1, type_only 1 | shipped 1, test 1 | packages/core |
| `react` | 67 | 104 | 562 | config_ref 1, static 42, type_only 61 | shipped 44, test 22, tooling 1 | ., apps/playground, packages/designer, packages/kit-html, packages/kit-mui, packages/renderer |
| `react-dom` | 5 | 5 | 3 | config_ref 2, static 3 | shipped 1, test 2, tooling 2 | ., apps/playground, packages/kit-mui |
| `rimraf` | 6 | 6 | 0 | config_ref 6 | tooling 6 | ., packages/core, packages/designer, packages/kit-html, packages/kit-mui, packages/renderer |
| `stylis` | 1 | 1 | 1 | static 1 | shipped 1 | packages/kit-mui |
| `typescript` | 6 | 6 | 0 | config_ref 6 | tooling 6 | ., packages/core, packages/designer, packages/kit-html, packages/kit-mui, packages/renderer |
| `typescript-eslint` | 1 | 1 | 3 | static 1 | tooling 1 | . |
| `vite` | 5 | 5 | 3 | config_ref 3, static 2 | tooling 5 | ., apps/playground |
| `vitest` | 89 | 89 | 6033 | config_ref 1, static 88 | test 87, tooling 2 | ., apps/demo-server, apps/playground, packages/core, packages/designer, packages/kit-html, packages/kit-mui, packages/renderer |

Summary: 1130 imports, 705 ignored (relative, workspace or built-in), 33 packages, 3 unused, 1 undeclared, 0 unknown. `refs` counts references to the imported bindings by name, a lower bound.

## Job mapping

| Package | Job | Role | Extends |
|---|---|---|---|
| `@emotion/cache` | J13 CSS-in-JS and styling runtime | complement | `@emotion/react` |
| `@emotion/react` | J13 CSS-in-JS and styling runtime | primary |  |
| `@emotion/styled` | J13 CSS-in-JS and styling runtime | complement | `@emotion/react` |
| `@eslint-react/eslint-plugin` | J30 linting and formatting (tooling) | complement | `eslint` |
| `@eslint/js` | J30 linting and formatting (tooling) | complement | `eslint` |
| `@hono/node-server` | J03 HTTP server framework | adapter | `hono` |
| `@mui/material` | J14 UI component kit | primary |  |
| `@mui/stylis-plugin-rtl` | J38 CSS preprocessing | complement | `stylis` |
| `@playwright/test` | J29 end-to-end browser testing (tooling) | primary |  |
| `@testing-library/dom` | J32 DOM testing queries and helpers (tooling) | primary |  |
| `@testing-library/react` | J32 DOM testing queries and helpers (tooling) | adapter | `@testing-library/dom` |
| `@testing-library/user-event` | J32 DOM testing queries and helpers (tooling) | complement | `@testing-library/dom` |
| `@types/node` | J40 Node.js platform type declarations | primary |  |
| `@types/react` | J36 UI component framework | types | `react` |
| `@types/react-dom` | J36 UI component framework | types | `react` |
| `@types/stylis` | J38 CSS preprocessing | types | `stylis` |
| `@vitejs/plugin-react` | J31 bundler and build (tooling) | adapter | `vite` |
| `@vitest/eslint-plugin` | J30 linting and formatting (tooling) | complement | `eslint` |
| `axe-core` | J33 accessibility auditing engine (tooling) | primary |  |
| `eslint` | J30 linting and formatting (tooling) | primary |  |
| `eslint-config-prettier` | J30 linting and formatting (tooling) | complement | `eslint` |
| `eslint-plugin-jsx-a11y-x` | J30 linting and formatting (tooling) | complement | `eslint` |
| `eslint-plugin-react-hooks` | J30 linting and formatting (tooling) | complement | `eslint` |
| `globals` | J30 linting and formatting (tooling) | complement | `eslint` |
| `hono` | J03 HTTP server framework | primary |  |
| `jsdom` | J34 headless DOM environment | primary |  |
| `prettier` | J30 linting and formatting (tooling) | primary |  |
| `re2js` | J35 regular expression engine | primary |  |
| `react` | J36 UI component framework | primary |  |
| `react-dom` | J36 UI component framework | adapter | `react` |
| `rimraf` | J37 recursive file deletion (tooling) | primary |  |
| `stylis` | J38 CSS preprocessing | primary |  |
| `typescript` | J39 TypeScript compiler and type checker (tooling) | primary |  |
| `typescript-eslint` | J30 linting and formatting (tooling) | adapter | `eslint` |
| `vite` | J31 bundler and build (tooling) | primary |  |
| `vitest` | J28 test runner (tooling) | primary |  |

## Families (`families`)

```
{"t":"family","id":"F0001","job":"J30","runtime":"tooling","primaries":["eslint","prettier"],"attached":["@eslint-react/eslint-plugin","@eslint/js","@vitest/eslint-plugin","eslint-config-prettier","eslint-plugin-jsx-a11y-x","eslint-plugin-react-hooks","globals","typescript-eslint"]}
{"t":"summary","packages":36,"mapped":36,"families":1,"problems":0}
```

## Drops (`pins`, tooling app, install cost)

- `prettier`: gross, 11,442,158 bytes, closure 1 packages: prettier
- `@eslint-react/eslint-plugin`, `@eslint/js`, `@vitest/eslint-plugin`, `eslint`, `eslint-config-prettier`, `eslint-plugin-jsx-a11y-x`, `eslint-plugin-react-hooks`, `globals`, `typescript-eslint`: gross, 46,427,278 bytes, closure 144 packages: @babel/compat-data, @babel/core, @babel/generator, @babel/helper-compilation-targets, @babel/helper-globals, @babel/helper-module-imports, @babel/helper-module-transforms, @babel/helper-string-parser, @babel/helper-validator-option, @babel/helpers, @babel/parser, @babel/template, @babel/traverse, @babel/types, @cacheable/memory, @cacheable/utils, @eslint-community/eslint-utils, @eslint-community/regexpp, @eslint-react/ast, @eslint-react/core, @eslint-react/eslint, @eslint-react/eslint-plugin, @eslint-react/jsx, @eslint-react/shared, @eslint-react/var, @eslint/config-array, @eslint/config-helpers, @eslint/core, @eslint/js, @eslint/object-schema, @eslint/plugin-kit, @humanfs/core, @humanfs/node, @humanfs/types, @humanwhocodes/module-importer, @humanwhocodes/retry, @jridgewell/gen-mapping, @jridgewell/remapping, @keyv/bigmap, @keyv/serialize, @types/esrecurse, @types/json-schema, @typescript-eslint/eslint-plugin, @typescript-eslint/parser, @typescript-eslint/project-service, @typescript-eslint/scope-manager, @typescript-eslint/tsconfig-utils, @typescript-eslint/type-utils, @typescript-eslint/types, @typescript-eslint/typescript-estree, @typescript-eslint/utils, @typescript-eslint/visitor-keys, @vitest/eslint-plugin, acorn, acorn-jsx, ajv, aria-query, axobject-query, baseline-browser-mapping, browserslist, cacheable, caniuse-lite, compare-versions, convert-source-map, cross-spawn, damerau-levenshtein, debug, deep-is, electron-to-chromium, escalade, escape-string-regexp, eslint, eslint-config-prettier, eslint-plugin-jsx-a11y-x, eslint-plugin-react-dom, eslint-plugin-react-hooks, eslint-plugin-react-jsx, eslint-plugin-react-naming-convention, eslint-plugin-react-rsc, eslint-plugin-react-web-api, eslint-plugin-react-x, eslint-scope, eslint-visitor-keys, espree, esquery, esrecurse, estraverse, esutils, fast-deep-equal, fast-json-stable-stringify, fast-levenshtein, file-entry-cache, find-up, flat-cache, flatted, gensync, glob-parent, globals, hashery, hermes-estree, hermes-parser, hookified, ignore, imurmurhash, is-extglob, is-glob, isexe, jsesc, json-schema-traverse, json-stable-stringify-without-jsonify, json5, jsx-ast-utils-x, keyv, language-subtag-registry, language-tags, levn, locate-path, lru-cache, ms, natural-compare, node-releases, optionator, p-limit, p-locate, path-exists, path-key, prelude-ls, qified, semver, shebang-command, shebang-regex, string-ts, ts-api-utils, ts-pattern, type-check, typescript-eslint, update-browserslist-db, uri-js, which, word-wrap, yallist, yocto-queue, zod, zod-validation-error

## Verdict

```
{"family":"F0001","verdict":"DIFFERENT_JOB","keeper":null,"losers":[],"reason":"Keep both: the used members do not overlap. eslint is used only as a type-aware rule checker: CLI `eslint . --max-warnings 0` and `--fix` (package.json:15,18; CI .github/workflows/ci.yml:46) and the programmatic `ESLint` class `lintFiles` (test/eslint.config.test.ts:9,311-312), enforcing correctness and invariant rules (no-restricted-imports / no-restricted-syntax for invariants 1-2 and shared helpers, eqeqeq, no-console, typescript-eslint, react, hooks, a11y, vitest; eslint.config.js:123-338). It enables no formatting rule, and eslint-config-prettier is spread last (eslint.config.js:12,340) precisely to switch formatting off in eslint. prettier is used only as a formatter: `prettier --write .` / `prettier --check .` (package.json:16,19; CI ci.yml:43; CLAUDE.md:46) with layout options semi/singleQuote/printWidth/trailingComma/arrowParens (.prettierrc.json:2-6), and is never imported. Neither can take the other's calls: prettier has no rule engine, and eslint's core formatting rules (semi, quotes, indent, comma-dangle, arrow-parens) are deprecated since 8.53 and removed in 11.0.0 (node_modules/eslint/lib/rules/semi.js:22-26), cover only JS/TS, and could not format the 55 .md, 20 .json/.yml/.yaml and 4 .css tracked files `prettier --write .` covers. No keeper rule applies.","no_equivalent":["prettier --write/--check on .md, .json, .yml/.yaml, .css (eslint has no formatter for these)","eslint rule engine: no-restricted-imports, no-restricted-syntax selectors, type-aware typescript-eslint rules, ESLint#lintFiles (prettier has none)"],"needs_plugin":[],"leaks":0,"wrappers":[]}
```
