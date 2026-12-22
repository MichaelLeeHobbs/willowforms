import { indexKit, instantiate, prop, walk } from '@willowforms/core'
import type { ComponentDef, ComponentNode, IconName, JsonValue, Kit } from '@willowforms/core'

import { word } from './words/words.js'
import type { Word } from './words/words.js'

export type PresetId = 'section' | 'statistics' | 'entry'

interface Recipe {
  type: string
  props: Record<string, JsonValue>
  /** Props that start with text, in the language of the interface. */
  text?: Record<string, Word>
  children?: Recipe[]
}

export interface AuthoringPreset {
  id: PresetId
  label: Word
  description: Word
  icon: IconName
  recipe: Recipe
}

const PRESETS: AuthoringPreset[] = [
  {
    id: 'section',
    label: word('startingLayout.section'),
    description: word('startingLayout.sectionHint'),
    icon: 'heading',
    recipe: {
      type: 'Stack',
      props: { gap: 12 },
      children: [
        {
          type: 'Heading',
          props: { level: 'h3' },
          text: { text: word('starterText.sectionTitle') },
        },
        { type: 'Divider', props: {} },
        { type: 'TextField', props: {}, text: { label: word('starterText.response') } },
      ],
    },
  },
  {
    id: 'statistics',
    label: word('startingLayout.statistics'),
    description: word('startingLayout.statisticsHint'),
    icon: 'grid',
    recipe: {
      type: 'Grid',
      props: { columns: 3, minColumnWidth: 120, fillWidth: true, density: 'compact', gap: 12 },
      children: [1, 2, 3].map((n) => ({
        type: 'NumberField',
        props: {},
        text: { label: word('starterText.statistic', { number: n }) },
      })),
    },
  },
  {
    id: 'entry',
    label: word('startingLayout.entry'),
    description: word('startingLayout.entryHint'),
    icon: 'repeat',
    recipe: {
      type: 'Repeater',
      props: { density: 'compact', gap: 12 },
      text: { label: word('starterText.entry') },
      children: [
        {
          type: 'Grid',
          props: { columns: 2, minColumnWidth: 180, fillWidth: true, gap: 12 },
          children: [
            { type: 'TextField', props: {}, text: { label: word('starterText.item') } },
            { type: 'NumberField', props: {}, text: { label: word('starterText.quantity') } },
          ],
        },
      ],
    },
  },
]

function supports(recipe: Recipe, definitions: ReadonlyMap<string, ComponentDef>): boolean {
  const def = definitions.get(recipe.type)
  const dataTypes: Record<string, string> = {
    TextField: 'string',
    NumberField: 'number',
    Repeater: 'array',
  }
  const dataType = dataTypes[recipe.type]
  return Boolean(
    def &&
    (!recipe.children || def.container) &&
    (!dataType || (def.dataBound && (def.dataType ?? 'string') === dataType)) &&
    Object.keys({ ...recipe.props, ...recipe.text }).every((name) =>
      def.props.some((entry) => entry.name === name),
    ) &&
    (recipe.children ?? []).every((child) => supports(child, definitions)),
  )
}

export function availablePresets(kit: Kit): AuthoringPreset[] {
  const definitions = indexKit(kit)
  return PRESETS.filter((preset) => supports(preset.recipe, definitions))
}

export function buildPreset(
  id: PresetId,
  kit: Kit,
  root: ComponentNode,
  textForForm: (word: Word) => string,
): ComponentNode | undefined {
  const preset = availablePresets(kit).find((entry) => entry.id === id)
  if (!preset) return undefined
  const definitions = indexKit(kit)
  const reserved: ComponentNode = { ...root, children: [...(root.children ?? [])] }
  walk(root, (node) => {
    if (node.dataKey) reserved.children!.push({ key: node.dataKey, type: node.type, props: {} })
  })
  function build(recipe: Recipe): ComponentNode | undefined {
    const def = definitions.get(recipe.type)
    const node = def && instantiate(def, reserved)
    if (!node) return undefined
    reserved.children!.push(node)
    const children = recipe.children?.map(build)
    if (children?.some((child) => !child)) return undefined
    return {
      ...node,
      props: {
        ...node.props,
        ...Object.fromEntries(
          Object.entries(recipe.props).map(([name, value]) => [name, prop(value)]),
        ),
        ...Object.fromEntries(
          Object.entries(recipe.text ?? {}).map(([name, text]) => [name, prop(textForForm(text))]),
        ),
      },
      ...(children ? { children: children as ComponentNode[] } : {}),
    }
  }
  return build(preset.recipe)
}
