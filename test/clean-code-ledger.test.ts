import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// GitHub's merge ignores `merge=union`, so branches that append to one file conflict (#220).
const home = new URL('../.claude/clean-code/', import.meta.url)
const folder = new URL('ledger/', home)

describe('the clean-code ledger', () => {
  it('is not one shared file', () => {
    expect(
      existsSync(new URL('ledger.jsonl', home)),
      'move each line of ledger.jsonl to its own file in ledger/, named as CLAUDE.md says',
    ).toBe(false)
  })

  it('holds one run per file, named for the run', () => {
    const names = readdirSync(folder)
    expect(names.length, 'no run records were read, so this checked nothing').toBeGreaterThan(0)

    for (const name of names) {
      const text = readFileSync(new URL(name, folder), 'utf8')
      expect(text, name + ' must hold one line ending in a newline').toMatch(/^[^\n]+\n$/)

      const run = JSON.parse(text) as { at: string; skill: string; scope: string }
      const scope = run.scope === '.' ? '' : '-' + run.scope.replaceAll('/', '-')
      expect(name).toBe(run.at.replaceAll(/[-:]/g, '') + '-' + run.skill + scope + '.jsonl')
    }
  })
})
