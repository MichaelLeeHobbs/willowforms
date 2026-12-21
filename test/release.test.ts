import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { dependenciesFirst, packedProblems } from '../scripts/check-dist.mjs'
import { distTagOf, npmCanUseOidc, releaseProblems } from '../scripts/check-release.mjs'

const root = new URL('../', import.meta.url)

const CHANGELOG = '# Changelog\n\n## [1.2.0-beta.1] - 2026-12-07\n\n- Something.\n'
const at = (version: string): { name: string; version: string }[] => [
  { name: '@willowforms/core', version },
  { name: '@willowforms/renderer', version },
]

describe('distTagOf', () => {
  it.each([
    ['0.1.0-beta.0', 'beta'],
    ['1.0.0-rc.2', 'rc'],
    ['0.1.0-0', 'next'],
    ['1.0.0', 'latest'],
    ['1.0.0-x.1', 'next'],
    ['1.0.0-v2.0', 'next'],
  ])('publishes %s under %s', (version, tag) => {
    expect(distTagOf(version)).toBe(tag)
  })
})

describe('npmCanUseOidc', () => {
  it.each([
    ['11.5.1', true],
    ['11.20.0', true],
    ['12.0.0', true],
    ['11.5.0', false],
    ['11.4.9', false],
    ['10.9.2', false],
  ])('npm %s: %s', (version, expected) => {
    expect(npmCanUseOidc(version)).toBe(expected)
  })
})

describe('releaseProblems', () => {
  it('accepts a tag, versions and changelog that agree', () => {
    expect(releaseProblems('v1.2.0-beta.1', at('1.2.0-beta.1'), CHANGELOG)).toEqual([])
  })

  it('refuses a tag that names another version', () => {
    expect(releaseProblems('v1.2.0-beta.2', at('1.2.0-beta.1'), CHANGELOG)).toHaveLength(2)
  })

  it('refuses a tag without the v prefix', () => {
    expect(releaseProblems('1.2.0-beta.1', at('1.2.0-beta.1'), CHANGELOG)).not.toEqual([])
  })

  it('refuses packages at different versions', () => {
    const packages = [
      { name: '@willowforms/core', version: '1.2.0-beta.1' },
      { name: '@willowforms/renderer', version: '1.2.0-beta.0' },
    ]
    expect(releaseProblems('v1.2.0-beta.1', packages, CHANGELOG).join('\n')).toContain('disagree')
  })

  it('refuses a release the changelog has no section for', () => {
    const problems = releaseProblems('v1.2.0', at('1.2.0'), CHANGELOG)
    expect(problems).toEqual(['CHANGELOG.md has no "## [1.2.0]" section'])
  })

  it('does not take a longer version in the changelog for this one', () => {
    const problems = releaseProblems('v1.2.0', at('1.2.0'), '## [1.2.0x]\n')
    expect(problems).toEqual(['CHANGELOG.md has no "## [1.2.0]" section'])
  })

  it('refuses when there are no packages', () => {
    expect(releaseProblems('v1.0.0', [], CHANGELOG)).not.toEqual([])
  })
})

