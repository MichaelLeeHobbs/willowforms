import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  ComponentDef,
  ComponentNode,
  CodeAction,
  Device,
  FieldSchema,
  FormDocument,
  JsonValue,
  Kit,
  Language,
  PropValue,
} from '@willowforms/core'

import { buildPreset } from './presets.js'
import type { PresetId } from './presets.js'
import {
  same,
  childNodesOf,
  duplicateNode,
  findNode,
  findParent,
  insertNode,
  instantiate,
  isRecord,
  keyProblem,
  languageTag,
  moveNode,
  removeNode,
  repointBinding,
  updateNode,
  validateDocument,
  dataKeyOf,
  writersOf,
  repointDataKey,
  flatten,
  walk,
  isRowScope,
  isEmpty,
  jsonToString,
  optionEntry,
  optionValue,
  optionItemsOf,
  optionsWithItems,
} from '@willowforms/core'

export const MAX_HISTORY = 100

interface History {
  past: FormDocument[]
  present: FormDocument
  future: FormDocument[]
  label?: string
}

function commit(history: History, next: FormDocument, label?: string): History {
  if (next === history.present) return history

  if (label !== undefined && history.label === label) {
    return { past: history.past, present: next, future: [], label }
  }

  const past = [...history.past, history.present]
  return {
    // `MAX_HISTORY` past documents plus the present one: docs/spec/12-api.md#undo.
    past: past.length > MAX_HISTORY ? past.slice(past.length - MAX_HISTORY) : past,
    present: next,
    future: [],
    ...(label === undefined ? {} : { label }),
  }
}

function undo(history: History): History {
  const previous = history.past[history.past.length - 1]
  if (!previous) return history
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  }
}

function redo(history: History): History {
  const next = history.future[0]
  if (!next) return history
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  }
}

export type RenameResult = { ok: true } | { ok: false; reason: string }

export interface DesignerApi {
  document: FormDocument
  selectedKey: string | undefined
  selectedNode: ComponentNode | undefined
  canUndo: boolean
  canRedo: boolean

  select: (key: string | undefined) => void

  /** Throws a kit's `defaultRenderWhen` error, leaving the document, selection and history unchanged. */
  addComponent: (def: ComponentDef, parentKey?: string, index?: number) => boolean
  /** Throws a kit's `defaultRenderWhen` error, leaving the document, selection and history unchanged. */
  addPreset: (id: PresetId, kit: Kit, parentKey?: string) => boolean
  setProp: (key: string, name: string, value: PropValue | undefined) => void
  /**
   * `setProp` for a list of choices. When every non-empty choice reports the same
   * text, number or yes/no type, the field's data type becomes that type in the same
   * undo step, so an answer chosen from the list passes the data type check.
   */
  setOptions: (key: string, name: string, value: PropValue | undefined) => void
  setFieldSchema: (key: string, schema: FieldSchema | undefined) => void
  renameDocument: (name: string) => void
  /**
   * An empty string removes the entry, so an untranslated key falls back to showing the key rather
   * than an empty label.
   */
  setTranslation: (language: string, key: string, text: string) => void
  /**
   * The default language follows if the current default is no longer in the list, because a
   * document pointing at a language it does not have renders every translation as its raw key.
   */
  setLanguages: (languages: Language[], defaultLanguage?: string) => void
  renameKey: (key: string, nextKey: string) => RenameResult
  /**
   * Rename the value this component submits, without touching its identity.
   *
   * An empty string, or one matching the component's own key, removes the override
   * rather than storing a redundant copy of the key. Data keys are allowed to collide;
   * one that breaks the key grammar is refused.
   */
  setDataKey: (key: string, dataKey: string) => RenameResult
  /**
   * Passing undefined removes it, which is not the same as setting it to false: absent means always
   * shown.
   */
  setRenderWhen: (key: string, value: PropValue | undefined) => void
  setNodeEvents: (key: string, events: ComponentNode['events']) => void
  setCodeActions: (actions: Record<string, CodeAction>) => void
  setNodeCss: (key: string, device: Device, text: string) => void
  moveComponent: (key: string, parentKey: string, index?: number) => boolean
  duplicateComponent: (key: string) => string | undefined
  removeComponent: (key: string) => void
  replaceDocument: (next: FormDocument) => void
  /**
   * `run` must make its edits synchronously; a nested `batch` joins the outer one
   * (docs/spec/12-api.md#undo).
   */
  batch: (run: () => void) => void
  undo: () => void
  redo: () => void
}

