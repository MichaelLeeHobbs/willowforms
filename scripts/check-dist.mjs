/*
 * Checks what every package ships, on the tarballs `pnpm publish` would upload. Nothing is
 * hand-listed: packages come from the directory and stylesheets from `copy-assets.mjs`, so the copy
 * and the check cannot name different files.
 *
 *   node scripts/check-dist.mjs [--out <folder>]
 *
 * `--out` keeps the checked tarballs in an empty or new folder, for `publish.yml` to publish. Their
 * names sort dependencies first, so a publish that stops midway leaves nothing uninstallable.
 */

import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, posix, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs, promisify } from 'node:util'

import { ASSETS } from './copy-assets.mjs'

/**
 * @typedef {object} Manifest
 * @property {string} name
 * @property {string} [main]
 * @property {string} [types]
 * @property {unknown} [exports]
 * @property {Record<string, string>} [dependencies]
 * @property {Record<string, string>} [peerDependencies]
 * @property {Record<string, string>} [optionalDependencies]
 */

const root = new URL('../', import.meta.url)
const run = promisify(execFile)
/** @param {string} path */
const at = (path) => fileURLToPath(new URL(path, root))
/** @param {string} path */
const slashes = (path) => path.split(sep).join('/')

/**
 * Every file an `exports` value names, through its conditions and fallback arrays.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
const targetsOf = (value) => {
  if (typeof value === 'string') return [value]
  if (typeof value !== 'object' || value === null) return []
  return Object.values(value).flatMap(targetsOf)
}

const NOT_FOR_PUBLISHING =
  /\.(test|spec)\.[^/]+$|(^|\/)(__snapshots__|__tests__|fixtures)\/|(^|\/)__guardrail_fixture_/

/**
 * What is wrong with one packed package.
 *
 * @param {Manifest} manifest The one in the tarball: pnpm rewrites `workspace:` ranges as it packs.
 * @param {string[]} files Every path in the tarball, from the package's folder.
 * @param {string[]} stylesheets The paths `copy-assets.mjs` writes, from the package's folder.
 */
export function packedProblems(manifest, files, stylesheets) {
  const packed = new Set(files)
  const problems = []

  const entries = targetsOf([manifest.exports, manifest.main, manifest.types])
  if (entries.length === 0) problems.push('names no entry point')
  for (const target of new Set([...entries.map((path) => posix.normalize(path)), ...stylesheets])) {
    if (!packed.has(target)) problems.push('does not pack ' + target)
  }

  for (const path of files) {
    if (NOT_FOR_PUBLISHING.test(path)) problems.push('packs a test file, ' + path)
  }

  for (const [name, range] of Object.entries({
    ...manifest.dependencies,
    ...manifest.peerDependencies,
    ...manifest.optionalDependencies,
  })) {
    if (range.startsWith('workspace:')) problems.push('packs ' + name + ' as ' + range)
  }
  return problems
}

/**
 * @param {string} heading
 * @param {string[]} lines
 */
function stopOn(heading, lines) {
  if (lines.length === 0) return
  console.error(heading)
  for (const line of new Set(lines)) console.error('  ' + line)
  process.exit(1)
}

/**
 * Dependencies before the packages that need them.
 *
 * @param {Map<string, Manifest>} manifests By folder.
 */
function dependenciesFirst(manifests) {
  /** @type {string[]} */
  const ordered = []
  const waiting = new Map(manifests)
  while (waiting.size > 0) {
    const names = new Set([...waiting.values()].map((manifest) => manifest.name))
    const ready = [...waiting].filter(
      ([, manifest]) => !Object.keys(manifest.dependencies ?? {}).some((name) => names.has(name)),
    )
    if (ready.length === 0)
      throw new Error('these packages depend on each other: ' + [...names].join(', '))
    for (const [folder] of ready) {
      ordered.push(folder)
      waiting.delete(folder)
    }
  }
  return ordered
}

/**
 * @param {string} folder
 * @param {string} tarball
 * @returns {Promise<{ manifest: Manifest; files: string[] }>}
 */
