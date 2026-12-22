/**
 * Fixtures are written to disk rather than linted as text, because the config
 * is type-aware and typescript-eslint refuses a path its tsconfig has never
 * heard of.
 */

import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { runJscpd } from 'jscpd'
import { getFileInfo } from 'prettier'
import ts from 'typescript'
import { afterAll, describe, expect, it, onTestFinished } from 'vitest'
import { FIXTURE_PREFIX, isFixture } from './fixtures.js'

const root = new URL('../', import.meta.url)
const abs = (path: string): string => fileURLToPath(new URL(path, root))

/** The only project that holds the fixtures; every config a repository-wide tool reads leaves them out. */
const GUARDRAIL_PROJECT = 'test/tsconfig.guardrail.json'

/*
 * Runs in one checkout share these folders. The process id in each name keeps a run's cleanup to
 * its own fixtures and to those of runs that have ended (#564).
 */
const at = (
  folder: string,
  name: string,
  ext: 'ts' | 'tsx' | 'test.ts',
  owner = process.pid,
): string => folder + '/' + FIXTURE_PREFIX + name + '__' + String(owner) + '.' + ext

const fixture = (pkg: string, name: string, ext: 'ts' | 'tsx' | 'test.ts'): string =>
  at('packages/' + pkg + '/src', name, ext)

interface Case {
  what: string
  path: string
  code: string
  /** null for a control, which must report nothing. */
  rule: string | null
  /** Part of the message; set only where the wording is the deliverable. */
  says?: string
  /** Set where a second rule reporting the same problem is the failure. */
  alone?: true
}

interface Reported {
  rule: string
  /** ESLint's numbering: 2 is an error, 1 is a warning. */
  severity: number
  message: string
}

