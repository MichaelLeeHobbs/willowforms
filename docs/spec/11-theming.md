# Theming

**Status: partial.** Built, except the open questions under [Type and spacing scales](#type-and-spacing-scales). Both stylesheets are token-driven, both themes clear WCAG AA in CI, the toolbar can
force either, and the public token vocabulary is documented here and linked from the project README.
The playground keeps its host-owned MUI palette aligned with the toolbar choice in both editing and
preview modes.

Two independent theme systems, deliberately. The designer's chrome and the form on the canvas are
different things owned by different people, and a host that restyles its designer has not thereby restyled
every form it produces.

## The two systems

**Status: built.**

|                 | Prefix   | Scope         | Owned by                          |
| --------------- | -------- | ------------- | --------------------------------- |
| Designer chrome | `--fs-`  | `.fs-shell`   | The host embedding the designer   |
| HTML kit        | `--fsh-` | `.fsh-screen` | The host, or the form's own brand |

A kit brings its own theming or inherits its component library's. `@willowforms/kit-mui` has no tokens of
its own because MUI's `ThemeProvider` already owns that; `@willowforms/kit-html` has a full set because
nothing else does.

Two exceptions in `@willowforms/kit-mui`. Its TextField and TextArea draw a placeholder in the theme's `text.secondary` at full opacity, because MUI's default, the text colour at 0.42 opacity, measures about 2.6:1 on a light field (issue 521). A host restyles it through `palette.text.secondary`; a placeholder rule in the host theme's component overrides loses to the kit's.

The other is what a control or a notice shows at rest. Material UI draws a field's outline at 1.74:1 on its own light page, an off Switch's track at 2.68:1 and a light warning Alert's icon at 2.6:1, under the 3:1 WCAG 2.2 asks for. The kit draws that outline and that track in Material UI's own line colour at 0.45 opacity, in place of 0.23 and 0.38 (0.3 in the dark), and that icon in the theme's `warning.dark`. Each gives way to a host's theme: a component override or variant that colours it, a palette or CSS variable set in the theme, and, for the track, any override of Material UI's Switch. Hover, focus, error, disabled and on keep Material UI's colours and the kit's focus ring. A theme with `modularCssLayers` keeps Material UI's own resting colours, because that option puts every override above the states Material UI draws. Hosts that want Material UI's own faint outline set it as a component override:

```ts
createTheme({
  components: {
    MuiOutlinedInput: {
      styleOverrides: { notchedOutline: { borderColor: 'rgba(0, 0, 0, 0.23)' } },
    },
  },
})
```

That ownership boundary does not make the toolbar a dead end. `Designer` accepts a controlled `theme`
and reports toolbar choices through `onThemeChange`; an embedding host uses that event to update its kit
theme. The playground does this for MUI. Keeping the bridge in the host lets a branded MUI theme retain
its own palette instead of the designer replacing it with a generic one.

The kit root owns an opaque surface and its matching text colour. The designer canvas is intentionally
theme-independent, so relying on its background can place a dark-system kit's light controls over light
designer chrome. The HTML Screen uses its surface token; the MUI Screen uses `background.default` and
`text.primary`. Browser coverage holds that boundary in both editing and preview modes.

## Form density

**Status: built.**

`density` is a form-author choice independent of color. The renderer exports `FormDensity` (`comfortable | compact`), passes the inherited value through optional `NodeRendererProps.density`, and includes `data-fs-density` in node attributes when a choice is active. Older documents omit it and keep their host styling. Custom kits may use this value without depending on either reference kit.

The HTML kit styles its own controls using that attribute. The MUI kit applies a nested theme at explicit density boundaries, preserving the host palette, typography, variants, and unrelated component defaults. Compact scales its text from the host's `typography.body1`, media rules included, and the host's own style override for the same component wins over it. Compact MUI labels remain above their controls even when empty. Comfortable puts back the component settings the enclosing density replaced and sets MUI's medium sizes, so it restores normal sizing within a compact form. A theme that a provider sets between two boundaries is kept. Authored gaps override density's fallback spacing. The fantasy character sheet uses a document-level compact choice; its host theme now supplies colors and button typography rather than required sizing overrides.

## Designer tokens

**Status: built.**

The playground's Palette selector offers Willow and Desert Willow — AZT Bi-Color independently of Light/Dark/System mode. Both palettes share neutral light surfaces and the original Willow forest surfaces in dark mode. Desert Willow changes the action and selection accents to burgundy and pink. Palette choices are saved locally; retired or invalid choices fall back to Willow. These host-owned accents leave example documents and kit styling independent.

The default WillowForms chrome uses soft neutral-gray workspace and panel surfaces, lighter editable fields, and restrained green accents in light mode. Dark mode retains forest surfaces and sage actions. Hover, selection, editable fields, and primary-button hover have separate tokens. Selected controls use a tinted fill and a contrasting indicator; secondary buttons use quiet borders. Chrome typography uses a 14px local Segoe UI/system sans-serif base, with monospace reserved for code. Example documents, rendered form typography, and kit palettes remain independent.

Every token is a custom property on `.fs-shell`, so a host restyles by overriding tokens rather than
fighting specificity.

```css
.fs-shell {
  --fs-primary: #6d28d9;
  --fs-radius: 10px;
}
```

| Token                                    | Used for                                                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `--fs-bg-app`                            | The shell behind everything                                                                        |
| `--fs-bg-panel`                          | Panel and toolbar surfaces                                                                         |
| `--fs-bg-well`                           | Inset surfaces: rule cards and the JSON editor                                                     |
| `--fs-bg-field`                          | Editable field surfaces                                                                            |
| `--fs-bg-hover`                          | Neutral hover surfaces                                                                             |
| `--fs-bg-selected`, `--fs-text-selected` | Selected control fill and text                                                                     |
| `--fs-primary-hover`                     | Primary action hover fill                                                                          |
| `--fs-border`                            | Every divider and control outline                                                                  |
| `--fs-control-border`                    | The outline of an editable control, which is darker                                                |
| `--fs-text`                              | Body text                                                                                          |
| `--fs-text-muted`                        | Hints, secondary labels, type names, placeholders                                                  |
| `--fs-primary`                           | Selection frames, focus rings, primary buttons, active tab labels                                  |
| `--fs-primary-text`                      | Text on `--fs-primary`                                                                             |
| `--fs-accent`                            | Drop indicators                                                                                    |
| `--fs-danger`                            | Errors and destructive actions                                                                     |
| `--fs-radius`                            | Corner radius                                                                                      |
| `--fs-radius-sm`                         | Half of it, for chrome on the form and nested boxes                                                |
| `--fs-panel-width`                       | Side pane width                                                                                    |
| `--fs-scrollbar-thumb`                   | Scrollbar thumb; the track is transparent                                                          |
| `--fs-shadow-drag`                       | The shadow under the drag label                                                                    |
| `--fs-shadow-frame`                      | The shadow around a tablet or mobile canvas frame                                                  |
| `--fs-shadow-toolbar`                    | The shadow under the selection toolbar                                                             |
| `--fs-drop-ring`                         | The halo around the drop bar                                                                       |
| `--fs-backdrop`                          | The page behind an open dialog or drawer                                                           |
| `--fs-font`                              | Typeface                                                                                           |
| `--fs-font-size`                         | Base text size, for text without a size of its own                                                 |
| `--fs-font-size-xs`, `--fs-font-size-sm` | Small labels and tags; captions, property labels, notes, code                                      |
| `--fs-font-size-lg`                      | Panel headings, the form's name in the toolbar, a dialog's close button and the empty-canvas title |
| `--fs-font-mono`                         | The JSON editor, the raw CSS box, the code editor                                                  |

`--fs-radius-sm` derives from `--fs-radius` rather than standing on its own, so overriding the one squares off the selection frame, the selection toolbar's buttons, the rule count badge, the drop bar, the options editor's rows and the image preview along with everything else. In both stylesheets a corner is either square, fully round, or sized from its sheet's radius token, and `test/style-scale.test.ts` refuses any other radius.

The form on the canvas is not drawn in the designer's colour scheme. `.fs-canvas__frame` sets `color-scheme: normal`, because the property inherits: without it, a dark designer drew the native parts of a light form (a date picker's icon, a select's list, scrollbars) dark. So a kit that has a dark theme sets `color-scheme` on its own root, as both shipped kits do on their Screen.

Under forced colours (Windows High Contrast) the browser replaces every background and drops every shadow. The selected tree row, the active tab, the pressed viewport, alignment and format buttons, the grip on a pane divider, and the drop indicators are drawn again there in system colours.

The dark palette deepens the three shadows and the backdrop, because a shadow dark enough to see on a light panel disappears on a dark one. `--fs-drop-ring` is the same in both: it is drawn over the form, whose colours belong to the host. Before Chrome 122 and Safari 17.4, `::backdrop` inherits no custom property, so those browsers draw the light backdrop in both palettes.

## HTML kit tokens

**Status: built.**

On `.fsh-screen`:

`--fsh-text`, `--fsh-muted`, `--fsh-surface`, `--fsh-field`, `--fsh-border`, `--fsh-accent`,
`--fsh-accent-text`, `--fsh-danger`, `--fsh-success`, `--fsh-warning`, `--fsh-shadow`, `--fsh-radius`,
`--fsh-font`, `--fsh-font-size`, `--fsh-font-size-sm`, `--fsh-font-size-xs`, `--fsh-font-size-2xs`,
`--fsh-font-size-lg`, `--fsh-font-size-xl`, `--fsh-font-size-2xl`, `--fsh-font-size-3xl`,
`--fsh-scrollbar-thumb`.

Both lists are checked against the stylesheets by `test/docs.test.ts`. A token a host cannot find here is
a token they cannot override, which is the whole mechanism this section describes -- and three of the kit's
were missing, so an alert's success and warning accents and every shadow stayed on the default palette
however thoroughly a host restyled the rest.

`.fsh-screen` sets the text colour once. Headings, text, and the labels of radios and switches inherit it, so a colour an author sets on a Box reaches all of them. Only a component that draws its own background, an input, a card or an alert, takes its colour from `--fsh-text` again, so an author's light colour on a dark Box does not land on a light card. Secondary text, such as a caption, helper text or a card subtitle, reads `--fsh-box-muted` before `--fsh-muted`; nothing sets `--fsh-box-muted` but an author. An author who darkens a Box with `color` sets it there too, in the Box's CSS, for example `color: #fff; --fsh-box-muted: #c9ced6` (issue 491). An input and a card clear it, so their placeholders, subtitles and captions keep `--fsh-muted` on their own surface. A section restyled through the tokens themselves, with `--fsh-surface`, `--fsh-field`, `--fsh-text` and `--fsh-muted` on the Box, reaches its cards and fields like any token override. `--fsh-muted` stays the colour the contrast suite measures.

## Type and spacing scales

**Status: partial.** The steps are declared and `test/style-scale.test.ts` refuses a new value off them. The values that are still off a step are listed there, and the questions under Undecided below are open.

The designer and the HTML kit each have their own type scale, because a host that restyles its designer has not restyled its forms. Both use one set of spacing steps. The scales cover the two published stylesheets only: a kit built on a component library keeps that library's sizes, and an example document's authored styles are its author's.

| Text                                               | Designer                   | HTML kit                     |
| -------------------------------------------------- | -------------------------- | ---------------------------- |
| Small label, tag, palette and style hint           | `--fs-font-size-xs` (11px) |                              |
| Caption, property label, note, code, dense control | `--fs-font-size-sm` (12px) |                              |
| Compact help text                                  |                            | `--fsh-font-size-2xs` (12px) |
| Help text, caption, compact or inline label        |                            | `--fsh-font-size-xs` (13px)  |
| Label, card subtitle, small text, compact control  |                            | `--fsh-font-size-sm` (14px)  |
| Base: text with no size of its own                 | `--fs-font-size` (14px)    | `--fsh-font-size` (16px)     |
| Panel heading, form name, empty-canvas title       | `--fs-font-size-lg` (16px) |                              |
| Heading level 4 and card title                     |                            | `--fsh-font-size-lg` (18px)  |
| Heading level 3                                    |                            | `--fsh-font-size-xl` (20px)  |
| Heading level 2                                    |                            | `--fsh-font-size-2xl` (24px) |
| Heading level 1                                    |                            | `--fsh-font-size-3xl` (32px) |

In the HTML kit, heading levels 5 and 6 take the base size, and levels 1 to 4 take their step or the base, whichever is larger. So no heading is smaller than body text, and none is smaller than a field's label while the base is at least the label's step. Raising the base alone never puts a lower level above a higher one: at a 22px base, levels 3 to 6 are all 22px. A host that wants the levels to stay apart at a larger base raises the four heading steps with it. Every level has weight 600. A heading's size comes from its level and the scale alone: density, and the element it is inside, leave it as it is. A card's title takes level 4's size by the same rule, its step or the base, whichever is larger.

A few texts are drawn a pixel or two off their step, and move with it. The steps are independent lengths. Overriding `--fs-font-size` moves the base and leaves the others where they are, dense controls included. An element the browser sizes itself, such as `<small>`, stays off the scale unless a rule gives it a step.

Font weights: `400`, `600`. Text that declares no weight keeps the browser's own, so the HTML kit's card titles, and `<strong>` in the designer, are bold (700).

Spacing steps: `2px`, `4px`, `6px`, `8px`, `10px`, `12px`, `16px`, `20px`, `24px`. They apply to margin, padding and gap, where a margin may also be the negative of a step. They are not tokens: a host that could move one step could not see what else it moved. A listed exception may sit one border short of a step, so that its padding and its 1px border add up to it: a designer button is 7px of padding plus 1px of border.

**Undecided:**

- Which listed exceptions fold onto a step.
- Whether the designer's small section headings, at 11px and 12px, and its dense controls, at 12px, are meant to differ from the panel heading and the base.

## Light and dark

**Status: built.** Light is the base. Dark is a token swap under both `prefers-color-scheme` and an explicit attribute, `light` or `dark`, so a host managing its own theme can force either. The designer's attribute goes on `.fs-shell`, which its toolbar sets. A host sets the HTML kit's `data-fsh-theme` on any element around the form, such as `<html>` or a wrapper, or on `.fsh-screen` itself through a `Screen` renderer of its own. When two elements carry it, the nearer one decides.

In each stylesheet the system's dark block and the chosen one have the specificity of one class, so a host rule on `.fs-shell` or `.fsh-screen` that loads after the stylesheet applies in every mode, whether dark was chosen or came from the system. A host whose value does not suit the dark palette sets another one for it, in both places dark can come from. The designer and the kit have different attributes:

```css
@media (prefers-color-scheme: dark) {
  .fs-shell:not([data-fs-theme='light']) {
    --fs-primary: #c4b5fd;
  }
  .fsh-screen:not([data-fsh-theme='light'], [data-fsh-theme='light'] *) {
    --fsh-accent: #c4b5fd;
  }
}
.fs-shell[data-fs-theme='dark'] {
  --fs-primary: #c4b5fd;
}
.fsh-screen[data-fsh-theme='dark'],
[data-fsh-theme='dark'] .fsh-screen:not([data-fsh-theme='light']) {
  --fsh-accent: #c4b5fd;
}
```

A page that puts a `light` element around a form, inside a `dark` one, sets its value on that inner element's form as well: these selectors do not work out which of two surrounding elements is nearer.

`e2e/html-theme.spec.ts` holds both for the designer and the HTML kit, and `e2e/html-host.spec.ts` the element around the form.

The toolbar sets that designer attribute and reports the same choice to the host. **System is the absence
of it**, not a third palette: the stylesheet already answers `prefers-color-scheme`, so writing an
explicit value would override the media query with nothing. See [04-shell.md](04-shell.md#toolbar).

## Contrast is enforced, not intended

**Status: built.** `test/contrast.test.ts` reads both stylesheets, folds the dark overrides onto the light
base, and computes every ratio. A token change that breaks one fails CI.

Thresholds are WCAG 2.2 AA: 4.5:1 for body text, 3:1 for large text, and 3:1 for interface component boundaries and focus indicators. The measured palette minima are recorded and checked against [accessibility.md](../accessibility.md#contrast).

Selectors are matched exactly, and the test throws if a palette finds nothing. Substring matching meant
`.fs-shell` also matched the chosen dark block, so all 32 assertions ran twice against the
dark palette and never once against the light one.

## Scrollbars

**Status: built.** Both the designer and HTML kit use thin scrollbars with transparent tracks and
token-controlled thumbs.

Thin scrollbars on the shell, both panes, the inspector's tab panel, the canvas, and the preview data block, with a
transparent track so the thumb sits directly on the surface below it. `scrollbar-width` and
`scrollbar-color` carry it, and the `::-webkit-scrollbar` rules say the same thing to browsers that never
shipped those. `test/contrast.test.ts` holds the thumb at 3:1 against all three surfaces it can land on.

The interesting part is what it took to stay inside invariant 3. `scrollbar-color` **inherits**, so
setting it on the canvas surface pushes the designer's scrollbar colours into any scrollable region the kit
renders inside the form: a dark designer wrapped around a light form would have given that form dark
scrollbars. `.fs-canvas__surface [data-fs-key]`, with `[data-fs-form]` round the box a styled form scrolls in, resets it and `scrollbar-width` to `auto`, which is the second rule in the
stylesheet that reaches into a kit component and, like the first, exists to give the component something
back rather than to style it. `designer.css.test.ts` pins each exception to the exact properties it may
declare, so neither can quietly grow a `background`.

## Icons

**Status: built.** Option 1 below, as recommended.

`IconName` in `@willowforms/core` is a closed union of 30 names. `packages/designer/src/Icon.tsx` draws
each one as an inline 24x24 stroke glyph on `currentColor`, and a kit picks names from the list. The
palette renders them beside the label, decoratively: the label already says the same word, so naming the
glyph would have a screen reader read every entry twice.

Three things fall out of the vocabulary being a union rather than a string:

- A kit's typo is a compile error rather than a blank square.
- `Record<IconName, ReactNode>` makes adding a name to core fail to compile until it is drawn.
- Two kits cannot invent two names for the same idea. Before this existed, `@willowforms/kit-mui` carried
  `view-column` and `text-field` while `@willowforms/kit-html` carried nothing, and no palette rendered
  either. That is the failure the closed set prevents.

The constraint that forced it: **the designer cannot import an icon library**, because it imports no
component library at all and a lint rule enforces that. The alternatives were a kit supplying its own
path data, which makes the metadata half stop being plain data and has every kit redraw the same twenty
glyphs, and a host-supplied renderer, which leaves the palette looking broken until someone writes one.

`ComponentDef.icon` is optional for third-party kits. This repository's reference-kit tests require icons for the shipped palette entries to keep their presentation consistent. Supplying an icon uses the shared vocabulary; omitting one does not invalidate a custom kit. See the [kit requirements](02-kit-contract.md#rules-every-kit-must-satisfy).

In the designer, every button that removes something draws the `trash` glyph, and × only closes. The panels share one `RemoveButton`, which also names the thing it removes; Remove image draws the glyph beside its words.

The `icon` property editor named in [06-inspector.md](06-inspector.md#property-editors) exists: it offers
the vocabulary as a select with the glyph drawn beside it, so a kit property whose value is an icon name
is authored rather than typed.

`Icon` and `IconProps` are exported from `@willowforms/designer` for hosts that need to draw the shared
vocabulary outside the built-in palette.

## What is not themeable

**Status: built.**

The designer's **layout** is not a token. Pane widths are, but the three-pane arrangement is not
configurable and should not be: a designer whose layout varies per host is a designer nobody can write
documentation or a tutorial for.
