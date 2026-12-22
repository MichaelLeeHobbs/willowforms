import { createDocument, emptyRoot, instantiate, prop } from '@willowforms/core'
import type {
  ComponentNode,
  Condition,
  FormDocument,
  JsonValue,
  ValidationRule,
} from '@willowforms/core'
import { htmlKit } from '@willowforms/kit-html'

export function node(
  type: string,
  key: string,
  values: Record<string, JsonValue> = {},
  children?: ComponentNode[],
): ComponentNode {
  const definition = htmlKit.components.find((entry) => entry.type === type)
  const result = definition && instantiate(definition, emptyRoot())
  if (!result) throw new Error('Unknown example component: ' + type)
  result.key = key
  result.props = {
    ...result.props,
    ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, prop(v)])),
  }
  if (children) result.children = children
  if (type === 'Heading')
    result.css = {
      any: `font-size: ${values['level'] === 'h1' ? '32' : '24'}px; line-height: 1.25; font-weight: 600;`,
    }
  return result
}

export function field(
  type: string,
  key: string,
  label: string,
  rules: ValidationRule[] = [],
  values: Record<string, JsonValue> = {},
): ComponentNode {
  const result = node(type, key, { label, ...values })
  if (!result.schema) throw new Error('Not a field: ' + type)
  // Copied: `required` is shared, and callers may write into a field's rules (#195).
  result.schema.validations = rules.map((rule) => ({ ...rule }))
  return result
}

export const required: ValidationRule[] = [{ key: 'required' }]
export const text = (key: string, label: string, rules: ValidationRule[] = []): ComponentNode =>
  field('TextField', key, label, rules)
export const notes = (key: string, label: string, help = ''): ComponentNode =>
  field('TextArea', key, label, [], { helperText: help, rows: 3 })
export const check = (key: string, label: string): ComponentNode => field('Checkbox', key, label)
export const date = (key: string, label: string, rules: ValidationRule[] = []): ComponentNode =>
  field('DatePicker', key, label, rules)
export const email = (key: string, label = 'Email'): ComponentNode =>
  text(key, label, [...required, { key: 'email' }])
export const number = (key: string, label: string, min = 0, max?: number): ComponentNode =>
  field('NumberField', key, label, [
    { key: 'min', value: min },
    ...(max === undefined ? [] : [{ key: 'max' as const, value: max }]),
  ])
export const select = (
  key: string,
  label: string,
  options: string[],
  mandatory = false,
): ComponentNode =>
  field('Select', key, label, mandatory ? required : [], {
    options: options.map((value) => ({ label: value, value })),
  })
export const grid = (
  key: string,
  children: ComponentNode[],
  columns = 2,
  minColumnWidth = 200,
): ComponentNode => node('Grid', key, { columns, gap: 20, minColumnWidth }, children)
export const section = (
  key: string,
  title: string,
  children: ComponentNode[],
  subtitle = '',
): ComponentNode =>
  node('Card', key, { title, subtitle, variant: 'outlined' }, [
    node('Stack', key + 'Content', { gap: 20 }, children),
  ])

export function repeat(
  key: string,
  label: string,
  children: ComponentNode[],
  help: string,
  rules: ValidationRule[] = [],
): ComponentNode {
  const limits: ValidationRule[] = [...rules, { key: 'maxItems', value: 30 }]
  const result = field('Repeater', key + 'List', label, limits, {
    helperText: help,
    gap: 20,
  })
  result.dataKey = key
  result.children = [section(key + 'Row', label + ' details', children)]
  return result
}

export const equals = (dataKey: string, value: JsonValue): Condition => ({
  op: 'eq',
  left: { kind: 'ref', dataKey },
  right: { kind: 'literal', value },
})

export function visibleWhen(component: ComponentNode, condition: Condition): ComponentNode {
  component.renderWhen = { kind: 'condition', condition }
  return component
}

export const visibleIf = (
  component: ComponentNode,
  dataKey: string,
  value: JsonValue,
): ComponentNode => visibleWhen(component, equals(dataKey, value))

export function step(key: string, title: string, children: ComponentNode[]): ComponentNode {
  const result = node('Step', key, { gap: 24 }, [
    node('Heading', key + 'Heading', { text: title, level: 'h2' }),
    ...children,
  ])
  result.renderWhen = {
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'step' },
      right: { kind: 'literal', value: title },
    },
  }
  return result
}

export function form(
  id: string,
  name: string,
  introduction: string,
  children: ComponentNode[],
): FormDocument {
  const document = createDocument(name, id)
  const labels: Record<string, string> = {
    'event-registration': 'Register',
    'customer-feedback': 'Send feedback',
    'job-application': 'Submit application',
    'project-brief': 'Send brief',
    'expense-report': 'Submit expenses',
    'volunteer-signup': 'Sign up',
    'equipment-inspection': 'Complete inspection',
    'workshop-enrollment': 'Enroll',
    'fantasy-character-sheet': 'Save character',
  }
  const checkAnswers = node('Button', 'checkAnswers', { text: 'Check answers', variant: 'outline' })
  checkAnswers.events = { onClick: [{ type: 'builtin', name: 'validate' }] }
  const submit = node('Button', 'submit', { text: labels[id] ?? 'Submit' })
  submit.events = { onClick: [{ type: 'builtin', name: 'emit', params: { event: 'submit' } }] }
  const actions = node('Stack', 'formActions', { direction: 'row', gap: 12 }, [
    checkAnswers,
    submit,
  ])
  actions.css = { any: 'flex-wrap: wrap;' }
  const lastStep = children.filter((child) => child.type === 'Step').at(-1)
  if (lastStep?.renderWhen && id !== 'fantasy-character-sheet')
    actions.renderWhen = lastStep.renderWhen
  document.root.props = { maxWidth: prop(880), gap: prop(24) }
  document.root.children = [
    node('Heading', 'heading', { text: name, level: 'h1' }),
    node('Text', 'introduction', { text: introduction }),
    ...children,
    actions,
  ]
  return document
}