function containerFor(root: ComponentNode, key: string | undefined): string {
  if (key === undefined) return root.key

  let node = findNode(root, key)
  if (!node) return root.key

  while (!Array.isArray(node.children)) {
    const parent = findParent(root, node.key)
    if (!parent) return root.key
    node = parent
  }
  return node.key
}

/** Where an addition that names no place goes: after a component that holds none, else last in it. */
function placeFor(
  root: ComponentNode,
  key: string | undefined,
): { parentKey: string; index: number } {
  const node = (key === undefined ? undefined : findNode(root, key)) ?? root
  const parent = Array.isArray(node.children) ? undefined : findParent(root, node.key)
  if (parent) {
    return { parentKey: parent.key, index: childNodesOf(parent).indexOf(node) + 1 }
  }

  const children = childNodesOf(node)
  const last = children.at(-1)
  return { parentKey: node.key, index: children.length - (last && onlySubmits(last) ? 1 : 0) }
}

/** The part that ends a form: it sends the answers and asks for none. */
function onlySubmits(node: ComponentNode): boolean {
  const parts = flatten(node).map((part) => part.node)
  return (
    parts.every((part) => !part.schema) &&
    parts.some((part) =>
      Object.values(isRecord(part.events) ? part.events : {})
        .flat()
        .some(
          (ref: unknown) =>
            isRecord(ref) &&
            ref['type'] === 'builtin' &&
            ref['name'] === 'emit' &&
            isRecord(ref['params']) &&
            ref['params']['event'] === 'submit',
        ),
    )
  )
}

const SCALAR_TYPES: ReadonlySet<FieldSchema['type']> = new Set(['string', 'number', 'boolean'])

function ownProp(node: ComponentNode, name: string): PropValue | undefined {
  const props: unknown = node.props
  return props !== null && typeof props === 'object' && Object.hasOwn(props, name)
    ? (props as Record<string, PropValue | undefined>)[name]
    : undefined
}

/**
 * Every non-empty choice as the kits submit it: the options, then the Radio items, which the
 * kits submit through `optionValue` over `optionsWithItems` as well.
 */
function submittedOptionValues(node: ComponentNode, options: JsonValue): JsonValue[] | undefined {
  if (!Array.isArray(options)) return undefined
  const listed = optionsWithItems(node, options)
  const items = optionItemsOf(node).flatMap((item) => {
    const value = ownProp(item, 'value')
    return value?.kind === 'static' ? [optionValue(listed, jsonToString(value.value))] : []
  })
  return options
    .map((option, index) => optionValue(listed, optionEntry(option, index, listed).value))
    .concat(items)
    .filter((value) => !isEmpty(value))
}

/**
 * The choices of a node's property named `options`, which is all a child's edit or the
 * Rules tab can read without a kit. Absent `options` are none: Reset deletes the
 * property, and the kits render it as `[]`. Undefined while they are not a fixed list.
 */
export function optionValuesOf(node: ComponentNode): JsonValue[] | undefined {
  const options = ownProp(node, 'options')
  if (options !== undefined && options.kind !== 'static') return undefined
  return submittedOptionValues(node, options?.value ?? [])
}

/**
 * The one JSON type every choice reports. With no choice at all, `string`, the type a
 * kit submits for a choice that declares no value.
 */
function optionType(values: JsonValue[] | undefined): FieldSchema['type'] | undefined {
  if (!values) return undefined
  const types = new Set(values.map((value) => typeof value as FieldSchema['type']))
  if (types.size === 0) return 'string'
  const [only] = types
  return types.size === 1 && only && SCALAR_TYPES.has(only) ? only : undefined
}

