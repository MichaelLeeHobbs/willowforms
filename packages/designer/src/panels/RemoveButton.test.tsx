/**
 * @vitest-environment jsdom
 */

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import type { Condition, FormDocument, Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'
import { Icon } from '../Icon.js'
import { RemoveButton } from './RemoveButton.js'
import { word } from '../words/words.js'

it('draws the trash icon and names what it removes', () => {
  const trash = render(<Icon name="trash" size={13} />).container.innerHTML
  render(
    <RemoveButton label={word('rule.remove', { rule: 'Required' })} className="fs-rule__remove" />,
  )

  const button = screen.getByRole('button', { name: 'Remove Required' })
  expect(button.innerHTML).toBe(trash)
  expect(button.className).toBe('fs-remove fs-rule__remove')
})

function Node({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const kit: Kit = {
  id: 'focus-test',
  label: 'Focus test',
  components: [
    {
      type: 'Field',
      label: 'Field',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [
        { name: 'label', label: 'Label', editor: 'string', localizable: true },
        { name: 'dense', label: 'Dense', editor: 'boolean' },
        { name: 'options', label: 'Options', editor: 'options' },
      ],
      events: ['onChange'],
    },
  ],
}
const rendererKit: RendererKit = { id: 'focus-test', renderers: { Screen: Node, Field: Node } }

const filled = (dataKey: string): Condition => ({
  op: 'notEmpty',
  value: { kind: 'ref', dataKey },
})

/** `others` are the answers a condition of the email field can read. */
function makeDocument(others = ['phone']): FormDocument {
  return {
    version: '1',
    id: 'focus',
    name: 'Focus',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'email',
          dataKey: 'email',
          type: 'Field',
          props: {
            label: { kind: 'i18n', key: 'email_label' },
            dense: { kind: 'static', value: true },
            options: {
              kind: 'static',
              value: ['a', 'b', 'c'].map((value) => ({ label: value, value })),
            },
          },
          renderWhen: {
            kind: 'condition',
            condition: { op: 'and', conditions: ['x', 'y', 'z'].map(filled) },
          },
          schema: {
            type: 'string',
            validations: [
              {
                key: 'required',
                when: {
                  kind: 'condition',
                  condition: { op: 'and', conditions: [filled('x')] },
                },
              },
              { key: 'minLength', value: 2 },
              { key: 'maxLength', value: 9 },
            ],
          },
          events: {
            onChange: ['validate', 'halt', 'emit'].map((name) => ({
              type: 'builtin',
              name,
              params: {},
            })),
          },
        },
        ...others.map((key) => ({
          key,
          dataKey: key,
          type: 'Field',
          props: {},
          schema: { type: 'string' as const },
        })),
      ],
    },
    actions: Object.fromEntries(
      ['first', 'second', 'third'].map((name) => [name, { name, body: '', params: {} }]),
    ),
    languages: ['en', 'fr', 'de'].map((code) => ({ code, name: code + ' name', bidi: 'ltr' })),
    defaultLanguage: 'en',
    translations: {},
    settings: {},
  }
}

async function setup(
  tab: string,
  initial = makeDocument(),
): Promise<ReturnType<typeof userEvent.setup>> {
  const user = userEvent.setup()
  render(<Designer initialDocument={initial} kit={kit} rendererKit={rendererKit} />)
  if (tab !== 'Settings') {
    await user.click(screen.getByRole('tab', { name: 'Tree' }))
    await user.click(screen.getByRole('treeitem', { name: /^email/ }))
  }
  await user.click(screen.getByRole('tab', { name: tab }))
  return user
}

const focused = (): string | null => {
  const element = document.activeElement
  if (!(element instanceof HTMLElement) || element === document.body) return null
  const { labels } = element as HTMLInputElement
  return element.getAttribute('aria-label') ?? labels?.[0]?.textContent ?? element.textContent
}

