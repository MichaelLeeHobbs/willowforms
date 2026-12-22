# Documentation

To embed WillowForms in an application, start with [the project README](../README.md) and the README of each package you install. The pages here go further, and are sorted by who they are for.

## Using WillowForms

- [Public API](spec/12-api.md): the props of `Designer` and `FormRenderer`, what a host imports from core, and the browser and Node baseline.
- [Document model](spec/01-document-model.md): what a form document holds, and how a stored one is loaded and migrated.
- [Validation](spec/08-validation.md): every rule, the messages, and how a server checks the same form.
- [Actions](spec/09-actions.md): events, effects, and the sandbox a host supplies for author-written code.
- [Theming](spec/11-theming.md): the tokens a host can override in the designer and the HTML kit.
- [Kit contract](spec/02-kit-contract.md): writing a component kit, or adding components to one.
- [Compatibility](COMPATIBILITY.md): supported platforms, and what may change between versions.
- [Threat model](THREAT_MODEL.md): what WillowForms protects against, and what the host must.
- [Accessibility](accessibility.md): what is checked, how, and the known gaps.
- [WCAG 2.2 AA analysis](accessibility-conformance.md): a verdict for each criterion, for the designer and the standard kits. Neither conforms yet.
- [Changelog](../CHANGELOG.md): what each version changed, and [the beta's known limits](../CHANGELOG.md#known-limits).

## Working on WillowForms

- [CONTRIBUTING.md](../CONTRIBUTING.md): reporting a problem, the invariants a change must keep, and the checks to run.
- [Requirements](srs/README.md): the accepted requirements. They win where another page disagrees.
- [Specification](spec/README.md): the full set of contracts behind the pages above.
- [Architecture](ARCHITECTURE.md) and [current decisions](decisions.md): the package boundaries and the reasons for them.
- [Glossary](glossary.md): the one name each concept has in code and in prose.
- [Roadmap](ROADMAP.md) and [ideas](ideas.md): what is next, and what is not planned.
- [Release procedure](RELEASING.md).
- [Requirement trace](srs/trace.md): the verdict and evidence for each requirement, rewritten whenever one is verified.
- [Reinvention ledger](reinvention-ledger.md): how each duplicated helper was resolved, kept current by refactors.

## Project records

These describe the project on the day they were written and are kept for their reasoning. They may not match the current version, so do not read them as its documentation.

- [Initial beta review](BETA_REVIEW.md) and [specification scope review](SPEC_SCOPE_REVIEW.md), both of 2026-09-05.
- [Prior art](prior-art/README.md): what a study of an existing form builder found.
- Design reviews: [character sheet authoring](reviews/character-sheet-authoring.md), [visual direction](reviews/design-direction.md), and the report of [an automated run on the form editor](reviews/form-editor-hill-climb.md).
