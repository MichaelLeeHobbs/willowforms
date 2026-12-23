# Designer shell

**Status: built.** The layout, the toolbar, the keyboard map, the scrollbars, viewport simulation,
collapsible panes and the tabbed left pane are all built.

The shell is everything around the canvas: the panes, the toolbar, and the rules for what has focus.

## Layout

Three panes under a toolbar. **Status: built.** The diagram describes the current layout.

```
┌──────────────────────────────────────────────────────────────────┐
│ toolbar                                                          │
├────────────┬────────────────────────────────────┬────────────────┤
│ left pane  │ canvas                             │ inspector      │
│            │                                    │                │
│ Components │  ┌──────────────────────────────┐  │ Properties     │
│ Tree       │  │ the form, as the kit renders │  │ Style          │
│ Settings   │  │ it                           │  │ Actions        │
│            │  └──────────────────────────────┘  │ Rules          │
└────────────┴────────────────────────────────────┴────────────────┘
```

The left pane has Components, Tree, and Settings tabs. The inspector has Properties, Style, Actions, and Rules tabs. Toolbar controls and a pane's tabs wrap when space is limited, a tab holding the width its label takes in bold so that choosing it moves no tab, the palette lists components in one column where two would not hold their names, long form names truncate, and scrolling stays within the designer's panes and canvas, except in a short window (below). When the toolbar has less than 560px inside its padding, the viewport switch fills the rest of whichever row it wraps onto, and its four buttons are at least 40px tall so they are easy to tap.

Both side panes start at `--fs-panel-width` (288px). Each desktop pane can be resized independently between 240px and 560px using the divider beside the canvas. The canvas retains at least 320px; panels temporarily shrink when necessary without overwriting the user's preferred widths. Narrow layouts continue to use drawers.

### Resizable panes

Widths are browser view preferences, stored under `willowforms.designer.panel-widths.v1` in local storage and shared across forms and kits on the same origin. They never enter form JSON or document undo history. Invalid preferences are ignored, and unavailable storage leaves resizing functional for the session. Drag completion, keyboard changes and clicks on Narrower or Wider save the preference; canceled drags do not.

Each divider carries a grip drawn at 3:1 or more against it, which shows that it can be moved. The dividers are focusable vertical separators with names, panel references, and current/minimum/maximum widths announced in pixels. Left/Right moves the divider by 10px, or 40px with Shift, the way the arrow points in a right-to-left host too. Home/End selects the available minimum/maximum. Escape cancels an active drag without clearing the selected component. Enter or double-click restores the host's default width for that panel. Narrower and Wider at the end of each pane change it by 40px a click, within the same limits, for whoever cannot drag. The existing collapse buttons remain separate; collapse and Preview preserve saved widths, and hidden panels have no resize handle.

**Short windows.** The panes and canvas are never shorter than 320px, or than the shell when that is less. When the toolbar leaves them less, as at 400% zoom, the shell scrolls as a whole, so the toolbar moves out of the way of the canvas.

The full-screen demo keeps overflow inside the panes and canvas rather than scrolling the document. A
pane grip is 15px including its one-pixel divider, so its 14px glyph fits inside the border box instead
of adding a fractional pixel of page overflow.

### Collapsible panes

**Status: built.** A grip on the outer edge of each pane collapses it, and the canvas takes the space.
Collapse state is per pane and is not part of the document: it is a view preference, and putting it in
the document would mean two people editing the same form disagree about what it looks like.

Per pane rather than one shared flag, because hiding the palette to see a wide form and hiding the
inspector to see the tree are different intentions.

**The grip sits outside the pane it controls.** Inside, it would be a one-way door: collapsing the pane
would take the control that reopens it with it. The chevron points the way the pane will move.

A collapsed pane is `hidden` and explicitly `display: none`, so it leaves both layout and the
accessibility tree rather than becoming a region a keyboard can still land in. `test/a11y.test.tsx` and
the browser layout suite audit that state.

### Tabbed left pane

**Status: built.** The palette and the structure tree were stacked in one scrolling column, so a form
with thirty components pushed the palette out of reach: the thing you reach for most often was the thing
furthest from the top. They are tabs:

| Tab        | Holds                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| Components | The palette, searchable and grouped                                                    |
| Tree       | The structure tree                                                                     |
| Settings   | Form name, form density, languages and their direction, default language, code actions |

