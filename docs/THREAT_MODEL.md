# Threat model

## Trust boundaries

- A form document may be supplied by a different party from the person filling it in.
- Submitted data is untrusted and must be validated and projected on the server.
- Host context is trusted only when the host derives it; it is never accepted from submitted data.
- A component kit is application code and has the same privileges as its host.
- Computed expressions, custom rules, and code actions are author-controlled code.

## Required controls

- Core does not provide an `eval`-based evaluator. Hosts that enable expressions must isolate execution,
  enforce time and memory limits, and use equivalent policy on client and server. Evaluators are synchronous, so the
  sandbox is an in-thread engine with its own interrupt and memory limit, not a Worker or an iframe
  ([A sandbox that fits](spec/09-actions.md#a-sandbox-that-fits)).
- Document CSS is limited to declarations that cannot escape the component rule or initiate fetching: each block closes every string and bracket it opens, and a component's key is escaped in its selector.
- A form with authored styling is drawn inside its own box: positions, margins, transforms and shadows cannot paint over the host page around it, and wider content scrolls inside. A kit popup that opens outside the form, as Material UI's lists and dialogs do, is not cut off. Inside its box a document still controls how the form looks and what it says, so a host that shows a form from another party labels it as such.
- Document URLs are restricted to schemes appropriate for navigation and media use. Image and decorative background properties permit http/https, relative paths, and base64 PNG/JPEG/WebP/GIF up to 2 MiB per image, recognised by the data's first bytes as well as its declared type. Embedded SVG and non-image data URLs are refused; linked SVGs use image contexts. Hosts control asset access and image CSP. Background URLs are escaped into React inline styles and never interpolated into stylesheet text.
- Validation and submission traverse bounded tree depth and bounded repeater rows. `loadDocument` refuses a document nested deeper than `MAX_TREE_DEPTH` (24), the depth the renderer, the designer and server rendering are tested to draw whole.
- Three checks do no repeated work as a document or a submission grows: a field's options are looked up once per form rather than once per row, literals are deduplicated without comparing every pair, and an effect's payload with a list longer than its limit of 10,000 values is refused without reading the list's items.
- A server uses `prepareDocument`, or composes the same checks. Server code validates the document, validates submitted value types and rules, checks required context,
  and stores only `submittedData` or `submittedAcross` output.
- Pattern validation must use an engine with bounded execution. JavaScript regular-expression heuristics
  are not a security boundary. Core bounds pattern source length, compiled program size, and input
  length, so validation work is linear in submitted text with a capped constant. Hosts must still cap
  request body size.
- A host that validates submissions against an exported JSON Schema must run its patterns with a linear-time engine such as RE2, for example through Ajv's `code.regExp` option. The export carries the author's patterns, and most JSON Schema validators run them with the language's own backtracking engine. Beside each it writes the form's 4096-character limit as `maxLength`, which bounds the answer and not the engine's work.

## Out of scope

WillowForms cannot make a malicious host application or component kit safe. It also cannot make author
code safe when a host executes it with access to page, network, filesystem, process, or secrets.

Security regression tests may contain representative hostile inputs. Runtime comments and public API
documentation should describe the enforced invariant without reproducing exploit payloads.
