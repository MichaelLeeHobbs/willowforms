/**
 * @eslint-react and eslint-plugin-jsx-a11y-x stand in for eslint-plugin-react and
 * eslint-plugin-jsx-a11y, whose peer ranges stop at ESLint 9 (issue #281).
 */

import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import eslintReact from '@eslint-react/eslint-plugin'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y-x'
import vitest from '@vitest/eslint-plugin'
import prettier from 'eslint-config-prettier'
import globals from 'globals'
import eslintComments from '@eslint-community/eslint-plugin-eslint-comments'
import { builtinRules } from 'eslint/use-at-your-own-risk'
import { builtinModules } from 'node:module'

/** Bare names: `packagesNamed` matches `@mui/*` for `@mui`, and not `antdesign-clone` for `antd`. */
const COMPONENT_LIBRARIES = ['@mui', '@emotion', 'antd', '@chakra-ui', '@radix-ui']

const ICON_LIBRARIES = [
  'lucide',
  'lucide-react',
  'react-icons',
  'react-feather',
  '@heroicons',
  '@tabler',
  '@fortawesome',
  '@phosphor-icons',
  '@ant-design/icons',
  '@iconify',
]

const ICON_MESSAGE =
  'Invariant 2: the designer draws its own icons from the closed set in docs/spec/11-theming.md, because it imports no component library, icon libraries included.'

const REACT = ['react', 'react-dom']

const NO_RESTRICTED_SYNTAX = /** @type {import('eslint').Rule.RuleModule} */ (
  builtinRules.get('no-restricted-syntax')
)

const NODE_BUILTINS = builtinModules.filter((name) => !name.startsWith('node:'))

const NODE_MESSAGE =
  '@willowforms/core also runs in the browser, where a Node built-in module does not exist: use a Web-standard API or take what you need as an argument.'

/** @param {string[]} names */
const packagesNamed = (names) => `^(${names.join('|')})(/|$)`

/**
 * Every @willowforms package except these. A subpath is refused too: a package is reached by its entry.
 *
 * @param {string[]} allowed
 */
const otherWillowFormsPackages = (...allowed) => `^@willowforms/(?!(${allowed.join('|')})$)`

/**
 * `no-restricted-imports` sees neither `import()` nor `import('x').T`, so those need a selector.
 *
 * `[/]` rather than an escaped slash: a bare `/` ends an esquery regex literal.
 *
 * @param {string} regex
 */
const inlineImportOf = (regex) =>
  `:matches(ImportExpression, TSImportType)[source.value=/${regex.replaceAll('/', '[/]')}/]`

/**
 * Only a `Literal` has `source.value`, so the selector above misses a template literal,
 * a variable or a concatenation. Refusing the shape closes every such spelling at once.
 */
const OPAQUE_IMPORT = {
  selector: "ImportExpression:not([source.type='Literal'])",
  message:
    'Name the module as a plain string. What a package may import is checked by a selector that reads the specifier, so a template literal, a variable or a concatenation is unreviewable here — which is exactly the form somebody reaches for to get around the rule.',
}

/** A project reference lets `tsc` follow this path into a package this one may import by name. */
const RELATIVE_PACKAGE_PATH = {
  regex: '^[.][.]/(.*/)?(src|dist)/',
  message: 'Import another package by its name, so it is reached through its entry file.',
}

/**
 * What a package may not import, in every spelling. The selectors run under a second name for
 * `no-restricted-syntax`, because a shared helper's one definition has to be able to disable that
 * rule and nothing may disable this one. `test/eslint.config.test.ts` holds the "nothing".
 *
 * @param {{ regex: string; message: string }[]} packages
 * @param {{ selector: string; message: string }[]} [syntax]
 * @returns {import('eslint').Linter.RulesRecord}
 */
const boundary = (packages, syntax = []) => {
  const refused = [...packages, RELATIVE_PACKAGE_PATH]
  return {
    'no-restricted-imports': ['error', { patterns: refused }],
    'boundary/no-restricted-syntax': [
      'error',
      ...refused.map(({ regex, message }) => ({ selector: inlineImportOf(regex), message })),
      OPAQUE_IMPORT,
      ...syntax,
    ],
  }
}