Settings has moved out of the inspector, where it was a third tab called Form. It belongs to the
document, not to whatever is selected, and putting it beside per-component properties was a convenience
that made the panel mean two things.

**One consequence, and it is a real loss.** A component could be dragged from the palette straight into
the tree, which is how you put something inside a container the canvas has made hard to aim at. The two
are never on screen together now, so that route is gone; palette to canvas and tree to tree both still
work. See [05-canvas.md](05-canvas.md#what-can-be-dragged-where). Switching to the Tree tab when a
palette drag begins would bring it back, at the cost of the palette vanishing after every drop, which is
worse for the common case of adding three fields in a row. A third option, splitting the pane so the tree
sits collapsible beneath the palette, is recorded in [../ideas.md](../ideas.md) against the day the drop
is actually missed.

The tablist is the same component the inspector uses. It was extracted rather than copied: roving
tabindex, arrow keys, Home and End, and panels naming their tab is fifteen lines that are easy to get
subtly wrong twice, and the inspector's copy had already been wrong once.

### Where a palette click adds

**Status: built.** Directly after the selected component, or at the end of the selected container. With nothing selected, at the end of the form. A form usually ends with its Send button, and a question belongs above it, so the end is ahead of a last part that submits the form: a component, or a container, in which something raises `submit` and nothing holds an answer. That holds while the Send button itself is selected too. A drop and Add a sibling name their own place and are not affected.

### Starting layouts

Starting layouts are collapsed by default so individual components stay close at hand. The disclosure button opens them with a pointer or keyboard; searching automatically reveals matching presets.

The Components tab offers three searchable presets: **Ruled section** (heading, divider, and field), **Statistics row** (three compact number fields in a responsive Grid), and **Repeatable entry** (a compact item-and-quantity Repeater). They are available when the active kit declares the ordinary component types, properties, container behavior, and data types needed by each composition. Unsupported presets are omitted.

Clicking or keyboard-activating a preset inserts its entire subtree [where a palette click adds](#where-a-palette-click-adds) and selects the new group. Insertion is one undoable action and closes a narrow-layout drawer. Each inserted node receives a fresh key; existing answer aliases also reserve names. Presets expand immediately into ordinary editable nodes that can be rearranged, removed, and exported/imported through the existing versioned JSON document. They introduce no new component types, runtime behavior, or interchange format.

## The canvas and the wasted space

**Status: built**, and worth explaining because the obvious fix is wrong.

The canvas currently shows the form centred, with dead space either side. That space is the `Screen`
component's own `maxWidth`, which is a real property of the form being authored — a form that renders at
640px wide should be _shown_ at 640px wide. Stretching it to fill the canvas would be lying about what
the form looks like.

What makes that space meaningful is **viewport simulation**. The canvas becomes a device frame:

| Viewport | Width | Notes                                   |
| -------- | ----- | --------------------------------------- |
| Desktop  | fill  | The default; the canvas is the viewport |
| Tablet   | 768px | Centred, with the frame visible         |
| Mobile   | 390px | Centred, with the frame visible         |

The margins stop being wasted and become the device. `Device` is already in the document model,
declared as `'any' | 'desktop' | 'tablet' | 'mobile'`, and is what per-device CSS keys on, so this
is also a prerequisite for the Style tab. See [06-inspector.md](06-inspector.md#style). The designer
works in `Viewport`, which is `Device` without `any`: `any` is the base layer per-device CSS falls
back to, not something anyone can look at.

Viewport is a view preference, not part of the document. Two people editing one form must not disagree
about what the form is because one of them last opened it on a phone.

**The frame is not clamped to the canvas.** A 768px frame in a 656px canvas would be 656px wide while
calling itself a tablet, which is the one thing a simulation must not do. It overflows and the canvas
scrolls. Scaling it with a transform would be worse: every rectangle the drop arithmetic measures would
stop matching the coordinates the pointer arrives in.

The form sits in a frame the designer owns and the kit cannot see. Hit-testing is
`closest('[data-fs-key]')` and the selection overlay measures against the surface, so an element carrying
neither is invisible to both. That is a claim about geometry, so it is checked in a browser rather than
here: `e2e/viewport.spec.ts` selects and drags at 390px wide.

## Narrow layouts and Preview

Below 960px of shell width, its scrollbar included, authoring panels use modal drawers opened by the **Components and structure** and **Component properties** buttons. They leave the canvas width available when closed. Each drawer has a close button, which takes focus when the drawer opens, traps keyboard focus, closes with Escape, and restores focus to its opener. Adding a palette component closes the drawer so the result is visible; on narrow layouts palette insertion uses its click/keyboard action, while the Tree retains keyboard rearrangement. Desktop collapsed-panel preferences are independent of drawer state. Crossing the breakpoint remounts panel-local tab state. Growing past it closes an open drawer and moves focus to the shell, because the opener is gone.

Preview hides the authoring panels and their openers at every width without changing desktop collapse preferences. Returning to editing restores those preferences and leaves focus on the Preview toggle. Preview disables shell document-editing shortcuts. Diagnostics are optional rather than taking space from the form by default.

**Preview in a narrow layout.** Below 960px Preview has one row of controls, 53px tall, so that the form gets the height: Back to editing, the step switcher when the form names steps, and **More**. More opens a drawer that holds every other control: Form data JSON, Validate, Clear data and Diagnostics, then the whole toolbar with the form's name, Undo and Redo, JSON, Save, the canvas language, the theme and the viewport switch with its fixed sizes. The drawer behaves as the two above do, and opens on the side its button is on, in a right-to-left host too. Its controls are at least 44px tall, and so are the row's.

- Undo and Redo are in the drawer because nothing done in Preview can be undone, and because the two words do not fit in 320px beside the way back and More.
- Validate, Clear data, Diagnostics and Save close the drawer first, because what they do shows on the form, in the note under the row or on the host's page. The note is a live region, and one that changes behind an open modal is not read out. Focus goes back to More, or to the step switcher when Validate changes the step.
- The other controls leave the drawer open. The JSON and Form data dialogs open over it and close back to it.
- In a longer language a name breaks inside its button before it takes room from the step switcher, which stays at least 44px wide. Under 340px of row, or more when the text is larger, the word Step is hidden to the eye only. The row never wraps: when it is narrower than its controls, it scrolls sideways.
- Growing past the breakpoint closes the drawer. When a change of layout takes away the control that has focus, focus moves to the shell.
- Editing keeps its toolbar at every width.

## Toolbar

**Status: built.** Every control in the table is, and the two notes under it are about how they behave
rather than about anything outstanding. It read Partial over a table of eight Built rows, which is the
kind of status a reader cannot act on.

| Control     | Status | Does                                                                      |
| ----------- | ------ | ------------------------------------------------------------------------- |
| Form name   | Built  | Shown; edited on the Settings tab                                         |
| Undo / Redo | Built  | Each is disabled when there is nothing to undo or redo                    |
| JSON        | Built  | Opens the document dialog                                                 |
| Preview     | Built  | On the canvas bar, not the toolbar                                        |
| Save        | Built  | Calls the `onSave` prop; hidden when the host does not pass one           |
| Viewport    | Built  | Desktop / tablet / mobile / [fixed size](05-canvas.md#fixed-canvas-sizes) |
| Language    | Built  | Which language the canvas renders in; hidden below two languages          |
| Theme       | Built  | System / light / dark for the designer chrome                             |

**Save needs care.** WillowForms does not persist, so a Save button that appears unconditionally promises
something the designer cannot deliver. It renders only when the host passes `onSave`, and its absence is
the honest default: `onChange` already emits every version, and many hosts save from that.

**Theme, language and viewport are view state.** None of them touches the document, and there are tests
saying so, because the temptation to store the author's last choice in the form they were editing is
real and the consequence is two people disagreeing about what a form is.

`system` is the absence of `data-fs-theme`, not a third palette: the stylesheet already answers
`prefers-color-scheme`, so writing an explicit value would override the media query with nothing.

The language select is hidden below two languages, where it is furniture. If the language the canvas is
showing is removed from the document, the canvas falls back to the default. That is derived during
render rather than corrected afterwards, so there is no frame in which the canvas points at a language
the document does not have and draws every translation as its raw key.

## Scrollbars

**Status: built.** See [11-theming.md](11-theming.md#scrollbars), which owns the tokens and the reason
the canvas needs an exception to invariant 3.

Small, and disproportionately visible: unstyled scrollbars made the whole thing read as unfinished.

## Keyboard

**Status: built.** The full map lives in [../accessibility.md](../accessibility.md); the shell-level
rules are:

- **One tab stop for the structure tree.** Roving tabindex, so Tab reaches the tree once and arrows take
  over inside it.
- **Escape clears the selection**, or abandons a drag if one is in progress.
- **Undo and redo** are `Ctrl`/`Cmd` + `Z`, `Shift+Z`, and `Y`.
- **`Ctrl`/`Cmd` + `D` duplicates** the focused tree row, in beside itself, and moves focus to the copy.
  It is refused on the root, which has no siblings to sit among.
- **Backspace removes a component only from its focused tree row or from the shell itself**, never from a button, not even the row's own Remove button. Delete pressed on a button removes the selected component, whichever row the button is in.
- **Shortcuts do not fire while typing.** A handler that undid the document because someone typed `z`
  in a label would be worse than no shortcut. A checkbox, a radio button, a select and a slider hold no text, so shortcuts fire from them.
- **Shortcuts work inside a narrow layout's drawer**, and not inside the JSON dialog. Escape in a drawer closes it and leaves the selection.
- **Shortcuts work when the host shows the designer in its own dialog.** The browser also uses Escape to close that dialog, so the designer takes the key while it has something to undo with it: a drag or a pane divider's move to abandon, typed text to put back, or a selection to clear. The next Escape closes the dialog. A narrow layout's drawer closes the same way, after typed text is put back.

### Known conflict

`Delete` and `Backspace` on a focused tree row are handled by the row and by a shell-level shortcut --
both keys, in both places. The row stops propagation, because without it one keypress removed the
component twice and needed two undos. Any new shell-level shortcut has to consider the same collision.

**Shell-level, not window-level.** `Designer.tsx` attaches the handler to `shell.current`, and this said
`window` twice. On `window` the designer claimed Ctrl+Z, Delete, Backspace and Escape for the whole host
page, so a designer embedded in an admin panel took that page's undo away and gave nothing back. A
contributor following the old wording would have bound to `window` and put it back.

## The live region

**Status: built.** A polite `role="status"` region announces what changed when focus did not move:
canvas selections, keyboard moves, refused moves, additions, duplicates and removals, whichever of the
tree, the buttons below it, the palette and the selection toolbar made them. It also says a pane's new width after Narrower or Wider. A Remove button goes with its component, so focus
moves too: from a tree row to the next row, and from the selection toolbar to the shell, where the
shortcuts still work.

Tree navigation is deliberately **not** announced there. Focus lands on the row and a screen reader reads
it on arrival; announcing as well says everything twice.

An identical consecutive message gets a zero-width space appended, because an unchanged live region is
never read out and a second identical move would otherwise be silent.

## A component that could not be added

**Status: built.** A kit's `defaultRenderWhen` that throws stops the add ([03-components.md](03-components.md)), wherever it came from: a palette click, a starting layout, a drop, or Add a sibling on the canvas. The shell then shows one strip between the toolbar and the panes, reading "<component> could not be added: <message>", as a `role="alert"` paragraph beside a Dismiss button. It sits above the panes because three of the four ways to add are not beside the palette, and on a narrow layout the drawer closes so the strip is seen. Dismiss, opening Preview, or the next add or move that succeeds, clears it, and Dismiss gives focus back to the shell so its shortcuts keep working. The same failure twice in a row is read out again, as the live region does it. The error is still rethrown on a timer, so the kit's author sees it uncaught.

The same strip says when an add or a move would nest the form deeper than its limit: "<component> could not be added: a form can nest at most N components deep." or "<key> could not be moved: ...", with core's `MAX_TREE_DEPTH` as N. An add to a form whose root has no `children` list reads "<component> could not be added: the form itself holds no components." A drop back into the place a component already holds says nothing.

## Stacking

**Status: built.** The shell is a stacking context. Its overlays, the selection frame and toolbar, the drop indicator and the drag label, are above the form and stay below anything the host stacks above the shell, such as a modal. A host element that comes before the shell and has to cover it, such as a sticky header, needs a positive `z-index`. The shell's own dialogs and drawers open in the browser's top layer.

## What the shell does not own

- **The document.** It holds one and emits every version through `onChange`.
- **Storage.** See [10-interchange.md](10-interchange.md).
- **The canvas contents.** That is the renderer and the kit.