function optionSchema(
  node: ComponentNode,
  values: JsonValue[] | undefined,
): FieldSchema | undefined {
  const type = optionType(values)
  return node.schema && type && SCALAR_TYPES.has(node.schema.type)
    ? { ...node.schema, type }
    : node.schema
}

/** A Radio item, or a subtree holding one that no Radio group inside it answers for. */
const carriesOption = (node: ComponentNode | undefined): boolean =>
  node !== undefined &&
  (node.type === 'RadioItem' || (node.type !== 'RadioGroup' && optionItemsOf(node).length > 0))

function groupAbove(root: ComponentNode, key: string): string | undefined {
  for (let parent = findParent(root, key); parent; parent = findParent(root, parent.key)) {
    if (parent.type === 'RadioGroup') return parent.key
  }
  return undefined
}

function withOptionType(document: FormDocument, key: string | undefined): FormDocument {
  if (key === undefined) return document
  return withRoot(
    document,
    updateNode(document.root, key, (node) => {
      const schema = optionSchema(node, optionValuesOf(node))
      return schema && schema.type !== node.schema?.type ? { ...node, schema } : node
    }),
  )
}

/**
 * Operator and clause count, for the undo label: an edit that changes either
 * starts a new undo entry instead of folding into a run of typing.
 */
function conditionShape(value: PropValue | undefined): string {
  if (!value || value.kind !== 'condition') return ''
  const condition = value.condition as { op?: unknown; conditions?: unknown } | undefined
  const op = typeof condition?.op === 'string' ? condition.op : '?'
  const count = Array.isArray(condition?.conditions) ? condition.conditions.length : 0
  return op + ':' + String(count)
}

function writeNode(
  document: FormDocument,
  key: string,
  update: (node: ComponentNode) => ComponentNode,
): FormDocument {
  return withRoot(
    document,
    updateNode(document.root, key, (node) => {
      const next = update(node)
      /*
       * `same`, not `JSON.stringify`: spreads put keys in different orders, and
       * stringify cannot tell an absent property from one holding `undefined`.
       */
      return same(next as unknown as JsonValue, node as unknown as JsonValue) ? node : next
    }),
  )
}

function retainActionRefs(node: ComponentNode, actions: Record<string, CodeAction>): ComponentNode {
  const children = node.children?.map((child) => retainActionRefs(child, actions))
  const entries = Object.entries(node.events ?? {}).flatMap(([event, refs]) => {
    const kept =
      refs?.filter((ref) => ref.type === 'builtin' || Object.hasOwn(actions, ref.name)) ?? []
    return kept.length > 0 ? [[event, kept] as const] : []
  })
  const events = Object.fromEntries(entries) as NonNullable<ComponentNode['events']>
  const { children: _children, events: _events, ...base } = node
  return {
    ...base,
    ...(children ? { children } : {}),
    ...(entries.length > 0 ? { events } : {}),
  }
}

function withRoot(document: FormDocument, root: ComponentNode): FormDocument {
  return root === document.root ? document : { ...document, root }
}

function rowOwners(root: ComponentNode): Map<string, string | undefined> {
  const owners = new Map<string, string | undefined>()
  walk(root, (node, parent) => {
    owners.set(node.key, parent && (isRowScope(parent) ? parent.key : owners.get(parent.key)))
  })
  return owners
}

function repointNodeData(
  node: ComponentNode,
  from: string,
  to: string,
  scope: 'form' | 'row',
): ComponentNode {
  const binding = (value: PropValue): PropValue => repointDataKey(value, from, to, scope)
  const next = {
    ...node,
    props: Object.fromEntries(
      Object.entries(node.props).map(([name, value]) => [name, binding(value)]),
    ),
    ...(node.renderWhen ? { renderWhen: binding(node.renderWhen) } : {}),
    ...(Array.isArray(node.schema?.validations)
      ? {
          schema: {
            ...node.schema,
            // A host's document is ungated. An entry that is not a rule object is kept: core
            // fails every answer under it, so dropping it would loosen the form.
            validations: node.schema.validations.map((rule) =>
              isRecord(rule)
                ? {
                    ...rule,
                    ...((rule.key === 'matches' || rule.key === 'after') &&
                    rule.field === from &&
                    (rule.scope ?? 'form') === scope
                      ? { field: to }
                      : {}),
                    ...(rule.when ? { when: binding(rule.when) } : {}),
                  }
                : rule,
            ),
          },
        }
      : {}),
  }
  return (['props', 'renderWhen', 'schema'] as const).every((key) =>
    same(node[key] as JsonValue | undefined, next[key] as JsonValue | undefined),
  )
    ? node
    : next
}