/** @param {string[]} names */
const declares = (names) =>
  `:matches(FunctionDeclaration, VariableDeclarator)[id.name=/^(${names.join('|')})$/]`

/**
 * For names generic enough that a local one, such as `let changed`, is not a copy.
 *
 * @param {string[]} names
 */
const declaresAtModuleScope = (names) => {
  const byName = `[id.name=/^(${names.join('|')})$/]`
  const top = `:matches(Program, ExportNamedDeclaration)`
  return `${top} > FunctionDeclaration${byName}, ${top} > VariableDeclaration > VariableDeclarator${byName}`
}

/**
 * Each helper's one definition carries an `eslint-disable-next-line` for this rule.
 *
 * Joins every block's `no-restricted-syntax` list rather than a block of its own: a
 * later flat-config block replaces an earlier block's options for the same rule.
 */
const SHARED_HELPERS = {
  selector:
    declares([
      'isRecord',
      'expressionData',
      'paramsText',
      'nameOf',
      'spokenNames',
      'guardMode',
      'bundleFor',
      'textFor',
      'isReadableRule',
      'jsonToString',
      'childNodesOf',
      'copyText',
      'DraftInput',
      'ParamsInput',
      'ColorInput',
      'GuardRow',
    ]) + `, ${declaresAtModuleScope(['ordinals', 'numbered'])}`,
  message:
    'Import the shared helper instead of redeclaring it: isRecord (defined in core src/guards.ts) and jsonToString from @willowforms/core, expressionData, isReadableRule and childNodesOf from @willowforms/core/internal, paramsText, ordinals and numbered from designer src/panels/text.ts, spokenNames and nameOf from designer src/language.ts, guardMode from designer src/panels/ConditionEditor.tsx, bundleFor and textFor from designer src/panels/translations.ts, copyText from designer src/clipboard.ts, DraftInput from designer src/panels/DraftInput.tsx, ParamsInput from designer src/panels/ParamsInput.tsx, ColorInput from designer src/panels/FriendlyStyle.tsx, GuardRow from designer src/panels/GuardRow.tsx.',
}

/**
 * Names `docs/glossary.md` retired. Each settled decision is one line of
 * `.claude/clean-code/vocabulary-drift/settled.jsonl`, which names the entry below. A function's
 * own name is one of its child identifiers, so `:function > Identifier` also reports parameters.
 * It does not see destructured names, defaulted or rest parameters, method names or export aliases.
 * Joins lists as SHARED_HELPERS does.
 *
 * @param {string} pattern An esquery regex or string.
 */
const named = (pattern) =>
  `:matches(VariableDeclarator, ClassDeclaration, TSInterfaceDeclaration, TSTypeAliasDeclaration)[id.name=${pattern}], :function > Identifier[name=${pattern}]`

const GLOSSARY = '(docs/glossary.md)'

const RETIRED_NAMES = [
  {
    selector: named('/^fault|Fault/'),
    message: `A document problem is an error, as StructuralError says: name it error or errors, not fault ${GLOSSARY}.`,
  },
  {
    selector: named('/choice|Choice/'),
    message: `In code an entry of a Select or Radio group is an option, as PropOption, optionValue and the persisted \`options\` property say, and a person's selection is a pick. "Choice" is the word for text people read ${GLOSSARY}.`,
  },
  {
    selector: named('/^when$/'),
    message: `\`when\` is only the persisted key on a rule and part of \`renderWhen\`: name a rule's guard \`guard\` and a node's renderWhen \`visibility\` ${GLOSSARY}.`,
  },
  {
    selector: named('/^validation$|^validationsOf$/'),
    message: `One authored constraint is a rule, as ValidationRule and rulesOf say; validation is the act of checking, and \`validations\` stays the persisted key ${GLOSSARY}.`,
  },
  {
    selector: named('/breakpoint|Breakpoint/'),
    message: `A screen size class (mobile, tablet, desktop) is a Device, and a width at which a layout changes is a minWidth or threshold, not a breakpoint ${GLOSSARY}.`,
  },
  {
    selector: `${named('/^doc$/')}, ObjectPattern > Property[value.name='doc'], Property[key.name='document'][value.name='doc']`,
    message: `A FormDocument is a \`document\`, not a \`doc\`: \`formDocument\` where the page's \`document\` is in scope, and \`documentWith\` for a function that builds one ${GLOSSARY}.`,
  },
  {
    selector: `Identifier[name='answers'][typeAnnotation.typeAnnotation.typeName.name='FormData'], :matches(TSPropertySignature, PropertyDefinition)[key.name='answers'][typeAnnotation.typeAnnotation.typeName.name='FormData']`,
    message: `The whole record of answers is \`data\`, as FormData and submittedData say; "answers" stays the word for text people read ${GLOSSARY}.`,
  },
]

