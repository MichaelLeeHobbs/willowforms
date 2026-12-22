# Compatibility policy

WillowForms is pre-release software. Until the first published `1.0.0`, public contracts may change, but
changes must be deliberate and documented rather than arriving as incidental refactors.

## Supported platforms

- Node.js 24 and later for all five packages, whether they run in Node, for server-side validation or server rendering, or are only installed there to be bundled for a browser. Each declares it in `engines`, so a package manager that enforces `engines`, such as Yarn 1, refuses to install them on an older Node. CI runs 24.
- React 18 and 19 for the renderer, designer, and kits.
- Material UI 7 and 9 for `@willowforms/kit-mui`. There is no stable 8.
- TypeScript with any `@types/react` 18 or 19: `FormRenderer`, `Designer` and `Icon` return an element. A kit's own component that returns `ReactNode` needs TypeScript 5.1 and `@types/react` 18.2.8, as React's own rule has it.
- Current evergreen Chromium, Firefox, and Safari for runtime use. CI runs the browser suite in Chromium on every pull request, and in Firefox and WebKit on every push to `main` and on a release tag, before anything is published. The WebKit is Playwright's build on Linux. It shares Safari's engine but not its interface, its form controls or macOS and iOS themselves, so Safari itself is a target that no automated test covers.

CI typechecks and runs the unit and integration suites twice: on React 19 with Material UI 9, and on React 18 with Material UI 7. The second run installs the oldest release of every peer range: React 18.0.0, Material UI 7.0.0, `@emotion/react` 11.5.0 and `@emotion/styled` 11.11.0. It types React with `@types/react` 18.2.8. The browser suites run on React 19 with Material UI 9.

## What the policy covers

Every name listed under [What is public](spec/12-api.md#what-is-public), with two exceptions:

- `@willowforms/core/internal` holds what the renderer and the designer share with core. It may change in any release. The packages depend on each other at an exact version, so a change there never reaches a host that does not import it.
- `useDesigner`, `DesignerApi` and `RenameResult` in `@willowforms/designer` let a host build its own chrome, and their shape may change in any release.

## Change rules

- The document `version` changes only when an existing document needs migration.
- A new rule, condition operator, binding or operand kind, scope, data type, device, event, action, writing direction or document setting is additive, so it keeps the document `version`. An earlier `loadDocument` still refuses a document that uses one, because it cannot enforce what it does not know, and reports it under the `unsupported` code. A host that deploys the designer and a server gate separately upgrades the gate first.
- `loadDocument` owns migrations and remains the supported boundary for stored or network input.
- Additive optional fields and new exports are compatible within a pre-release line.
- Removing or renaming a public export, prop, document field, component type, rule, event, or effect must
  include a migration path and a release note.
- A deprecated API remains for at least one minor release after the replacement ships. Runtime warnings
  must be actionable and must not expose form values.
- Kit contract changes land with cross-kit tests in the same change.

The package manifests are the source of truth for engine and peer ranges. The specification describes
behaviour; when either changes, this policy and the relevant contract change together.

## Pre-beta corrections

The project is now WillowForms. Before the first publication, the package scope changed to `@willowforms/*`; development consumers must update their dependencies and imports together. Browser storage keys, demo environment variables, and test identifiers also use `willowforms`/`WILLOWFORMS`. Development drafts and preferences are not migrated. Document version `1`, component keys, and the `fs-`/`fsh-` CSS and DOM prefixes remain unchanged.

`FormRenderer`'s `kit` prop is now `rendererKit`, the name `Designer` already used for the same half of a kit. Rename the prop; its value is unchanged. `@willowforms/core` no longer exports the helpers only the renderer and the designer used, and `@willowforms/renderer` no longer exports `RenderNode` and `resolveProp`, which worked only inside it. [What is public](spec/12-api.md#what-is-public) lists what remains.

The shipped kits now use their declared `defaultProps` for omitted properties as well as newly created components. Reset therefore agrees with the inspector. Saved forms that omit properties may gain the declared starter text, labels, or presentation defaults; explicitly authored values are preserved. Both kits default headings to H2, and breadcrumbs receive the default region name `Breadcrumb`. Existing headings with an explicit H5 remain H5. This correction changes runtime fallbacks without rewriting documents or advancing the document version.

The HTML kit now sets each heading level's size and weight instead of leaving both to the browser. Level 1 stays at 32px and level 2 at 24px; levels 3 to 6 move from 18.72px, 16px, 13.28px and 10.72px to 20px, 18px, 16px and 16px, and every level moves from weight 700 to 600. A size or weight authored on a heading and rendered through `FormRenderer` still wins, and so does a host rule on `.fsh-heading` that loads after the stylesheet. Two kinds of host rule now lose, for size and weight alike: one on the bare element, such as `h2`, and one on `.fsh-heading` that loads before the stylesheet. Override the `--fsh-font-size` steps instead, or load the rule later. A host that raised `--fsh-font-size` used to scale every level with it, because the browser sizes headings relative to the text around them. Levels 1 to 4 now keep their own steps until the base passes them, so raise the four heading steps, `--fsh-font-size-lg` through `--fsh-font-size-3xl`, with the base to keep the levels apart. Documents are unchanged.

An entry of a list property, such as a choice or a breadcrumb item, may now carry `labelKey`, and the renderer replaces that entry's `label` with the key's text in the form's language before any kit reads it. `labelKey` is therefore reserved in list entries for every kit, including a third-party one. A document whose entries carry no `labelKey` renders as before.

The built-in `FileUpload` metadata and renderers were removed before the first npm release, following the approved attachment boundary. This is a documented pre-publication removal; there is no published version to deprecate. The document version remains `1`, and `loadDocument` preserves legacy nodes and the `file` string type.

Hosts that used the old picker should register a custom renderer under `FileUpload` and supply compatible metadata when those nodes remain editable, or explicitly migrate the node to their own attachment component while retaining its `dataKey`. Until a renderer is supplied, the existing missing-component alert identifies the node and shows its validation error. A previous filename is not stored file content: if the host did not persist the bytes separately, the respondent must choose the file again. Do not silently convert a filename into an attachment ID. Custom components report JSON-compatible durable references after the host's upload succeeds.

Legacy `file` fields continue to load and validate as strings. JSON Schema export no longer adds `contentEncoding: base64`: neither the previous filename picker nor core validation established that encoding. Hosts that actually encode bytes must supply their own explicit schema annotation; stored documents and answers are unchanged.
