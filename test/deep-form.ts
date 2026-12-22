import { MAX_TREE_DEPTH, createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode, FormData, FormDocument } from '../packages/core/src/index.js'

/**
 * A form nested to the limit, with a text field at every level, and data that gives each repeater
 * among its containers one row. A level is `level1` and its field `field1`.
 */
export function deepForm(containers: readonly string[]): {
  document: FormDocument
  data: FormData
} {
  let data: FormData = {}
  let below: ComponentNode[] = []
  for (let depth = MAX_TREE_DEPTH; depth > 0; depth -= 1) {
    const field: ComponentNode = {
      key: 'field' + String(depth),
      type: 'TextField',
      props: { label: prop('Field ' + String(depth)) },
      schema: { type: 'string', validations: [] },
    }
    if (depth === MAX_TREE_DEPTH) {
      below = [field]
      continue
    }
    const type = containers[depth % containers.length] ?? 'Box'
    const key = 'level' + String(depth)
    const list = type === 'Repeater'
    if (list) data = { [key]: [data] }
    below = [
      field,
      {
        key,
        type,
        props: {},
        children: below,
        ...(list ? { schema: { type: 'array' as const, validations: [] } } : {}),
      },
    ]
  }
  const document = createDocument('Deep', 'deep')
  document.root.children = below
  return { document, data }
}
