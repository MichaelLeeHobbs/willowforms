# WCAG 2.2 AA analysis

This page judges WillowForms against each WCAG 2.2 success criterion at levels A and AA, for the designer and for forms drawn by the two standard kits. It is an analysis, not a conformance claim. **Neither surface conforms to WCAG 2.2 AA today**, and nobody has used either with a screen reader. [accessibility.md](accessibility.md) says what the test suite enforces.

An adopter who has to write an accessibility conformance report can start from these tables, but must judge their own page, theme, forms and kit components as well.

## What was judged, and how

- **Designer**: everything the `Designer` component draws except the form on its canvas, with its own light and dark themes.
- **Forms**: what `FormRenderer` draws with the Plain HTML kit or the Material UI kit, with their default themes. A custom kit or component is not covered.
- **When**: December 2026, before the first beta, in the playground.
- **Browser**: Chromium only, on a desktop, with a mouse and a keyboard driven by script.

The checks behind the tables were:

- axe-core with every WCAG 2.0 to 2.2 A and AA rule. It ran on the designer at rest, with a component selected, on the Rules, Actions, Style and Settings tabs and in the JSON dialog, with each kit in both themes; on both narrow-layout drawers; and on the component catalogue and nine playground examples with each kit, before and after a failed check. It found no violation. It could not decide the contrast of some text, mostly text under the selection outline and in Material UI's outlined fields.
- A walk with the Tab key at 1280×800, 1280×400, 640×400, 320×640 and 320×256 CSS pixels, checking at each stop whether something covered the focused control.
- Measurements of target sizes, sideways scrolling at 320 pixels, text cut off under the WCAG text spacing values, and the contrast of control outlines.
- The automated tests listed in [accessibility.md](accessibility.md#enforced-by-tests), and reading the code where nothing could be measured.

### What nobody has tested

- **A screen reader.** Every verdict marked **SR** was read from the markup and the accessibility tree. It needs someone to listen to NVDA, JAWS, VoiceOver or TalkBack before it can be relied on.
- Firefox, Safari, a phone or tablet, touch, voice control, a switch device, screen magnifiers, and Windows High Contrast on a real machine.
- People with disabilities using either surface.

## Verdicts

- **Supports**: the checks above found no failure.
- **Partly**: some of the surface meets the criterion and some does not.
- **Fails**: most of what the criterion covers does not meet it.
- **Host**: the page around the component, or the form's author, decides it.
- **N/A**: there is nothing on the surface that the criterion covers.

## The gaps

| Criterion                                               | Surface            | Gap                                                                                                                           | Issue                                                             |
| ------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1.3.5 Identify input purpose                            | Forms              | No standard kit field can carry an `autocomplete` token                                                                       | [#752](https://github.com/MichaelLeeHobbs/willowforms/issues/752) |
| 1.4.11 Non-text contrast                                | Forms, Material UI | A field's resting outline (1.74:1 light, 2.08:1 dark) and an off switch's track (2.68:1) are below 3:1 with the default theme | [#755](https://github.com/MichaelLeeHobbs/willowforms/issues/755) |
| 2.2.2 Pause, stop, hide                                 | Forms              | A Progress with no value moves for as long as it is shown, and stops only for a person whose system asks for reduced motion   | None: an author chooses to show it                                |
| 2.4.3 Focus order                                       | Forms              | Back and Next in a form with steps drop focus to the page                                                                     | [#697](https://github.com/MichaelLeeHobbs/willowforms/issues/697) |
| 2.4.6 Headings and labels, 3.3.2 Labels or instructions | Forms              | A Repeater's label is never drawn                                                                                             | [#704](https://github.com/MichaelLeeHobbs/willowforms/issues/704) |
| 2.5.7 Dragging movements                                | Designer           | With a pointer, moving a component or setting a pane's width needs a drag                                                     | [#751](https://github.com/MichaelLeeHobbs/willowforms/issues/751) |
| 3.1.2 Language of parts                                 | Designer           | The designer's English text is not marked as English in a page in another language                                            | [#753](https://github.com/MichaelLeeHobbs/willowforms/issues/753) |
| 3.1.2 Language of parts                                 | Forms              | Built-in English text that a form does not translate is marked with the form's language                                       | None: the author or host supplies the translation                 |
| 4.1.3 Status messages                                   | Designer           | An edit refused for nesting too deep says nothing                                                                             | [#747](https://github.com/MichaelLeeHobbs/willowforms/issues/747) |
| 4.1.3 Status messages                                   | Forms              | A new step is not announced                                                                                                   | [#697](https://github.com/MichaelLeeHobbs/willowforms/issues/697) |

## Perceivable

| Criterion                        | Level | Designer     | Forms        | Basis                                                                                                                                                                                  |
| -------------------------------- | ----- | ------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1 Non-text content           | A     | Supports, SR | Supports, SR | Every designer button has a name, and icons are hidden from assistive technology. An Image takes alternative text or a Decorative switch, and the designer warns when it has neither   |
| 1.2.1 to 1.2.3 Audio and video   | A     | N/A          | N/A          | No component plays audio or video                                                                                                                                                      |
| 1.2.4, 1.2.5 Audio and video     | AA    | N/A          | N/A          | As above                                                                                                                                                                               |
| 1.3.1 Info and relationships     | A     | Supports, SR | Supports, SR | Tree, tab, group, dialog and landmark roles; labels, help, errors and required state tied to their controls                                                                            |
| 1.3.2 Meaningful sequence        | A     | Supports, SR | Supports, SR | Content is read in document order, which is the order it is drawn in. Styling an author adds can move things on screen without changing that order                                     |
| 1.3.3 Sensory characteristics    | A     | Supports     | Host         | Designer instructions name controls. The author writes a form's instructions                                                                                                           |
| 1.3.4 Orientation                | AA    | Supports     | Supports     | Nothing locks the orientation                                                                                                                                                          |
| 1.3.5 Identify input purpose     | AA    | N/A          | Fails        | The designer asks for nothing about its user. #752                                                                                                                                     |
| 1.4.1 Use of color               | A     | Supports     | Supports     | A changed property also gets hidden text and a Reset button, a drop line has end caps, errors are written out, an Alert names its severity, and a Link is underlined                   |
| 1.4.2 Audio control              | A     | N/A          | N/A          | Nothing plays sound                                                                                                                                                                    |
| 1.4.3 Contrast (minimum)         | AA    | Supports     | Supports     | Measured from the designer and HTML kit stylesheets, by axe in both kits and themes, and separately for placeholders. A host's theme or an author's styling can break it               |
| 1.4.4 Resize text                | AA    | Supports     | Supports     | At 640×400, which is 1280×800 at 200% zoom, nothing was lost                                                                                                                           |
| 1.4.5 Images of text             | AA    | Supports     | Host         | The designer has none. An author can upload one                                                                                                                                        |
| 1.4.10 Reflow                    | AA    | Supports     | Supports     | No sideways scrolling at 320 pixels wide. The designer turns its panes into drawers. The catalogue, the default form and both kits were checked; an author's fixed widths can break it |
| 1.4.11 Non-text contrast         | AA    | Supports     | Partly       | The designer and the HTML kit are held to 3:1 by a test. Focus indicators pass in both kits. The Material UI kit does not pass at rest: #755                                           |
| 1.4.12 Text spacing              | AA    | Supports     | Supports     | No text was cut off with the WCAG spacing applied                                                                                                                                      |
| 1.4.13 Content on hover or focus | AA    | Supports     | Supports     | Only the browser's own `title` tooltips, which the criterion leaves out                                                                                                                |

## Operable

| Criterion                           | Level | Designer     | Forms    | Basis                                                                                                                                                                                                                                                                   |
| ----------------------------------- | ----- | ------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1.1 Keyboard                      | A     | Supports     | Supports | The palette, Tree and panels cover every authoring operation. Inside a host's own open dialog the Delete, undo and Escape shortcuts stop working ([#743](https://github.com/MichaelLeeHobbs/willowforms/issues/743)), but the buttons for removing and undoing still do |
| 2.1.2 No keyboard trap              | A     | Supports     | Supports | The Tab walks left both surfaces. The JSON dialog and drawers hold focus until Escape or Close                                                                                                                                                                          |
| 2.1.4 Character key shortcuts       | A     | Supports     | N/A      | No shortcut is a single printable character                                                                                                                                                                                                                             |
| 2.2.1 Timing adjustable             | A     | N/A          | N/A      | Nothing times out                                                                                                                                                                                                                                                       |
| 2.2.2 Pause, stop, hide             | A     | N/A          | Partly   | Nothing moves in the designer. A Progress with no value does, without a control to stop it                                                                                                                                                                              |
| 2.3.1 Three flashes                 | A     | Supports     | Supports | Nothing flashes                                                                                                                                                                                                                                                         |
| 2.4.1 Bypass blocks                 | A     | Supports, SR | Host     | The panes are named landmarks. There is no skip link, so a keyboard user without a screen reader tabs through the palette                                                                                                                                               |
| 2.4.2 Page titled                   | A     | Host         | Host     | The host's page has the title                                                                                                                                                                                                                                           |
| 2.4.3 Focus order                   | A     | Supports     | Partly   | Focus moves into a drawer or dialog and back to its opener, and to the next row after a removal. A form with steps drops it: #697                                                                                                                                       |
| 2.4.4 Link purpose (in context)     | A     | N/A          | Host     | The author writes the link text                                                                                                                                                                                                                                         |
| 2.4.5 Multiple ways                 | AA    | Host         | Host     | It applies to a set of pages                                                                                                                                                                                                                                            |
| 2.4.6 Headings and labels           | AA    | Supports     | Partly   | A Repeater's label is not drawn: #704. The author writes the rest                                                                                                                                                                                                       |
| 2.4.7 Focus visible                 | AA    | Supports     | Supports | A test compares every control Tab reaches with its unfocused state, in the designer and in both kits                                                                                                                                                                    |
| 2.4.11 Focus not obscured (minimum) | AA    | Supports     | Supports | No focused control was fully covered at any of the five sizes. In the designer, one text area taller than the smallest window was partly out of view                                                                                                                    |
| 2.5.1 Pointer gestures              | A     | Supports     | Supports | No gesture needs two fingers or a path                                                                                                                                                                                                                                  |
| 2.5.2 Pointer cancellation          | A     | Supports     | Supports | Buttons act on release. A drag ends on release, and Escape abandons it                                                                                                                                                                                                  |
| 2.5.3 Label in name                 | A     | Supports     | Supports | Measured: every control's name holds its visible label                                                                                                                                                                                                                  |
| 2.5.4 Motion actuation              | A     | N/A          | N/A      | Nothing responds to moving the device                                                                                                                                                                                                                                   |
| 2.5.7 Dragging movements            | AA    | Partly       | N/A      | A click adds a component, and a click hides a pane. Moving a component and setting a pane's width need a drag: #751                                                                                                                                                     |
| 2.5.8 Target size (minimum)         | AA    | Supports     | Supports | Some targets are under 24 pixels, such as the 6 pixel pane dividers, the 15 pixel pane handles and checkbox rows 21 pixels high. All have the clear space around them that the criterion accepts instead                                                                |

## Understandable

| Criterion                                       | Level | Designer     | Forms        | Basis                                                                                                                                                                                                                                 |
| ----------------------------------------------- | ----- | ------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.1.1 Language of page                          | A     | Host         | Host         | The host's page declares it                                                                                                                                                                                                           |
| 3.1.2 Language of parts                         | AA    | Partly       | Partly       | The canvas and a rendered form declare the form's language. The designer's own text does not declare English: #753. Built-in English messages a form has not translated carry the form's language                                     |
| 3.2.1 On focus                                  | A     | Supports     | Supports     | Focusing a tree row selects it and updates the panels, which leaves focus and the page where they were                                                                                                                                |
| 3.2.2 On input                                  | A     | Supports     | Host         | A designer field commits its own value only. In a form, an author can attach an action to a field's change                                                                                                                            |
| 3.2.3 Consistent navigation                     | AA    | N/A          | Host         | It applies to a set of pages                                                                                                                                                                                                          |
| 3.2.4 Consistent identification                 | AA    | Supports     | Supports     | The same action has the same name wherever it appears                                                                                                                                                                                 |
| 3.2.6 Consistent help                           | A     | Host         | Host         | It applies to a set of pages                                                                                                                                                                                                          |
| 3.3.1 Error identification                      | A     | Supports, SR | Supports, SR | An error is written beside its control and tied to it. After a failed check in Preview, focus stays on the Send button, which makes the first error harder to find: [#731](https://github.com/MichaelLeeHobbs/willowforms/issues/731) |
| 3.3.2 Labels or instructions                    | A     | Supports     | Partly       | Every designer control has a label. A Repeater's label is not drawn: #704                                                                                                                                                             |
| 3.3.3 Error suggestion                          | AA    | Supports     | Supports     | The built-in messages say what to enter, with the limit where there is one. An author can replace them                                                                                                                                |
| 3.3.4 Error prevention (legal, financial, data) | AA    | Supports     | Host         | Every document edit can be undone. The host owns sending a form, and any review step before it                                                                                                                                        |
| 3.3.7 Redundant entry                           | A     | N/A          | Host         | The author decides what a form asks for twice                                                                                                                                                                                         |
| 3.3.8 Accessible authentication (minimum)       | AA    | N/A          | Host         | WillowForms has no sign-in. An author could build one                                                                                                                                                                                 |

## Robust

WCAG 2.2 removed 4.1.1 Parsing.

| Criterion               | Level | Designer     | Forms        | Basis                                                                                                                                                                                         |
| ----------------------- | ----- | ------------ | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1.2 Name, role, value | A     | Supports, SR | Supports, SR | axe found no unnamed or misused control in any state listed above                                                                                                                             |
| 4.1.3 Status messages   | AA    | Partly, SR   | Partly, SR   | The designer has a polite status region for selections, moves, additions and removals, and a form's errors are alerts. A move refused for depth is silent (#747), and so is a new step (#697) |

## Keeping this page true

When an issue in [the gaps](#the-gaps) closes, change its row and the verdict it belongs to in the same pull request. When someone tests with a screen reader, name the screen reader, the browser and the version here, and remove **SR** from the verdicts it confirmed.
