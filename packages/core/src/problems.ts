import { fillText } from './fill-text.js'

/** Where a document is wrong: said in English, and as the path to it, which every language reads. */
export interface Place {
  readonly phrase: string
  readonly path: string
}

type Value = string | number | Place | Problem

/** Why core refused something, kept as data so that an interface can say it in another language. */
export interface Problem {
  readonly reason: string
  readonly template: string
  readonly values: Readonly<Record<string, Value>>
}

export type PlaceholdersIn<Text> = Text extends `${string}{${infer Name}}${infer Rest}`
  ? Name | PlaceholdersIn<Rest>
  : never

/**
 * Each module keeps its own table, so that a page with only the renderer loads only what it says. Mark
 * each call `@__PURE__`: esbuild keeps a call it cannot see through, and the table with it.
 */
export const problemsOf =
  <const Table extends Readonly<Record<string, string>>>(table: Table) =>
  <Reason extends keyof Table & string>(
    reason: Reason,
    ...[values]: [PlaceholdersIn<Table[Reason]>] extends [never]
      ? []
      : [Readonly<Record<PlaceholdersIn<Table[Reason]>, Value>>]
  ): Problem => ({ reason, template: table[reason] ?? '', values: values ?? {} })

function valueText(value: Value): string {
  if (typeof value !== 'object') return String(value)
  return 'phrase' in value ? value.phrase : problemText(value)
}

/** The problem as an English sentence. */
export function problemText({ template, values }: Problem): string {
  return fillText(
    template,
    Object.fromEntries(Object.entries(values).map(([name, value]) => [name, valueText(value)])),
  )
}