/**
 * Both tests must be operands of one `&&` chain (`typeof === 'object'`, `!Array.isArray`) or
 * one `||` chain (`typeof !== 'object'`, `Array.isArray`) of up to four operands, so an
 * object-or-array check or a test inside a callback is not refused. It cannot see whether both
 * tests name the same value. Attribute paths rather than `:has(> …)`: esquery matches nothing
 * once two relative `:has` clauses with a nested step share a selector.
 */
const OPERANDS = ['right', 'left', 'left.right', 'left.left', 'left.left.right', 'left.left.left']

/** @typedef {(path: string) => string} OperandTest A selector for the operand at that attribute path. */

/**
 * @param {'&&' | '||'} operator
 * @param {OperandTest} typeofTest
 * @param {OperandTest} arrayTest
 */
const recordChecks = (operator, typeofTest, arrayTest) => {
  const chain = `LogicalExpression[operator='${operator}']`
  /** @type {OperandTest} */
  const through = (path) => {
    const steps = path.split('.').slice(0, -1)
    return steps
      .map((_, i) => steps.slice(0, i + 1).join('.'))
      .map((p) => `[${p}.type='LogicalExpression'][${p}.operator='${operator}']`)
      .join('')
  }
  /** @type {(path: string, test: OperandTest) => string} */
  const at = (path, test) => through(path) + test(path)
  const selectors = []
  for (const a of OPERANDS) {
    for (const b of OPERANDS) {
      if (a !== b)
        selectors.push(`:not(${chain}) > ${chain}${at(a, typeofTest)}${at(b, arrayTest)}`)
    }
  }
  return selectors
}

/** @type {(comparison: '===' | '!==') => OperandTest} */
const typeofObject = (comparison) => (p) =>
  `[${p}.type='BinaryExpression'][${p}.operator='${comparison}'][${p}.left.operator='typeof'][${p}.right.value='object']`
/** @type {OperandTest} */
const isArrayCall = (p) =>
  `[${p}.type='CallExpression'][${p}.callee.object.name='Array'][${p}.callee.property.name='isArray']`

/** The `isRecord` check written inline, which no name-based selector can see. Joins lists as SHARED_HELPERS does. */
const INLINE_RECORD_CHECK = {
  selector: [
    ...recordChecks(
      '&&',
      typeofObject('==='),
      (p) => `[${p}.type='UnaryExpression'][${p}.operator='!']` + isArrayCall(p + '.argument'),
    ),
    ...recordChecks('||', typeofObject('!=='), isArrayCall),
  ].join(', '),
  message:
    'Narrow to a plain record with isRecord from @willowforms/core (core src/guards.ts) instead of writing the typeof, null and Array.isArray check by hand.',
}

/** The first refusals of both core blocks; the source-only block adds Node built-ins. */
const CORE_REFUSES = [
  {
    regex: packagesNamed(REACT),
    message:
      'Invariant 1: @willowforms/core runs in Node. Server-side validation depends on it staying React-free.',
  },
  {
    regex: packagesNamed(COMPONENT_LIBRARIES),
    message: 'Invariant 1: @willowforms/core imports no component library.',
  },
  {
    // Core's own name, because its tests import it that way.
    regex: otherWillowFormsPackages('core'),
    message: '@willowforms/core imports no other package of this repository: they all build on it.',
  },
]

