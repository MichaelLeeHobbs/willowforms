/** What each package exports, against docs/spec/12-api.md and the promises the types make. */

import { readFileSync } from 'node:fs'
import type { ReactElement } from 'react'
import ts from 'typescript'
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { EvalOptions, PrepareOptions } from '@willowforms/core'
import type {
  Designer,
  DesignerProps,
  DesignerWording,
  Icon,
  IconProps,
} from '@willowforms/designer'
import type {
  FormNavigation,
  FormRenderer,
  FormRendererProps,
  NodeRendererProps,
  RendererKit,
} from '@willowforms/renderer'

const read = (path: string): string =>
  readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')

/** Every name an entry file exports, types included. */
function exportsOf(path: string): string[] {
  const source = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true)
  return source.statements.flatMap((statement) => {
    if (ts.isExportDeclaration(statement)) {
      const { exportClause } = statement
      if (!exportClause || !ts.isNamedExports(exportClause)) {
        throw new Error(path + ' exports with a star, which this test cannot list')
      }
      return exportClause.elements.map((element) => element.name.text)
    }
    if (!ts.canHaveModifiers(statement)) return []
    const exported = ts
      .getModifiers(statement)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
    if (!exported) return []
    if (ts.isVariableStatement(statement)) {
      return statement.declarationList.declarations.map((declared) => declared.name.getText(source))
    }
    const { name } = statement as ts.DeclarationStatement
    return name ? [name.getText(source)] : []
  })
}

const publicSection = ((): string => {
  const spec = read('docs/spec/12-api.md')
  const from = spec.indexOf('\n## What is public\n')
  return spec.slice(from, spec.indexOf('\n## ', from + 1))
})()

/** The names in the last column of each table row under a heading. */
function documentedUnder(heading: string): string[] {
  const from = publicSection.indexOf('\n### ' + heading + '\n')
  if (from === -1) return []
  const next = publicSection.indexOf('\n### ', from + 1)
  return publicSection
    .slice(from, next === -1 ? undefined : next)
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .flatMap((line) => [...(line.split('|').at(-2) ?? '').matchAll(/`(\w+)`/g)])
    .map((match) => match[1] ?? '')
}

describe('docs/spec/12-api.md "What is public"', () => {
  it.each([
    ['`@willowforms/core`', ['packages/core/src/index.ts']],
    ['`@willowforms/renderer`', ['packages/renderer/src/index.tsx']],
    ['`@willowforms/designer`', ['packages/designer/src/index.ts']],
    ['The kits', ['packages/kit-mui/src/index.ts', 'packages/kit-html/src/index.ts']],
  ])('HOST-PKG-13: lists exactly what %s exports', (heading, entries) => {
    expect(documentedUnder(heading).sort()).toEqual(entries.flatMap(exportsOf).sort())
  })

  it('lists nothing that only `@willowforms/core/internal` exports', () => {
    const internal = exportsOf('packages/core/src/internal.ts')
    expect(internal).toContain('readPath')

    const documented = new Set(documentedUnder('`@willowforms/core`'))
    expect(internal.filter((name) => documented.has(name))).toEqual([])
  })
})

/** The optional properties of `T` that refuse an explicit `undefined`. `pnpm typecheck` runs these. */
type RefusesUndefined<T> = {
  [K in keyof T]-?: Record<never, never> extends Pick<T, K>
    ? Record<K, undefined> extends Pick<T, K>
      ? never
      : K
    : never
}[keyof T]

describe('the types a host writes', () => {
  it('HOST-PKG-14: take undefined for every optional property', () => {
    expectTypeOf<
      RefusesUndefined<{ a?: string; b?: string | undefined; c: string }>
    >().toEqualTypeOf<'a'>()

    expectTypeOf<RefusesUndefined<FormRendererProps>>().toBeNever()
    expectTypeOf<RefusesUndefined<DesignerProps>>().toBeNever()
    expectTypeOf<RefusesUndefined<DesignerWording>>().toBeNever()
    expectTypeOf<RefusesUndefined<DesignerWording['words']>>().toBeNever()
    expectTypeOf<RefusesUndefined<IconProps>>().toBeNever()
    expectTypeOf<RefusesUndefined<RendererKit>>().toBeNever()
    expectTypeOf<RefusesUndefined<FormNavigation>>().toBeNever()
    expectTypeOf<RefusesUndefined<NodeRendererProps>>().toBeNever()
    expectTypeOf<RefusesUndefined<EvalOptions>>().toBeNever()
    expectTypeOf<RefusesUndefined<PrepareOptions>>().toBeNever()
  })

  // TypeScript before 5.1, and @types/react before 18.2.8, refuse a component returning ReactNode.
  it('are components every supported TypeScript takes in JSX', () => {
    expectTypeOf<ReturnType<typeof FormRenderer>>().toExtend<ReactElement | null>()
    expectTypeOf<ReturnType<typeof Designer>>().toExtend<ReactElement | null>()
    expectTypeOf<ReturnType<typeof Icon>>().toExtend<ReactElement | null>()
  })
})