const CASES: Case[] = [
  {
    // No import to see: the `react-jsx` transform writes one.
    what: 'core holding JSX',
    path: fixture('core', 'core_bare_jsx', 'tsx'),
    code: 'export const X = (): unknown => <div />\n',
    rule: 'boundary/no-restricted-syntax',
    says: 'JSX compiles to an import of React',
  },
  {
    what: 'core holding a JSX fragment',
    path: fixture('core', 'core_bare_fragment', 'tsx'),
    code: 'export const X = (): unknown => <></>\n',
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'core naming a React type through import()',
    path: fixture('core', 'core_type_import_react', 'ts'),
    code: "export type N = import('react').ReactNode\n",
    rule: 'boundary/no-restricted-syntax',
    says: 'Invariant 1',
  },
  {
    what: 'core loading React types through a triple-slash reference',
    path: fixture('core', 'core_reference_react', 'ts'),
    code: '/// <reference types="react" />\nexport const n = 1\n',
    rule: '@typescript-eslint/triple-slash-reference',
  },
  {
    what: 'core importing the renderer',
    path: fixture('core', 'core_renderer', 'ts'),
    code: "import { str } from '@willowforms/renderer'\nexport const s = str\n",
    rule: 'no-restricted-imports',
    says: 'they all build on it',
  },
  {
    what: 'the designer naming a component library type through import()',
    path: fixture('designer', 'designer_typeof_import_mui', 'ts'),
    code: "export type M = typeof import('@mui/material')\n",
    rule: 'boundary/no-restricted-syntax',
    says: 'Invariant 2',
  },
  {
    what: 'the designer reaching past the entry file of core',
    path: fixture('designer', 'designer_core_subpath', 'ts'),
    code: "import { isRecord } from '@willowforms/core/dist/guards.js'\nexport const r = isRecord\n",
    rule: 'no-restricted-imports',
    says: 'entry files',
  },
  {
    what: 'the designer importing core and the renderer (control)',
    path: fixture('designer', 'designer_allowed', 'ts'),
    code: "import { flatten } from '@willowforms/core'\nimport { rowsOf } from '@willowforms/core/internal'\nimport { str } from '@willowforms/renderer'\nexport const all = [flatten, rowsOf, str]\n",
    rule: null,
  },
  {
    what: 'the designer writing text between tags',
    path: fixture('designer', 'words_text', 'tsx'),
    code: `export const X = (): unknown => <p>Remove</p>\n`,
    rule: 'words/no-restricted-syntax',
    says: 'words/english.ts',
  },
  {
    what: 'the designer writing a name in an attribute',
    path: fixture('designer', 'words_attribute', 'tsx'),
    code: `export const X = (): unknown => <button aria-label="remove" />\n`,
    rule: 'words/no-restricted-syntax',
  },
  {
    what: 'the designer writing a name glued in an attribute',
    path: fixture('designer', 'words_attribute_glued', 'tsx'),
    code: `export const X = ({ name }: { name: string }): unknown => <button title={'remove ' + name} />\n`,
    rule: 'words/no-restricted-syntax',
  },
  {
    what: 'the designer writing a string drawn as a child',
    path: fixture('designer', 'words_child', 'tsx'),
    code: `export const X = ({ on }: { on: boolean }): unknown => <p>{on ? 'on' : 'off'}</p>\n`,
    rule: 'words/no-restricted-syntax',
  },
  {
    what: 'the designer writing a sentence held as data',
    path: fixture('designer', 'words_prose', 'tsx'),
    code: `export const HINT = 'cannot be moved'\n`,
    rule: 'words/no-restricted-syntax',
  },
  {
    what: 'the designer gluing a word onto a name it announces',
    path: fixture('designer', 'words_glued', 'ts'),
    code: `export const said = (key: string): string => key + ' removed.'\n`,
    rule: 'words/no-restricted-syntax',
  },
  {
    what: 'the designer gluing a word onto a name in a template',
    path: fixture('designer', 'words_template', 'ts'),
    code: 'export const said = (key: string): string => `${key} removed`\n',
    rule: 'words/no-restricted-syntax',
  },
  {
    what: 'the designer writing a capitalised label held as data',
    path: fixture('designer', 'words_label', 'tsx'),
    code: `export const LABELS = { up: 'Up' }\n`,
    rule: 'words/no-restricted-syntax',
  },
  {
    what: 'the designer writing words from the table, a class and a compared value (control)',
    path: fixture('designer', 'words_allowed', 'tsx'),
    code: `import { Say, useWording } from './words/Say.js'\nimport { word } from './words/words.js'\n\nexport function X({ side }: { side: string }): unknown {\n  const { say } = useWording()\n  return (\n    <p className={'fs-hint' + (side ? ' is-open' : '')} title={say(word('toolbar.undo'))}>\n      <Say word={word(side === 'Left' ? 'toolbar.undo' : 'toolbar.redo')} />\n    </p>\n  )\n}\n`,
    rule: null,
  },
  {
    what: 'the renderer importing a kit',
    path: fixture('renderer', 'renderer_kit', 'ts'),
    code: "import { muiKit } from '@willowforms/kit-mui'\nexport const k = muiKit\n",
    rule: 'no-restricted-imports',
    says: 'The renderer imports only @willowforms/core and its internal entry',
  },
  {
    what: 'the renderer reaching a kit through a dynamic import',
    path: fixture('renderer', 'renderer_dynamic_kit', 'ts'),
    code: "export const load = (): Promise<unknown> => import('@willowforms/kit-html')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'the renderer importing a component library',
    path: fixture('renderer', 'renderer_mui', 'ts'),
    code: "import Box from '@mui/material/Box'\nexport const B = Box\n",
    rule: 'no-restricted-imports',
    says: 'belongs in a kit',
  },
  {
    what: 'the renderer importing core (control)',
    path: fixture('renderer', 'renderer_allowed', 'ts'),
    code: "import { flatten } from '@willowforms/core'\nimport { rowsOf } from '@willowforms/core/internal'\nexport const f = [flatten, rowsOf]\n",
    rule: null,
  },
  {
    what: 'a kit importing what core keeps for the renderer and the designer',
    path: fixture('kit-html', 'kit_core_internal', 'ts'),
    code: "import { rowsOf } from '@willowforms/core/internal'\nexport const r = rowsOf\n",
    rule: 'no-restricted-imports',
    says: 'by their entry files',
  },
  {
    what: 'a kit importing another kit',
    path: fixture('kit-html', 'kit_other_kit', 'ts'),
    code: "import { muiKit } from '@willowforms/kit-mui'\nexport const k = muiKit\n",
    rule: 'no-restricted-imports',
    says: 'never another kit',
  },
  {
    what: 'a kit importing the designer',
    path: fixture('kit-mui', 'kit_designer', 'ts'),
    code: "import { Designer } from '@willowforms/designer'\nexport const D = Designer\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'a kit reaching the designer through a dynamic import',
    path: fixture('kit-mui', 'kit_dynamic_designer', 'ts'),
    code: "export const load = (): Promise<unknown> => import('@willowforms/designer')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'a kit importing core, the renderer and its component library (control)',
    path: fixture('kit-mui', 'kit_allowed', 'ts'),
    code: "import { flatten } from '@willowforms/core'\nimport { str } from '@willowforms/renderer'\nimport Box from '@mui/material/Box'\nexport const all = [flatten, str, Box]\n",
    rule: null,
  },
  {
    what: 'a kit reaching past the entry file of core by a relative path',
    path: fixture('kit-html', 'kit_relative_core', 'ts'),
    code: "import { isRecord } from '../../core/src/guards.js'\nexport const r = isRecord\n",
    rule: 'no-restricted-imports',
    says: 'by its name',
  },
  {
    what: 'the renderer reaching a kit build by a relative dynamic import',
    path: fixture('renderer', 'renderer_relative_kit', 'ts'),
    code: "export const load = (): Promise<unknown> => import('../../kit-mui/dist/index.js')\n",
    rule: 'boundary/no-restricted-syntax',
    says: 'by its name',
  },
  // A described disable comment is the way past every other rule, so each guard refuses it.
  ...(
    [
      ['no-restricted-imports', "import Box from '@mui/material/Box'\nexport const B = Box\n"],
      [
        'boundary/no-restricted-syntax',
        "export const load = (): Promise<unknown> => import('@mui/material')\n",
      ],
    ] as const
  ).map(([rule, code]): Case => ({
    what: 'the designer disabling ' + rule + ' with a reason',
    path: fixture('designer', 'designer_disables_' + rule.replace(/[^a-z]+/g, '_'), 'ts'),
    code: '// eslint-disable-next-line ' + rule + ' -- needed\n' + code,
    rule: '@eslint-community/eslint-comments/no-restricted-disable',
    says: rule,
  })),
  {
    what: 'core disabling the refusal of Node-only globals for a whole file',
    path: fixture('core', 'core_disables_globals', 'ts'),
    code: '/* eslint-disable no-restricted-globals -- needed */\nexport const p = process\n',
    rule: '@eslint-community/eslint-comments/no-restricted-disable',
  },
  {
    what: 'the renderer disabling the rule that refuses disabling a boundary',
    path: fixture('renderer', 'renderer_disables_the_refusal', 'ts'),
    code:
      '// eslint-disable-next-line @eslint-community/eslint-comments/no-restricted-disable -- needed\n' +
      '// eslint-disable-next-line no-restricted-imports -- needed\n' +
      "import { muiKit } from '@willowforms/kit-mui'\nexport const k = muiKit\n",
    rule: '@eslint-community/eslint-comments/no-restricted-disable',
  },
  {
    what: 'a kit switching a boundary off in a configuration comment',
    path: fixture('kit-html', 'kit_config_comment', 'ts'),
    code:
      '/* eslint no-restricted-imports: off -- needed */\n' +
      "import { muiKit } from '@willowforms/kit-mui'\nexport const k = muiKit\n",
    rule: '@eslint-community/eslint-comments/no-use',
  },
  {
    what: 'the one definition of a shared helper disabling the rule that refuses copies (control)',
    path: fixture('designer', 'designer_disables_helper_rule', 'ts'),
    code:
      '// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.\n' +
      'export const nameOf = (v: { name?: unknown }): string => String(v.name)\n',
    rule: null,
  },
  {
    what: 'a .tsx file in core importing React',
    path: fixture('core', 'core_tsx_react', 'tsx'),
    code: "import { useState } from 'react'\nexport function A(): number {\n  return useState(1)[0]\n}\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'core reaching react-dom through a subpath',
    path: fixture('core', 'core_react_dom_client', 'ts'),
    code: "import { createRoot } from 'react-dom/client'\nexport const mount = createRoot\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'core reaching React through the JSX runtime',
    path: fixture('core', 'core_jsx_runtime', 'ts'),
    code: "import { jsx } from 'react/jsx-runtime'\nexport const j = jsx\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'a .tsx file in core importing a component library',
    path: fixture('core', 'core_tsx_mui', 'tsx'),
    code: "import Box from '@mui/material/Box'\nexport const B = Box\n",
    rule: 'no-restricted-imports',
    says: 'Invariant 1',
  },
  // The other COMPONENT_LIBRARIES names, spread across both invariants so the
  // list is proved to reach core and the designer alike.
  {
    what: 'core importing emotion',
    path: fixture('core', 'core_emotion', 'ts'),
    code: "import styled from '@emotion/styled'\nexport const s = styled\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'core importing Ant Design',
    path: fixture('core', 'core_antd', 'ts'),
    code: "import { Button } from 'antd'\nexport const b = Button\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'the designer importing Chakra',
    path: fixture('designer', 'designer_chakra', 'ts'),
    code: "import { Box } from '@chakra-ui/react'\nexport const B = Box\n",
    rule: 'no-restricted-imports',
    says: 'Invariant 2',
  },
  {
    what: 'the designer importing Radix',
    path: fixture('designer', 'designer_radix', 'ts'),
    code: "import * as Dialog from '@radix-ui/react-dialog'\nexport const D = Dialog\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'the designer importing a component library from a .ts file',
    path: fixture('designer', 'designer_ts_mui', 'ts'),
    code: "import Box from '@mui/material/Box'\nexport const B = Box\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'the designer importing a component library from a .tsx file',
    path: fixture('designer', 'designer_tsx_mui', 'tsx'),
    code: "import Box from '@mui/material/Box'\nexport const B = Box\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'the designer depending on a specific kit',
    path: fixture('designer', 'designer_kit', 'ts'),
    code: "import { muiKit } from '@willowforms/kit-mui'\nexport const k = muiKit\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'the designer reaching a component library through a dynamic import',
    path: fixture('designer', 'designer_tsx_dynamic_mui', 'tsx'),
    code: "export const load = (): Promise<unknown> => import('@mui/material')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'the designer reaching a specific kit through a dynamic import',
    path: fixture('designer', 'designer_dynamic_kit', 'ts'),
    code: "export const load = (): Promise<unknown> => import('@willowforms/kit-mui')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'core reaching React through a dynamic import',
    path: fixture('core', 'core_dynamic_react', 'ts'),
    code: "export const load = (): Promise<unknown> => import('react')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'core reaching a component library through a dynamic import',
    path: fixture('core', 'core_dynamic_mui', 'ts'),
    code: "export const load = (): Promise<unknown> => import('@mui/material/Box')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'the designer reaching a component library through a template literal',
    path: fixture('designer', 'designer_template_mui', 'ts'),
    code: 'export const load = (): Promise<unknown> => import(`@mui/material`)\n',
    rule: 'boundary/no-restricted-syntax',
    says: 'plain string',
  },
  {
    what: 'the designer building a specifier with an interpolation',
    path: fixture('designer', 'designer_template_expr', 'ts'),
    code:
      'export const load = (name: string): Promise<unknown> =>\n' + '  import(`@mui/${name}`)\n',
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'core importing a specifier held in a variable',
    path: fixture('core', 'core_dynamic_variable', 'ts'),
    code: 'export const load = (path: string): Promise<unknown> => import(path)\n',
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'core concatenating a specifier',
    path: fixture('core', 'core_dynamic_concat', 'ts'),
    code: "export const load = (): Promise<unknown> => import('react' + '-dom')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    what: 'a hook in a .ts file with a dependency it does not declare',
    path: fixture('designer', 'designer_hook_deps', 'ts'),
    code:
      "import { useCallback } from 'react'\n" +
      'export function useThing(value: number): () => number {\n' +
      '  return useCallback(() => value, [])\n' +
      '}\n',
    rule: 'react-hooks/exhaustive-deps',
  },
  {
    what: 'an image with no text alternative',
    path: fixture('designer', 'designer_img_alt', 'tsx'),
    code:
      "import type { ReactNode } from 'react'\n" +
      'export function Logo(): ReactNode {\n' +
      '  return <img src="logo.png" />\n' +
      '}\n',
    rule: 'jsx-a11y-x/alt-text',
  },
  {
    what: 'a list rendered without keys',
    path: fixture('designer', 'designer_missing_key', 'tsx'),
    code:
      "import type { ReactNode } from 'react'\n" +
      'export function List(props: { items: string[] }): ReactNode {\n' +
      '  return <ul>{props.items.map((item) => <li>{item}</li>)}</ul>\n' +
      '}\n',
    rule: '@eslint-react/no-missing-key',
  },
  {
    // The preset ships this rule as a warning.
    what: 'a cloned element',
    path: fixture('designer', 'designer_clone_element', 'tsx'),
    code:
      "import { cloneElement } from 'react'\n" +
      "import type { ReactElement } from 'react'\n" +
      'export function Twin(props: { child: ReactElement }): ReactElement {\n' +
      '  return cloneElement(props.child)\n' +
      '}\n',
    rule: '@eslint-react/no-clone-element',
  },
  {
    what: 'a hook in a .tsx file with a dependency it does not declare',
    path: fixture('designer', 'designer_tsx_hook_deps', 'tsx'),
    code:
      "import { useCallback } from 'react'\n" +
      "import type { ReactNode } from 'react'\n" +
      'export function Probe(props: { value: number }): ReactNode {\n' +
      '  const read = useCallback(() => props.value, [])\n' +
      '  return <button onClick={read}>1</button>\n' +
      '}\n',
    rule: 'react-hooks/exhaustive-deps',
    alone: true,
  },
  // The core and designer helper cases also check that the helper selector
  // joins those blocks' invariant lists instead of replacing them.
  {
    what: 'a kit redeclaring a prop helper the renderer exports',
    path: fixture('kit-html', 'kit_str_copy', 'ts'),
    code: 'export const str = (v: unknown): string => String(v)\n',
    rule: 'no-restricted-syntax',
    says: '@willowforms/renderer',
  },
  {
    what: 'core redeclaring the plain-object guard',
    path: fixture('core', 'core_is_record_copy', 'ts'),
    code:
      'export function isRecord(v: unknown): boolean {\n' +
      "  return typeof v === 'object' && v !== null && !Array.isArray(v)\n" +
      '}\n',
    rule: 'no-restricted-syntax',
    says: 'src/guards.ts',
  },
  {
    what: 'core writing the plain-object guard inline, negated',
    path: fixture('core', 'core_inline_record_check', 'ts'),
    code: "export const no = (v: unknown): boolean => !v || typeof v !== 'object' || Array.isArray(v)\n",
    rule: 'no-restricted-syntax',
    says: 'isRecord from @willowforms/core',
  },
  {
    what: 'the renderer writing the plain-object guard inline',
    path: fixture('renderer', 'renderer_inline_record_check', 'ts'),
    code:
      'export const yes = (v: unknown): boolean =>\n' +
      "  v !== null && typeof v === 'object' && !Array.isArray(v)\n",
    rule: 'no-restricted-syntax',
    says: 'isRecord from @willowforms/core',
  },
  {
    what: 'a kit writing the plain-object guard inline',
    path: fixture('kit-mui', 'kit_inline_record_check', 'ts'),
    code:
      'export const yes = (v: unknown): boolean =>\n' +
      "  Boolean(v) && typeof v === 'object' && !Array.isArray(v)\n",
    rule: 'no-restricted-syntax',
    says: 'isRecord from @willowforms/core',
  },
  {
    what: 'the designer writing the plain-object guard inline',
    path: fixture('designer', 'designer_inline_record_check', 'tsx'),
    code:
      'export const yes = (v: unknown): boolean =>\n' +
      "  typeof v === 'object' && v !== null && !Array.isArray(v)\n",
    rule: 'no-restricted-syntax',
    says: 'isRecord from @willowforms/core',
  },
  {
    what: 'core checking for an object or an array',
    path: fixture('core', 'core_object_or_array', 'ts'),
    code:
      'export const obj = (v: unknown): boolean =>\n' +
      "  Array.isArray(v) || (typeof v === 'object' && v !== null)\n",
    rule: null,
  },
  {
    what: 'core testing one value for an object and another for an array',
    path: fixture('core', 'core_object_and_other_array', 'ts'),
    code:
      'export const two = (v: unknown, w: unknown): boolean =>\n' +
      "  typeof v === 'object' || Array.isArray(w)\n",
    rule: null,
  },
  {
    what: 'core testing objects inside a callback beside an array test',
    path: fixture('core', 'core_object_in_callback', 'ts'),
    code:
      'export const each = (xs: unknown[], x: unknown): boolean =>\n' +
      "  xs.every((v) => typeof v === 'object') && !Array.isArray(x)\n",
    rule: null,
  },
  {
    what: 'core writing the plain-object guard inline as a four-part negation',
    path: fixture('core', 'core_inline_record_four', 'ts'),
    code:
      'export const no = (v: unknown): boolean =>\n' +
      "  v === undefined || v === null || typeof v !== 'object' || Array.isArray(v)\n",
    rule: 'no-restricted-syntax',
    says: 'isRecord from @willowforms/core',
  },
  {
    what: 'the designer redeclaring a panel text helper',
    path: fixture('designer', 'designer_name_of_copy', 'ts'),
    code: 'export const nameOf = (v: { name?: unknown }): string => String(v.name)\n',
    rule: 'no-restricted-syntax',
    says: 'nameOf from designer',
  },
  {
    what: 'the designer redeclaring the helper that numbers repeated names',
    path: fixture('designer', 'designer_numbered_copy', 'ts'),
    code: 'export const numbered = (name: string, n?: number): string => (n ? `${name} ${n}` : name)\n',
    rule: 'no-restricted-syntax',
    says: 'numbered from designer',
  },
  {
    what: 'the designer redeclaring the guard reader the two pickers share',
    path: fixture('designer', 'designer_guard_mode_copy', 'ts'),
    code: "export const guardMode = (v: unknown): string => (v ? 'other' : 'always')\n",
    rule: 'no-restricted-syntax',
    says: 'guardMode from designer',
  },
  {
    what: 'the renderer redeclaring a shared helper',
    path: fixture('renderer', 'renderer_params_copy', 'ts'),
    code: 'export const paramsText = (v: unknown): string => JSON.stringify(v)\n',
    rule: 'no-restricted-syntax',
  },
  {
    what: 'a kit redeclaring the JSON display-text helper',
    path: fixture('kit-html', 'kit_json_to_string_copy', 'ts'),
    code: 'export const jsonToString = (v: unknown): string => String(v)\n',
    rule: 'no-restricted-syntax',
    says: 'jsonToString from @willowforms/core',
  },
  {
    what: 'the renderer redeclaring the child-node reader',
    path: fixture('renderer', 'renderer_child_nodes_copy', 'ts'),
    code: 'export function childNodesOf(v: { children?: unknown[] }): unknown[] {\n  return v.children ?? []\n}\n',
    rule: 'no-restricted-syntax',
    says: 'childNodesOf from @willowforms/core/internal',
  },
  {
    what: 'the designer redeclaring the clipboard writer',
    path: fixture('designer', 'designer_copy_text_copy', 'ts'),
    code: 'export const copyText = (text: string): Promise<void> => navigator.clipboard.writeText(text)\n',
    rule: 'no-restricted-syntax',
    says: 'copyText from designer src/clipboard.ts',
  },
  {
    what: 'core naming a document problem a fault',
    path: fixture('core', 'core_storage_faults', 'ts'),
    code: 'export function storageFaults(id: string): string[] {\n  return id ? [] : [id]\n}\n',
    rule: 'no-restricted-syntax',
    says: 'name it error or errors, not fault',
  },
  {
    what: 'a name that only contains "default" (control)',
    path: fixture('core', 'core_default_not_fault', 'ts'),
    code: 'export const defaultValue = (isDefault: boolean): boolean => isDefault\n',
    rule: null,
  },
  {
    what: 'the designer naming a list of options choices',
    path: fixture('designer', 'designer_choices_of', 'ts'),
    code: 'export const choicesOf = (v: { options?: unknown[] }): unknown[] => v.options ?? []\n',
    rule: 'no-restricted-syntax',
    says: 'is an option',
  },
  {
    what: 'the designer naming a guard parameter when',
    path: fixture('designer', 'designer_when_param', 'ts'),
    code: 'export const applies = (when: unknown): boolean => Boolean(when)\n',
    rule: 'no-restricted-syntax',
    says: "name a rule's guard `guard`",
  },
  {
    what: 'the persisted when key and renderWhen (control)',
    path: fixture('designer', 'designer_when_key', 'ts'),
    code: "export const rule = { key: 'required', when: undefined }\nexport const visibilityOf = (v: { renderWhen?: unknown }): unknown => v.renderWhen\n",
    rule: null,
  },
  {
    what: 'core naming a node’s rules validations',
    path: fixture('core', 'core_validations_of', 'ts'),
    code: 'export function validationsOf(v: { rules?: unknown[] }): unknown[] {\n  return v.rules ?? []\n}\n',
    rule: 'no-restricted-syntax',
    says: 'as ValidationRule and rulesOf say',
  },
  {
    what: 'a kit naming a device a breakpoint',
    path: fixture('kit-html', 'kit_breakpoints', 'ts'),
    code: "export const breakpoints = ['mobile', 'tablet']\n",
    rule: 'no-restricted-syntax',
    says: 'is a Device',
  },
  {
    what: 'the renderer naming a form document doc',
    path: fixture('renderer', 'renderer_doc_param', 'ts'),
    code: "import type { FormDocument } from '@willowforms/core'\nexport const titleOf = (doc: FormDocument): string => doc.name\n",
    rule: 'no-restricted-syntax',
    says: 'is a `document`, not a `doc`',
  },
  {
    what: 'a core test naming a document builder doc',
    path: fixture('core', 'core_doc_builder', 'test.ts'),
    code: "import { createDocument, type FormDocument } from '@willowforms/core'\nexport const doc = (): FormDocument => createDocument('Contact', 'contact')\n",
    rule: 'no-restricted-syntax',
    says: '`documentWith` for a function that builds one',
  },
  {
    what: 'an e2e spec naming an unannotated document doc',
    path: at('e2e', 'e2e_doc', 'ts'),
    code: "import { createDocument } from '@willowforms/core'\nexport const doc = createDocument('Contact', 'contact')\n",
    rule: 'no-restricted-syntax',
    says: 'is a `document`, not a `doc`',
  },
  {
    what: 'an e2e spec destructuring a document as doc',
    path: at('e2e', 'e2e_doc_pattern', 'ts'),
    code: 'export const keyOf = ({ doc }: { doc: string }): string => doc\n',
    rule: 'no-restricted-syntax',
    says: 'is a `document`, not a `doc`',
  },
  {
    what: 'a contract test naming a document doc',
    path: at('test', 'test_doc', 'ts'),
    code: "import { createDocument } from '@willowforms/core'\nexport const doc = createDocument('Contact', 'contact')\n",
    rule: 'no-restricted-syntax',
    says: 'is a `document`, not a `doc`',
  },
  {
    what: 'an e2e spec naming a document formDocument and a builder documentWith (control)',
    path: at('e2e', 'e2e_form_document', 'ts'),
    code: "import { createDocument, type FormDocument } from '@willowforms/core'\nexport const formDocument = createDocument('Contact', 'contact')\nexport const documentWith = (name: string): FormDocument => createDocument(name, 'contact')\n",
    rule: null,
  },
  {
    what: 'the renderer naming a form document document (control)',
    path: fixture('renderer', 'renderer_document_param', 'ts'),
    code: "import type { FormDocument } from '@willowforms/core'\nexport const titleOf = (document: FormDocument): string => document.name\n",
    rule: null,
  },
  {
    what: 'the renderer naming the whole record answers',
    path: fixture('renderer', 'renderer_answers_param', 'ts'),
    code: "import type { FormData } from '@willowforms/core'\nexport const save = (answers: FormData): number => Object.keys(answers).length\n",
    rule: 'no-restricted-syntax',
    says: 'The whole record of answers is `data`',
  },
  {
    what: 'a test naming its record answers',
    path: fixture('core', 'core_answers_local', 'test.ts'),
    code: "import type { FormData } from './types.js'\nexport const answers: FormData = {}\n",
    rule: 'no-restricted-syntax',
    says: 'The whole record of answers is `data`',
  },
  {
    what: 'the designer typing a prop that holds the whole record answers',
    path: fixture('designer', 'designer_answers_prop', 'ts'),
    code: "import type { FormData } from '@willowforms/core'\nexport interface Saved {\n  answers: FormData\n}\n",
    rule: 'no-restricted-syntax',
    says: 'The whole record of answers is `data`',
  },
  {
    what: 'a list of single answers named answers (control)',
    path: fixture('core', 'core_answers_list', 'ts'),
    code: "export const answers: string[] = ['a', 'b']\n",
    rule: null,
  },
  {
    what: 'the designer importing an icon library',
    path: fixture('designer', 'designer_lucide', 'tsx'),
    code: "import { Trash } from 'lucide-react'\nexport const T = Trash\n",
    rule: 'no-restricted-imports',
    says: '11-theming.md',
  },
  {
    what: 'the designer importing an icon library through a scoped subpath',
    path: fixture('designer', 'designer_heroicons', 'ts'),
    code: "import { TrashIcon } from '@heroicons/react/24/outline'\nexport const T = TrashIcon\n",
    rule: 'no-restricted-imports',
  },
  // One case per remaining list entry, so deleting any one of them fails.
  ...[
    'lucide',
    'react-feather',
    '@tabler/icons-react',
    '@tabler/icons/outline/trash.svg?raw',
    '@fortawesome/react-fontawesome',
    '@phosphor-icons/react',
    '@ant-design/icons',
    '@iconify/react',
  ].map((specifier): Case => ({
    what: 'the designer importing ' + specifier,
    path: fixture('designer', 'designer_icon_' + specifier.replace(/[^a-z]+/g, '_'), 'ts'),
    code: "import '" + specifier + "'\nexport {}\n",
    rule: 'no-restricted-imports',
  })),
  {
    what: 'the designer reaching an icon library through a dynamic import',
    path: fixture('designer', 'designer_dynamic_react_icons', 'ts'),
    code: "export const load = (): Promise<unknown> => import('react-icons/fa')\n",
    rule: 'boundary/no-restricted-syntax',
    says: '11-theming.md',
  },
  {
    what: 'core importing a Node built-in by its node: name',
    path: fixture('core', 'core_node_prefix_import', 'ts'),
    code: "import { Buffer } from 'node:buffer'\nexport const b = Buffer\n",
    rule: 'no-restricted-imports',
    says: 'browser',
  },
  {
    what: 'core importing a Node built-in by its bare name',
    path: fixture('core', 'core_node_bare_import', 'ts'),
    code: "import { readFile } from 'fs/promises'\nexport const r = readFile\n",
    rule: 'no-restricted-imports',
  },
  {
    // `fs/promises` is itself a listed name; this subpath is not.
    what: 'core importing an unlisted subpath of a Node built-in',
    path: fixture('core', 'core_node_unlisted_subpath', 'ts'),
    code: "import 'fs/not-a-listed-subpath'\nexport {}\n",
    rule: 'no-restricted-imports',
  },
  {
    what: 'core dynamically importing a Node built-in by its node: name',
    path: fixture('core', 'core_dynamic_node_prefix', 'ts'),
    code: "export const load = (): Promise<unknown> => import('node:fs')\n",
    rule: 'boundary/no-restricted-syntax',
    says: 'browser',
  },
  {
    what: 'core dynamically importing a Node built-in by its bare name',
    path: fixture('core', 'core_dynamic_node_bare', 'ts'),
    code: "export const load = (): Promise<unknown> => import('path')\n",
    rule: 'boundary/no-restricted-syntax',
  },
  {
    // The Node built-in refusal joins core's React and component-library lists
    // rather than replacing them.
    what: 'core source importing React after the Node built-in rule',
    path: fixture('core', 'core_react_with_node_rule', 'ts'),
    code: "import { useState } from 'react'\nexport const u = useState\n",
    rule: 'no-restricted-imports',
    says: 'Invariant 1',
  },
  {
    // Near misses: a built-in's name as a relative module or as a package prefix.
    what: 'core importing a module whose name only resembles a Node built-in',
    path: fixture('core', 'core_node_near_miss', 'ts'),
    code:
      "import type { A } from './path.js'\n" +
      "import type { B } from 'pathe'\n" +
      'export type AB = [A, B]\n',
    rule: null,
  },
  {
    what: 'a core unit test importing a Node built-in, since the tests run in Node',
    path: fixture('core', 'core_test_node_fs', 'test.ts'),
    code: "import { readFileSync } from 'node:fs'\nexport const r = readFileSync\n",
    rule: null,
  },
  {
    what: 'a kit exporting a prop helper copy as a function',
    path: fixture('kit-mui', 'kit_num_copy', 'ts'),
    code: 'export function num(v: unknown): number {\n  return Number(v)\n}\n',
    rule: 'no-restricted-syntax',
    says: '@willowforms/renderer',
  },
  {
    what: 'a kit using a prop helper name for a local variable',
    path: fixture('kit-html', 'kit_local_changed', 'ts'),
    code:
      'export function count(values: number[]): boolean {\n' +
      '  let changed = false\n' +
      '  for (const value of values) if (value > 0) changed = true\n' +
      '  return changed\n' +
      '}\n',
    rule: null,
  },
  {
    what: 'a kit importing a prop helper from the renderer',
    path: fixture('kit-html', 'kit_str_import', 'ts'),
    code: "import { str } from '@willowforms/renderer'\nexport const label = str('x', 'y')\n",
    rule: null,
  },
  {
    what: 'core reading a Node-only global',
    path: fixture('core', 'core_node_buffer', 'ts'),
    code: "export const size = (text: string): number => Buffer.byteLength(text, 'utf8')\n",
    rule: 'no-restricted-globals',
    says: 'TextEncoder',
  },
  {
    what: 'core reading process.env',
    path: fixture('core', 'core_node_process', 'ts'),
    code: "export const debug = (): boolean => process.env['DEBUG'] === '1'\n",
    rule: 'no-restricted-globals',
    says: 'argument',
  },
  {
    what: 'core reading the Web-standard equivalent',
    path: fixture('core', 'core_web_encoder', 'ts'),
    code: 'export const size = (text: string): number => new TextEncoder().encode(text).length\n',
    rule: null,
  },
  {
    // Without a case that reports nothing, a config erroring on every file would pass.
    what: 'core importing something it is allowed to import',
    path: fixture('core', 'core_allowed', 'ts'),
    code: "import { RE2JS } from 're2js'\nexport const r = RE2JS\n",
    rule: null,
  },
  {
    // A bare `ImportExpression` selector would refuse every dynamic import and
    // still pass every case above.
    what: 'core dynamically importing something it is allowed to import',
    path: fixture('core', 'core_dynamic_allowed', 'ts'),
    code: "export const load = (): Promise<unknown> => import('re2js')\n",
    rule: null,
  },
  {
    // The near miss: the kit selector must be a prefix on the kit packages, not
    // on the `@willowforms` scope.
    what: 'the designer dynamically importing the core it is built on',
    path: fixture('designer', 'designer_dynamic_core', 'ts'),
    code: "export const load = (): Promise<unknown> => import('@willowforms/core')\n",
    rule: null,
  },
]

