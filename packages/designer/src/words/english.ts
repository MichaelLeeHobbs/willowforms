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
  'component.moveUp': 'Move up {component}',
  'component.moveDown': 'Move down {component}',
  'component.duplicate': 'Duplicate {component}',
  'component.addSibling': 'Add a sibling after {component}',
  'component.remove': 'Remove {component}',
  'component.removed': '{component} removed.',
  'selection.cleared': 'Selection cleared.',

  'message.dismiss': 'Dismiss',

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

  'action.noSelection': 'Select a component to wire its actions.',
  'action.noEvents': 'This component does not raise events.',
  'action.hint':
    'Choose what happens on each event. The website that shows the form carries the actions out, and must supply a sandboxed evaluator to run code actions.',
  // {event} is the event's name in code, such as onClick.
  'action.choose': 'Action for {event}',
  'action.none': 'Choose an action…',
  'action.builtIn': 'Built-ins',
  'action.code': 'Code actions',
  'action.add': 'Add',
  'action.onEvent': '{action} on {event}',
  // {action} is the entry above, or the name of a code action.
  'action.moveUp': 'Move up {action}',
  'action.moveDown': 'Move down {action}',
  'action.remove': 'Remove {action}',
  'action.advanced': 'Advanced parameters',
  'action.parameters': 'Parameters',
  'actionName.setValue': 'Set field value',
  'actionName.clearValue': 'Clear field value',
  // Moves the keyboard focus to a component.
  'actionName.focus': 'Focus component',
  // Has a screen reader say something.
  'actionName.announce': 'Announce message',
  'actionName.setContext': 'Set website value',
  'actionName.validate': 'Validate form',
  'actionName.emit': 'Emit event',
  // The actions after it do not run.
  'actionName.halt': 'Stop actions',
  'parameters.notJson': 'Parameters must be valid JSON.',
  'parameters.notObject': 'Parameters must be a JSON object.',

  'targetField.label': 'Target field',
  'targetField.none': 'Choose a field…',
  'targetField.unavailable': 'Unavailable field — {field}',
  'targetField.locked':
    'Another target would clear the value, which is JSON, and editing that is turned off here.',
  'targetField.row': 'Row number',
  // For a row inside a row: 1 is the outer one.
  'targetField.rowAtLevel': 'Row number (level {number})',
  'targetField.rowHint':
    'Targets a specific row, counted from 1. The website that shows the form decides how to handle a row that does not exist.',
  'targetField.noFields': 'Add a field to the form to choose a target.',
  'targetComponent.label': 'Component to focus',
  'targetComponent.none': 'Choose a component…',
  'targetComponent.unavailable': 'Unavailable component — {component}',
  'announcement.message': 'Message',
  'websiteValue.name': 'Website value name',
  'websiteValue.hint': 'The website that shows the form decides which names exist.',
  'validation.scope': 'Validation scope (optional)',
  'customEvent.name': 'Event name',
  // The data that goes with the event.
  'customEvent.payloadHeading': 'Event payload (optional)',
  // Why the actions after it do not run.
  'stop.reason': 'Reason (optional)',

  // The value an action sets, and the one it sends with an event.
  'actionValue.value': 'Value',
  'actionValue.valueType': 'Value type',
  'actionValue.clearValue': 'Clear value',
  'actionValue.payload': 'Payload',
  'actionValue.payloadType': 'Payload type',
  'actionValue.clearPayload': 'Clear payload',
  // {value} is one of the names above, for a box that takes JSON.
  'actionValue.asJson': '{value} (JSON)',
  'actionValue.none': 'No value',
  'actionValue.current': 'Current value: {value}',
  'actionValue.jsonOff':
    'A list or object is entered as JSON, and editing that is turned off here.',
  'actionValue.jsonOffWithValue':
    'Current value: {value}. A list or object is entered as JSON, and editing that is turned off here.',
  'actionValue.notNumber': 'Enter a valid number.',
  'actionValue.notWhole': 'Enter a whole number.',
  'actionValue.tooSmall': 'Enter a valid number of at least {limit}.',
  'actionValue.tooLarge': 'Enter a valid number of at most {limit}.',
  'actionValue.notJsonList': 'Enter a valid JSON list.',
  'actionValue.notJsonObject': 'Enter a valid JSON object.',
  // The text is JSON, but of another kind.
  'actionValue.notList': 'Enter a JSON list.',
  'actionValue.notObject': 'Enter a JSON object.',

  'form.name': 'Form name',
  // How closely the form's parts are set.
  'form.density': 'Form density',
  'form.densityInherited': 'Set by the website',
  'form.densityComfortable': 'Comfortable',
  'form.densityCompact': 'Compact',
  'language.heading': 'Languages',
  // The visible name of the choice below it, which must begin with the same words.
  'language.default': 'Default',
  'language.defaultNamed': 'Default language, {language}',
  // The visible name of the choice below it, which must begin with the same words.
  'language.rightToLeft': 'Right to left',
  'language.rightToLeftNamed': 'Right to left, {language}',
  'language.remove': 'Remove {language}',
  'language.code': 'Code',
  'language.name': 'Name',
  'language.namePlaceholder': 'French',
  'language.add': 'Add language',
  'language.codeNeeded': 'Enter a language code, such as fr or pt-BR.',
  'language.scriptUnsupported':
    'A script subtag such as zh-Hans-CN is not supported yet. Use zh or zh-CN.',
  'language.exists': '{language} is already in the list.',
  'codeAction.heading': 'Code actions',
  'codeAction.hint':
    'WillowForms stores this source but never runs it. The website that shows the form must supply a sandboxed evaluator to run it.',
  // The code itself.
  'codeAction.body': 'Body',
  'codeAction.parameters': 'Default parameters',
  'codeAction.newName': 'New code action name',
  // An example of a name, which holds only letters, numbers and underscores.
  'codeAction.namePlaceholder': 'actionName',
  'codeAction.add': 'Add action',
  'codeAction.exists': '{action} already exists.',

  'style.noSelection': 'Select a component to style it.',
  // A heading over the settings that this kind of component has of its own.
  'style.fromComponent': 'From this component',
  'style.backgroundImage': 'Background image',
  'style.appearance': 'Appearance',
  'style.appliesTo': 'Applies to',
  'style.everyWidth': 'Every width',
  'style.desktopOnly': 'Desktop only',
  'style.tabletOnly': 'Tablet only',
  'style.mobileOnly': 'Mobile only',
  'style.everyWidthHint':
    'The base layer, applied at every width. A device overrides it at its own.',
  'style.deviceHint': 'Overrides the base layer at this width. The canvas is showing it.',
  // The setting has no value of its own.
  'style.default': 'Default',
  'style.custom': 'Custom',
  'style.other': 'Other: {value}',
  // Two CSS values: which applies depends on the direction the form's language is read in.
  'style.either': '{first} or {second}',
  'style.unit': '{property} unit',
  'style.notSize': 'Enter a valid size.',
  'style.notColor': 'Enter a color name or choose a color.',
  // Opens a color picker. In English {property} is in lower case, because it is inside a sentence.
  'style.chooseColor': 'Choose {property}',
  // What is set is CSS that the control above cannot show.
  'customStyle.value': 'Custom: {value}.',
  'customStyle.valueAdvanced': 'Custom: {value}. Edit in Advanced CSS.',
  'customStyle.another': 'Custom: {value}. Choose another to replace it.',
  'customStyle.anotherAdvanced': 'Custom: {value}. Edit in Advanced CSS or choose another.',
  'customStyle.size': 'Custom: {value}. Enter a size to replace it.',
  'customStyle.sizeAdvanced': 'Custom: {value}. Edit in Advanced CSS or enter a size.',
  'customStyle.color': 'Custom: {value}. Enter a color to replace it.',
  'customStyle.colorAdvanced': 'Custom: {value}. Edit in Advanced CSS or enter a color.',
  'textAlign.label': 'Text alignment',
  'textAlign.left': 'Left',
  'textAlign.center': 'Center',
  'textAlign.right': 'Right',
  'textFormat.label': 'Text formatting',
  'textFormat.bold': 'Bold',
  'textFormat.italic': 'Italic',
  'textFormat.underline': 'Underline',
  'textFormat.strikethrough': 'Strikethrough',
  'font.label': 'Font family',
  'font.default': 'Default font',
  'font.system': 'System UI',
  'font.sansSerif': 'Sans serif',
  'font.serif': 'Serif',
  'font.monospace': 'Monospace',
  'font.custom': 'Custom — {font}',
  'style.textSize': 'Text size',
  'style.textColor': 'Text color',
  'style.width': 'Component width',
  'style.alignmentHint':
    "Alignment positions text inside the component. Use the parent layout's alignment to position whole components.",
  'spacing.heading': 'Spacing',
  // The space between a component's edge and what it holds.
  'spacing.inside': 'Inside spacing',
  'spacing.insideTop': 'Inside top',
  'spacing.insideRight': 'Inside right',
  'spacing.insideBottom': 'Inside bottom',
  'spacing.insideLeft': 'Inside left',
  // The space between a component and its neighbours.
  'spacing.outside': 'Outside spacing',
  'spacing.outsideTop': 'Outside top',
  'spacing.outsideRight': 'Outside right',
  'spacing.outsideBottom': 'Outside bottom',
  'spacing.outsideLeft': 'Outside left',
  'spacing.top': 'Top',
  'spacing.right': 'Right',
  'spacing.bottom': 'Bottom',
  'spacing.left': 'Left',
  'style.backgroundAndBorder': 'Background and border',
  'style.backgroundColor': 'Background color',
  'border.thickness': 'Border thickness',
  'border.style': 'Border appearance',
  'border.styleNone': 'None',
  'border.styleSolid': 'Solid',
  'border.styleDashed': 'Dashed',
  'border.styleDotted': 'Dotted',
  'border.styleDouble': 'Double',
  'border.color': 'Border color',
  'border.rounding': 'Corner rounding',
  // Where the four sides, or the four corners, differ: top 4px.
  'border.sideValue': '{side} {value}',
  'border.top': 'top',
  'border.right': 'right',
  'border.bottom': 'bottom',
  'border.left': 'left',
  'border.topLeft': 'top left',
  'border.topRight': 'top right',
  'border.bottomRight': 'bottom right',
  'border.bottomLeft': 'bottom left',

  'css.heading': 'Advanced CSS',
  'css.padding': 'Padding',
  'css.margin': 'Margin',
  'css.align': 'Align',
  'css.width': 'Width',
  'css.background': 'Background',
  'css.border': 'Border',
  'css.radius': 'Radius',
  // Examples of what to type, so all but the word "or" is CSS.
  'css.paddingExample': '8px, or 8px 16px',
  'css.marginExample': '0, or 8px auto',
  'css.text': 'CSS',
  'css.hint': 'Declarations only, applied to this component. Selectors cannot reach inside it.',
  'css.unclosedInAdvanced': 'Close the quotes and brackets in Advanced CSS first.',
  'css.unclosedBelow': 'Close the quotes and brackets in the CSS below first.',
  'css.unclosed':
    'This component’s styling has an unclosed quote or bracket, so nothing can be added to it.',
  // This and the next three name everything that is refused: CONF-STYLE-14.
  'css.valueRefused':
    'That value cannot be written as CSS: one value may not contain ; or !, and styling may not contain braces, <, @, backslashes, the comment markers /* and */, a line break inside quotes, unclosed quotes or brackets, view-transition-name, or calls to url(), src(), image(), image-set(), element(), cross-fade() or filter().',
  'css.textRefused':
    'Declarations only, and this will not be applied: styling may not contain braces, <, @, backslashes, the comment markers /* and */, a line break inside quotes, unclosed quotes or brackets, view-transition-name, or calls to url(), src(), image(), image-set(), element(), cross-fade() or filter().',
  'css.notApplied':
    'None of this styling is applied: styling may not contain braces, <, @, backslashes, the comment markers /* and */, a line break inside quotes, unclosed quotes or brackets, view-transition-name, or calls to url(), src(), image(), image-set(), element(), cross-fade() or filter().',
  // {names} is a list of CSS property names.
  'css.notAppliedBecause':
    'None of this styling is applied because of {names}: styling may not contain braces, <, @, backslashes, the comment markers /* and */, a line break inside quotes, unclosed quotes or brackets, view-transition-name, or calls to url(), src(), image(), image-set(), element(), cross-fade() or filter().',

  'canvas.preview': 'Preview',
  'canvas.edit': 'Back to editing',
  // Beside a choice of the form's own steps.
  'canvas.step': 'Step',
  'canvas.validate': 'Validate',
  'canvas.clearData': 'Clear data',
  'canvas.diagnostics': 'Diagnostics',
  // Opens the drawer below. In Preview on a phone, it shares one row with canvas.edit.
  'canvas.more': 'More',
  // The name of the drawer that holds the controls that row has no room for.
  'canvas.moreControls': 'More controls',
  'canvas.data': 'Data',
  'canvas.errors': 'Errors',
  'canvas.emptyTitle': 'Start building your form',
  'canvas.emptyHint':
    'Click a component in the palette or drag it onto the canvas. Use the Tree tab to select and arrange components with your keyboard.',
  'canvas.noRenderer': 'No renderer for component type {type} (key {component}).',
  // On the frame round a selected component whose kit has no name for it.
  'selection.unnamed': 'Component',
  // After the component's name, on the same frame.
  'selection.hidden': 'Hidden in preview',
  // Tooltips on the frame's buttons, whose full names also say the component.
  'selection.moveUp': 'Move up',
  'selection.moveDown': 'Move down',
  'selection.duplicate': 'Duplicate',
  'selection.addSibling': 'Add a sibling',
  'selection.remove': 'Remove',
  'preview.invalid': {
    one: 'Check {count} field before submitting.',
    other: 'Check {count} fields before submitting.',
  },
  'preview.tooManySteps': {
    other:
      'Preview checks at most {count} steps and this form names at least that many, so it cannot say every answer is valid.',
  },
  'preview.valid': 'All answers are valid.',
  'preview.submitted': 'Form is valid. Submission simulated; no data was sent.',
  'preview.event': 'Event “{event}” requested. Preview only; no data was sent.',
  'preview.action': 'Action “{action}” is for the website to carry out; Preview did not apply it.',
  'preview.codeAction': 'Code action “{action}” is for the website to run; Preview did not run it.',
  'preview.codeActionUnnamed': 'A code action is for the website to run; Preview did not run it.',
  'preview.actionFailed': 'Action could not run: {problem}',
  'formData.title': 'Form data',
  // The button that opens it, and the box that holds it.
  'formData.json': 'Form data JSON',
  'formData.hint': 'Current answers from Preview. Unanswered fields may be absent.',
  'formData.copy': 'Copy JSON',
  'formData.selectAll': 'Select all',
  'formData.copied': 'Form data copied to the clipboard.',
  'formData.noClipboard':
    'This browser offers no clipboard here. The JSON is selected; copy it with your keyboard or browser menu.',
  'formData.clipboardRefused':
    'The browser refused clipboard access. The JSON is selected; copy it with your keyboard or browser menu.',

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
  // The button that closes a window, wherever one opens.
  'dialog.close': 'Close',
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
