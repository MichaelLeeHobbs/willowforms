<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <img alt="WillowForms: a drag-and-drop form designer and renderer for React. Some users build the form, others fill it in, and your app keeps the data and the permissions. The designer is MIT, and so is the renderer. On the right, the form's own rules run on a server: prepareDocument(form) returns a gate, gate.submit with level 25 returns ok false with the message 'Enter 20 or less.', and gate.submit with level 5 returns ok true and the answer." src="docs/assets/banner-light.svg" width="100%">
</picture>
</p>

I was building something for my son to manage his D&D documents. Every form library I found was online only, charged for its designer, or had a designer that sucked. One of the best wanted $1,395 a year.

That's a lot of gold for a drag-and-drop panel. So here is one for free, renderer included, under MIT, because I believe in open source and in giving back.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/demo-designer-still.png">
  <img alt="A form called New adventurer in the designer's Preview. A level of 25 is refused: the field is red and says &quot;Enter 20 or less.&quot; The animation begins in the editor, where a pointer drags Number field onto the form, changes its label to Level and gives it a Maximum rule of 20. It ends with a level of 5 accepted: &quot;Form is valid. Submission simulated; no data was sent.&quot;" src="docs/assets/demo-designer.gif">
</picture>

Put the designer in your React app, and the people who use it can build and change forms without waiting for a deploy. Other people fill those forms in, drawn with your own components. A game master drags in a Level field and sets its maximum to 20; from then on `25` is refused in the browser, and by the same rule on your server.

