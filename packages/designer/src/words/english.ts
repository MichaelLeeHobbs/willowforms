import {
  ACTION_PROBLEMS,
  DOCUMENT_PROBLEMS,
  KEY_PROBLEMS,
  PATTERN_PROBLEMS,
  RENAME_PROBLEMS,
  ROW_PROBLEMS,
} from '@willowforms/core/internal'
import type { SCHEMA_LOSSES } from '@willowforms/core/internal'

import type { CountedWords } from './words.js'

/** Core's own words leave out the component, and an article and its noun change with the sentence. */
const LOSSES = {
  'schemaLoss.rule': 'an unreadable rule on {component}',
  'schemaLoss.type': 'an unreadable data type on {component}',
  'schemaLoss.earliest': 'an earliest date on {component}',
  'schemaLoss.latest': 'a latest date on {component}',
  'schemaLoss.replaced': 'a schema for {dataKey} on {component}',
} as const satisfies Record<keyof typeof SCHEMA_LOSSES, string>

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
  'language.remove': 'Remove {language}',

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

  'inspector.tabs': 'Component inspector',
  'inspector.properties': 'Properties',
  'inspector.style': 'Style',
  'inspector.actions': 'Actions',
  'inspector.rules': 'Rules',

  'properties.noSelection': 'Select a component on the canvas to edit its properties.',
  'properties.notInKit': 'Type {type} is not in the active kit.',
  'properties.advanced': 'Advanced',
  // The name that identifies a component in the form.
  'componentKey.label': 'Key',
  'dataKey.label': 'Data key',
  'dataKey.hint': 'The name this answer takes in submitted data. Defaults to the key.',
  'dataKey.submittedAs': 'Submitted as {dataKey} rather than {component}.',

  'property.missing': '{property} is empty. Fill it in, or turn on {alternative}.',
  // A screen reader says it after the name of a property that the author has set.
  'property.modified': '(modified)',
  'property.reset': 'Reset',
  'property.resetNamed': 'Reset {property}',
  // The first choice of a list: the property keeps the value the component starts with.
  'property.default': '(default)',
  'json.invalid': 'Enter valid JSON.',
  'code.lines': { one: '{count} line', other: '{count} lines' },

  // How a property gets its value.
  'binding.choose': '{property} binding',
  'binding.value': 'Value',
  'binding.expression': 'Expression',
  'binding.translation': 'Translation',
  'binding.condition': 'Condition',
  'binding.other': 'Other: {kind}',
  // {subject} is what the expression decides, such as a property's name.
  'expression.name': '{subject} expression',
  'evaluator.property':
    'Runs through the evaluator the website supplies. With no evaluator, it resolves to nothing rather than throwing, so the component still renders.',
  'evaluator.showWhen':
    'Runs through the evaluator the website supplies. With no evaluator, it resolves to nothing, which hides the component.',
  'evaluator.rule':
    'Runs through the evaluator the website supplies. With no evaluator, the rule passes rather than throwing, so it never fails a form on its own.',
  'evaluator.applyWhen':
    'Runs through the evaluator the website supplies. With no evaluator, the rule is skipped, so it never fails a form.',
  'readOnly.expressions': 'Read-only: editing expressions is turned off here.',
  'readOnly.json': 'Read-only: editing JSON is turned off here.',
  'readOnly.code': 'Read-only: editing code is turned off here.',

  'translation.key': 'Translation key',
  // Beside the form's default language.
  'translation.default': 'default',
  'translation.use': 'Use “{text}”',
  'translation.hint':
    'An untranslated key renders as the key itself, which makes a gap obvious rather than showing an empty label. Languages are managed on the Settings tab.',

  'choice.order': 'Order',
  'choice.fixed': 'Fixed / manual',
  'choice.ascending': 'Alphabetical A–Z',
  'choice.descending': 'Alphabetical Z–A',
  'choice.none': 'Add the choices people can select.',
  'choice.number': 'Option {number}',
  'choice.label': 'Label',
  'choice.value': 'Value',
  'choice.valueType': 'Value type',
  'choice.notNumber': 'Enter a finite number.',
  'choice.notJson': 'Enter a valid JSON value.',
  'choice.moveUp': 'Move option {number} up',
  'choice.moveDown': 'Move option {number} down',
  'choice.remove': 'Remove option {number}',
  'choice.add': '+ Add option',
  'choice.translate': 'Translate each label in {property}',
  'choice.translateHint':
    'The label is the text in the default language. Another language with no text for an entry shows its label too. Switching this off keeps the text in the document but not its link to the entries.',
  // The label a new choice starts with, for the author to replace.
  'starterText.choice': 'Option {number}',

  'valueType.text': 'Text',
  'valueType.number': 'Number',
  'valueType.yesNo': 'Yes / No',
  'valueType.empty': 'Empty',
  'valueType.json': 'JSON',
  'valueType.list': 'List (JSON)',
  // Several named values held as one answer.
  'valueType.group': 'Group (JSON)',
  'answer.yes': 'Yes',
  'answer.no': 'No',

  'image.placeholder': 'https://… or /images/logo.svg',
  'image.embedded': 'Embedded image',
  'image.preview': 'Preview',
  'image.embed': 'Embed an image',
  'image.remove': 'Remove image',
  'image.hint':
    'Linked images keep the form small. Embedded images are saved inside the form; no upload is required.',
  'image.notAllowed':
    'Use an http/https address, a relative path, or an embedded PNG, JPEG, WebP, or GIF up to 2 MiB.',
  'image.notLoaded': 'The image could not be loaded. Check its address or choose another file.',
  'image.badAddress': 'Use an image URL or embed a PNG, JPEG, WebP, or GIF up to 2 MiB.',
  'image.badFile': 'Choose a PNG, JPEG, WebP, or GIF up to 2 MiB. Link to SVG images by URL.',
  'image.unreadable': 'The file could not be read.',
  'image.unsupported': 'The file is not a supported image.',

  'showWhen.label': 'Show when',
  'showWhen.unrecognised': 'Always (unrecognised rule)',
  // When a rule applies.
  'applyWhen.label': 'Apply when',
  'applyWhen.unrecognised': 'Always (unrecognised guard)',
  'applyWhen.expression': 'Guard expression',
  // The choices under Show when and Apply when.
  'guard.always': 'Always',
  'guard.never': 'Never',
  'guard.condition': 'A condition',
  'guard.expression': 'An expression',
  'guard.nothingToTest': 'No other component holds data yet, so there is nothing to test against.',

  // {subject} is what the condition decides, such as Show when; {number} its place, such as 2 or 2.1.
  'condition.numbered': '{subject} condition {number}',
  'condition.remove': 'Remove {subject} condition {number}',
  'condition.outer': '{subject} condition',
  // {condition} is one of the two names above, or this one again.
  'condition.negated': '{condition}, negated',
  'condition.add': 'Add condition',
  'condition.comparison': 'Comparison',
  'condition.combine': 'Combine conditions',
  // A test reads: Left, comparison, Right. One with a single side reads: Subject, comparison.
  'condition.left': 'Left',
  'condition.leftSource': 'Left source',
  'condition.right': 'Right',
  'condition.rightSource': 'Right source',
  'condition.subject': 'Subject',
  'condition.subjectSource': 'Subject source',
  'condition.options': 'Options, one per line',
  'condition.optionsPlaceholder': 'One value per line',
  // Two groups of fields: those in the same row of a repeated group, and those of the whole form.
  'condition.thisRow': 'This row',
  'condition.thisForm': 'This form',
  // Where one side of a test comes from.
  'operand.field': 'Field',
  'operand.value': 'Value',
  'operand.websiteValue': 'Website value',
  // No field is chosen.
  'operand.none': '(none)',
  // Each stands between two names, or after one: Age, is more than, 18.
  'comparison.eq': 'is',
  'comparison.ne': 'is not',
  'comparison.gt': 'is more than',
  'comparison.gte': 'is at least',
  'comparison.lt': 'is less than',
  'comparison.lte': 'is at most',
  'comparison.empty': 'is empty',
  'comparison.notEmpty': 'is not empty',
  // Of a yes or no answer.
  'comparison.truthy': 'is on',
  'comparison.falsy': 'is off',
  'comparison.in': 'is one of',
  'comparison.notIn': 'is none of',
  // Over a list of conditions.
  'comparison.and': 'all of',
  'comparison.or': 'any of',
  // Over one condition, which must not hold.
  'comparison.not': 'not',

  // A name with its place after it, where two rows would share the name.
  'name.numbered': '{name} {number}',

  'dataType.label': 'Data type',
  'dataType.none': '(none)',
  'dataType.other': 'Other: {type}',
  'dataType.text': 'Text',
  'dataType.number': 'Number',
  'dataType.yesNo': 'Yes / No',
  'dataType.date': 'Date',
  'dataType.list': 'List',
  // Several named answers held as one.
  'dataType.group': 'Group',
  'dataType.file': 'File',
  'dataType.repeats':
    'This component repeats its contents once per row because it holds a list. Changing the type away from List stops that, and any condition inside that reads “this row” will read nothing.',
  // {kinds} is a list of the four names below.
  'dataType.choicesMixed': 'The choices mix {kinds}, so no data type accepts them all.',
  'dataType.mixText': 'text',
  'dataType.mixNumber': 'number',
  'dataType.mixYesNo': 'yes / no',
  'dataType.mixJson': 'JSON',
  // {type} is a data type, such as Number; {choice} the one choice it refuses.
  'dataType.refusesOne':
    'The {type} data type refuses {choice}: anyone who picks it cannot submit the form.',
  'dataType.refusesSeveral':
    'The {type} data type refuses {choices}: anyone who picks one cannot submit the form.',
  // The last entry of {choices} above.
  'dataType.moreChoices': { other: '{count} more' },
  'quote.text': '“{text}”',

  'rules.noSelection': 'Select a component to edit its validation.',
  'rules.noData':
    '{component} holds no form data, so it has nothing to validate. Layout and display components never appear in submitted data.',
  'rules.whileTyping': 'Validate while typing',
  'rules.heading': 'Rules',
  'rules.none': 'No rules yet. This field accepts any value.',
  // {rule} is the name of the Required rule.
  'rules.mayBeEmpty':
    'Without a {rule} rule this field stays valid while empty. Every other rule passes on an empty value.',
  'rules.add': 'Add a rule',
  'rules.choose': 'Add a rule…',
  'rules.needsField': '{rule} (needs another field)',
  'rules.otherTypes': 'For other data types',
  'ruleName.required': 'Required',
  'ruleName.minLength': 'Minimum length',
  'ruleName.maxLength': 'Maximum length',
  // Of a list: how many rows or choices it holds.
  'ruleName.minItems': 'Minimum items',
  'ruleName.maxItems': 'Maximum items',
  // Of a number.
  'ruleName.min': 'Minimum',
  'ruleName.max': 'Maximum',
  // The answer equals another field's.
  'ruleName.matches': 'Matches field',
  // The answer is later or greater than another field's.
  'ruleName.after': 'After field',
  'ruleName.pattern': 'Pattern',
  'ruleName.email': 'Email',
  'ruleName.url': 'URL',
  'ruleName.uuid': 'UUID',
  'ruleName.custom': 'Custom expression',
  'ruleName.unrecognised': 'Unrecognised rule',
  'ruleName.unrecognisedNamed': 'Unrecognised rule {rule}',
  'rule.remove': 'Remove {rule}',
  'rule.value': 'Value',
  'rule.pattern': 'Regular expression',
  'rule.patternNotExported':
    "Exported JSON Schema cannot read this pattern's syntax, so it leaves the pattern out. Write it in syntax RE2 and every JavaScript engine read, such as {portable} for \\pL, [Aa] for (?i)a or (?i:a), and $ for \\z.",
  'rule.expression': 'Expression',
  'rule.expressionHint': 'JavaScript returning true when the value is valid',
  'rule.compareWith': 'Compare with',
  'rule.chooseField': 'Choose a field…',
  'rule.fieldInRow': 'This row: {field}',
  'rule.fieldInForm': 'Form: {field}',
  // What the respondent is told when the rule fails.
  'rule.message': 'Message',
  // A rule the panel cannot draw. Guarded: it has an Apply when. Correctable: this author may edit Form JSON.
  'rule.unreadable': 'Every answer fails this rule, because the form cannot read it. Remove it.',
  'rule.unreadableCorrectable':
    'Every answer fails this rule, because the form cannot read it. Remove it, or correct it in Form JSON.',
  'rule.unreadableGuarded':
    'Every answer fails this rule while it applies, because the form cannot read it. Remove it.',
  'rule.unreadableGuardedCorrectable':
    'Every answer fails this rule while it applies, because the form cannot read it. Remove it, or correct it in Form JSON.',
  'rule.valueUnreadable':
    'Every answer that is not empty fails this rule, because its value cannot be read. Remove it and add it again.',
  'rule.valueUnreadableGuarded':
    'Every answer that is not empty fails this rule while it applies, because its value cannot be read. Remove it and add it again.',

  // The pictures a component can show, in a list to choose from.
  'icon.none': '(none)',
  'icon.text': 'text',
  'icon.textarea': 'textarea',
  'icon.number': 'number',
  'icon.date': 'date',
  'icon.file': 'file',
  'icon.checkbox': 'checkbox',
  'icon.radio': 'radio',
  'icon.select': 'select',
  'icon.switch': 'switch',
  'icon.button': 'button',
  'icon.heading': 'heading',
  'icon.paragraph': 'paragraph',
  'icon.image': 'image',
  'icon.link': 'link',
  'icon.divider': 'divider',
  'icon.stack': 'stack',
  'icon.grid': 'grid',
  'icon.box': 'box',
  'icon.card': 'card',
  'icon.screen': 'screen',
  'icon.copy': 'copy',
  'icon.plus': 'plus',
  'icon.trash': 'trash',
  'icon.progress': 'progress',
  'icon.chevron': 'chevron',
  'icon.tablet': 'tablet',
  'icon.mobile': 'mobile',
  'icon.repeat': 'repeat',
  'icon.alert': 'alert',
  'icon.tabs': 'tabs',

  'json.title': 'Form JSON',
  'json.close': 'Close',
  'json.views': 'JSON view',
  'json.document': 'Document',
  'json.schema': 'JSON Schema',
  'json.text': 'Form document JSON',
  'json.apply': 'Apply',
  'json.copy': 'Copy',
  'json.download': 'Download',
  'json.import': 'Import file',
  // Puts back the text the window opened with.
  'json.revert': 'Revert',
  'json.importHint':
    'JSON files up to 10 MiB. Linked images keep image-heavy forms smaller than embedded images.',
  'json.schemaHint':
    'An export, never storage. JSON Schema cannot express layout or nesting, so this describes the submitted data and nothing about how the form looks.',
  // {losses} is a list of the entries below.
  'json.schemaLosses': 'No equivalent here for {losses}.',
  // {rule} is a rule's key, such as matches.
  'json.schemaLoss': '{rule} on {component}',
  ...LOSSES,
  'json.documentCopied': 'The document copied to the clipboard.',
  'json.schemaCopied': 'The schema copied to the clipboard.',
  'json.noClipboard': 'This browser offers no clipboard here. Select the text and copy it instead.',
  'json.clipboardRefused':
    'The browser refused clipboard access. Select the text and copy it instead.',
  'json.fileTooLarge':
    'That file is too large. JSON files must be 10 MiB or smaller. Use linked images to reduce file size.',
  'json.fileReading': 'Reading {file}…',
  'json.fileLoaded': 'Loaded {file}. Review it, then apply.',
  'json.fileUnreadable': 'That file could not be read.',

  // Why core refuses something. A {place} is a path into the form's JSON, such as email.props.label.
  ...KEY_PROBLEMS,
  ...RENAME_PROBLEMS,
  ...PATTERN_PROBLEMS,
  ...DOCUMENT_PROBLEMS,
  ...ROW_PROBLEMS,
  ...ACTION_PROBLEMS,
} as const satisfies Record<string, string | CountedWords>
