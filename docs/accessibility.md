# Accessibility

What has been checked, how, and what is still missing. The point of writing it down is that "we care
about accessibility" is not a claim anyone can verify, and most of what follows is enforced by tests
rather than by intention.

Target is WCAG 2.2 AA. It is not met yet: [the WCAG 2.2 AA analysis](accessibility-conformance.md) judges the designer and the standard kits against each criterion and lists the gaps found.

## Ordinary authoring properties

Authors configure labels, help text, validation, image alternative text, and action or region names. Kits generate the semantic markup, IDs, and accessibility associations on the intended controls. There is no planned generic ARIA or HTML attribute editor. The [kit acceptance requirements](spec/02-kit-contract.md#accessibility-from-ordinary-properties) define the cross-kit audit still to complete; this scope decision is not a claim of full conformance.

## Enforced by tests

These fail the build, not a review.

| Check                                                                                                                             | Where                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Contrast for both stylesheets, in both themes                                                                                     | `test/contrast.test.ts`                                                              |
| Placeholder contrast in the designer's panels, in both themes                                                                     | `e2e/palettes.spec.ts`                                                               |
| Placeholder contrast in both kits' fields, in both themes                                                                         | `e2e/kit-placeholders.spec.ts`                                                       |
| Resting field outlines, an off Switch and Alert icons at 3:1 in the Material UI kit, and a host theme's own colours kept          | `packages/kit-mui/src/RestingTheme.test.tsx`, `e2e/kit-mui-resting-contrast.spec.ts` |
| A field's autofill purpose, stated by both kits and accepted by axe                                                               | `test/autofill.test.tsx`                                                             |
| Long field labels in both kits, tree rows and the form's name wrap rather than being cut, the last two with WCAG text spacing too | `e2e/cut-text.spec.ts`                                                               |
| The designer's focus ring on every control Tab reaches: wide, phone, JSON dialog and Preview                                      | `e2e/designer-focus.spec.ts`                                                         |
| Selected, pressed, current-tab and drop states, the divider's grip, a Switch and a Progress bar under forced colours              | `e2e/forced-colors.spec.ts`                                                          |
| A phone Preview's row and its drawer: focus in and back, Escape, no control lost, 44px targets, text at twice its size, and axe   | `e2e/phone-preview.spec.ts`                                                          |
| A drop line's end caps, which tell it from a border without colour                                                                | `e2e/tree-drag.spec.ts`                                                              |
| Every button in the designer shell has an accessible name                                                                         | `packages/designer/src/panels/Tree.test.tsx`                                         |
| Every form control in the shell has a label                                                                                       | same                                                                                 |
| Landmarks carry accessible names                                                                                                  | same                                                                                 |
| One tab stop for the whole structure tree                                                                                         | same                                                                                 |
| Arrow-key navigation and keyboard moves                                                                                           | same, plus `packages/designer/src/keyboard.test.ts`                                  |
| The live region is polite, is a status region, and repeats identical messages                                                     | same                                                                                 |
| Every Remove in a nested condition has its own name, so a group's differs from its children's                                     | `packages/designer/src/panels/Properties.test.tsx`                                   |
| Two rules of one kind are numbered, so their Removes have their own names                                                         | `packages/designer/src/panels/Rules.test.tsx`                                        |
| Each rule is a group named for the rule, so its Message or Apply when is told apart from another rule's                           | `packages/designer/src/panels/Rules.test.tsx`                                        |
| Each action, code action and nested condition is a group with its own name                                                        | `Actions`, `FormSettings` and `Properties` tests beside them                         |
| A kit's hint, a missing-text warning and the empty Show when note describe the control they sit beside                            | `packages/designer/src/panels/Properties.test.tsx`                                   |
| Inspector tabs are a real tablist with roving tabindex and arrow keys                                                             | `packages/designer/src/panels/Rules.test.tsx`                                        |
| axe-core over the whole designer in twelve states                                                                                 | `test/a11y.test.tsx`                                                                 |
| Focus really lands where it should, in a real browser                                                                             | `e2e/keyboard.spec.ts`                                                               |
| The JSON dialog is modal, traps focus and closes on Escape                                                                        | `e2e/document.spec.ts`                                                               |
| Conditional required state, translated help, and error recovery in both kits' repeated fields                                     | `test/kit-required.test.tsx`                                                         |
| Translated repeater help, error recovery, and unique description IDs across two forms                                             | `test/kit-descriptions.test.tsx`                                                     |
| Labels and messages kept in their own form across two server-rendered roots                                                       | `e2e/two-roots.spec.ts`                                                              |
| Both runtime catalogues in light and dark mode, browser axe checks, and repeated-field focus order                                | `e2e/runtime-accessibility.spec.ts`                                                  |
| A focus indicator at 3:1 against its unfocused state on every control Tab reaches, in both catalogues                             | `e2e/runtime-accessibility.spec.ts`                                                  |
| An Alert names its severity in translatable text a screen reader reads and the page does not draw                                 | `test/kit-contract.test.tsx`, `e2e/kit-alert-severity.spec.ts`                       |

Two designer axe states use the MUI kit. A separate audit renders both complete runtime catalogues in light and dark mode, with labelled inputs, placeholders, card and alert titles in every severity, informative images, navigation, and populated repeated rows. The catalogue is the playground's unlisted `?example=catalogue`, so a contrast run on the playground reaches the same screen. The audit makes the window tall enough that the preview does not scroll, because axe does not measure the contrast of text outside the designer shell's box, which clips or scrolls what does not fit, and it fails if axe never reached a card or alert title. axe does not measure placeholders, so `e2e/kit-placeholders.spec.ts` measures both kits', focused and, in the HTML kit, at rest too, because MUI hides a placeholder under a label resting in the field. That browser audit enables all axe rules tagged for WCAG 2.0–2.2 A/AA; it also checks repeated-field descriptions and keyboard focus order. A second pass tabs through each catalogue and compares a screenshot of every control it reaches with the same spot before anything in the form had focus; it fails a control whose focus turns fewer pixels to 3:1 against the unfocused form than a one-pixel ring round it would (the comparison WCAG 2.4.13 makes, though 2.4.13 asks for twice that area). It fills the fields first, so a label that floats on focus does not count, and it checks each control unchecked, at both densities. MUI's own indicators, a faint ripple and a primary border notched by the label, fall short of that, so the MUI kit rings its buttons, checkboxes, radios and switches in the theme's text colour and turns a focused field's border to it. Links keep the browser's own ring, and a host theme that turns on MUI's `focusVisible` option gets MUI's ring instead of the kit's.

Every other browser axe run goes through `audit` in `e2e/harness.ts`. It runs its rules at the test's own window size, so rules that depend on layout, such as scrollable regions, see the screen people get. axe reports text that a scrolling or `overflow: hidden` box clips in none of its lists, so `audit` then grows the window until nothing in or round its target scrolls (`showWhole`), runs the colour-contrast rule again, and puts the window back. It fails when that run never measured the lowest enabled, visible text in each element of its target that has text; an unmeasured line counts only where axe cannot see what a person does: MUI's dark Paper gradient, and an invisible element laid over text. The example gallery stops growing at 880px, so its audit scrolls the gallery a screenful at a time instead. axe also does not model the top layer: it reads the chrome behind a modal `<dialog>` as covering every line in it and measures none of them, so `audit` gives an open modal dialog a z-index for the run, which changes nothing on screen.

The dialog row is in a browser and not in the axe pass on purpose. jsdom has no `<dialog>`, so
`test/setup.ts` polyfills `showModal()` as `this.open = true`: there is no top layer, no inert
background and no `::backdrop` there, and the properties this document credits to the browser are
exactly the ones that environment cannot provide.

## Contrast

Measured from the stylesheets themselves, so a token change that breaks a ratio fails CI. Lowest
measured value in each palette:

| Palette         | Lowest ratio | Pair                                     |
| --------------- | ------------ | ---------------------------------------- |
| Designer, light | 3.32:1       | control border on the well, needs 3:1    |
| Designer, dark  | 4.22:1       | control border on the panel, needs 3:1   |
| HTML kit, light | 4.24:1       | warning stripe on the surface, needs 3:1 |
| HTML kit, dark  | 4.15:1       | field border on the field, needs 3:1     |

Each row is the lowest pair the suite asserts in that palette. The designer rows measure control boundaries, which require 3:1. Designer muted text on the light well measures 4.93:1; primary button labels measure 6.91:1 light and 8.53:1 dark, against a 4.5:1 text requirement.

`test/contrast.test.ts` records every measured pair and compares the minimum in each palette against this table, so changes to the theme cannot silently invalidate the reported minima.

## Keyboard

The Tree and panels are the supported keyboard authoring interface: palette buttons add components, the Tree selects and rearranges them, and the panels edit their properties. Canvas and Tree selection stay synchronized. Direct keyboard selection of rendered canvas nodes is outside scope. The form's own controls remain keyboard-operable in Preview, and equivalent authoring operations, clear focus, and understandable announcements remain requirements.

| Key                                            | Does                                                                                                                 |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Arrow up / down                                | Move through the structure tree, stepping into containers                                                            |
| Arrow right / left                             | Into the first child, out to the parent                                                                              |
| Home / End                                     | First and last row                                                                                                   |
| Alt + arrow up / down                          | Reorder among siblings                                                                                               |
| Alt + arrow right                              | Move into the container above                                                                                        |
| Alt + arrow left                               | Move out one level, landing after the parent                                                                         |
| Enter / Space                                  | Select the focused row; moving focus to a row selects it too                                                         |
| Delete / Backspace                             | Remove the focused component                                                                                         |
| Ctrl or Cmd + D                                | Duplicate the focused component, beside itself                                                                       |
| Ctrl or Cmd + Z, Shift + Z, Y                  | Undo and redo                                                                                                        |
| Escape                                         | Clear the selection, or abandon a drag                                                                               |
| Arrow left / right, Home, End on any tab strip | Move between tabs, wrapping at either end; the arrows follow the layout, so left is next in a right-to-left designer |

Drag and drop is a pointer gesture with no standard keyboard equivalent, and WAI-ARIA does not define
one. The Alt-plus-arrow moves are the outliner convention from editors and file trees, chosen because
people already know it, and the Tree tab names the keys above its rows. Without them, every rearrangement in this designer would need a mouse.

Nothing needs a drag either (WCAG 2.5.7). Buttons below the tree make the same four moves for the selected component, the canvas toolbar offers Move up and Move down, and each pane ends in Narrower and Wider buttons.

Removing something never drops focus. After a rule, an action, a condition, a choice, a language or a code action is removed, focus goes to the next one's Remove button, or the one before, or the control that adds one. When that control is disabled, focus goes to another one in the list or around it. After Reset or Remove image it goes to the property's own editor, and after Clear value to the value. A button that has nothing left to do, such as Undo after the last step, is dimmed but keeps focus.

## Screen readers

- The structure tree is a real `role="tree"` with `aria-level`, `aria-selected`, and `aria-expanded`.
- Each palette group is a `role="group"` named by its heading.
- The inspector is a real `role="tablist"`, with panels and tabs pointing at each other in both
  directions.
- The JSON editor is a native `<dialog>` opened with `showModal()`, so focus trapping, Escape, the inert
  background, and the backdrop come from the browser rather than from code that has to be maintained.
- A polite live region announces canvas selections, keyboard moves, refused moves, additions,
  duplicates, and removals, from the tree, the palette and the canvas selection toolbar alike, and a pane's width after Narrower or Wider. Tree navigation is deliberately not announced there: focus lands on the row, which a screen
  reader reads on arrival, and a second announcement would say everything twice.
- Identical consecutive announcements get a zero-width space appended, because an unchanged live region
  is never read out and a second identical move would otherwise be silent. The clipboard notes in the
  JSON dialogs, Preview's action note, and a refused language, code action name or image do the same.
  The JSON dialog inserts its list of errors again instead. Leaving an invalid field without editing it
  repeats nothing.
- The designer's own text is marked with the language it is in, so a page in another language does not have it read out with the wrong pronunciation. That is `en`, or the language of the [words a host supplies](spec/12-api.md#the-designers-own-words). Text a host left out stays in English and is marked `lang="en"`, except where it is the accessible name of an element with other content. The form on the canvas and in Preview declares its own language, and so do the form's own words in its name, in the tree and in the fields an author writes them in, other than JSON: text properties, choice labels, rule and action messages, and translation boxes. Names from a kit are marked with the [language the kit states](spec/02-kit-contract.md#the-language-of-a-kits-names), or as English when it states none. A name a host left out of [a table for the kit](spec/02-kit-contract.md#a-kits-names-from-a-table) keeps the kit's earlier language. The form's words, or a kit's, inside one of the designer's sentences, an announcement or a list to choose from are read in the interface's language.

## Kits own their own accessibility

The renderer knows nothing about the markup a kit produces, so it cannot supply labels or error wiring.
The shipped kits associate labels with the intended controls or groups, set `aria-invalid` on failing controls, and point `aria-describedby` at a message element that always exists. The message receives `role="alert"` when it contains an error. Interactive elements retain a visible focus indicator. The ordinary-property acceptance table covers both individual controls and named groups; it does not require every control to use the same markup structure.

The message element is rendered even when empty so that `aria-describedby` never points at a missing
node, which is why an error appearing later is picked up rather than ignored.

## What the audit caught

Worth recording, because it is the argument for having one. axe found a serious-impact violation the
hand-written tests could not: the properties panel marked a modified field with
`<span aria-label="Modified">`, and ARIA prohibits `aria-label` on an element with no role. A screen
reader ignored it completely. It looked handled and announced nothing. The dot is now decorative and the
word is visually hidden text inside the label.

## Known gaps

These are gaps in what has been verified, plus a few in the product. [The WCAG 2.2 AA analysis](accessibility-conformance.md#the-gaps) lists the criteria the product is known not to meet.

- **The full ordinary-property acceptance audit is incomplete.** Existing checks cover several label, description, required/invalid, and error behaviors. The [kit contract](spec/02-kit-contract.md#accessibility-from-ordinary-properties) additionally requires checking the applicable cases across both kits, translations, repeated rows, and multiple rendered forms, plus browser focus and screen-reader behavior.

- **The automated audit cannot see layout.** axe-core runs over the designer in twelve states: at rest,
  with a component selected, on the Rules, Actions, Settings and Style tabs, with a condition being
  edited, in validated preview, with both panes collapsed, with the JSON dialog open, and, with the MUI
  kit on the canvas, at rest and in validated preview. jsdom has no
  rendering engine and no canvas, so `color-contrast`, `target-size`, `scrollable-region-focusable` and
  `label-content-name-mismatch` are disabled by name rather than reporting nothing useful. Any other rule
  axe cannot decide fails the audit. Contrast is covered separately by computing the ratios from
  the stylesheets. The runtime catalogue now has a separate browser audit; the designer states still need equivalent browser coverage.
- **No screen reader has actually been used.** Everything above is verified from the DOM and from the
  spec, which catches wiring mistakes but not awkward phrasing or a confusing reading order.
- **A required Repeater is marked for the eye only.** Its label carries the asterisk, but `aria-required` is not allowed on a `group`, so a screen reader learns that the list is required from the error, not before.
- **Reduced motion is only partly handled.** Both kits stop an indeterminate Progress, the MUI kit the pulse on a focused button, checkbox, radio or switch, and the HTML kit its Switch's transitions (`e2e/reduced-motion.spec.ts`). Material UI's own short transitions, such as a label moving up, still run unless the host's theme stops them. The designer chrome has none, because nothing in it animates; the moment something does, that
  is the first thing to write.
- **No skip link** past the palette to the canvas.
- **Forced colours are checked by emulation only.** `e2e/forced-colors.spec.ts` runs the forced colours that Chromium and Firefox emulate. Nobody has used the designer in Windows High Contrast.
