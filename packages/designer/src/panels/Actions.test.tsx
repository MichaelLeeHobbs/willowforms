/** @vitest-environment jsdom */

import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import type { FormDocument, Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'

function Node({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const kit: Kit = {
  id: 'actions-test',
  label: 'Actions test',
  components: [
    {
      type: 'Button',
      label: 'Button',
      group: 'display',
      defaultProps: {},
      props: [],
      events: ['onClick'],
    },
  ],
}
const rendererKit: RendererKit = { id: 'actions-test', renderers: { Screen: Node, Button: Node } }

function document(): FormDocument {
  return {
    version: '1',
    id: 'actions',
    name: 'Actions',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [{ key: 'submit', type: 'Button', props: {} }],
    },
    actions: {},
    languages: [{ code: 'en', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en',
    translations: {},
    settings: {},
  }
}

describe('the actions of one event', () => {
  const setValue = { type: 'builtin' as const, name: 'setValue', params: { address: '' } }

  async function openActions(change: (document: FormDocument) => void): Promise<{
    user: ReturnType<typeof userEvent.setup>
    latest: () => FormDocument
  }> {
    const user = userEvent.setup()
    let latest = document()
    change(latest)
    const view = render(
      <Designer
        initialDocument={latest}
        kit={kit}
        rendererKit={rendererKit}
        onChange={(next) => {
          latest = next
        }}
      />,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
    await user.click(view.container.querySelector<HTMLElement>('[data-fs-tree-row="submit"]')!)
    await user.click(screen.getByRole('tab', { name: 'Actions' }))
    return { user, latest: () => latest }
  }

  it('A11Y-SR-25: are groups named by what they do, numbered where that repeats', async () => {
    const { user, latest } = await openActions((start) => {
      start.root.children![0]!.events = {
        onClick: [setValue, { type: 'builtin', name: 'halt', params: {} }, setValue],
      }
    })

    const names = ['Set field value 1', 'Stop actions', 'Set field value 2']
    for (const name of names) {
      const row = within(screen.getByRole('group', { name: name + ' on onClick' }))
      expect(row.getByLabelText('Parameters')).toBeTruthy()
      for (const control of ['Move up ', 'Move down ', 'Remove '])
        expect(row.getByRole('button', { name: control + name + ' on onClick' })).toBeTruthy()
    }

    await user.click(screen.getByRole('button', { name: 'Remove Set field value 2 on onClick' }))
    expect(latest().root.children?.[0]?.events?.onClick?.map((ref) => ref.name)).toEqual([
      'setValue',
      'halt',
    ])
    expect(screen.getByRole('group', { name: 'Set field value on onClick' })).toBeTruthy()
  })

  it('ACT-EFF-13: offers to set a website value, by its name', async () => {
    const { user, latest } = await openActions(() => {})
    await user.selectOptions(screen.getByLabelText('Action for onClick'), 'Set website value')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await user.type(screen.getByLabelText('Website value name'), 'theme{Enter}')
    await user.type(screen.getByLabelText('Value'), 'dark{Enter}')
    expect(latest().root.children?.[0]?.events?.onClick).toEqual([
      { type: 'builtin', name: 'setContext', params: { path: 'theme', value: 'dark' } },
    ])
  })

  it('drops a picked code action that is removed before it is added', async () => {
    const { user } = await openActions((start) => {
      start.actions = { save: { name: 'save', body: '', params: {} } }
    })
    const picker = screen.getByLabelText<HTMLSelectElement>('Action for onClick')
    const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Add' })
    await user.selectOptions(picker, 'code:save')
    expect(add.disabled).toBe(false)

    await user.click(screen.getByRole('tab', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Remove save' }))

    expect(picker.value).toBe('')
    expect(add.disabled).toBe(true)
  })
})

describe('action authoring', () => {
  it('wires an ordered built-in action to a declared component event', async () => {
    const user = userEvent.setup()
    let latest = document()
    const view = render(
      <Designer
        initialDocument={latest}
        kit={kit}
        rendererKit={rendererKit}
        onChange={(next) => {
          latest = next
        }}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
    await user.click(view.container.querySelector<HTMLElement>('[data-fs-tree-row="submit"]')!)
    await user.click(screen.getByRole('tab', { name: 'Actions' }))
    await user.selectOptions(screen.getByLabelText('Action for onClick'), 'builtin:announce')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(latest.root.children?.[0]?.events?.onClick).toEqual([
      { type: 'builtin', name: 'announce', params: { message: '' } },
    ])
  })

  it('authors reusable code actions at document scope', async () => {
    const user = userEvent.setup()
    let latest = document()
    render(
      <Designer
        initialDocument={latest}
        kit={kit}
        rendererKit={rendererKit}
        onChange={(next) => {
          latest = next
        }}
      />,
    )

    await user.click(screen.getByRole('tab', { name: 'Settings' }))
    await user.type(screen.getByLabelText('New code action name'), 'prepare')
    await user.click(screen.getByRole('button', { name: 'Add action' }))

    expect(latest.actions.prepare).toEqual({ name: 'prepare', body: '', params: {} })
    expect(screen.getByText(/must supply a sandboxed evaluator/)).toBeTruthy()
  })

  it('removes references when a shared code action is deleted', async () => {
    const user = userEvent.setup()
    let latest = document()
    latest = {
      ...latest,
      actions: { prepare: { name: 'prepare', body: 'return []', params: {} } },
      root: {
        ...latest.root,
        children: [
          {
            key: 'submit',
            type: 'Button',
            props: {},
            events: { onClick: [{ type: 'code', name: 'prepare' }] },
          },
        ],
      },
    }
    render(
      <Designer
        initialDocument={latest}
        kit={kit}
        rendererKit={rendererKit}
        onChange={(next) => {
          latest = next
        }}
      />,
    )

    await user.click(screen.getByRole('tab', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Remove prepare' }))

    expect(latest.actions).toEqual({})
    expect(latest.root.children?.[0]?.events).toBeUndefined()
  })
})