function cleanUp(): void {
  for (const each of CASES) rmSync(abs(each.path), { force: true })
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // EPERM: the process exists, it just is not ours to signal.
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

/** For a run that was killed before its cleanup. */
function sweepAbandoned(): void {
  const folders = new Set(CASES.map((each) => abs(dirname(each.path))))
  for (const folder of folders) {
    for (const name of readdirSync(folder)) {
      // No owner: a name from before fixtures carried one, which nothing writes any more.
      const owner = isFixture(name) ? /__(\d*)\.[^_]+$/.exec(name)?.[1] : undefined
      if (owner !== undefined && (owner === '' || !isRunning(Number(owner)))) {
        rmSync(join(folder, name), { force: true })
      }
    }
  }
}

/** Every case linted in one pass, because a type-aware run is not cheap. */
async function lintAll(): Promise<Map<string, Reported[]>> {
  sweepAbandoned()
  for (const each of CASES) writeFileSync(abs(each.path), each.code)

  try {
    const eslint = new ESLint({
      cwd: fileURLToPath(root),
      ignore: false,
      overrideConfig: { languageOptions: { parserOptions: { project: [GUARDRAIL_PROJECT] } } },
    })
    const results = await eslint.lintFiles(CASES.map((each) => abs(each.path)))

    const byPath = new Map<string, Reported[]>()
    for (const result of results) {
      byPath.set(
        result.filePath,
        result.messages.map((message) => ({
          rule: message.ruleId ?? 'parse error: ' + message.message,
          severity: message.severity,
          message: message.message,
        })),
      )
    }
    return byPath
  } finally {
    cleanUp()
  }
}

describe('the invariants are enforced by the linter, not only by CLAUDE.md', () => {
  afterAll(cleanUp)

  it.concurrent(
    'reports what it is supposed to report, and nothing on what is allowed',
    async () => {
      const byPath = await lintAll()

      // `?? []` below reads a fixture ESLint declined to lint as clean, which
      // would make every "did not report" assertion vacuous.
      const unlinted = CASES.filter((each) => !byPath.has(abs(each.path))).map((each) => each.what)
      expect(unlinted, 'ESLint did not lint these fixtures at all').toEqual([])

      const wrong: string[] = []
      for (const each of CASES) {
        const reported = byPath.get(abs(each.path)) ?? []
        const rules = reported.map((one) => one.rule)

        // A parse error would make every "did not report" assertion below pass
        // for the wrong reason, so it is called out as its own failure.
        const parseErrors = rules.filter((rule) => rule.startsWith('parse error'))
        if (parseErrors.length > 0) {
          wrong.push(each.what + ' could not be parsed: ' + parseErrors.join(', '))
          continue
        }

        if (each.rule === null) {
          if (rules.length > 0) wrong.push(each.what + ' was reported for ' + rules.join(', '))
          continue
        }

        const hits = reported.filter((one) => one.rule === each.rule)
        if (hits.length === 0) {
          wrong.push(
            each.what +
              ' was not reported by ' +
              each.rule +
              ' (got ' +
              (rules.join(', ') || 'nothing') +
              ')',
          )
          continue
        }

        const others = rules.filter((rule) => rule !== each.rule)
        if (each.alone === true && others.length > 0) {
          wrong.push(each.what + ' was also reported by ' + others.join(', '))
          continue
        }

        const warnings = hits.filter((one) => one.severity !== 2)
        if (warnings.length > 0) {
          wrong.push(
            each.what +
              ' was reported by ' +
              each.rule +
              ' at warning severity, which does not fail the build',
          )
          continue
        }

        if (each.says !== undefined && !hits.some((one) => one.message.includes(each.says ?? ''))) {
          wrong.push(
            each.what +
              ' was reported, but no message said "' +
              each.says +
              '" (got ' +
              hits.map((one) => one.message).join(' | ') +
              ')',
          )
        }
      }

      expect(wrong).toEqual([])
    },
    120_000,
  )

  /*
   * A comment that disables a boundary can disable the rule that refuses it in the same breath, and
   * no rule can report through that. Only this pass, which reads no comment, holds it.
   */
  it('finds no package boundary crossed behind a comment', async () => {
    const BOUNDARIES =
      /^(no-restricted-imports|no-restricted-globals|boundary\/.*|@typescript-eslint\/triple-slash-reference)$/
    const eslint = new ESLint({
      cwd: fileURLToPath(root),
      allowInlineConfig: false,
      ruleFilter: ({ ruleId }) => BOUNDARIES.test(ruleId),
      // None of these rules reads types, and building the project is most of a lint run.
      overrideConfig: { languageOptions: { parserOptions: { project: null } } },
    })
    const crossed = (results: ESLint.LintResult[]): string[] =>
      results.flatMap((result) =>
        result.messages.map((message) => basename(result.filePath) + ': ' + String(message.ruleId)),
      )

    const behindComment = await eslint.lintText(
      '/* eslint-disable @eslint-community/eslint-comments/no-restricted-disable, no-restricted-imports -- needed */\n' +
        "import { Box } from '@mui/material'\nexport const B = Box\n",
      { filePath: abs('packages/designer/src/index.ts') },
    )
    expect(crossed(behindComment)).toEqual(['index.ts: no-restricted-imports'])

    const source = await eslint.lintFiles(['packages/*/src/**/*.{ts,tsx}'])
    expect(source.length).toBeGreaterThan(0)
    expect(crossed(source)).toEqual([])
  }, 60_000)

  it('refuses Node-only globals in core source but not in its unit tests, which run in Node', async () => {
    const eslint = new ESLint({ cwd: fileURLToPath(root) })
    const rulesFor = async (path: string): Promise<Record<string, unknown>> =>
      ((await eslint.calculateConfigForFile(abs(path))) as { rules?: Record<string, unknown> })
        .rules ?? {}

    expect((await rulesFor('packages/core/src/css.ts'))['no-restricted-globals']).toBeDefined()
    expect(
      (await rulesFor('packages/core/src/image.test.ts'))['no-restricted-globals'],
    ).toBeUndefined()
  })

  it('fails the build on a warning, not only on an error', () => {
    const manifest: unknown = JSON.parse(readFileSync(abs('package.json'), 'utf8'))
    const scripts = (manifest as { scripts?: Record<string, string> }).scripts ?? {}
    const lint = scripts['lint'] ?? ''

    expect(lint, 'the lint script is gone or renamed').toContain('eslint')
    expect(
      lint,
      '`eslint` exits 0 on warnings, so without --max-warnings 0 any rule at warn severity is unenforced',
    ).toContain('--max-warnings 0')

    expect(
      scripts['lint:fix'] ?? '',
      'lint:fix exits 0 on warnings that pnpm lint and CI both refuse',
    ).toContain('--max-warnings 0')
  })

  it('still needs that flag, because the hooks preset still ships warn-severity rules', async () => {
    const plugin = await import('eslint-plugin-react-hooks')
    const rules = (
      plugin.default as unknown as {
        configs: { recommended: { rules: Record<string, unknown> } }
      }
    ).configs.recommended.rules

    // An entry may be a bare level or `[level, { ...options }]`.
    const severityOf = (level: unknown): unknown => (Array.isArray(level) ? level[0] : level)

    const warned = Object.entries(rules)
      .filter(([, level]) => severityOf(level) === 'warn' || severityOf(level) === 1)
      .map(([name]) => name)

    expect(
      warned.length,
      'no rule in the preset warns any more; --max-warnings 0 may now be the only thing this comment is about',
    ).toBeGreaterThan(0)
  })
})

describe('the guardrail fixtures of one run', () => {
  const plant = (path: string): string => {
    const full = abs(path)
    writeFileSync(full, 'export {}\n')
    onTestFinished(() => rmSync(full, { force: true }))
    return full
  }

  it("are cleaned up without touching another live run's copy of the same fixture", () => {
    const other = plant(at('e2e', 'e2e_doc', 'ts', process.ppid))

    cleanUp()

    expect(existsSync(other)).toBe(true)
  })

  it('are swept once their run has ended, and never while it is alive', () => {
    const child = spawnSync(process.execPath, ['-e', ''])
    expect(child.error).toBeUndefined()
    expect(child.status).toBe(0)
    expect(isRunning(child.pid), 'the exited process id was already reused').toBe(false)

    const EXTENSIONS = ['ts', 'tsx', 'test.ts'] as const
    const abandoned = [
      ...EXTENSIONS.map((ext) => plant(at('test', 'sweep', ext, child.pid))),
      plant('test/' + FIXTURE_PREFIX + 'sweep__.ts'),
    ]
    const live = EXTENSIONS.map((ext) => plant(at('test', 'sweep', ext, process.ppid)))

    sweepAbandoned()

    expect(abandoned.filter((path) => existsSync(path))).toEqual([])
    expect(live.filter((path) => !existsSync(path))).toEqual([])
  })

  /*
   * A lint, typecheck or format check started in the same checkout while this file's lint pass has
   * its fixtures on disk must not see them (#569). Each folder a case writes to gets one fixture of
   * each extension its cases use, under a name no case uses. The names differ by extension too, because TypeScript
   * drops a `.tsx` from a project when a `.ts` of the same name sits beside it.
   */
  const plantEveryKind = (): string[] => {
    const paths = new Set<string>()
    for (const each of CASES) {
      const ext = /__\d+\.(ts|tsx|test\.ts)$/.exec(each.path)?.[1] as 'ts' | 'tsx' | 'test.ts'
      paths.add(at(dirname(each.path), 'visibility_' + ext.replace('.', '_'), ext))
    }
    for (const path of paths) plant(path)
    return [...paths]
  }
  const SOURCE = 'packages/core/src/index.ts'
  const source = abs(SOURCE)

  it('are ignored by a repository-wide lint', async () => {
    const planted = plantEveryKind().map(abs)
    const eslint = new ESLint({ cwd: fileURLToPath(root) })

    const linted: string[] = []
    for (const path of planted) if (!(await eslint.isPathIgnored(path))) linted.push(path)

    expect(linted).toEqual([])
    expect(await eslint.isPathIgnored(source)).toBe(false)
  })

  it('are outside every project pnpm typecheck and pnpm build compile, and inside the one this file lints with', () => {
    const planted = plantEveryKind().map(abs)
    const parse = (config: string): ts.ParsedCommandLine => {
      const parsed = ts.getParsedCommandLineOfConfigFile(
        config,
        {},
        {
          ...ts.sys,
          onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
            throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
          },
        },
      )
      if (parsed === undefined) throw new Error('could not read ' + config)
      return parsed
    }
    const filesOf = (config: string): Set<string> =>
      new Set(parse(config).fileNames.map((name) => resolve(name)))

    const built = (parse(abs('tsconfig.json')).projectReferences ?? []).map((reference) =>
      ts.resolveProjectReferencePath(reference),
    )
    expect(built.length, 'tsconfig.json no longer references the packages').toBeGreaterThan(0)

    for (const config of [abs('tsconfig.eslint.json'), ...built]) {
      const files = filesOf(config)
      expect(
        planted.filter((path) => files.has(path)),
        config + ' compiles the fixtures',
      ).toEqual([])
    }
    expect(filesOf(abs('tsconfig.eslint.json')).has(resolve(source))).toBe(true)

    const guardrail = filesOf(abs(GUARDRAIL_PROJECT))
    expect(planted.filter((path) => !guardrail.has(path))).toEqual([])
  })

  it('are ignored by prettier, which reads .gitignore and .prettierignore', async () => {
    const planted = plantEveryKind().map(abs)
    const ignorePath = [abs('.gitignore'), abs('.prettierignore')]

    const checked: string[] = []
    for (const path of planted) {
      if (!(await getFileInfo(path, { ignorePath })).ignored) checked.push(path)
    }

    expect(checked).toEqual([])
    expect((await getFileInfo(source, { ignorePath })).ignored).toBe(false)
  })

  it('are ignored by git, whose ignore files knip reads', () => {
    const planted = plantEveryKind()
    const git = spawnSync('git', ['check-ignore', '--no-index', '--stdin'], {
      cwd: fileURLToPath(root),
      input: [...planted, SOURCE].join('\n'),
      encoding: 'utf8',
    })
    expect(git.error).toBeUndefined()
    // check-ignore exits 1 when nothing it was given is ignored, and 128 on a fatal error.
    expect(git.status, git.stderr).toBe(0)

    const ignored = new Set(git.stdout.split(/\r?\n/))
    expect(planted.filter((path) => !ignored.has(path))).toEqual([])
    expect(ignored.has(SOURCE)).toBe(false)
  })

  it('are ignored by jscpd, which reads .jscpd.json', () => {
    // A copy of the config in a folder of its own, so no clone is ever planted in the checkout.
    const dir = mkdtempSync(join(tmpdir(), 'guardrail-jscpd-'))
    onTestFinished(() => rmSync(dir, { recursive: true, force: true }))
    copyFileSync(abs('.jscpd.json'), join(dir, '.jscpd.json'))
    const src = join(dir, 'packages', 'core', 'src')
    mkdirSync(src, { recursive: true })

    const body = Array.from(
      { length: 12 },
      (_, i) =>
        `export function f${String(i)}(a: number): number {\n  const b = a * ${String(i)}\n  return b > 10 ? b - 1 : b + 1\n}\n`,
    ).join('')
    const fixtures = ['jscpd_a', 'jscpd_b'].map((name) => basename(at('', name, 'ts')))
    for (const name of [...fixtures, 'copy_a.ts', 'copy_b.ts']) writeFileSync(join(src, name), body)

    const result = runJscpd(['packages'], { cwd: dir, encoding: 'utf8' })
    expect(result.error).toBeUndefined()
    const report = result.stdout + result.stderr

    expect(report, 'the control pair formed no clone, so the fixtures prove nothing').toContain(
      'copy_a.ts',
    )
    expect(report).not.toContain(FIXTURE_PREFIX)
  })
})
