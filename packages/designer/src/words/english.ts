import type { CountedWords } from './words.js'

/**
 * The designer's English. A key is promised to hosts, so a sentence that changes its meaning gets a
 * new key. A comment here is for a translator: what the English leaves open.
 */
export const ENGLISH = {
  'component.added': '{component} added.',
  'component.addedTo': '{component} added to {container}.',
  'component.notAdded': '{component} could not be added: {error}',
  'component.notAddedNoContainer':
    '{component} could not be added: the form itself holds no components.',
  'component.notAddedTooDeep': {
    other: '{component} could not be added: a form can nest at most {count} components deep.',
  },
  'component.selected': '{component} selected.',
  'component.movedTo': '{component} moved into {container}.',
  'component.movedUp': '{component} moved up.',
  'component.movedDown': '{component} moved down.',
  'component.movedIn': '{component} moved into the component above it.',
  'component.movedOut': '{component} moved out one level.',
  'component.notMoved': '{component} cannot move that way.',
  'component.notMovedTooDeep': {
    other: '{component} could not be moved: a form can nest at most {count} components deep.',
  },
  'component.duplicated': '{component} duplicated as {copy}.',
  'component.notDuplicated': '{component} cannot be duplicated.',
  'component.rootNotDuplicated': 'The root cannot be duplicated.',
  'component.remove': 'Remove {component}',
  'component.removed': '{component} removed.',
  'selection.cleared': 'Selection cleared.',

  'message.dismiss': 'Dismiss',

  'action.remove': 'Remove {action}',
  'choice.remove': 'Remove option {number}',
  // {subject} is what the condition decides, such as Show when; {number} its place, such as 2 or 2.1.
  'condition.remove': 'Remove {subject} condition {number}',
  'language.remove': 'Remove {language}',
  'rule.remove': 'Remove {rule}',

  'pane.structure': 'Components and structure',
  'pane.properties': 'Component properties',
  'pane.show': 'Show {pane}',
  'pane.hide': 'Hide {pane}',
  'pane.close': 'Close {pane}',
  'pane.width': 'Width of {pane}',
  'pane.makeNarrower': 'Make {pane} narrower',
  'pane.makeWider': 'Make {pane} wider',
  // On the two buttons that change a pane's width, whose full names are the two above.
  'pane.narrower': 'Narrower',
  'pane.wider': 'Wider',
  'pane.resize': 'Resize {pane}',
  'pane.resizeHint': 'Drag or use Left/Right arrows to resize. Enter or double-click resets width.',
  'pane.pixels': { other: '{count} pixels' },
  'pane.resized': { other: '{pane} is {count} pixels wide.' },
  // The names of regions, which a screen reader lists.
  'region.panes': 'Authoring panels',
  'region.canvas': 'Form canvas',

  'toolbar.undo': 'Undo',
  'toolbar.redo': 'Redo',
  'toolbar.json': 'JSON',
  'toolbar.save': 'Save',
  'toolbar.language': 'Canvas language',
  'toolbar.defaultLanguage': 'Default language',
  'toolbar.theme': 'Designer theme',
  'theme.system': 'System theme',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'viewport.choose': 'Viewport',
  'viewport.desktop': 'Desktop',
  'viewport.tablet': 'Tablet',
  'viewport.mobile': 'Mobile',
  'viewport.fixed': 'Fixed size',

  'fixedSize.group': 'Fixed canvas size',
  'fixedSize.paper': 'Size',
  'fixedSize.letter': 'Letter (8.5 × 11 in)',
  'fixedSize.legal': 'Legal (8.5 × 14 in)',
  'fixedSize.a4': 'A4 (210 × 297 mm)',
  'fixedSize.a3': 'A3 (297 × 420 mm)',
  // A paper size the author types in, beside Letter and A4.
  'fixedSize.custom': 'Custom',
  'fixedSize.width': 'Width (px)',
  'fixedSize.height': 'Height (px)',
  'fixedSize.outOfRange': 'Use a whole number from {min} to {max}.',
  'fixedSize.orientation': 'Orientation',
  'fixedSize.portrait': 'Portrait',
  'fixedSize.landscape': 'Landscape',
  'fixedSize.dimensions': '{width} × {height} px',
  'fixedSize.hint': 'Content can extend beyond the page outline.',

  'leftPane.tabs': 'Palette, structure and settings',
  'leftPane.components': 'Components',
  'leftPane.tree': 'Tree',
  'leftPane.settings': 'Settings',

  'palette.search': 'Search components',
  'palette.inputs': 'Inputs',
  // Components a person picks from, such as a checkbox or a list.
  'palette.selection': 'Selection',
  'palette.layout': 'Layout',
  // Components that only show something, such as a heading or an image.
  'palette.display': 'Display',
  'palette.feedback': 'Feedback',
  'palette.navigation': 'Navigation',
  // The host's own components.
  'palette.custom': 'Custom',
  'palette.add': 'Add {component}, or drag it onto the canvas',
  'palette.empty': 'This kit declares no components.',
  'palette.noMatch': 'No components match “{search}”.',

  'startingLayout.group': 'Starting layouts',
  'startingLayout.section': 'Ruled section',
  'startingLayout.sectionHint': 'A heading, divider, and starter field.',
  'startingLayout.statistics': 'Statistics row',
  'startingLayout.statisticsHint': 'Three numbers in a compact, responsive grid.',
  'startingLayout.entry': 'Repeatable entry',
  'startingLayout.entryHint': 'An item and quantity that people can add again.',
  // Text a starting layout writes into the form, for the author to replace.
  'starterText.sectionTitle': 'Section title',
  'starterText.response': 'Your response',
  'starterText.statistic': 'Statistic {number}',
  // One row of a repeated group.
  'starterText.entry': 'Entry',
  'starterText.item': 'Item',
  'starterText.quantity': 'Quantity',

  'tree.name': 'Structure tree',
  'tree.hint':
    'Select a row here, then press Alt (Option on a Mac) and an arrow key to move it, or use the buttons below.',
  'tree.moves': 'Move the selected component',
  // On the four buttons whose full names follow. In and Out are into and out of a container.
  'tree.up': 'Up',
  'tree.down': 'Down',
  'tree.in': 'In',
  'tree.out': 'Out',
  'tree.moveUp': 'Move up {component}',
  'tree.moveDown': 'Move down {component}',
  'tree.moveIn': 'Move in {component}',
  'tree.moveOut': 'Move out {component}',
  // The same four with no component selected.
  'tree.moveUpNothing': 'Move up',
  'tree.moveDownNothing': 'Move down',
  'tree.moveInNothing': 'Move in',
  'tree.moveOutNothing': 'Move out',
} as const satisfies Record<string, string | CountedWords>
