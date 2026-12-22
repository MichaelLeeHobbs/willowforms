# WillowForms

An MIT-licensed visual form designer and form renderer for React.

## Mission

WillowForms enables applications to let users create and update forms on demand, and lets other users complete those forms through a clear, accessible experience. It makes everyday form building straightforward, produces reliable results, and fits naturally into the application's existing design and workflows.

The host application owns storage, permissions, distribution, and business workflows. WillowForms provides the form authoring and completion experience. The [product principles](docs/spec/README.md#product-principles) guide what belongs in the library.

> Status: beta. Authoring, validation, repeaters, step navigation, and host-dispatched actions are implemented. The first prerelease, `0.1.0-beta.0`, is prepared but not yet published; it will ship under the npm `beta` dist-tag when [docs/RELEASING.md](docs/RELEASING.md) step 8 tags it. [CHANGELOG.md](CHANGELOG.md) lists what each version changed.

## Beta: what to expect, and how to report a problem

- **Public contracts may still change** before `1.0.0`. [CHANGELOG.md](CHANGELOG.md) lists every change, and [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md) says what a change must come with and which platforms are supported.
- **Some things are missing on purpose, and some are not checked yet.** Read the [known limits](CHANGELOG.md#known-limits) before you build on it.
- **Found a bug, or have a question?** [Open an issue](https://github.com/MichaelLeeHobbs/willowforms/issues/new/choose). The versions you use and the smallest form document that shows the problem help most.
- **Found a security problem?** Do not open an issue. [SECURITY.md](SECURITY.md) has the private route. Only the latest version gets security fixes.

[docs/README.md](docs/README.md) is the index to the rest of the documentation.

## Why this exists

Every good form builder splits the same way: the runtime is open source, the visual designer is not.

| Product          | Runtime                          | Designer                                                   |
| ---------------- | -------------------------------- | ---------------------------------------------------------- |
| FormEngine       | `@react-form-builder/core` — MIT | `@react-form-builder/designer` — proprietary, paid licence |
| SurveyJS         | `survey-core` — MIT              | `survey-creator-core` — commercial                         |
| Vueform          | `@vueform/vueform` — MIT         | Vueform Builder — commercial                               |
| OpnForm, HeyForm | AGPL-3.0                         | AGPL-3.0                                                   |
| **WillowForms**  | **MIT**                          | **MIT**                                                    |

`@formio/js` is the one honest exception and ships an MIT builder, but it is a 2018-era architecture
carrying `moment`, `dragula`, and jQuery-shaped patterns. WillowForms is the modern take.

The AGPL projects are genuinely open, and if AGPL suits you they are further along than this one is.
WillowForms exists for everyone who cannot take a copyleft dependency and refuses to buy a commercial
licence for a drag-and-drop panel.

## What works

- **Canvas.** Click a component to select it, with a selection frame and hover outline. Drag from the
  palette onto the canvas, drag components to move them, reorder and reparent in the structure tree,
  and drag between the canvas and the tree in either direction.
  Drop indicators show exactly where a release lands. (The palette and the tree share a tabbed pane, so
  they are never on screen together and a palette drag has only the canvas to land on. What that cost
  and what would win it back: `docs/ideas.md`.)
- **Properties.** Per-type panels built from kit metadata. Any property can be a fixed value, a
  computed expression, or a translation key, with an editor for each.
- **Validation.** Fourteen rule types carrying their parameters in the type system, edited in a Rules tab,
  and the same engine runs in Node so a server enforces the form's own rules.
- **Localization.** Languages, a default, per-language writing direction, and translations edited inline
  beside the property they belong to.
- **JSON in and out.** Edit the document as JSON with parse and structural errors reported rather than
  swallowed, import a file, copy or download, and export a JSON Schema of the submitted data.
- **Keyboard.** The tree is fully operable without a pointer, including moving components. The tree,
  tabs, dialogs and live announcements use the roles and states screen readers rely on, checked from
  the DOM; no screen reader has been tried yet. See [docs/accessibility.md](docs/accessibility.md),
  which is honest about the gaps.
- **Two kits**, switchable at runtime on the same document.

The full specification is in [docs/spec](docs/spec/README.md), one file per contract, with a status on
each contract file and on any section whose status differs.

The supported designer and HTML-kit theme tokens are listed in
[docs/spec/11-theming.md](docs/spec/11-theming.md); both can be overridden without reaching into
component internals.

Undo and redo cover all of it.

## Packages

| Package                 | What it is                                                                                          |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| `@willowforms/core`     | Document model, kit contract, tree operations, validation, JSON Schema export. No UI, runs in Node. |
| `@willowforms/renderer` | Form renderer. Embed a form without shipping the designer.                                          |
| `@willowforms/designer` | The visual designer. No UI-library dependency; chrome is plain CSS custom properties.               |
| `@willowforms/kit-mui`  | Material UI kit. The reference implementation of the kit contract.                                  |
| `@willowforms/kit-html` | Dependency-free HTML kit. Copy it to build your own.                                                |

A page that draws a form with the HTML kit loads about 63 KB of gzipped JavaScript besides React. About 46 KB of that is the engine that matches `pattern` rules, loaded whether or not the form has one. [ARCHITECTURE.md](docs/ARCHITECTURE.md) says what is counted, and [decisions.md](docs/decisions.md#the-pattern-matcher) why it stays.

Two apps, neither published: `apps/playground` (Vite demo) and `apps/demo-server` (a deliberately tiny Hono server that stores documents and proves server-side validation shares one rule set; the playground does not call it).

Custom and community components use the [kit interface](docs/spec/02-kit-contract.md#community-component-packages): a package supplies authoring metadata and a React renderer, and the host adds them to its kit. Service-dependent features such as attachments belong to these host-configured extensions. WillowForms does not install plugins from form documents or provide file storage. The standard kits contain no file input; [compatibility notes](docs/COMPATIBILITY.md#pre-beta-corrections) explain how hosts can replace legacy file fields.

## Install

Once `0.1.0-beta.0` is published, install from the `beta` dist-tag; until then these commands find no package. The designer with the Material UI kit:

```bash
npm install @willowforms/designer@beta @willowforms/core@beta @willowforms/renderer@beta @willowforms/kit-mui@beta @mui/material@9 @emotion/react @emotion/styled
```

Each package's README has its own install line.

## Quick start

The Node and pnpm versions are in the `engines` of [package.json](package.json). The browser tests also need `pnpm exec playwright install chromium` once.

```bash
pnpm install
pnpm dev          # playground at http://localhost:5180
pnpm dev:server   # demo server at http://localhost:5181
pnpm test         # unit and integration tests
pnpm build        # tsc --build across all packages
pnpm e2e          # browser tests, which need the build
```

## Using it

The playground's **Examples** gallery includes ten editable forms, from feedback and event registration to a detailed six-page fantasy character sheet. Search or filter the gallery, open a form, and use **Preview** to try it with either kit. **Form data JSON** shows the current answers. Completion buttons simulate submission without sending data. Each example keeps its own design draft; preview answers are temporary. See the [demo guide](apps/playground/EXAMPLES.md) for the full collection and direct links.

A new form starts from `createDocument`. For a stored form, call `loadDocument(stored)`: it returns `{ ok: true, document }` at the current version, or `{ ok: false, errors }`.

```tsx
import { createDocument } from '@willowforms/core'
import type { FormDocument } from '@willowforms/core'
import { Designer } from '@willowforms/designer'
import '@willowforms/designer/styles.css'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

declare const save: (document: FormDocument) => void

const newForm = createDocument('Untitled form', crypto.randomUUID())

export const designer = (
  <Designer initialDocument={newForm} kit={muiKit} rendererKit={muiRendererKit} onChange={save} />
)
```

`onChange` is called once at mount with the document you passed in, then on every change, so save only when the document differs from the one you last saved.

Form renderer only, no designer:

```tsx
import { useState } from 'react'
import { applyChange, validateForm } from '@willowforms/core'
import type { FormData, FormDocument } from '@willowforms/core'
import { muiRendererKit } from '@willowforms/kit-mui'
import { FormRenderer } from '@willowforms/renderer'

export function Form({ document }: { document: FormDocument }) {
  const [data, setData] = useState<FormData>({})

  return (
    <FormRenderer
      document={document}
      rendererKit={muiRendererKit}
      data={data}
      errors={validateForm(document.root, data)}
      onChange={(address, value) => setData((current) => applyChange(current, address, value))}
    />
  )
}
```

The same `validateForm` runs in Node, so the server enforces the form's own rules without a second
implementation to keep in sync.

## Submitting a form

A button raises an event for the host frontend through `FormRenderer.onEffects`. The host validates the answers, calls its backend, and displays success or failure. WillowForms does not choose an endpoint or store responses. Configure a Button in **Actions → onClick → Emit event**, with event name `submit`; its document contains:

```ts
import type { ComponentNode } from '@willowforms/core'

export const events: ComponentNode['events'] = {
  onClick: [{ type: 'builtin', name: 'emit', params: { event: 'submit' } }],
}
```

`submit`, `saveDraft`, and `cancel` are names your host defines, not special renderer commands. Built-in events need no code evaluator. A button's text alone does not give it submission behavior, and a `validate` action requests validation without automatically blocking subsequent effects.

The typechecked [SubmissionExample](examples/usage.tsx) demonstrates `onEffects`, validation across every page, highlighting errors and moving focus to the first one, preventing duplicate sends, and handling a failed request without losing answers. It accepts a host-provided `save(answers)` function. Use `submittedAcross` to project the payload from the document's active fields; the Preview JSON dialog shows raw current answers, which can still include values from fields subsequently hidden.

The backend must validate again against its stored form definition and trusted context before saving, which `prepareDocument` from `@willowforms/core` does in one call. The [demo server](apps/demo-server/README.md) demonstrates this with `POST /api/forms/:id/submit`; it returns validated answers as a demonstration, rather than storing responses. Its README lists what to replace before using it as a starting point. See the [action contract](docs/spec/09-actions.md) and [multi-page validation contract](docs/spec/08-validation.md) for the complete integration details.

## Design commitments

These are the decisions worth holding onto as the project grows. Each is backed by something you can
check rather than a promise.

**The designer stays MIT.** No open-core split, no "enterprise" directory. The moment the designer goes
behind a license, this project has become the thing it was built to replace.

**Kits are pluggable, and that is demonstrated.** Adding `@willowforms/kit-html` changed nothing in core,
the renderer, or the designer. It touched build configuration, the playground, and one bug in the other
kit that the new contract test exposed.
`test/kit-contract.test.tsx` runs the contract against every kit in the repo, so a third one is added to
a list and nothing else. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

**The designer has no UI-library dependency.** Chrome is plain CSS driven by custom properties, so it
drops into a host app without dragging in a second component library or fighting the host's theme. A
lint rule fails CI if anyone imports a WillowForms kit package or one of the named libraries
(`@mui`, `@emotion`, `antd`, `@chakra-ui`, `@radix-ui`) into it.

**Code execution is the host's boundary.** Computed properties and custom rules run author-supplied
JavaScript. Core deliberately ships no evaluator, so the host injects one and owns the sandbox. With
none injected, those rules degrade to permissive rather than throwing.

**Accessibility is not a later milestone.** Every button is named, the tabs are a real tablist, contrast
is computed from the stylesheets in CI, and axe-core runs over the designer in twelve states -- two of
them with the MUI kit drawing the form.

The gaps that made this a stated goal are listed in [docs/prior-art](docs/prior-art/README.md). What is
measured here is measured in CI, and [docs/accessibility.md](docs/accessibility.md) says what is not.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before making a change, and keep to the [code of conduct](CODE_OF_CONDUCT.md). Security reports and the project's trust
boundaries are documented in [SECURITY.md](SECURITY.md) and
[docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).

`pnpm lint` enforces more than style. The first two [invariants](CONTRIBUTING.md#invariants) are import rules in [eslint.config.js](eslint.config.js), so importing React into core or a component library into the designer fails with a message explaining why the rule exists. The CSS isolation rule and the colour-contrast thresholds are enforced by tests that parse the stylesheets.

If one of those fires, read the message before silencing it. Each is there because the failure it
prevents is invisible to the type checker.

## Licence

MIT. See [LICENSE](LICENSE).
