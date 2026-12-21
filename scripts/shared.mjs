import { sep } from 'node:path'

/** @param {string} path */
export const slashes = (path) => path.split(sep).join('/')

/**
 * Prints the problems and ends the process, when there are any.
 *
 * @param {string} heading
 * @param {string[]} problems
 */
export function stopOn(heading, problems) {
  if (problems.length === 0) return
  console.error(heading)
  for (const line of new Set(problems)) console.error('  ' + line)
  process.exit(1)
}
