import { isRecord } from './guards.js'
import { indexKit } from './kit.js'
import type { ComponentDef, Kit, PropOption, PropSchema } from './kit.js'

export interface KitNaming {
  /** The BCP 47 language tag of `names`. */
  language: string
  /** By the keys of `kitNames`. A name left out, or left blank, stays as the kit wrote it. */
  names: Readonly<Record<string, string | undefined>>
}

type Named = ComponentDef | PropSchema | PropOption

/**
 * On a definition, the language of each text `withKitNames` had no name for. By its text, so that a
 * host's own label over a copied definition does not take the mark. In the global registry, because a
 * kit package can bring its own copy of core.
 */
const LEFT_IN = Symbol.for('@willowforms/core:left-in')

/** The language of a definition's label or hint, or nothing where the kit states none. */
export const nameLanguage = (kit: Kit, named: Named, text: string): string | undefined =>
  (named as { [LEFT_IN]?: ReadonlyMap<string, string> })[LEFT_IN]?.get(text) ?? kit.language

/** One name in a kit. `ownKey` is its key for this component alone; a property can lack a hint. */
interface NameUse {
  key: string
  ownKey: string
  text: string | undefined
}

/** Nothing keeps the text there is. */
type Rename = (use: NameUse) => string | undefined

type NameOf = <Text extends string | undefined>(key: string, text: Text) => Text | string

/** `kitNames` and `withKitNames` both read a kit through this, so that they agree on every key. */
function renameKit(kit: Kit, rename: Rename): ComponentDef[] {
  const renamed = <T extends Named>(
    named: T,
    own: string,
    names: (nameFor: NameOf) => Partial<T>,
  ): T => {
    const left = new Map<string, string>()
    const nameFor: NameOf = (key, text) => {
      const given = rename({ key, ownKey: own + key, text })
      if (given !== undefined) return given
      if (text !== undefined) left.set(text, nameLanguage(kit, named, text) ?? 'en')
      return text
    }
    return { ...named, ...names(nameFor), [LEFT_IN]: left }
  }

  const renamedProp = (schema: PropSchema, own: string): PropSchema =>
    renamed(schema, own, (nameFor) => {
      const label = nameFor('property.' + schema.name, schema.label)
      const hint = nameFor('hint.' + schema.name, schema.hint)
      const options = schema.options?.map((option) =>
        renamed(option, own, (nameForOption) => ({
          label: nameForOption('option.' + schema.name + '.' + valueKey(option), option.label),
        })),
      )
      return { label, ...(hint !== undefined && { hint }), ...(options && { options }) }
    })

  /**
   * Written to `initialProps`, which only a new component reads: for a saved one that omits the
   * property, `defaultProps` must go on saying what is drawn. What a component starts with says what it
   * is, so no two share a key.
   */
  const startingText = (def: ComponentDef): Partial<ComponentDef> => {
    const starts: Record<string, unknown> = { ...def.defaultProps, ...def.initialProps }
    const given = def.props.flatMap(({ name, localizable }) => {
      const text = starts[name]
      if (!localizable || typeof text !== 'string' || text.trim() === '') return []
      const key = def.type + '.text.' + name
      const own = rename({ key, ownKey: key, text })
      return own === undefined ? [] : [[name, own] as const]
    })
    return given.length === 0
      ? {}
      : { initialProps: { ...def.initialProps, ...Object.fromEntries(given) } }
  }

  return [...indexKit(kit).values()].map((def) =>
    renamed(def, '', (nameFor) => ({
      label: nameFor('component.' + def.type, def.label),
      props: def.props.map((schema) => renamedProp(schema, def.type + '.')),
      ...startingText(def),
    })),
  )
}

const valueKey = ({ value }: PropOption): string =>
  typeof value === 'string' ? value : JSON.stringify(value)

/** The first of the texts used most often. */
function commonest(texts: readonly (string | undefined)[]): string | undefined {
  const counts = new Map<string | undefined, number>()
  for (const text of texts) counts.set(text, (counts.get(text) ?? 0) + 1)
  const most = Math.max(...counts.values())
  return texts.find((text) => counts.get(text) === most)
}

/**
 * Every name in a kit by its key, and the text a new component starts with, for a translator to start
 * from. Components that name a property alike share a key; one that differs from most of them has its
 * own, with its type in front.
 */
export function kitNames(kit: Kit): Record<string, string> {
  const uses: NameUse[] = []
  renameKit(kit, (use) => {
    uses.push(use)
    return undefined
  })
  // Having no hint counts as a text: a hint one component has must not reach those given one later.
  const texts = new Map<string, (string | undefined)[]>()
  for (const { key, text } of uses) texts.set(key, [...(texts.get(key) ?? []), text])
  const shared = new Map([...texts].map(([key, each]) => [key, commonest(each)]))

  const names: Record<string, string> = {}
  for (const { key, ownKey, text } of uses)
    if (text !== undefined) names[shared.get(key) === text ? key : ownKey] = text
  return names
}

/**
 * The kit with its names in another language, as a new object: call it once for each language, outside
 * the component that draws the designer. A form already saved draws as before.
 */
export function withKitNames(kit: Kit, { language, names }: KitNaming): Kit {
  const original = kitNames(kit)
  // A table a host loads can fail to arrive.
  const given: Record<string, unknown> = isRecord(names) ? names : {}
  const textOf = (key: string): string | undefined => {
    const text = given[key]
    return typeof text === 'string' && text.trim() !== '' ? text : undefined
  }
  return {
    ...kit,
    language,
    components: renameKit(kit, ({ key, ownKey, text }) => {
      if (text === undefined) return undefined
      // The shared name would be wrong for a component whose own words differ from it.
      return textOf(ownKey) ?? (original[key] === text ? textOf(key) : undefined)
    }),
  }
}