const CORE_SYNTAX = [
  {
    // The `react-jsx` transform writes the `react/jsx-runtime` import that no rule sees.
    selector: 'JSXElement, JSXFragment',
    message: 'Invariant 1: JSX compiles to an import of React, and @willowforms/core has none.',
  },
]

const LETTER = '/[A-Za-z]/'

/**
 * A capitalised word, two words in a row, a word that ends a sentence or one glued on after a space,
 * which no key, class name or keyboard key is.
 */
const PROSE =
  '/^(?!fs-|(Home|End|Enter|Escape|Delete|Backspace)$).*((^|[^A-Za-z0-9_.-])[A-Z][a-z]+(?![A-Za-z])|[A-Za-z]{2,}[,;:]? [A-Za-z]{2,}|[a-z]{2}[.!?]$|^ (?!is-|fs-)[a-z]{2})/s'

/** @param {string} regex */
const textMatching = (regex) =>
  `:matches(Literal[value=${regex}], TemplateElement[value.raw=${regex}])`

const NAMING_ATTRIBUTES =
  '/^(aria-label|aria-description|aria-roledescription|aria-valuetext|title|placeholder|alt|label)$/'

const WORD_KEY = ['', 'ConditionalExpression > ', 'TemplateLiteral > ']
  .map((path) => `CallExpression[callee.name='word'] > ${path}*`)
  .join(', ')

const COMPARED = 'BinaryExpression[operator=/^([!=]==|in)$/] > *'

/** Strings that hold words or capitals and are never drawn. */
const NOT_DRAWN = [
  WORD_KEY,
  COMPARED,
  'ImportDeclaration *',
  'ExportNamedDeclaration > Literal',
  'TSLiteralType *',
  "Property[key.name='type'] > Literal",
  "CallExpression[callee.object.name='console'] *",
  "JSXAttribute[name.name='className'] *",
  'CallExpression[callee.property.name=/^(closest|matches|startsWith|querySelector|querySelectorAll)$/] *',
].join(', ')

const DRAWN_AS_CHILD = [
  '',
  'ConditionalExpression > ',
  'LogicalExpression > ',
  'BinaryExpression > ',
  'TemplateLiteral > ',
  'LogicalExpression > BinaryExpression > ',
  'LogicalExpression > TemplateLiteral > ',
  'ConditionalExpression > BinaryExpression > ',
  'ConditionalExpression > TemplateLiteral > ',
  'BinaryExpression > ConditionalExpression > ',
].map(
  (path) =>
    `:matches(JSXElement, JSXFragment) > JSXExpressionContainer > ${path}${textMatching(LETTER)}:not(${COMPARED})`,
)

/**
 * English written into a designer component, where no host could replace it (docs/spec/12-api.md, "The
 * designer's own words"). One short lower-case word passes, because it looks like any identifier;
 * `test/designer-wording.test.tsx` draws the designer in another language and finds that one.
 */
const INTERFACE_TEXT = {
  selector: [
    `JSXText[value=${LETTER}]`,
    `JSXAttribute[name.name=${NAMING_ATTRIBUTES}] ${textMatching(LETTER)}:not(${WORD_KEY}, ${COMPARED})`,
    ...DRAWN_AS_CHILD,
    `${textMatching(PROSE)}:not(${NOT_DRAWN})`,
  ].join(', '),
  message:
    "The designer's own words can be replaced by a host's: write the sentence in packages/designer/src/words/english.ts and draw it with <Say word={word('…')} />, or with say() or attrs() from useWording() in an attribute. For a string nobody sees, disable this line and say what the string is.",
}

/** Panels whose words have not moved to the table yet (issue 801). Only ever remove a line. */
const WORDS_NOT_MOVED = [
  'ActionFields',
  'Actions',
  'Binding',
  'Canvas',
  'ConditionEditor',
  'DocumentDialog',
  'EvaluatorNote',
  'FormSettings',
  'FriendlyStyle',
  'GuardRow',
  'ImageSource',
  'Inspector',
  'ListLabelTranslations',
  'OptionsEditor',
  'ParamsInput',
  'PreviewData',
  'Properties',
  'Rules',
  'SelectionLayer',
  'StyleTab',
  'names',
  'rawEditing',
].map((name) => `packages/designer/src/panels/${name}.{ts,tsx}`)

