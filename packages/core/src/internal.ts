/**
 * What the renderer and the designer share with core and no host, server or kit calls. Published
 * because those packages import it, with no compatibility promise (docs/COMPATIBILITY.md).
 */

export type { ActionRunResult } from './actions.js'
export { runActions } from './actions.js'
export { autofillPurpose } from './autofill.js'
export type { StyleSheetOptions } from './css.js'
export {
  parseDeclarations,
  printDeclarations,
  readDeclaration,
  setDeclaration,
  styleSheetFor,
} from './css.js'
export { unreadableTag } from './exhaustive.js'
export { MAX_EMBEDDED_IMAGE_BYTES } from './image.js'
export { readPath } from './json.js'
export { groupKit } from './kit.js'
export { childNodesOf } from './nodes.js'
export { optionItemsOf } from './options.js'
export type { KeyScopes } from './rows.js'
export {
  NO_ROWS,
  addressOf,
  encodeRow,
  expressionData,
  keyScopesFor,
  pushRow,
  rowContext,
  rowsOf,
} from './rows.js'
export { findParent, pathTo } from './tree.js'
export { isReadableRule, isRowScope } from './validation.js'
