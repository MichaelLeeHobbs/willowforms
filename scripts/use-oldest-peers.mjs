/**
 * Reinstalls the workspace on the oldest release of each peer range, for the CI job that checks them.
 * The lockfile holds the newest.
 * It edits `pnpm-workspace.yaml` and the lockfile. To go back, restore both and reinstall.
 */

import { execSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

/** @type {Record<string, string>} */
const overrides = {
  react: '18.0.0',
  'react-dom': '18.0.0',
  // Not peers. Below 18.2.8 a component that returns `ReactNode` is not a JSX element (#700).
  '@types/react': '18.2.8',
  '@types/react-dom': '18.3.7',
  '@mui/material': '7.0.0',
  '@emotion/react': '11.5.0',
  // The oldest that Material UI 7 loads in Node as an ES module (#658).
  '@emotion/styled': '11.11.0',
}

/**
 * @typedef {object} Manifest
 * @property {Record<string, string>} [dependencies]
 * @property {Record<string, string>} [devDependencies]
 * @property {Record<string, string>} [peerDependencies]
 */

const root = new URL('../', import.meta.url)
const workspace = new URL('pnpm-workspace.yaml', root)
const settings = readFileSync(workspace, 'utf8')
if (/^overrides:/m.test(settings)) {
  console.error('pnpm-workspace.yaml already has overrides; merge these by hand')
  process.exit(1)
}
const projects = ['./', ...workspaceDirs('packages'), ...workspaceDirs('apps')].map((project) => {
  /** @type {Manifest} */
  const manifest = JSON.parse(readFileSync(new URL(`${project}package.json`, root), 'utf8'))
  return { project, manifest }
})

/*
 * Read before the install, because the overrides rewrite peer ranges during resolution, so strict
 * peers cannot see one that this job does not cover.
 */
stopOn(
  'This job does not test the oldest peer each package accepts:',
  projects.flatMap(({ project, manifest }) =>
    Object.entries(manifest.peerDependencies ?? {})
      .filter(([name]) => !name.startsWith('@willowforms/'))
      .filter(([name, range]) => range.split(' || ')[0] !== `^${overrides[name]}`)
      .map(([name, range]) => `${project} accepts ${name} ${range}; tested: ${overrides[name]}`),
  ),
)

const lines = Object.entries(overrides).map(([name, version]) => `  '${name}': ${version}`)
writeFileSync(workspace, `${settings.trimEnd()}\n\noverrides:\n${lines.join('\n')}\n`)

execSync('pnpm install --no-frozen-lockfile', { cwd: fileURLToPath(root), stdio: 'inherit' })

// An override pnpm ignored would leave the newest major in place, and the job would pass on it.
const wrong = []
const checked = new Map(Object.keys(overrides).map((name) => [name, 0]))
for (const { project, manifest } of projects) {
  const named = {
    ...manifest.devDependencies,
    ...manifest.dependencies,
    ...manifest.peerDependencies,
  }
  const require = createRequire(new URL(`${project}package.json`, root))
  for (const [name, version] of Object.entries(overrides)) {
    if (!(name in named)) continue
    checked.set(name, (checked.get(name) ?? 0) + 1)
    const installed = require(`${name}/package.json`).version
    if (installed !== version) wrong.push(`${project} resolves ${name} ${installed}`)
  }
}
for (const [name, count] of checked) {
  if (count === 0) wrong.push(`no project names ${name}, so its override was not checked`)
}
stopOn('The oldest peers are not in place everywhere:', wrong)
const places = [...checked.values()].reduce((sum, count) => sum + count, 0)
console.log(`The oldest peers resolve in all ${places} places that name them`)

/** @param {string} parent */
function workspaceDirs(parent) {
  return readdirSync(new URL(`${parent}/`, root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `./${parent}/${entry.name}/`)
}

/**
 * @param {string} heading
 * @param {string[]} problems
 */
function stopOn(heading, problems) {
  if (problems.length === 0) return
  console.error(heading)
  for (const line of problems) console.error('  ' + line)
  process.exit(1)
}