const KIT_PROP_HELPERS = {
  selector: declaresAtModuleScope([
    'str',
    'num',
    'bool',
    'changed',
    'numberInputValue',
    'requiredProps',
    'autofillProps',
    'fillText',
    'headingLevel',
    'inputType',
    'numberAnswer',
    'useRowFocus',
  ]),
  message:
    'Kit prop helpers (str, num, bool, changed, numberInputValue, requiredProps, autofillProps, fillText, headingLevel, inputType, numberAnswer, useRowFocus) are exported from @willowforms/renderer. Import them instead of redeclaring.',
}

/**
 * The hooks and React presets ship some rules as `"warn"`; this raises every rule to error so an
 * editor agrees with CI. `--max-warnings 0` on the lint script is not redundant with
 * it: that catches warn-severity rules from any plugin. Tests hold both in place.
 *
 * @param {Partial<import('eslint').Linter.RulesRecord>} rules
 * @returns {import('eslint').Linter.RulesRecord}
 */
const erroring = (rules) =>
  Object.fromEntries(
    Object.entries(rules).map(([name, level]) => [
      name,
      // Severity only: an entry may be `['warn', { ...options }]`, and its options stay.
      Array.isArray(level) ? ['error', ...level.slice(1)] : 'error',
    ]),
  )

const HOOKS_RULES = erroring(reactHooks.configs.recommended.rules)

const REACT_PRESET = eslintReact.configs['recommended-type-checked']

/** @type {{ 'react-x'?: object }} */
const { 'react-x': REACT_SETTINGS } = REACT_PRESET.settings ?? {}

/**
 * @eslint-react has its own versions of the hooks preset's rules under the same short
 * names, the overlap its `disable-conflict-eslint-plugin-react-hooks` config lists.
 * eslint-plugin-react-hooks stays the one that enforces them, so each reports once.
 */
