# Canvas

**Status: built.** Selection, hover, drag and drop, an empty-state guide, hidden-selection feedback, and the selection toolbar are built. The Tree and panels are the supported keyboard authoring interface. Direct keyboard selection of rendered canvas nodes is outside the product scope.

The canvas renders the real form renderer, not a design-time approximation. What is on screen is
literally what ships, which is the only way a WYSIWYG builder stays honest as a kit evolves.

## Finding a component in the DOM

Every rendered node carries `data-fs-key` and `data-fs-type`, because every kit renderer spreads
`nodeProps`. That attribute is the only link from a DOM element back to a document node, and everything
below is built on it. See [02-kit-contract.md](02-kit-contract.md#the-one-obligation).

Hit-testing is `event.target.closest('[data-fs-key]')`. A kit component that forgets `nodeProps` cannot
be selected, moved, or dropped near.

## Selection

**Status: built.**

Clicking a component selects it. A solid frame labelled with the component's palette name marks the selection; a dashed outline
follows the pointer. Both are absolutely positioned siblings measured from the target's
`getBoundingClientRect`, never wrappers, so nothing about selection can disturb the kit's layout.

Clicking the canvas outside the root clears the selection. Escape does the same.

### A click is a selection gesture, not an interaction

While editing, the canvas handles `mousedown`, `pointerdown`, `click` and non-navigational `keydown` in
the capture phase, before the kit's components see them.
Selecting a field never focuses it, toggles a checkbox, or opens a select.

Both halves of that are needed and they do different jobs:

- `preventDefault` cancels the browser's own action: on `mousedown` that is focus, and on `click` it is
  ticking a checkbox, which cancelling the `mousedown` does not stop.
- `stopPropagation` keeps the event from reaching the kit's handlers, which stops a component opening.

Cancelling only the default was not enough. Material UI's Select opens from an `onMouseDown` on an
element _inside_ the one carrying `data-fs-key`, and a React handler already holding the event does not
care that its default was cancelled. Clicking a Select opened its dropdown until an end-to-end test in a
real browser caught it — a synthetic event dispatched at the outer element never reached the handler, so
every manual check had passed.

Preview mode hands the form back its own events untouched.

### One CSS rule reaches into kit components

```css
.fs-canvas__surface:not(.is-preview) [data-fs-key] {
  pointer-events: auto;
}
```

MUI sets `pointer-events: none` on a disabled Button, and a kit may do the same on any disabled control.
Without this, that component cannot be clicked and the click silently selects its parent instead, which
is worse than nothing happening. It restores hit-testing only, only while editing, and only on elements
the designer marked. It makes no appearance decision: it restores a default that a kit or the canvas
took away. That is the bar any future exception has to clear; the only other one is the scrollbar reset
in [11-theming.md](11-theming.md#scrollbars).

A browser also sends no click from a disabled control, whatever its CSS. So on the canvas the release of a press on one selects its component, as a click would.

### Selection toolbar

**Status: built.** A small toolbar on the selection frame: move up, move down, duplicate, add a sibling, and remove. It is omitted on the root, which has no siblings to sit among and cannot be removed; buttons that all refused would be worse than no toolbar.

**Moving needs no drag.** Move up and Move down make the same moves, and the same announcements, as Alt and an arrow in the tree. Move in and Move out are below the tree only, because five buttons already pass the width of a narrow component. There the toolbar is moved along so that all of it stays on the canvas. A button at the end of its range is dimmed but keeps focus, so that the next key press still reaches the designer.

**Duplicate and add-a-sibling are different actions**, which is why both are there. Duplicate copies the
component's configuration, so it means "another one set up like this". Add-a-sibling instantiates the
same type with its defaults, so it means "another one of these". The second is the commoner intent and
the palette is the only route to it otherwise, which makes you aim at a drop target to say something
simple.

`Ctrl`/`Cmd` + `D` is the keyboard route to duplicate, from the tree.

### The canvas cancels events, including its own

The toolbar sits inside `.fs-canvas__surface` so it can be positioned against the frame, which puts it
inside the capture-phase handlers that stop a click operating a kit component. Those handlers exempt
anything inside `.fs-selection`.

Without the exemption the canvas swallowed its own toolbar's clicks. The buttons then read as dead
rather than broken, which is the failure mode this project treats as worst, and no unit test could see
it: the handlers are real DOM capture and the frame's `pointer-events` is layout. It took a browser.

Duplicate re-keys the copied subtree, because every key is unique within a document. An earlier draft of this
section guessed it would key a copy the way `instantiate` keys a new component, from the type. That is
wrong for a copy: it renames `emailAddress` to `textField7` and throws away the only part of the name a
form author chose. A copy is keyed from the original's name instead, with a trailing number stripped
first so a copy of `website2` is `website3` rather than `website22`. Each key is reserved as it is
generated, or a container holding two `textField` children produces a copy whose children collide with
each other.

## Drag and drop

**Status: built.** Pointer events throughout, so it works on touch and adds no dependency. HTML5
drag-and-drop was rejected: no control over the drag image, and close to unusable on touch.

### What can be dragged where

| From    | To     | Result                 |
| ------- | ------ | ---------------------- |
| Palette | Canvas | Insert a new component |
| Canvas  | Canvas | Move                   |
| Tree    | Tree   | Reorder or reparent    |
| Canvas  | Tree   | Move                   |
| Tree    | Canvas | Move                   |

A move between the canvas and the tree is deliberate. The tree is where a component goes inside a container the canvas makes hard to aim at, and the canvas is where it is placed by sight, so a drag may start in either and end in the other. The drop resolves against whichever one is under the pointer at release, exactly as a drag that began there would, and Escape abandons it the same way. Pressing a tree row starts no text selection, so a drag out of the tree does not sweep a highlight across the page. The keyboard route to the same moves is the tree's Alt and arrow keys; see [accessibility.md](../accessibility.md#keyboard).

Palette to tree used to work and no longer can: the two are on separate tabs in the left pane, so they
are never on screen at the same time. The drop zone still exists and would resolve correctly if they
were. See [04-shell.md](04-shell.md#tabbed-left-pane).

### The threshold

A press becomes a drag only after the pointer travels four pixels. Below that it is a click, and the
click handler runs normally. Above it, the click that would follow the release is swallowed.

Without this, palette entries could not both add on click and drag onto the canvas.

### Resolving a drop on the canvas

Pure arithmetic over measured rectangles, in `dnd.ts`, with no DOM access. That is not tidiness: jsdom
has no layout engine, so this is the only way any of it can be tested at all.

1. The innermost **container** under the pointer becomes the parent.
2. Its children are compared against the pointer along whichever axis they are laid out on.
3. The axis is **inferred from where the children actually are**, not from a prop name. A kit is free to
   call its direction property anything, or to use a grid and have no property at all.
   Side by side, the first child sits at the container's start, read from its computed `direction`: on
   the right in a right-to-left container, where the bar before a child is drawn at its right edge.
4. The dragged node and its whole subtree are excluded, so nothing can be dropped inside itself.

A drop bar has a round cap on each end, and a tree's drop line one at its start, so its shape and not only its colour tells it from a component's border. An empty container is outlined rather than showing a bar.

### Resolving a drop on the tree

Different arithmetic, because tree rows do not nest the way canvas boxes do: a row covers only itself and
its children are separate rows below it, so "innermost container under the pointer" is meaningless.

A row's top and bottom bands reorder among siblings. The middle band drops _into_ the row when it is a
container, and otherwise falls back to the nearer edge, so a leaf row never swallows a drop.

### An index means two different things

Drop resolution measures slots in a list with the dragged node filtered out, and what that slot means
depends on where the node came from.

Reordering **within** a parent, the slot is already right: `moveNode` removes before it inserts, so the
list it inserts into is the filtered one. Measuring against the list that still contains the dragged node
put every downward reorder one position too far.

Coming from **another** parent, the node was never among these siblings, so the slot has to be translated
back into the real children list. `documentIndex` picks between the two, and the distinction is easy to
lose: an earlier draft of this section stated only the first case, which reads as a rule that would break
the second.

### The controller tells the zone what is being dragged

The drag controller passes the dragged key into each zone's resolver rather than each zone reading it
from React state. A resolver registered from an effect closes over state that can be a render behind, and
a tree zone that believed nothing was being dragged failed to exclude it from its own sibling list.

### Release

On release the controller asks each zone, in turn, where the drop lands. The first to claim it wins.

A zone claims only a point over the part of it that shows: not one past the edge of whatever scrolls or clips it, and not one under a drawer or the tree's own move buttons. So the canvas and the tree are never both under the pointer, even in a narrow shell, where the tree's drawer lies over the canvas, and a release over the toolbar, a tab or the other pane leaves the form unchanged. The drop indicator follows the same rule, so a drop lands where it showed.

Zones measure the DOM **at release**, not from the snapshot the indicator uses. That one is taken only once a drag has begun and React has drawn it, so a quick flick from the palette followed by an immediate release would find none, or one from before the last scroll.

Escape abandons a drag. The release that follows is not treated as a click.

## Fixed canvas sizes

The viewport controls include **Fixed size** alongside Desktop, Tablet, and Mobile. Letter, Legal, A4, and A3 presets offer portrait and landscape orientations; Custom accepts width and height from 100 to 10,000 CSS pixels. Paper dimensions use 96 CSS pixels per inch, rounded to whole pixels. A visible page outline fixes the width and indicates the intended height. Content beyond that outline remains visible and editable; this is a layout guide, not pagination, clipping, printer margins, or print output.

The selected size is an authoring view preference, retained while switching viewport modes in the mounted designer. It does not change the document, answers, or undo history. The simulated CSS device follows the fixed width using the existing mobile/tablet/desktop breakpoints; selecting a device in Style returns to that device's viewport. Actual printing and persistent print settings remain future work.

## Preview

Example completion buttons use the [Preview action demonstration](09-actions.md#submission-and-preview): check all declared pages, reveal errors, and report simulated submissions without sending or saving data. The renderer's host event contract remains unchanged.

**Status: built.** Toggles the canvas between authoring and using the form. In preview the kit's
components receive their own events, data is collected, and Validate runs the real rule engine. Field errors appear beside the affected controls. Validate checks every declared page and shows the note a `validate` action shows. A form whose step list reaches `MAX_CONTEXT_VALUES` may name pages Preview never checks, so, as the [server recipe](08-validation.md#server-parity) refuses it, Preview says so and neither reports the answers valid nor simulates a submission. It stays on a page that has an error, and otherwise selects the first page that has one. The note goes when an answer or a component changes. The **Form data JSON** button opens a read-only modal showing the current Preview answers, using the same data object supplied to the form renderer. It preserves data keys, nested repeater arrays, and JSON value types without adding document metadata or synthesizing unanswered fields. Copy JSON and Select all support sharing the output; a refused clipboard request selects the text and explains how to copy it manually. Escape or Close returns focus to the trigger. Viewing or copying the output does not validate, submit, or change the form. The optional **Diagnostics** toggle exposes keyboard-scrollable Data and Errors views; these are hidden initially and whenever Preview is entered again. Preview temporarily hides authoring panels and restores the author's desktop panel preferences on return to editing. Answers survive this mode switch, and turning Preview on or off leaves focus on its button. A change of page moves focus to the step switcher, and a button that finds errors moves it to the first one: see [the step switcher](#the-step-switcher).

The same `validateForm` that a server would call. See [08-validation.md](08-validation.md#server-parity).

## A conditional component on the canvas

**Status: built**, after shipping broken. Conditions were the last phase's flagship: a closed vocabulary,
evaluated in core, with a picker in the panel. An author could express one, and then could not see the
component they expressed it on.

The mechanism was three shipped decisions meeting, each defensible alone:

1. The canvas renders through the same `FormRenderer` in edit mode as in preview, with the same `data`,
   which Preview changes and editing is not meant to.
2. While editing, a click is a selection gesture, so pointer events are swallowed in the capture phase
   before the kit's components see them. The author cannot type into a field to satisfy a condition.
3. `isVisible` returned false, so the node was absent from the DOM. `measureTree` skips what did not
   render, so nothing could be dropped into it either.

Set `renderWhen` on a field and it left the canvas. It was still a row in the tree, so it could be
selected and its properties edited, but it could not be seen, positioned, or dropped into. The repository
already knew half of this: the canvas tests read the tree rather than the canvas precisely because "a
node hidden by `renderWhen` is a row here and no element there", written as a testing caution without
anyone noticing it described an authoring hole.

**Editing and preview now disagree about this, as they already disagree about events.** `FormRenderer`
takes `revealHidden`; the canvas passes it while editing and never in preview. A revealed node carries
`data-fs-hidden="true"`, and its children come with it, or a conditional container would still be a hole. They carry
`data-fs-hidden="true"` too, because a person filling in the form would not see them either.
Arranging a form means arranging every component in it, including the ones a given user will not see;
showing what a user sees is what Preview is for.

Validation is untouched. `validateForm` calls the same `isVisible`, so this changed what is drawn and
never what is checked.

The selected component's overlay says **Hidden in preview** when its own visibility or an ancestor's visibility hides it. The marker belongs to the designer overlay and does not alter kit styling. Unselected hidden components remain visible while editing.

### The step switcher

**Status: built.** The canvas supplies `context.step`, and a bar control chooses which step it names. The
steps come out of the document — `contextValues(root, 'step')` reads the names its conditions compare
that path against — so a form with fewer than two steps gets no control and an ordinary form is
unchanged. One step is a form, not a wizard: a switcher with a single entry is furniture.

In Preview, changing pages through Next, Back, Validate, an action, or the step switcher scrolls the canvas to the top and focuses the step switcher. The selected page is announced by its native select, and keyboard users can continue into the new page's controls. Editing answers preserves the current scroll position and field focus.

Preview opens on the first step in form order, or on a step picked in the switcher while editing. Leaving Preview forgets the step it was showing.

A click whose action checks the answers and finds errors on the page already showing focuses the first question with one, through the renderer's [`focusFirstError`](12-api.md#moving-to-the-first-error). A link within the page still changes the address, and once the browser has followed it the question, or the step switcher when the check changed the page, has focus again and is back in view. Validate leaves focus on its own button, or on More when [a narrow layout](04-shell.md#narrow-layouts-and-preview) holds the button in the drawer More opens, and a check raised by a change leaves the author in the field.

Only `step`. The rest of a host's context is not knowable here, and inventing values would be worse than
showing none, so a condition reading `user.role` on the canvas still reads as missing. Editing draws the
component regardless, which is what keeps that from being a hole.

## Gaps

**Empty state — built.** A document whose root has no children shows a guide to adding components and using the keyboard-accessible tree. The guide is absent in preview.

**Keyboard authoring.** The Tree selects, rearranges, duplicates, and removes components; palette buttons and property panels complete the keyboard workflow. Tree and canvas selection stay synchronized. Direct selection of rendered canvas nodes remains a pointer interaction, and a second keyboard selection system is not planned. This does not relax keyboard access to authoring operations or to the form's native controls in Preview.

**Mid-drag scrolling — built.** Scrolling or resizing the canvas or the tree refreshes its measured drop candidates and their origin, even when the pointer is stationary, and whether or not the window itself changes size. Release still measures afresh.
