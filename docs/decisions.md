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

## The designer's own words

A host can give the designer its interface in another language: menus, buttons, headings, hints, refusals, confirmations and what a screen reader hears (issue 801). English ships and is the default. The packages carry no other language, because a translation nobody here can read is one nobody here can keep right.

- One prop, `wording`, takes a language tag and a flat table of words. A table is data, so a translator can work on it without the code, and a host can load it from JSON. A function for each word was rejected: it cannot be sent to a translator, and every one is a place for a host's code to throw while the designer draws.
- A sentence is one entry with named places, such as `{component} moved up.`, never glued from pieces. Word order, case and gender differ between languages, so a value is a name, a number, or text quoted from elsewhere such as a search or an error, and never a clause. Where English could reuse a clause, each case has its own sentence.
- An entry that counts something takes plural forms by their `Intl.PluralRules` names, because a language can need up to six. A plain string is accepted too, for a language that needs one.
- A word the host left out shows in English, marked `lang="en"` where the mark covers nothing else, so a screen reader pronounces it as English. A missing word is not an error: the next release adds words, and a host must be able to upgrade before its translator is done.
- Interface text stays data until it is drawn. A message already on screen is therefore reworded when the language changes, and the language of each part is known where it is drawn.
- Names from the kit, the author's own text, validation messages, CSS, JSON, event and rule keys are not the designer's words. The kit names its components in its own language, which it declares, or a host replaces them ([below](#a-kits-names)).
- The keys of the table are promised to hosts. The English sentences are not: they improve between releases.

Revisit the shape when a host needs a word that depends on more than one count, or asks for a check of a table it loads from JSON.

## A kit's names

A host shows a kit's component names, property labels, hints and choices in another language with `withKitNames(kit, { language, names })`, a table of the same shape as `wording`. [The kit contract](spec/02-kit-contract.md#a-kits-names-from-a-table) states the keys.

- It is a function in core, not a prop of the designer or a table in each kit. A kit is data, so a renamed one works wherever a kit does, and a host's own kit gets the same as the shipped ones.
- The English table is read from the definitions by `kitNames`. A second list in each kit would drift from the first.
- A key is made from a component's type, a property's name and a choice's value. Those are in saved forms already, so they cannot change. Keys made from the English would change with it.
- A property most components share has one key, so Label is translated once. A shared key never covers a component whose own text differs: it would show a wrong name, in the right language, where English marked as English is only untranslated.
- A name left out keeps its language as a mark on its definition that only the designer reads. A public field was rejected for now: a property would need two, for its label and its hint, and the type of a choice is the author's choices too. A field can be added later, and could not be taken away.
- The text a new component starts with is in the author's language, as the designer's own starter text is. It goes in `initialProps`. Translating `defaultProps` would change what a saved form that omits a property shows: in the form, for a kit that draws from them, and in the Inspector alone for the shipped kits, which would then disagree with the canvas.

Revisit it when a host needs a new component's text in the form's language, or asks for a check of a table it loads from JSON.

## Compatibility

Document formats use ordered string versions and total migrations. Public package APIs receive an
explicit compatibility decision before release: [What is public](spec/12-api.md#what-is-public) lists every
exported name, a test keeps the list equal to the exports, and what the packages only share among themselves is
in `@willowforms/core/internal`, outside the promise. Removed or renamed public behaviour requires a
deprecation or migration once consumers can depend on it.

## Delivery

Changes should have one coherent outcome. Implementation, tests, specification status, examples, and
security documentation move together. Exact test totals and other vanity metrics are not maintained.