> [!NOTE]
> **This is a beta.** Until `0.1.0-beta.0` is [on npm](https://www.npmjs.com/package/@willowforms/designer), the install commands below find no package, and you can [run it from this repository](#try-it-without-installing) instead. Public contracts may still change before `1.0.0`. Read the [known limits](CHANGELOG.md#known-limits) before you build on it.

[How it works](#how-it-works) · [Install](#install) · [Submitting a form](#submitting-a-form) · [Your components](#it-looks-like-your-app) · [On a phone](#it-fits-a-phone) · [Compared with others](#compared-with-other-builders) · [Reference](#reference) · [All docs](docs/README.md)

## How it works

| Step    | Who                    | What happens                                                                                                        |
| ------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Build   | An author, in your app | `<Designer>` lets them drag, label, style and set rules. Every change hands your code the whole form as plain JSON. |
| Store   | Your app               | You save that JSON wherever you like, under your own permissions.                                                   |
| Fill in | A respondent           | `<FormRenderer>` draws the JSON with Material UI, plain HTML or your own components. The designer isn't loaded.     |
| Check   | Your server            | `prepareDocument` runs the form's own rules in Node and gives back only the answers the form asked for.             |

It isn't a hosted form service. There is no endpoint, response store, file storage or user account in it; those stay yours. The [product principles](docs/spec/README.md#product-principles) say what belongs in the library.

## Install

Until the first beta is published, these commands find no package; [run it from this repository](#try-it-without-installing) instead. This is the designer with the Material UI kit:

```bash
npm install @willowforms/designer@beta @willowforms/core@beta
npm install @willowforms/renderer@beta @willowforms/kit-mui@beta
npm install @mui/material@9 @emotion/react @emotion/styled
```

It needs React 18 or 19, Material UI 7 or 9, and Node 24 or later. Each package's README has its own install line.

**Show the designer.** It fills its parent, so give that a height. This opens an empty form the first time, and the saved one after that:

```tsx
import { createDocument, loadDocument } from '@willowforms/core'
import type { FormDocument } from '@willowforms/core'
import { Designer } from '@willowforms/designer'
import '@willowforms/designer/styles.css'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

const saved = localStorage.getItem('form')
const opened = loadDocument(
  saved ? JSON.parse(saved) : createDocument('Untitled form', crypto.randomUUID()),
)
if (!opened.ok) throw new Error('The saved form cannot be opened.')

const save = (form: FormDocument): void => localStorage.setItem('form', JSON.stringify(form))

export const App = () => (
  <div style={{ height: '100vh' }}>
    <Designer
      initialDocument={opened.document}
      kit={muiKit}
      rendererKit={muiRendererKit}
      onChange={save}
    />
  </div>
)
```

With a few components dragged in, it looks like this:

![The designer with a form called New adventurer open. On the left are the components to drag in, in the middle the form, and on the right the Rules tab of the selected Level field, with a Maximum rule set to 20.](docs/assets/designer.png)

`loadDocument` brings a stored form up to the current version, or refuses it with `{ ok: false, errors }`. `onChange` is called once at mount with the document you passed in, then on every change, so when saving costs a request, skip a document that matches the last one you saved.

**Show the form**, without the designer:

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

**Check it on your server.** This file runs in Node as it is, with only `@willowforms/core`:

```ts
import { createDocument, prepareDocument, prop } from '@willowforms/core'

const form = createDocument('New adventurer', 'new-adventurer')
form.root.children = [
  {
    key: 'level',
    type: 'NumberField',
    props: { label: prop('Level') },
    schema: { type: 'number', validations: [{ key: 'required' }, { key: 'max', value: 20 }] },
  },
]

const gate = prepareDocument(form)
if (gate.ok) {
  console.log(JSON.stringify(gate.submit({ level: 25 })))
  console.log(JSON.stringify(gate.submit({ level: 5, admin: true })))
}
```

It prints the refusal, then the accepted answers without the `admin` nobody asked for:

```text
{"ok":false,"errors":{"level":{"code":"max","message":"Enter 20 or less.","limit":20}}}
{"ok":true,"data":{"level":5}}
```

### Try it without installing

With Node 24.15 or a later 24.x, or 26 and up, and pnpm 10:

```bash
git clone https://github.com/MichaelLeeHobbs/willowforms.git
cd willowforms
pnpm install
pnpm dev
```

The playground opens at `http://localhost:5180`. Its **Examples** gallery has ten forms to search and pull apart, from customer feedback to a six-page fantasy character sheet. Open one, change it, and press **Preview** to fill it in with either kit. Your changes to each example are kept in the browser; preview answers are not. The [demo guide](apps/playground/EXAMPLES.md) describes each one. This is the top of the character sheet, drawn by the HTML kit:

![The Fantasy character sheet example in Preview. Below the character's name, ancestry, background, player and level are three columns: abilities with their scores and saves, a list of skills with a bonus and training for each, and combat with armor class, initiative, speed and hit points. A Step menu shows page 1, Character and combat.](docs/assets/character-sheet.png)

## Submitting a form

A button raises an event, and your app decides what it means. In the designer, select a Button and choose **Actions → onClick → Emit event**, with the event name `submit`. The document then holds:

```ts
import type { ComponentNode } from '@willowforms/core'

export const events: ComponentNode['events'] = {
  onClick: [{ type: 'builtin', name: 'emit', params: { event: 'submit' } }],
}
```

Your app receives it through `FormRenderer.onEffects`, checks the answers, calls your backend and shows the result. WillowForms doesn't choose an endpoint or store a response. A button's text alone doesn't make it submit.

Start from [SubmissionExample](examples/usage.tsx), which is typechecked. It validates every page, moves focus to the first error, prevents a double send and keeps the answers when a request fails. On the server, check again with `prepareDocument`, as above, before you save.

<details>
<summary>The details: event names, which answers to send, and a demo server to copy from</summary>

- `submit`, `saveDraft` and `cancel` are names your app defines, not special commands. Built-in events need no code evaluator. A `validate` action asks for validation and doesn't by itself stop the effects after it.
- Use `submittedAcross` to send only the answers to the form's active fields. Preview's **Form data JSON** shows the raw current answers, which can include a field that was hidden later.
- The backend validates against its own stored copy of the form and a context it trusts, never one from the request.
- The [demo server](apps/demo-server/README.md) does this in `POST /api/forms/:id/submit`. It returns the validated answers instead of storing them, and its README lists what to replace before you start from it.
- The [action contract](docs/spec/09-actions.md) and the [validation contract](docs/spec/08-validation.md) have the rest, including forms with several pages.

</details>

## It looks like your app

The form is drawn by a **kit**: a set of React components with a description of each for the designer. Two ship, one for Material UI and one in plain HTML with no dependencies. The same form and the same answers work in both:

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/demo-kits-still.png">
  <img alt="One contact form drawn first with Material UI, then with plain HTML. Both show the same answers, &quot;Sam&quot; and &quot;Rivera&quot;, and the same error under the email. In the animation, the playground's Kit menu switches between the two." src="docs/assets/demo-kits.gif">
</picture>

Copy the HTML kit to draw forms with your own design system, or add single components to a kit you already use. The [kit contract](docs/spec/02-kit-contract.md) explains how. The designer itself uses no component library: it is plain CSS. You theme it, and the HTML kit, with [documented tokens](docs/spec/11-theming.md).

## It fits a phone

In a narrow window, Preview folds its controls into one row and gives the rest of the height to the form:

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/demo-phone-still.png">
  <img alt="Preview at phone width, with one row of controls: Back to editing and More. In a conference registration form, &quot;How will you attend?&quot; is answered In person, and a section called On the day follows. The animation scrolls through the form, gives that answer, then taps Add guest, which adds a guest's name and email fields." src="docs/assets/demo-phone.gif" width="300">
</picture>
</p>

This was recorded in desktop Chromium at a phone's size; no real phone has been tried. Building a form is still a job for a desktop window.

## Compared with other builders

Several well-known builders give away the part that draws a form and sell the part that makes one. Others give away both. This is how the licences stood on 22 December 2026:

| Product                                                                                                                                                                                                                       | Renderer | Designer   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------- |
| [SurveyJS](https://surveyjs.io/licensing)                                                                                                                                                                                     | MIT      | Commercial |
| [FormEngine](https://formengine.io/pricing)                                                                                                                                                                                   | MIT      | Commercial |
| [Vueform](https://vueform.com/license-agreement)                                                                                                                                                                              | MIT      | Commercial |
| [OpnForm](https://github.com/OpnForm/OpnForm), [HeyForm](https://github.com/heyform/heyform)                                                                                                                                  | AGPL-3.0 | AGPL-3.0   |
| [Form.io](https://github.com/formio/formio.js), [react-form-builder2](https://github.com/Kiho/react-form-builder), [formBuilder](https://github.com/kevinchappell/formBuilder), [formeo](https://github.com/draggable/formeo) | MIT      | MIT        |
| **WillowForms**                                                                                                                                                                                                               | **MIT**  | **MIT**    |

So an MIT designer isn't unique, and every project above was here first. If the AGPL suits you, OpnForm and HeyForm are whole applications and further along than this is. OpnForm keeps its enterprise features in a folder with a paid licence. Form.io's library has been on npm since 2016, and today's `@formio/js` still brings `moment` and `dragula` with it.

WillowForms is for a React app that wants an MIT designer with no component library inside it, forms drawn by the app's own components, and one set of rules for the browser and the server.

## Reference

### What works

<details>
<summary>Designer features: canvas, properties, rules, languages, JSON, keyboard</summary>

- **Canvas.** Click a component to select it. Drag from the palette onto the canvas, drag components to move them, reorder and nest them in the structure tree, and drag between the canvas and the tree in either direction. A line shows where a release will land. The palette and the tree share a tabbed pane, so a palette drag has only the canvas to land on; [ideas.md](docs/ideas.md) says what that cost.
- **Properties.** Each component type has its own panel, built from kit metadata. A property can be a fixed value, a computed expression, a translation key or a conditional binding.
- **Validation.** Fourteen rule types, edited in a Rules tab, with their parameters in the type system. Only `required` fails on an empty value.
- **Repeaters, pages and conditions.** Repeating groups, forms with several steps, and components shown only when a condition holds.
- **Form languages.** A default language, a writing direction for each, and translations edited beside the property they belong to.
- **JSON in and out.** Edit the form as JSON, with parse and structural errors reported. Import a file, copy or download it, and export a JSON Schema of the submitted data. That export is one-way and lossy.
- **Undo and redo** cover all of it, for the last 100 changes.
- **Keyboard.** The tree works without a pointer, moving components included, and nothing in the designer needs a drag.

The [specification](docs/spec/README.md) has one file per contract, with a status on each.

</details>

<details>
<summary>The designer in another language</summary>

- `Designer` takes `wording`: a language tag and a table of words. `ENGLISH_WORDS` is the table to translate, and a word you leave out shows in English.
- `withKitNames` in core does the same for the names in any kit, both shipped kits included. `kitNames` reads the table to translate.
- No translation ships yet; you supply your own. The [designer's README](packages/designer/README.md#in-another-language) has an example of both.

</details>

### Accessibility

<details>
<summary>What is checked, and what nobody has tried yet</summary>

The target is WCAG 2.2 AA, and neither the designer nor the kits' forms meet it yet. The [analysis](docs/accessibility-conformance.md) gives a verdict for each criterion.

- Tests check that every button is named, that the tabs are a real tablist, and that colours in the stylesheets have enough contrast. axe-core runs over the designer in twelve states, two of them with the Material UI kit drawing the form.
- The tree, tabs, dialogs and live announcements use the roles and states screen readers rely on. That was checked from the page's markup: **no screen reader has been tried**.
- The browser tests run in Chromium on every pull request, and in Firefox and Playwright's WebKit build on every push to `main`. **Safari itself hasn't been tested.**

[accessibility.md](docs/accessibility.md) lists every check and every known gap, and [prior-art](docs/prior-art/README.md) the gaps elsewhere that made this a goal.

</details>

### Packages

| Package                                                | What it is                                                                                          |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| [`@willowforms/core`](packages/core/README.md)         | Document model, kit contract, tree operations, validation, JSON Schema export. No UI; runs in Node. |
| [`@willowforms/renderer`](packages/renderer/README.md) | Draws a form. Use it without shipping the designer.                                                 |
| [`@willowforms/designer`](packages/designer/README.md) | The visual designer. No component library; its look is CSS custom properties.                       |
| [`@willowforms/kit-mui`](packages/kit-mui/README.md)   | The Material UI kit, and the reference for the kit contract.                                        |
| [`@willowforms/kit-html`](packages/kit-html/README.md) | The HTML kit, with no dependencies beyond the packages above. Copy it to build your own.            |

<details>
<summary>Page weight, community components, file uploads, and the two demo apps</summary>

- **Page weight.** A page that draws a form with the HTML kit loads about 66 KB of gzipped JavaScript besides React. About 46 KB of that is the engine that matches `pattern` rules, loaded whether or not the form has one. [ARCHITECTURE.md](docs/ARCHITECTURE.md) says what is counted, and [decisions.md](docs/decisions.md#the-pattern-matcher) why it stays.
- **Community components** use the [kit interface](docs/spec/02-kit-contract.md#community-component-packages): a package supplies the metadata and a React renderer, and your app adds them to its kit. WillowForms never installs a plugin because a form asks for it.
- **File uploads** belong to a component your app supplies, because they need storage. The standard kits have no file input. The [compatibility notes](docs/COMPATIBILITY.md#pre-beta-corrections) explain how to replace an old file field.
- **Two apps**, neither published: `apps/playground`, the demo, and `apps/demo-server`, a deliberately small Hono server that stores documents and proves the browser and the server share one rule set. The playground doesn't call it.

</details>

### Design commitments

<details>
<summary>Five decisions, each with something you can check</summary>

**The designer stays MIT.** No open-core split and no "enterprise" folder. If the designer ever goes behind a licence, this project has become the thing it was built to replace.

**Kits are pluggable, and that is demonstrated.** Adding `@willowforms/kit-html` changed nothing in core, the renderer or the designer. It touched build configuration, the playground, and one bug in the other kit that the new contract test exposed. `test/kit-contract.test.tsx` runs the contract against every kit in the repo, so a third one is added to a list and nothing else. See [ARCHITECTURE.md](docs/ARCHITECTURE.md).

**The designer has no component-library dependency.** It drops into your app without a second component library or a fight with your theme. A lint rule fails CI if anyone imports a WillowForms kit or one of the named libraries (`@mui`, `@emotion`, `antd`, `@chakra-ui`, `@radix-ui`) into it.

**Running code is your decision.** Computed properties and custom rules can hold JavaScript written by a form's author. Core ships no evaluator, so your app supplies one and owns the sandbox. Without one, nothing throws and none of it runs: a computed value is empty and a custom rule passes. The [known limits](CHANGELOG.md#known-limits) list each case.

**Accessibility is not a later milestone.** What is measured is measured in CI, and [accessibility.md](docs/accessibility.md) says what isn't.

</details>

### Working on WillowForms

<details>
<summary>The main commands, and the lint rules that enforce more than style</summary>

The Node and pnpm versions are in the `engines` of [package.json](package.json). The browser tests also need `pnpm exec playwright install chromium` once.

```bash
pnpm install
pnpm dev          # playground at http://localhost:5180
pnpm dev:server   # demo server at http://localhost:5181
pnpm test         # unit and integration tests
pnpm build        # tsc --build across all packages
pnpm e2e          # browser tests, which need the build
```

[CONTRIBUTING.md](CONTRIBUTING.md#before-a-pull-request) lists every check to run before a pull request, and [RELEASING.md](docs/RELEASING.md) the steps of a release.

`pnpm lint` enforces the first two [invariants](CONTRIBUTING.md#invariants) as import rules in [eslint.config.js](eslint.config.js), so importing React into core or a component library into the designer fails with a message explaining why. The CSS isolation rule and the contrast thresholds are enforced by tests that parse the stylesheets. If one of those fires, read the message before silencing it: the failure it prevents is invisible to the type checker.

</details>

## Help, bugs and contributing

- **Found a bug, or have a question?** [Open an issue](https://github.com/MichaelLeeHobbs/willowforms/issues/new/choose). The versions you use and the smallest form that shows the problem help most.
- **Found a security problem?** Don't open an issue. [SECURITY.md](SECURITY.md) has the private route, and [THREAT_MODEL.md](docs/THREAT_MODEL.md) the trust boundaries. Only the latest version gets security fixes.
- **Want to change something?** Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and keep to the [code of conduct](CODE_OF_CONDUCT.md).
- **Upgrading?** [CHANGELOG.md](CHANGELOG.md) lists every change, and [COMPATIBILITY.md](docs/COMPATIBILITY.md) says what a change must come with and which platforms are supported.

## Licence

MIT. See [LICENSE](LICENSE).
