# Roadmap

The specification in [docs/spec](spec/README.md) is the product contract, under any Accepted row in [docs/srs](srs/README.md). This file records execution
order and must not overstate a contract's status.

## Current milestone: release confidence

- Keep package export-map checks and the production browser smoke in CI.
- Complete the ordinary-property accessibility audit in both kits and fix concrete gaps; retain the Tree and panels as the keyboard authoring path.
- Built-in file inputs have been removed with compatibility coverage. Host-configured custom components own attachment workflows through the existing kit interface; see the [replacement path](COMPATIBILITY.md#pre-beta-corrections).
- Publish only after [RELEASING.md](RELEASING.md) passes from a clean commit.

## Scope decisions

The [product principles](spec/README.md#product-principles) govern additions. Richer expression tooling and direct canvas keyboard selection are removed from product scope. Generic HTML attribute passthrough is replaced by specific accessibility requirements expressed through ordinary properties; existing expressions and keyboard authoring remain supported.

Further approved boundaries keep import/export to versioned WillowForms JSON, retain the existing schema projection as an optional developer utility, and exclude schema import and archives. Catalogue additions need concrete form tasks; tooltips remain an uncommitted idea. Step state belongs to the host without prescribing a router, and third-party kit obligations are separate from reference-kit presentation choices.

Attachments belong to host-configured custom or community components, using ordinary package dependencies and the existing kit interface. There is no plugin marketplace, dynamic loader, or upload backend commitment.

The [specification scope review](SPEC_SCOPE_REVIEW.md) proposals on ordinary authoring and advanced surfaces are decided. The structured choices editor, structured action parameters and plain style controls are built; the host switch for advanced authoring surfaces is accepted as HOST-DSGN-08 to HOST-DSGN-13, HOST-DSGN-15, HOST-DSGN-16, HOST-DSGN-18 and HOST-DSGN-19 in [the embedding requirements](srs/embedding.md) and not built yet.
