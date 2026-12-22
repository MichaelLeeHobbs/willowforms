import { createDocument, instantiate, prop } from '@willowforms/core'
import type { ComponentNode, FormDocument, JsonValue } from '@willowforms/core'
import { htmlKit } from '@willowforms/kit-html'

const SEVERITIES = ['info', 'success', 'warning', 'error']

function build(): FormDocument {
  const document = createDocument('Component catalogue', 'catalogue')
  const add = (type: string, props: Record<string, JsonValue> = {}): ComponentNode => {
    const def = htmlKit.components.find((entry) => entry.type === type)
    const node = def && instantiate(def, document.root)
    if (!def || !node) throw new Error('Could not create ' + type)
    const has = (name: string): boolean => def.props.some((schema) => schema.name === name)
    if (has('label')) node.props['label'] = prop(type + ' question')
    if (has('helperText')) node.props['helperText'] = prop('Instructions for ' + type)
    if (has('placeholder')) node.props['placeholder'] = prop(type + ' placeholder')
    if (has('options'))
      node.props['options'] = prop([
        { label: 'First option', value: 'first' },
        { label: 'Second option', value: 'second' },
      ])
    for (const [name, value] of Object.entries(props)) node.props[name] = prop(value)
    document.root.children?.push(node)
    return node
  }

  for (const def of htmlKit.components) {
    if (def.root) continue
    if (def.type === 'Alert') {
      for (const severity of SEVERITIES)
        add('Alert', { severity, title: severity + ' Alert title', text: severity + ' Alert text' })
    } else if (def.type === 'Card') {
      add('Card', { title: 'Card title', subtitle: 'Card subtitle' })
    } else if (def.type === 'Image') {
      add('Image', { alt: 'Example illustration' })
    } else if (def.type === 'Link') {
      add('Link', { href: '#example' })
    } else if (def.type === 'Breadcrumbs') {
      add('Breadcrumbs', { items: [{ label: 'Forms', href: '#forms' }, { label: 'Current form' }] })
    } else if (def.type === 'RadioItem') {
      add('RadioGroup', { label: 'Radio items question', options: [] }).children = [
        {
          key: 'firstItem',
          type: 'RadioItem',
          props: { label: prop('First item'), value: prop('a') },
        },
        {
          key: 'secondItem',
          type: 'RadioItem',
          props: { label: prop('Second item'), value: prop('b') },
        },
      ]
    } else if (def.type === 'Step') {
      // Each shows for its own step alone, and a second one gives the first a Next to enable.
      add('Step')
      add('Step')
    } else if (def.type === 'Repeater') {
      add('Repeater').children = [
        {
          key: 'rowAnswer',
          type: 'TextField',
          props: { label: prop('Repeated answer'), helperText: prop('Instructions for this row') },
          schema: { type: 'string' },
        },
        {
          key: 'rowPick',
          type: 'Checkbox',
          props: { label: prop('Repeated pick') },
          schema: { type: 'boolean' },
        },
      ]
    } else {
      add(def.type)
    }
  }
  return document
}

export const catalogue = build()