const bindingKind = (value: PropValue | undefined): string => {
  if (value === undefined) return 'none'
  if (value !== null && typeof value === 'object' && 'kind' in value) {
    return String((value as { kind: unknown }).kind)
  }
  return 'static'
}

export function useDesigner(initial: FormDocument): DesignerApi {
  const [history, setHistory] = useState<History>({ past: [], present: initial, future: [] })
  const [chosenKey, setSelectedKey] = useState<string | undefined>(undefined)

  const document = history.present

  const selectedKey =
    chosenKey !== undefined && findNode(document.root, chosenKey) ? chosenKey : undefined

  /*
   * A host's document skips the `validateDocument` gate pasted JSON passes, so
   * it is checked once per mount. A warning, not a refusal: the designer is
   * where somebody repairs a broken document.
   */

  const mountedWith = useRef(initial)
  useEffect(() => {
    const problems = validateDocument(mountedWith.current)
    if (problems.length === 0) return
    console.warn(
      'WillowForms: this document does not validate. ' +
        problems.map((problem) => problem.message).join(' '),
    )
  }, [])

  // A ref, so a writer can decide against the current document before it commits: the
  // render closure is a render behind when two edits land in one tick.
  const latest = useRef(history.present)
  useEffect(() => {
    latest.current = history.present
  }, [history.present])

  // A label no edit outside the batch carries, so `commit` folds the batch's edits into
  // one entry and the edit after it starts a new one.
  const batchLabel = useRef<string | undefined>(undefined)
  const batches = useRef(0)

  const commitDecided = useCallback(
    (document: FormDocument, next: FormDocument, label?: string) => {
      if (document !== latest.current) {
        throw new Error('a document was decided against a stale read of the store')
      }

      latest.current = next
      const as = batchLabel.current ?? label
      setHistory((h) => commit(h, next, as))
    },
    [],
  )

  const batch = useCallback((run: () => void) => {
    if (batchLabel.current !== undefined) return run()
    batches.current += 1
    batchLabel.current = 'batch:' + String(batches.current)
    try {
      run()
    } finally {
      batchLabel.current = undefined
    }
  }, [])

  /**
   * Runs `mutate` outside the state updater so `latest` advances before the
   * next write in the same tick. `mutate` must be pure.
   */
  const apply = useCallback(
    (mutate: (document: FormDocument) => FormDocument, label?: string) => {
      const document = latest.current
      const next = mutate(document)
      if (next === document) return
      commitDecided(document, next, label)
    },
    [commitDecided],
  )

  const addComponent = useCallback(
    (def: ComponentDef, parentKey?: string, index?: number) => {
      const document = latest.current
      const node = instantiate(def, document.root)
      if (!node) return false

      const place =
        index === undefined
          ? placeFor(document.root, parentKey)
          : { parentKey: containerFor(document.root, parentKey), index }
      const root = insertNode(document.root, place.parentKey, node, place.index)

      if (root === document.root) return false

      const next = { ...document, root }
      commitDecided(
        document,
        carriesOption(node) ? withOptionType(next, groupAbove(root, node.key)) : next,
      )
      setSelectedKey(node.key)
      return true
    },
    [commitDecided],
  )

  const addPreset = useCallback(
    (id: PresetId, kit: Kit, parentKey?: string) => {
      const document = latest.current
      const node = buildPreset(id, kit, document.root)
      if (!node) return false
      const place = placeFor(document.root, parentKey)
      const root = insertNode(document.root, place.parentKey, node, place.index)
      if (root === document.root) return false
      const next = { ...document, root }
      commitDecided(
        document,
        carriesOption(node) ? withOptionType(next, groupAbove(root, node.key)) : next,
      )
      setSelectedKey(node.key)
      return true
    },
    [commitDecided],
  )

  const writeProp = useCallback(
    (
      key: string,
      name: string,
      value: PropValue | undefined,
      schemaFor: (node: ComponentNode) => FieldSchema | undefined = (node) => node.schema,
    ) => {
      apply(
        (document) => {
          const written = writeNode(document, key, (node) => {
            const props = { ...node.props }
            if (value === undefined) delete props[name]
            else props[name] = value
            const schema = schemaFor(node)
            return { ...node, props, ...(schema ? { schema } : {}) }
          })
          return name === 'value' &&
            written !== document &&
            carriesOption(findNode(written.root, key))
            ? withOptionType(written, groupAbove(written.root, key))
            : written
        },

        'prop:' + key + ':' + name + ':' + bindingKind(value),
      )
    },
    [apply],
  )

  const setProp = useCallback(
    (key: string, name: string, value: PropValue | undefined) => writeProp(key, name, value),
    [writeProp],
  )

  const setOptions = useCallback(
    (key: string, name: string, value: PropValue | undefined) =>
      writeProp(key, name, value, (node) => {
        if (value === undefined) return optionSchema(node, submittedOptionValues(node, []))
        return value.kind === 'static'
          ? optionSchema(node, submittedOptionValues(node, value.value))
          : node.schema
      }),
    [writeProp],
  )

  const setFieldSchema = useCallback(
    (key: string, schema: FieldSchema | undefined) => {
      apply(
        (document) =>
          writeNode(document, key, (node) => {
            if (!schema) {
              const { schema: _dropped, ...rest } = node
              return rest
            }
            return { ...node, schema }
          }),
        // Rule keys are in the label, so adding or removing a rule starts a new
        // undo entry while typing a rule's value still folds.

        'schema:' +
          key +
          ':' +
          String(schema?.type) +
          ':' +
          String(schema?.autoValidate) +
          ':' +
          (Array.isArray(schema?.validations) ? schema.validations : [])
            .map((rule: { key?: unknown } | null) => rule?.key)
            .join(','),
      )
    },
    [apply],
  )

  const renameDocument = useCallback(
    (name: string) => {
      apply(
        (document) => (document.name === name ? document : { ...document, name }),
        'document-name',
      )
    },
    [apply],
  )

  const setTranslation = useCallback(
    (language: string, key: string, text: string) => {
      apply(
        (document) => {
          const bundles =
            document.translations && typeof document.translations === 'object'
              ? document.translations
              : {}
          const held = bundles[language]
          const bundle = { ...(held && typeof held === 'object' ? held : {}) }

          if (text) bundle[key] = text
          else delete bundle[key]
          return { ...document, translations: { ...bundles, [language]: bundle } }
        },
        'translation:' + language + ':' + key,
      )
    },
    [apply],
  )

  const setLanguages = useCallback(
    (languages: Language[], defaultLanguage?: string) => {
      apply((document) => {
        if (languages.length === 0) return document
        const first = languages[0]
        if (!first) return document

        // Compared as BCP 47 tags: a default such as `en-US` never equals a bare code.
        const tags = languages.map(languageTag)
        const preferred = defaultLanguage ?? document.defaultLanguage

        return {
          ...document,
          languages,
          defaultLanguage: tags.includes(preferred) ? preferred : languageTag(first),
        }
      })
    },
    [apply],
  )

  const renameKey = useCallback(
    (key: string, nextKey: string): RenameResult => {
      const document = latest.current
      const trimmed = nextKey.trim()
      if (trimmed === key) return { ok: true }

      const problem = keyProblem(trimmed)
      if (problem) return { ok: false, reason: problem }

      // Decided here, not in a state updater: an updater runs later, so its
      // decision could not be returned to the caller.
      if (findNode(document.root, trimmed)) {
        return { ok: false, reason: trimmed + ' is already used by another component.' }
      }

      const before = findNode(document.root, key)
      if (!before) {
        return { ok: false, reason: 'There is no component keyed ' + key + ' any more.' }
      }

      const movedName = dataKeyOf(before)
      const owners = rowOwners(document.root)
      const owner = owners.get(key)
      owners.set(trimmed, owner)
      const alsoWrites = writersOf(document.root, movedName).filter(
        (each) => each !== key && owners.get(each) === owner,
      )

      const followsTheRename =
        alsoWrites.length === 0 && before.schema !== undefined && before.dataKey === undefined

      apply((document) => {
        const renamed = updateNode(document.root, key, (node) => ({
          ...node,
          key: trimmed,
          ...(node.renderWhen ? { renderWhen: repointBinding(node.renderWhen, key, trimmed) } : {}),
        }))

        if (!followsTheRename) return withRoot(document, renamed)

        // Form references can occur in any row; row references belong to one repeater.
        const repointed = new Map<string, ComponentNode>()
        for (const { node } of flatten(renamed).reverse()) {
          const next =
            owner === undefined || owners.get(node.key) === owner
              ? repointNodeData(node, movedName, trimmed, owner === undefined ? 'form' : 'row')
              : node
          const children = node.children?.map((child) => repointed.get(child.key) ?? child)
          repointed.set(
            node.key,
            children?.some((child, index) => child !== node.children?.[index])
              ? { ...next, children }
              : next,
          )
        }

        return withRoot(document, repointed.get(renamed.key) ?? renamed)
      })
      setSelectedKey((current) => (current === key ? trimmed : current))
      return { ok: true }
    },
    [apply],
  )

  const moveComponent = useCallback(
    (key: string, parentKey: string, index?: number) => {
      const document = latest.current
      const root = moveNode(document.root, key, parentKey, index)

      if (root === document.root) return false

      const next = { ...document, root }
      commitDecided(
        document,
        carriesOption(findNode(document.root, key))
          ? withOptionType(
              withOptionType(next, groupAbove(document.root, key)),
              groupAbove(root, key),
            )
          : next,
      )
      return true
    },
    [commitDecided],
  )

  const removeComponent = useCallback(
    (key: string) => {
      apply((document) => {
        const root = removeNode(document.root, key)
        if (root === document.root) return document
        const next = { ...document, root }
        return carriesOption(findNode(document.root, key))
          ? withOptionType(next, groupAbove(document.root, key))
          : next
      })
      setSelectedKey((current) => (current === key ? undefined : current))
    },
    [apply],
  )

  const duplicateComponent = useCallback(
    (key: string): string | undefined => {
      const document = latest.current

      const parent = findParent(document.root, key)
      if (!parent) return undefined

      const copy = duplicateNode(document.root, key)
      if (!copy) return undefined

      const index = parent.children?.findIndex((child) => child.key === key) ?? -1
      if (index === -1) return undefined

      const root = insertNode(document.root, parent.key, copy, index + 1)

      if (root === document.root) return undefined

      const next = { ...document, root }
      commitDecided(
        document,
        carriesOption(copy) ? withOptionType(next, groupAbove(root, copy.key)) : next,
      )
      setSelectedKey(copy.key)
      return copy.key
    },
    [commitDecided],
  )

  const setRenderWhen = useCallback(
    (key: string, value: PropValue | undefined) => {
      apply(
        (document) =>
          writeNode(document, key, (node) => {
            if (!value) {
              const { renderWhen: _dropped, ...rest } = node
              return rest
            }
            return { ...node, renderWhen: value }
          }),

        'renderWhen:' + key + ':' + (value?.kind ?? 'none') + ':' + conditionShape(value),
      )
    },
    [apply],
  )

  const setNodeEvents = useCallback(
    (key: string, events: ComponentNode['events']) => {
      apply(
        (document) =>
          writeNode(document, key, (node) => {
            const populated = Object.fromEntries(
              Object.entries(events ?? {}).filter(
                ([, refs]) => Array.isArray(refs) && refs.length > 0,
              ),
            ) as NonNullable<ComponentNode['events']>
            if (Object.keys(populated).length === 0) {
              const { events: _dropped, ...rest } = node
              return rest
            }
            return { ...node, events: populated }
          }),
        'events:' + key,
      )
    },
    [apply],
  )

  const setCodeActions = useCallback(
    (actions: Record<string, CodeAction>) => {
      apply(
        (document) => {
          const removed = Object.keys(document.actions).some(
            (name) => !Object.hasOwn(actions, name),
          )
          return {
            ...document,
            actions,
            root: removed ? retainActionRefs(document.root, actions) : document.root,
          }
        },
        'document-actions:' + Object.keys(actions).sort().join(','),
      )
    },
    [apply],
  )

  const setNodeCss = useCallback(
    (key: string, device: Device, text: string) => {
      apply(
        (document) =>
          writeNode(document, key, (node) => {
            const next = { ...(node.css ?? {}) }
            if (text.trim()) next[device] = text
            else delete next[device]

            if (Object.keys(next).length === 0) {
              const { css: _dropped, ...rest } = node
              return rest
            }
            return { ...node, css: next }
          }),
        'css:' + key + ':' + device + ':' + (text.trim() === '' ? 'cleared' : 'text'),
      )
    },
    [apply],
  )

  const setDataKey = useCallback(
    (key: string, dataKey: string): RenameResult => {
      const trimmed = dataKey.trim()
      /*
       * A data key names the answer in the payload, JSON Schema and refs, so `validateDocument`
       * judges it by the key grammar.
       */
      if (trimmed && trimmed !== key) {
        const problem = keyProblem(trimmed)
        if (problem) return { ok: false, reason: problem }
      }
      apply(
        (document) =>
          writeNode(document, key, (node) => {
            if (!trimmed || trimmed === key) {
              const { dataKey: _dropped, ...rest } = node
              return rest
            }
            return { ...node, dataKey: trimmed }
          }),
        'dataKey:' + key,
      )
      return { ok: true }
    },
    [apply],
  )

  const replaceDocument = useCallback((next: FormDocument) => {
    latest.current = next
    const as = batchLabel.current
    setHistory((h) => commit(h, next, as))
    setSelectedKey(undefined)
  }, [])

  const selectedNode = useMemo(
    () => (selectedKey ? findNode(document.root, selectedKey) : undefined),
    [document, selectedKey],
  )

  const undoNow = useCallback(
    () =>
      setHistory((h) => {
        const next = undo(h)
        latest.current = next.present
        return next
      }),
    [],
  )
  const redoNow = useCallback(
    () =>
      setHistory((h) => {
        const next = redo(h)
        latest.current = next.present
        return next
      }),
    [],
  )

  return useMemo(
    () => ({
      document,
      selectedKey,
      selectedNode,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      select: setSelectedKey,
      addComponent,
      addPreset,
      setProp,
      setOptions,
      setFieldSchema,
      renameDocument,
      setTranslation,
      setLanguages,
      renameKey,
      setDataKey,
      setRenderWhen,
      setNodeEvents,
      setCodeActions,
      setNodeCss,
      moveComponent,
      duplicateComponent,
      removeComponent,
      replaceDocument,
      batch,
      undo: undoNow,
      redo: redoNow,
    }),
    [
      document,
      selectedKey,
      selectedNode,
      history,
      addComponent,
      addPreset,
      setProp,
      setOptions,
      setFieldSchema,
      renameDocument,
      setTranslation,
      setLanguages,
      renameKey,
      setDataKey,
      setRenderWhen,
      setNodeEvents,
      setCodeActions,
      setNodeCss,
      moveComponent,
      duplicateComponent,
      removeComponent,
      replaceDocument,
      batch,
      undoNow,
      redoNow,
    ],
  )
}

/**
 * Exported for tests: `useDesigner` never exposes the history, so only these
 * can show that a `History` React already rendered from is not mutated
 * (invariant 4).
 */
export const historyOps = { commit, undo, redo }
