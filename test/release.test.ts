import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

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
