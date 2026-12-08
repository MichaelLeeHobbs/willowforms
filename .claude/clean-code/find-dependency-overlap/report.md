```
Dependency overlap audit: willowforms (whole repo)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-dependency-overlap/   Work folder: a scratchpad folder outside the repo, not kept
Since last run: first run
Inventory: 8 workspaces, 36 direct packages (36 mapped)   Lockfile check: PASS
Coverage: 1.0000 over 234 files (1 adjusted, 0 excluded)   PASS
Sites: 1130 imports, 0 unknown, 3 unused, 1 undeclared
Families: 1 (0 REAL, 0 COMPLEMENT, 1 DIFFERENT_JOB, 0 TRANSITIONAL)
Bundle: playground not measured: no family in its runtime | demo-server not measured: no family in its runtime
Canaries: 4 of 4 behaved as planted   PASS
Side-by-side: 0 families run, 0 rows (no REAL family to run)   Network off: n/a
```

The repo pays for one job twice in name only. The single family the job mapping formed, linting and formatting in the tooling runtime, is two jobs the repo keeps apart on purpose, so there is nothing to merge and no bundle saving to chase: no shipped runtime (the playground in the browser, the demo server in Node) has two packages doing one job.

## Decision list

None: no family is REAL.

- F0001 J30 linting and formatting, tooling: eslint and prettier. DIFFERENT_JOB, keep both. eslint runs only as a rule checker (`eslint . --max-warnings 0`, the `ESLint` API in `test/eslint.config.test.ts`) with no formatting rule on, and `eslint-config-prettier` is spread last in `eslint.config.js` to turn formatting off; prettier runs only as a formatter (`prettier --write .` / `--check .`) and also formats the Markdown, JSON, YAML and CSS files eslint never reads. Install cost if either went: prettier 11,442,158 bytes (1 package); eslint with its 8 attached packages 46,427,278 bytes (144 packages). Install cost, not bundle cost.

## Side findings

- Unused: `@testing-library/dom` declared in `.` and imported nowhere in it. It is the peer dependency `@testing-library/react` and `@testing-library/user-event` require, so it stays.
- Unused: `@emotion/react` declared in `apps/playground` and imported nowhere in it. `@mui/material` lists it as an optional peer, and its default styling engine (`@mui/styled-engine`) requires it, so the playground keeps it while it renders the MUI kit without Pigment CSS.
- Unused: `@emotion/styled` declared in `apps/playground` and imported nowhere in it. `@mui/material` lists it as an optional peer, and its default styling engine (`@mui/styled-engine`) requires it, so the playground keeps it while it renders the MUI kit without Pigment CSS.
- Undeclared: `@mui/material` named in `.` (`scripts/use-oldest-peers.mjs`, an override key for the oldest-peers CI job, not an import) without a declaration there.
- Two resolved versions of one package in one app: not measured (no app built).
- Non-literal import() in `scripts/check-dist.mjs:58`: its target is computed, so no site is counted for it.
- Non-literal require() in `scripts/use-oldest-peers.mjs:55`: its target is computed, so no site is counted for it.
- Coverage adjusted 1 file: `test/eslint.config.test.ts`, pattern matches seven import() calls inside lint-fixture source strings.

## Mapping changes this run

- `@types/node`: J39 types extends node became J40 primary (families: bad_extends, node is the runtime, not a package; its declarations get a job of their own).
- `@types/react-dom`: J36 types extends react-dom became J36 types extends react (families: bad_extends, react-dom is an adapter of react, not a primary).
- The judge suggested splitting J30 into linting and formatting so this pair stops forming a family. Seed job IDs are permanent, so the mapping keeps J30; the split is raised on the skill itself.

## How cost was measured

The family is development tooling, which no user downloads, so its cost is install size on disk: the size of each installed package folder, summed over what `pins` says each drop would remove from the root's resolved graph (551 edges). The root's development edges were recorded as the tooling app's production edges, because they are what that runtime runs; `pins` otherwise follows only production and peer edges and reads every tooling drop as absent. A macOS-only optional dependency that is not installed on this machine counts as 0 bytes.

## Prevention

No keeper was settled, so there is no import restriction or context-file line to add. The eslint and prettier split is already enforced by `eslint-config-prettier` in `eslint.config.js`.

The appendix ([appendix.md](appendix.md)) has every package record from `sites`, the full mapping, both `pins` drops with their closures, and the verdict.
