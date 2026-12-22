// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createDocument, findNode, validateForm } from '@willowforms/core'
import type { ComponentNode, PropValue, ValidationRule } from '@willowforms/core'
import { useDesigner } from './store.js'

function reference(dataKey: string, scope: 'form' | 'row' = 'form'): PropValue {
  return {
    kind: 'condition',
    condition: { op: 'notEmpty', value: { kind: 'ref', dataKey, scope } },
  }
}

const field = (key: string, dataKey?: string): ComponentNode => ({
  key,
  type: 'TextField',
  props: {},
  ...(dataKey ? { dataKey } : {}),
  schema: { type: 'string', validations: [] },
})

describe('renaming answer references', () => {
  it('updates property conditions, rule guards, and cross-field rules together', () => {
    const document = createDocument('Confirm email', 'rename')
    document.root.children = [
      field('email'),
      {
        ...field('confirmation'),
        props: { disabled: reference('email') },
        schema: {
          type: 'string',
          validations: [
            { key: 'required', when: reference('email') },
            { key: 'matches', field: 'email' },
          ],
        },
      },
    ]
    const { result } = renderHook(() => useDesigner(document))
    act(() => {
      result.current.renameKey('email', 'contactEmail')
    })
    const root = result.current.document.root
    expect(findNode(root, 'confirmation')?.props['disabled']).toEqual(reference('contactEmail'))
    expect(validateForm(root, { contactEmail: 'same', confirmation: 'same' })).toEqual({})
    expect(validateForm(root, { contactEmail: 'same' })).toHaveProperty('confirmation')
    act(() => {
      result.current.undo()
    })
    expect(result.current.document).toEqual(document)
  })

  it('LOC-TRN-10: leaves translation keys and their translations as they were', () => {
    const document = createDocument('Translated', 'translated')
    const props: ComponentNode['props'] = {
      label: { kind: 'i18n', key: 'email_label' },
      options: { kind: 'static', value: [{ label: 'A', value: 'a', labelKey: 'email_options_a' }] },
    }
    const validations: ValidationRule[] = [
      { key: 'required', message: { kind: 'i18n', key: 'email_required_message' } },
    ]
    document.root.children = [{ ...field('email'), props, schema: { type: 'string', validations } }]
    const texts = { email_label: 'Email', email_options_a: 'A', email_required_message: 'Needed' }
    document.translations = { 'en-US': texts, fr: { email_label: 'Courriel' } }
    const { result } = renderHook(() => useDesigner(document))
    act(() => {
      result.current.renameKey('email', 'contactEmail')
    })

    const renamed = findNode(result.current.document.root, 'contactEmail')
    expect(renamed?.props).toEqual(props)
    expect(renamed?.schema?.validations).toEqual(validations)
    expect(result.current.document.translations).toEqual({
      'en-US': texts,
      fr: { email_label: 'Courriel' },
    })
  })

  it('keeps form and row references separate when both scopes use the same answer name', () => {
    const document = createDocument('Scoped answers', 'scopes')
    document.root.children = [
      field('email'),
      {
        key: 'people',
        dataKey: 'contacts',
        type: 'Repeater',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [
          field('rowEmail', 'email'),
          {
            ...field('confirmation'),
            props: { formCondition: reference('email'), rowCondition: reference('email', 'row') },
            renderWhen: reference('email', 'row'),
            schema: {
              type: 'string',
              validations: [{ key: 'matches', field: 'email', scope: 'row' }],
            },
          },
        ],
      },
    ]
    const { result } = renderHook(() => useDesigner(document))
    act(() => {
      result.current.renameKey('email', 'contactEmail')
    })
    const confirmation = findNode(result.current.document.root, 'confirmation')
    expect(confirmation?.props['formCondition']).toEqual(reference('contactEmail'))
    expect(confirmation?.props['rowCondition']).toEqual(reference('email', 'row'))
    expect(confirmation?.renderWhen).toEqual(reference('email', 'row'))
    expect(confirmation?.schema?.validations).toEqual([
      { key: 'matches', field: 'email', scope: 'row' },
    ])
  })

  it('CONF-KEY-09: leaves expressions and action parameters that spell the old name alone', () => {
    const document = createDocument('Computed', 'computed')
    const kept: Pick<ComponentNode, 'props' | 'renderWhen' | 'events'> = {
      props: { label: { kind: 'computed', expression: 'data.email' } },
      renderWhen: { kind: 'computed', expression: 'data.email !== ""' },
      events: {
        onChange: [
          { type: 'builtin', name: 'setValue', params: { address: 'email', value: 'email' } },
          { type: 'builtin', name: 'focus', params: { nodeKey: 'email' } },
          { type: 'code', name: 'send', params: { email: 'data.email' } },
        ],
      },
    }
    const custom: ValidationRule = {
      key: 'custom',
      expression: 'data.email === value',
      when: { kind: 'computed', expression: 'data.email' },
    }
    document.root.children = [
      { ...field('email'), ...kept },
      {
        ...field('confirmation'),
        ...kept,
        schema: { type: 'string', validations: [custom, { key: 'matches', field: 'email' }] },
      },
    ]
    const actions = { send: { name: 'send', body: 'data.email', params: { to: 'email' } } }
    document.actions = actions
    const { result } = renderHook(() => useDesigner(document))
    act(() => {
      result.current.renameKey('email', 'contactEmail')
    })
    const { root } = result.current.document
    const confirmation = findNode(root, 'confirmation')
    expect(confirmation).toMatchObject(kept)
    expect(confirmation?.schema?.validations).toEqual([
      custom,
      { key: 'matches', field: 'contactEmail' },
    ])
    expect(result.current.document.actions).toEqual(actions)
    expect(findNode(root, 'email')).toBeUndefined()
    expect(findNode(root, 'contactEmail')).toMatchObject(kept)
  })

  it('renames beside a field whose rules hold an entry that is not an object', () => {
    const document = createDocument('Broken rules', 'broken')
    const rules = [null, { key: 'matches', field: 'email' }] as unknown as ValidationRule[]
    document.root.children = [
      field('email'),
      { ...field('confirmation'), schema: { type: 'string', validations: rules } },
    ]
    const { result } = renderHook(() => useDesigner(document))
    act(() => {
      result.current.renameKey('email', 'contactEmail')
    })
    expect(findNode(result.current.document.root, 'confirmation')?.schema?.validations).toEqual([
      null,
      { key: 'matches', field: 'contactEmail' },
    ])
  })

  it('updates references in the renamed field’s row without changing other repeaters', () => {
    const document = createDocument('Two lists', 'rows')
    document.root.children = ['first', 'second'].map((key, index) => ({
      key,
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [
        field(index === 0 ? 'email' : 'otherEmail', index === 0 ? undefined : 'email'),
        {
          ...field(`${key}Confirmation`),
          renderWhen: reference('email', 'row'),
          schema: {
            type: 'string',
            validations: [{ key: 'matches', field: 'email', scope: 'row' }],
          },
        },
      ],
    }))
    const { result } = renderHook(() => useDesigner(document))
    act(() => {
      result.current.renameKey('email', 'contactEmail')
    })
    expect(findNode(result.current.document.root, 'firstConfirmation')?.renderWhen).toEqual(
      reference('contactEmail', 'row'),
    )
    expect(findNode(result.current.document.root, 'secondConfirmation')?.renderWhen).toEqual(
      reference('email', 'row'),
    )
    expect(
      validateForm(result.current.document.root, {
        first: [{ contactEmail: 'same', firstConfirmation: 'same' }],
        second: [{ email: 'other', secondConfirmation: 'other' }],
      }),
    ).toEqual({})
  })
})
