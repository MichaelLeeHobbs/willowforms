/*
 * Run by `.github/workflows/publish.yml` before it publishes: the pushed tag, every package
 * version and the changelog must name the same release. Prints the npm dist-tag to publish under.
 *
 *   node scripts/check-release.mjs v0.1.0-beta.0 [npm version]
 */

import { appendFileSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * `beta` for `0.1.0-beta.0`, `next` for `0.1.0-0`, `latest` for `1.0.0`. npm refuses a dist-tag
 * that is also a semver range, such as `x` or `v1`, so such a label falls back to `next`.
 *
 * @param {string} version
 */
export function distTagOf(version) {
  const prerelease = /^\d+\.\d+\.\d+-([0-9A-Za-z.-]+)$/.exec(version)?.[1]
  if (prerelease === undefined) return 'latest'
  const label = prerelease.split('.')[0] ?? ''
  return /^[A-Za-z][0-9A-Za-z-]*$/.test(label) && !/^(?:[xX]|[vV]\d.*)$/.test(label)
    ? label
    : 'next'
}

/**
 * npm exchanges a GitHub OIDC token for publish rights from 11.5.1.
 *
 * @param {string} version
 */
export function npmCanUseOidc(version) {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map((part) => parseInt(part, 10))
  if (major !== 11) return major > 11
  return minor > 5 || (minor === 5 && patch >= 1)
}

/**
 * @param {string} tag
 * @param {{ name: string; version: string }[]} packages
 * @param {string} changelog
 */
export function releaseProblems(tag, packages, changelog) {
  const problems = []
  if (packages.length === 0) return ['no packages found under packages/']

  const versions = new Set(packages.map((entry) => entry.version))
  if (versions.size > 1) {
    problems.push(
      'the packages disagree on their version: ' +
        packages.map((entry) => entry.name + '@' + entry.version).join(', '),
    )
  }

  for (const entry of packages) {
    if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(entry.version)) {
      problems.push(entry.name + ' has version ' + entry.version + ', which is not x.y.z[-pre]')
    }
    if (tag !== 'v' + entry.version) {
      problems.push('tag ' + tag + ' does not name ' + entry.name + '@' + entry.version)
    }
  }

  const version = packages[0]?.version ?? ''
  const heading = new RegExp(
    '^## \\[' + version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\]',
    'm',
  )
  if (!heading.test(changelog)) {
    problems.push('CHANGELOG.md has no "## [' + version + ']" section')
  }

  return problems
}

function main() {
  const root = new URL('../', import.meta.url)
  const tag = process.argv[2] ?? process.env['GITHUB_REF_NAME'] ?? ''

  const packages = readdirSync(new URL('packages/', root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      /** @type {{ name: string; version: string; private?: boolean }} */
      const manifest = JSON.parse(
        readFileSync(new URL(`packages/${entry.name}/package.json`, root), 'utf8'),
      )
      return manifest
    })
    .filter((manifest) => manifest.private !== true)

  const problems = releaseProblems(
    tag,
    packages,
    readFileSync(new URL('CHANGELOG.md', root), 'utf8'),
  )
  const npmVersion = process.argv[3]
  if (npmVersion !== undefined && !npmCanUseOidc(npmVersion)) {
    problems.push('npm ' + npmVersion + ' cannot publish through OIDC; 11.5.1 or later is needed')
  }
  if (problems.length > 0) {
    console.error('not releasable:')
    for (const problem of problems) console.error('  ' + problem)
    process.exit(1)
  }

  const distTag = distTagOf(packages[0]?.version ?? '')
  const output = process.env['GITHUB_OUTPUT']
  if (output) appendFileSync(output, 'dist-tag=' + distTag + '\n')
  console.log(
    String(packages.length) +
      ' packages at ' +
      tag.slice(1) +
      ', publishing under dist-tag ' +
      distTag,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