const hookNames = new Set(
  Object.keys(HOOKS_RULES).map((name) => name.replace(/^react-hooks\//, '')),
)
const REACT_RULES = erroring(
  Object.fromEntries(
    Object.entries(REACT_PRESET.rules ?? {}).filter(
      ([name]) => !hookNames.has(name.replace(/^@eslint-react\//, '')),
    ),
  ),
)

export default tseslint.config(
  {
    // `pnpm test:coverage` writes generated `.js` files that the type-aware block rejects.
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/*.tsbuildinfo',
      'docs/**',
      'coverage/**',
      '.stryker-tmp/**',
      'reports/**',
      // Written by `test/eslint.config.test.ts`, which lints them itself with `ignore: false`.
      '**/__guardrail_fixture_*',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        // tsconfig.eslint.json is the only config that sees test files; the
        // per-package build configs exclude them so they stay out of dist.
        project: ['./tsconfig.eslint.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.browser, ...globals.node },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },

  {
    files: ['packages/*/src/**/*.tsx', 'apps/playground/src/**/*.tsx', 'test/**/*.tsx'],
    ...REACT_PRESET,
    name: 'willowforms/react',
    /*
     * The oldest React the packages' peer range accepts, so the React 19 suggestions
     * (`use`, `<Context>` as a provider) stay quiet: React 18 has neither.
     */
    settings: { 'react-x': { ...REACT_SETTINGS, version: '18.0.0' } },
    plugins: {
      ...REACT_PRESET.plugins,
      'react-hooks': reactHooks,
      ...jsxA11y.configs.recommended.plugins,
    },
    rules: {
      ...REACT_RULES,
      ...HOOKS_RULES,
      ...jsxA11y.configs.recommended.rules,
      ...eslintReact.configs['disable-naming-convention'].rules,
      // Rows of plain values and repeater rows have no identity but their position.
      '@eslint-react/no-array-index-key': 'off',
      // The kits' repeaters pair each rendered row with its data row by position.
      '@eslint-react/no-children-to-array': 'off',
      /*
       * `group` is allowed because axe's `scrollable-region-focusable` requires a
       * `tabIndex` on a scrollable region (the preview's Data and Errors dumps). Widened
       * by one role rather than switched off, so a role-less `<div>` is still an error.
       */
      'jsx-a11y-x/no-noninteractive-tabindex': [
        'error',
        { roles: ['tabpanel', 'group', 'separator'] },
      ],
    },
  },

  // `const [, rerender] = useState(0)` is how a test forces a re-render.
  {
    files: ['packages/*/src/**/*.test.tsx', 'apps/playground/src/**/*.test.tsx', 'test/**/*.tsx'],
    rules: { '@eslint-react/use-state': 'off' },
  },

  /*
   * The hooks rules on every TypeScript file, not only JSX: the designer's hooks live in
   * `store.ts`. Kept out of the React block, whose other plugins have nothing to check
   * in a file without JSX.
   */
  {
    files: ['packages/*/src/**/*.ts', 'apps/*/src/**/*.ts', 'test/**/*.ts'],
    plugins: { 'react-hooks': reactHooks },
    rules: { ...HOOKS_RULES },
  },

  {
    files: ['packages/*/src/**/*.{ts,tsx}'],
    plugins: {
      boundary: {
        rules: {
          'no-restricted-syntax': NO_RESTRICTED_SYNTAX,
        },
      },
    },
    rules: { '@typescript-eslint/triple-slash-reference': ['error', { types: 'never' }] },
  },

  {
    // `.tsx` too: core has none yet, and the rule must hold when the first one arrives.
    files: ['packages/core/src/**/*.{ts,tsx}'],
    rules: boundary(CORE_REFUSES, CORE_SYNTAX),
  },

  /*
   * The shared language options declare Node's globals everywhere, and core's tsconfig loads
   * Node's types for `URL`, so neither tsc nor core's unit tests, which run in Node, notice a
   * Node global or built-in module in core.
   */
  {
    files: ['packages/core/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.ts', '**/*.test.tsx'],
    rules: {
      ...boundary(
        [
          ...CORE_REFUSES,
          { regex: `^(node:|(${NODE_BUILTINS.join('|')})(/|$))`, message: NODE_MESSAGE },
        ],
        CORE_SYNTAX,
      ),
      'no-restricted-globals': [
        'error',
        ...[
          ['process', 'take the setting as an argument'],
          ['Buffer', 'use TextEncoder, TextDecoder, Uint8Array, atob or btoa'],
          ['__dirname', 'use import.meta.url'],
          ['__filename', 'use import.meta.url'],
          ['require', 'use an import'],
          ['module', 'use an export'],
          ['global', 'use globalThis'],
        ].map(([name, instead]) => ({
          name,
          message: `@willowforms/core also runs in the browser, where ${name} is undefined: ${instead}.`,
        })),
      ],
    },
  },

  {
    files: ['packages/designer/src/**/*.{ts,tsx}'],
    rules: boundary([
      {
        regex: packagesNamed(COMPONENT_LIBRARIES),
        message:
          'Invariant 2: @willowforms/designer consumes ComponentDef metadata only. Importing a component library here leaks the kit abstraction.',
      },
      {
        regex: otherWillowFormsPackages('core', 'core/internal', 'renderer'),
        message:
          'Invariant 2: the designer imports only @willowforms/core, its internal entry and @willowforms/renderer, by their entry files. It must not depend on a specific kit: take a Kit and a RendererKit as props instead.',
      },
      { regex: packagesNamed(ICON_LIBRARIES), message: ICON_MESSAGE },
    ]),
  },

  {
    files: ['packages/designer/src/**/*.{ts,tsx}'],
    ignores: [
      '**/*.test.ts',
      '**/*.test.tsx',
      'packages/designer/src/words/english.ts',
      ...WORDS_NOT_MOVED,
    ],
    // A name of its own, because a later block replaces an earlier one's options for a rule.
    plugins: { words: { rules: { 'no-restricted-syntax': NO_RESTRICTED_SYNTAX } } },
    rules: { 'words/no-restricted-syntax': ['error', INTERFACE_TEXT] },
  },

  {
    files: ['packages/renderer/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.ts', '**/*.test.tsx'],
    rules: boundary([
      {
        regex: otherWillowFormsPackages('core', 'core/internal'),
        message:
          'The renderer imports only @willowforms/core and its internal entry, by their entry files: a host passes it a RendererKit as a prop.',
      },
      {
        regex: packagesNamed(COMPONENT_LIBRARIES),
        message: 'The renderer imports no component library: that belongs in a kit.',
      },
    ]),
  },

  {
    files: ['packages/kit-*/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.ts', '**/*.test.tsx'],
    rules: boundary([
      {
        regex: otherWillowFormsPackages('core', 'renderer'),
        message:
          'A kit imports only @willowforms/core and @willowforms/renderer, by their entry files, never another kit or the designer.',
      },
    ]),
  },

  {
    files: ['packages/{core,designer,renderer}/src/**/*.{ts,tsx}', 'apps/*/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', SHARED_HELPERS, INLINE_RECORD_CHECK, ...RETIRED_NAMES],
    },
  },
  {
    files: ['packages/kit-*/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        SHARED_HELPERS,
        KIT_PROP_HELPERS,
        INLINE_RECORD_CHECK,
        ...RETIRED_NAMES,
      ],
    },
  },

  // Build scripts report on stdout and stderr; the console is their only output channel.
  {
    files: ['scripts/**/*.mjs', 'scripts/**/*.js'],
    rules: { 'no-console': 'off' },
  },

  // The demo server is a CLI process; a startup line on stdout is the point.
  {
    files: ['apps/demo-server/src/**/*.ts'],
    rules: { 'no-console': 'off' },
  },

  // Playwright specs stay out of the vitest block, whose rules misread Playwright's helpers.
  {
    files: ['e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      'no-restricted-syntax': ['error', ...RETIRED_NAMES],
    },
  },
  {
    files: ['test/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...RETIRED_NAMES] },
  },

  {
    files: ['**/*.test.ts', '**/*.test.tsx', 'test/**/*.ts'],
    plugins: { vitest },
    rules: {
      ...vitest.configs.recommended.rules,
      // vitest's expect takes an optional message as a second argument, which
      // the jest-shaped default rule rejects.
      'vitest/valid-expect': ['error', { maxArgs: 2 }],
      // `pnpm typecheck` is what runs an expectTypeOf.
      'vitest/expect-expect': ['error', { assertFunctionNames: ['expect', 'expectTypeOf'] }],
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
    },
  },

  // Plain JavaScript cannot carry a return type annotation.
  {
    files: ['**/*.js', '**/*.mjs'],
    rules: { '@typescript-eslint/explicit-function-return-type': 'off' },
  },

  // `pnpm typecheck` covers these files; only the lint rules that read types stay off for them.
  {
    files: ['*.config.js', 'scripts/**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },

  prettier,

  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    plugins: { '@eslint-community/eslint-comments': eslintComments },
    rules: {
      complexity: ['error', 20],
      'max-depth': ['error', 4],
      '@eslint-community/eslint-comments/require-description': 'error',
      '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
    },
  },

  /*
   * A description does not excuse a package boundary: the code moves, or the boundary does. A comment
   * can disable these two rules along with a boundary, so `test/eslint.config.test.ts` also lints
   * package source with every comment ignored.
   */
  {
    files: ['packages/*/src/**/*.{ts,tsx}'],
    rules: {
      '@eslint-community/eslint-comments/no-restricted-disable': [
        'error',
        'no-restricted-imports',
        'no-restricted-globals',
        'boundary/*',
        '@typescript-eslint/triple-slash-reference',
        '@eslint-community/eslint-comments/*',
      ],
      // `/* eslint no-restricted-imports: off */` would switch a rule off without disabling it.
      '@eslint-community/eslint-comments/no-use': [
        'error',
        {
          allow: [
            'eslint-disable',
            'eslint-disable-line',
            'eslint-disable-next-line',
            'eslint-enable',
          ],
        },
      ],
    },
  },
)