describe('packedProblems', () => {
  const manifest = {
    name: '@willowforms/designer',
    main: './dist/index.js',
    types: './dist/index.d.ts',
    exports: {
      '.': { types: './dist/index.d.ts', default: './dist/index.js' },
      './package.json': './package.json',
      './styles.css': './dist/designer.css',
    },
    dependencies: { '@willowforms/core': '1.2.0' },
  }
  const FILES = [
    'package.json',
    'dist/index.js',
    'dist/index.d.ts',
    'dist/designer.css',
    'src/index.ts',
  ]
  const without = (path: string): string[] => FILES.filter((file) => file !== path)

  it('accepts a tarball that holds everything its manifest names', () => {
    expect(packedProblems(manifest, FILES, ['dist/designer.css'])).toEqual([])
  })

  it.each(['dist/index.js', 'dist/index.d.ts', 'dist/designer.css'])(
    'refuses a tarball without the export target %s',
    (path) => {
      expect(packedProblems(manifest, without(path), [])).toEqual(['does not pack ' + path])
    },
  )

  it.each(['main', 'types'])('reads %s beside exports', (field) => {
    expect(packedProblems({ name: 'x', [field]: './lib/x' }, FILES, [])).toEqual([
      'does not pack lib/x',
    ])
  })

  it('refuses a tarball without a stylesheet no export names', () => {
    expect(packedProblems(manifest, FILES, ['dist/extra.css'])).toEqual([
      'does not pack dist/extra.css',
    ])
  })

  it('refuses a manifest that names no entry point', () => {
    expect(packedProblems({ name: 'x' }, FILES, [])).toEqual(['names no entry point'])
  })

  it.each([
    'src/tree.test.ts',
    'src/Tree.spec.tsx',
    'src/__snapshots__/tree.snap',
    'src/fixtures/form.json',
    'src/__guardrail_fixture_core__1.ts',
  ])('refuses the test file %s', (path) => {
    expect(packedProblems(manifest, [...FILES, path], [])).toEqual(['packs a test file, ' + path])
  })

  it('refuses a workspace range, which npm cannot install', () => {
    const unresolved = { ...manifest, dependencies: { '@willowforms/core': 'workspace:*' } }
    expect(packedProblems(unresolved, FILES, [])).toEqual([
      'packs @willowforms/core as workspace:*',
    ])
  })
})

describe('dependenciesFirst', () => {
  it('puts a package after everything it depends on', () => {
    const manifests = new Map([
      ['app', { name: 'app', dependencies: { middle: '1.0.0', outside: '1.0.0' } }],
      ['middle', { name: 'middle', dependencies: { base: '1.0.0' } }],
      ['base', { name: 'base' }],
    ])
    expect(dependenciesFirst(manifests)).toEqual(['base', 'middle', 'app'])
  })

  it('refuses packages that depend on each other', () => {
    const manifests = new Map([
      ['a', { name: 'a', dependencies: { b: '1.0.0' } }],
      ['b', { name: 'b', dependencies: { a: '1.0.0' } }],
    ])
    expect(() => dependenciesFirst(manifests)).toThrow('depend on each other: a, b')
  })
})

describe('the publish workflow', () => {
  const workflow = readFileSync(
    fileURLToPath(new URL('.github/workflows/publish.yml', root)),
    'utf8',
  )
  const jobs = new Map(
    workflow
      .slice(workflow.indexOf('\njobs:'))
      .split(/^ {2}(?=[\w-]+:$)/m)
      .slice(1)
      .map((job) => [job.slice(0, job.indexOf(':')), job]),
  )

  it('mints a publish token only in a job that runs no repository code', () => {
    const minting = [...jobs].filter(([, job]) => job.includes('id-token: write'))
    expect(minting.map(([name]) => name)).toEqual(['publish'])
    expect(workflow.split('id-token: write')).toHaveLength(2)

    const publish = minting[0]?.[1] ?? ''
    expect(publish).toContain('npm publish')
    expect(publish).not.toMatch(/actions\/checkout|pnpm|npm (ci|install)|node scripts|cache:/)
  })
})

describe('this repository', () => {
  it('is releasable at the version its packages declare', () => {
    const packages = readdirSync(fileURLToPath(new URL('packages/', root)), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map(
        (entry) =>
          JSON.parse(
            readFileSync(
              fileURLToPath(new URL(`packages/${entry.name}/package.json`, root)),
              'utf8',
            ),
          ) as { name: string; version: string },
      )
    const version = packages[0]?.version ?? ''
    const changelog = readFileSync(fileURLToPath(new URL('CHANGELOG.md', root)), 'utf8')

    expect(packages.length).toBeGreaterThan(1)
    expect(releaseProblems('v' + version, packages, changelog)).toEqual([])
  })
})
