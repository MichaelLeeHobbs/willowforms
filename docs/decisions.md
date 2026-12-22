# Current architectural decisions

This file records decisions that constrain future work. Historical implementation discussion remains
available in Git history.

## Product contract

The files in `docs/spec` define intended behaviour, except where an Accepted row in `docs/srs` says otherwise: the row wins. Status labels describe implementation state. A
change that alters intended behaviour updates the specification explicitly; implementation convenience
alone is not a reason to weaken the contract.

## Package boundaries

- Core has no React or component-library dependency and runs in Node and in the browser, so its source imports no Node built-in module.
- Designer chrome has no component-library dependency.
- Kits implement rendering and metadata without changing core or designer.
- Designer CSS does not style kit-owned elements.

## Document ownership

The component tree is the source of truth. Core owns document loading, migrations, structural
validation, normalization, immutable tree operations, and server-capable validation.

Invalid imported documents remain recoverable, but ordinary runtime code receives a canonical document.
Recovery is an explicit designer state rather than a requirement that every subsystem operate over
arbitrary values.

## Identity and data

Component `key` identifies a node. `dataKey` identifies submitted data and may repeat. Errors remain
keyed by component identity, with row addresses for repeated scope. Host context is separate from
submitted data and is never trusted when supplied by a request.

A `key` or `dataKey` matches `KEY_PATTERN`, an ASCII subset of JavaScript identifiers, because `computed` expressions name keys: a hyphen would make `first-name` a subtraction with no error. The grammar leaves out `.`, `[` and `]` because row addresses such as `items[2].name` use them as separators and parse unambiguously only while no key can hold one. Widening the key grammar to any of those three characters breaks row addressing.

## Author-controlled code

Core provides no evaluator. Hosts that enable computed expressions, custom rules, or code actions own
the sandbox, resource limits, and client/server parity. Actions return a closed list of effects; they do
not receive direct host capabilities.

Both evaluators are synchronous, and stay so for the beta (issue 678).

- An `Evaluator` runs while the form is drawn and inside `validateForm`. Making it asynchronous would make drawing and validation asynchronous for every host, including the many that enable no code.
- A sandbox that fits exists: a JavaScript engine compiled to WebAssembly, called in the page's own thread, with an interrupt handler and a memory limit. A host that enables expressions needs one anyway, so an asynchronous `ActionEvaluator` alone would not spare it that work.
- The cost is real. The browser's own ways to stop runaway code, ending a Worker or removing a cross-origin iframe, are asynchronous, so a host cannot use them here and ships an engine instead.
- The choice can be widened later without breaking a host: an asynchronous action runner would be a new optional prop beside `evaluateAction`.

Revisit it when a host needs a Worker for its actions.

## The pattern matcher

Core matches a `pattern` rule with `re2js` and imports it statically, so every page that draws a form carries it, about 46 KB gzipped. It stays built in for the beta, and a host cannot inject another matcher.

- An author's pattern runs against a respondent's answer on the server, so it must run in linear time. The browser's own `RegExp` backtracks, and a host that swapped it in to save the bytes would hand every author a way to stall its server.
- One matcher on both sides gives one verdict. A lighter matcher in the browser would accept answers the server refuses, or the reverse.
- Injection alone would save nothing. Core's default would still be a static import, so a smaller page needs a second entry point that leaves the matcher out, and a rule for what a `pattern` does without one.
- Loading it only for a form that has a `pattern` rule would make validation asynchronous for every host.

Revisit it when an integrator asks for a smaller page. The likely shape is that second entry point, with a `pattern` rule refusing to validate rather than passing when no matcher was given (issue 711).

## Compatibility

Document formats use ordered string versions and total migrations. Public package APIs receive an
explicit compatibility decision before release: [What is public](spec/12-api.md#what-is-public) lists every
exported name, a test keeps the list equal to the exports, and what the packages only share among themselves is
in `@willowforms/core/internal`, outside the promise. Removed or renamed public behaviour requires a
deprecation or migration once consumers can depend on it.

## Delivery

Changes should have one coherent outcome. Implementation, tests, specification status, examples, and
security documentation move together. Exact test totals and other vanity metrics are not maintained.
