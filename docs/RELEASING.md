# Release procedure

No package is published from an unreviewed workstation state. A release candidate is cut only from a
clean commit whose specification status matches the implementation.

## Checklist

1. Confirm the branch contains only intended changes and add the version's section to `CHANGELOG.md`.
2. Run `pnpm install --frozen-lockfile` on Node 24, the version CI runs.
3. Run `pnpm audit --audit-level high`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, and
   `pnpm test`.
4. Run `pnpm build` and `node scripts/check-dist.mjs`.
5. Run `pnpm e2e` and `pnpm e2e:dist`. The second command builds the playground through package export
   maps and opens the production bundle in Chromium. Check that CI's `engines` jobs, Firefox and WebKit, passed on the commit to tag: a failure there stops the publish.
6. When package contents changed, run `npm pack --dry-run` in each changed package and inspect the file
   list; the distribution check reads the same list but prints only a summary.
7. Verify package versions, peer ranges, changelog entries, and document migrations as one change. The
   five packages share one version, and `CHANGELOG.md` has a `## [<version>]` section for it.
8. Tag the reviewed commit on `main` as `v<version>` and push the tag. The tag starts
   `.github/workflows/publish.yml`, which runs every CI job again on that commit, refuses a tag that is
   not on `main` or that disagrees with the package versions or the changelog
   (`node scripts/check-release.mjs v<version>` runs the same check locally), packs and checks the five
   tarballs, then publishes those same files with npm provenance from a job that runs nothing else. A prerelease goes to the dist-tag named by its label, so
   `0.1.0-beta.0` publishes under `beta`; a stable version goes to `latest`. Merging to `main` never
   publishes.
9. Install the published packages into a fresh consumer before promoting the release.

## Publishing access

The workflow publishes through npm trusted publishing: each package's settings on npmjs.com name this
repository, the workflow file `publish.yml`, and the environment `npm`. That binding names a file, not a
ref, so anyone who can push could otherwise publish with an edited copy of the file. Before the first
tag:

1. Create the `npm` environment with a deployment rule that allows only tags matching `v*`, and
   optionally a required reviewer.
2. Add a tag ruleset that lets only maintainers create, update, or delete `v*` tags, so the environment
   rule cannot be met by someone else's tag.

Trusted publishing can be configured only for a package that already exists, so the first publish needs
a granular npm access token with publish rights to the `@willowforms` scope that can publish without a
one-time password. Store it as the `NPM_TOKEN` secret of the `npm` environment, never as a repository
secret, which every workflow on every branch can read. npm limits how long such tokens live and has
announced their retirement for direct publishing, so check npm's current token rules before the first
publish. Configure trusted publishing for every package, then delete the token and the secret.

Provenance requires the repository to be public.

A prerelease never moves `latest`, but the registry can point `latest` at a package's first version
even when that version was published under another dist-tag, and a plain `npm install` would then keep
installing it. After each prerelease, `npm view @willowforms/core dist-tags` shows where `latest`
points; while no stable version exists, move it to the newest prerelease with `npm dist-tag add @willowforms/<package>@<version> latest` for each package.

## Local browser ports

For concurrent local development, set `WILLOWFORMS_E2E_PORT` or `WILLOWFORMS_E2E_DIST_PORT` to an unused port before running the respective browser suite. Both suites start their own server on `127.0.0.1`, and fail when another process holds that address and port. Each keeps its bundle, and its results under `test-results/`, in a folder named for its port.

## Stop conditions

Do not publish with a failing or skipped gate, an unexplained audit finding, a `Partial` contract being
advertised as complete, an untested migration, or a code-action evaluator bundled into WillowForms.

Rollback means deprecating or replacing a bad package version; npm packages are immutable and must not
be silently republished under the same version.