describe('A11Y-KBD-17: focus after removing an item from a list', () => {
  it.each<[list: string, tab: string, presses: [remove: string, next: string][]]>([
    [
      'rules',
      'Rules',
      [
        ['Minimum length', 'Remove Maximum length'],
        // Not the Remove button of a condition inside that rule.
        ['Maximum length', 'Remove Required'],
        ['Required', 'Add a rule'],
      ],
    ],
    ['conditions of a rule', 'Rules', [['Required condition 1', 'Add condition']]],
    [
      'actions',
      'Actions',
      [
        ['Validate form on onChange', 'Remove Stop actions on onChange'],
        ['Emit event on onChange', 'Remove Stop actions on onChange'],
        ['Stop actions on onChange', 'Action for onChange'],
      ],
    ],
    [
      'choices',
      'Properties',
      [
        ['option 1', 'Remove option 1'],
        ['option 2', 'Remove option 1'],
        ['option 1', '+ Add option'],
      ],
    ],
    [
      'conditions',
      'Properties',
      [
        ['Show when condition 1', 'Remove Show when condition 1'],
        ['Show when condition 2', 'Remove Show when condition 1'],
        ['Show when condition 1', 'Add condition'],
      ],
    ],
    [
      'code actions',
      'Settings',
      [
        ['first', 'Remove second'],
        ['third', 'Remove second'],
        ['second', 'New code action name'],
      ],
    ],
    // The last language cannot be removed, so its button takes no focus.
    [
      'languages',
      'Settings',
      [
        ['en name', 'Remove fr name'],
        ['de name', 'Default language, fr name'],
      ],
    ],
  ])('%s: to the next one, the one before, or what adds one', async (_list, tab, presses) => {
    const user = await setup(tab)
    for (const [remove, next] of presses) {
      screen.getByRole('button', { name: 'Remove ' + remove }).focus()
      await user.keyboard('{Enter}')
      expect(focused(), 'after removing ' + remove).toBe(next)
    }
  })
})

it('A11Y-KBD-17: focuses the comparison when nothing is left to compare, so nothing can be added', async () => {
  const user = await setup('Properties', makeDocument([]))
  for (const left of [3, 2, 1]) {
    screen.getByRole('button', { name: 'Remove Show when condition ' + String(left) }).focus()
    await user.keyboard('{Enter}')
  }

  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Add condition' }).disabled).toBe(
    true,
  )
  expect(focused()).toBe('Comparison')
})

describe('A11Y-KBD-19: a control pressed for the last time', () => {
  const pressed = (name: string): HTMLElement => screen.getByRole('button', { name })
  const isOff = (name: string): string | null => pressed(name).getAttribute('aria-disabled')

  it('keeps focus on the move button of the action it moved, to the end and past it', async () => {
    const user = await setup('Actions')
    const actions = (): (string | null)[] =>
      screen
        .getAllByRole('group', { name: / on onChange$/ })
        .map((row) => row.getAttribute('aria-label'))
    const start = actions()
    const down = 'Move down Validate form on onChange'
    const up = 'Move up Validate form on onChange'

    pressed(down).focus()
    for (let press = 0; press < 3; press += 1) {
      await user.keyboard('{Enter}')
      expect(focused(), 'press ' + String(press)).toBe(down)
    }
    expect(isOff(down)).toBe('true')
    expect(actions()).toEqual([start[1], start[2], start[0]])

    pressed(up).focus()
    for (let press = 0; press < 3; press += 1) {
      await user.keyboard('{Enter}')
      expect(focused(), 'press ' + String(press)).toBe(up)
    }
    expect(isOff(up)).toBe('true')
    expect(actions()).toEqual(start)
  })

  // jsdom keeps focus on a button that becomes `disabled`, which a browser does not.
  it('leaves Add, Undo and Redo able to hold focus when they have nothing to do', async () => {
    const user = await setup('Actions')
    await user.selectOptions(screen.getByLabelText('Action for onChange'), 'Emit event')
    for (const name of ['Add', 'Undo', 'Redo']) {
      expect(isOff(name), name + ' before').toBe('false')
      pressed(name).focus()
      await user.keyboard('{Enter}')
      expect(isOff(name), name + ' after').toBe('true')
      expect(pressed(name)).toHaveProperty('disabled', false)
      expect(focused()).toBe(name)
    }
  })
})

describe('A11Y-KBD-18: focus after Reset', () => {
  it.each([
    ['Label', 'Label'],
    ['Dense', 'Dense'],
    ['Options', 'Order'],
  ])('goes to the editor of %s', async (label, editor) => {
    const user = await setup('Properties')
    screen.getByRole('button', { name: 'Reset ' + label }).focus()
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('button', { name: 'Reset ' + label })).toBeNull()
    expect(focused()).toBe(editor)
  })
})