async function pack(folder, tarball) {
  const args = ['pack', '--json', '--out', tarball]
  const [command, prefix] =
    process.platform === 'win32'
      ? [process.env['ComSpec'] ?? 'cmd.exe', ['/d', '/s', '/c', 'pnpm']]
      : ['pnpm', []]
  const { stdout } = await run(command, [...prefix, ...args], { cwd: at('packages/' + folder) })
  /** @type {{ files: { path: string }[] }} */
  const report = JSON.parse(stdout.slice(stdout.indexOf('{')))
  // A bare file name, because GNU tar reads `C:/x.tgz` as a file on the host `C`.
  const packed = await run('tar', ['-xOzf', basename(tarball), 'package/package.json'], {
    cwd: dirname(tarball),
  })
  return {
    manifest: JSON.parse(packed.stdout),
    files: report.files.map((file) => slashes(file.path)),
  }
}

/**
 * Every source a published map names must itself be published.
 *
 * @param {string} folder
 * @param {string[]} files
 */
function unpublishedSources(folder, files) {
  const packed = new Set(files)
  const dir = at('packages/' + folder)
  return files
    .filter((path) => path.endsWith('.map'))
    .flatMap((map) => {
      /** @type {{ sources: string[] }} */
      const { sources } = JSON.parse(readFileSync(resolve(dir, map), 'utf8'))
      return sources
        .map((source) => slashes(relative(dir, resolve(dir, dirname(map), source))))
        .filter((source) => !packed.has(source))
        .map((source) => folder + ': ' + map + ' points at unpublished ' + source)
    })
}

async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string' } } })
  const folders = readdirSync(at('packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)

  if (folders.length === 0) stopOn('nothing was checked:', ['no packages found under packages/'])
  if (ASSETS.length === 0) {
    stopOn('no stylesheet was checked:', ['none found under packages/*/src'])
  }

  stopOn(
    'the build did not produce:',
    [
      ...folders.flatMap((folder) =>
        ['dist/index.js', 'dist/index.d.ts'].map((file) => 'packages/' + folder + '/' + file),
      ),
      ...ASSETS.map(([, to]) => to),
    ].filter((path) => !existsSync(at(path))),
  )

  /** @type {Map<string, Manifest>} */
  const manifests = new Map(
    folders.map((folder) => [
      folder,
      JSON.parse(readFileSync(at('packages/' + folder + '/package.json'), 'utf8')),
    ]),
  )

  // Resolve package names through their public export maps, as a consumer does.
  const broken = []
  const consumerRequire = createRequire(new URL('../apps/playground/package.json', import.meta.url))
  for (const { name, exports } of manifests.values()) {
    try {
      await import(pathToFileURL(consumerRequire.resolve(name)).href)
      for (const subpath of Object.keys(exports ?? {})) {
        if (subpath !== '.') consumerRequire.resolve(name + subpath.slice(1))
      }
    } catch (error) {
      broken.push(name + ': ' + (error instanceof Error ? error.message : String(error)))
    }
  }
  stopOn('a built package does not load:', broken)

  const out =
    values.out === undefined ? mkdtempSync(join(tmpdir(), 'check-dist-')) : resolve(values.out)
  mkdirSync(out, { recursive: true })
  if (readdirSync(out).length > 0) stopOn('--out must be empty:', [out])

  const unpublishable = []
  const unreachable = []
  try {
    const packing = dependenciesFirst(manifests).map(async (folder, index) => ({
      folder,
      ...(await pack(folder, join(out, String(index) + '-' + folder + '.tgz'))),
    }))
    for (const { folder, manifest, files } of await Promise.all(packing)) {
      const prefix = 'packages/' + folder + '/'
      const stylesheets = ASSETS.map(([, to]) => to)
        .filter((path) => path.startsWith(prefix))
        .map((path) => path.slice(prefix.length))
      unpublishable.push(
        ...packedProblems(manifest, files, stylesheets).map((problem) => folder + ' ' + problem),
      )
      unreachable.push(...unpublishedSources(folder, files))
    }
  } finally {
    if (values.out === undefined) rmSync(out, { recursive: true, force: true })
  }
  stopOn('a tarball is not fit to publish:', unpublishable)
  stopOn('a published source map points outside the package:', unreachable)

  console.log(
    'all ' +
      String(folders.length) +
      ' packages built with types, loaded, and packed with every entry point, stylesheet and mapped source',
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
