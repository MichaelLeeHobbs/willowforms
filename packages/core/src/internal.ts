/**
 * What the renderer and the designer share with core and no host, server or kit calls. Published
 * because those packages import it, with no compatibility promise (docs/COMPATIBILITY.md).
 */

export type { ActionRunResult } from './actions.js'
export { ACTION_PROBLEMS, runActions } from './actions.js'
export { autofillPurpose } from './autofill.js'
export type { StyleSheetOptions } from './css.js'
export {
  parseDeclarations,
  printDeclarations,
  readDeclaration,
  setDeclaration,
  styleSheetFor,
} from './css.js'
export type { DocumentReading } from './document.js'
export { readDocument } from './document.js'
export { unreadableTag } from './exhaustive.js'
export { MAX_EMBEDDED_IMAGE_BYTES } from './image.js'
export { readPath } from './json.js'
export { KEY_PROBLEMS, whyKeyRefused } from './keys.js'
export { groupKit } from './kit.js'
export { nameLanguage } from './kit-names.js'
export { childNodesOf } from './nodes.js'
export { optionItemsOf } from './options.js'
export { countText } from './problems.js'
export type { Place, PlaceholdersIn, Problem } from './problems.js'
export type { KeyScopes } from './rows.js'
export {
  NO_ROWS,
  ROW_PROBLEMS,
  addressOf,
  encodeRow,
  expressionData,
  keyScopesFor,
  pushRow,
  rowContext,
  rowsOf,
} from './rows.js'
export { SCHEMA_LOSSES, schemaLosses } from './schema.js'
export {
  DOCUMENT_PROBLEMS,
  RENAME_PROBLEMS,
  findParent,
  pathTo,
  whyDataKeyNotSet,
  whyKeyNotRenamed,
} from './tree.js'
export { PATTERN_PROBLEMS, isReadableRule, isRowScope, whyPatternRefused } from './validation.js'
