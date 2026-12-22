/**
 * @vitest-environment jsdom
 */

import { fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { expectCaughtError } from '../../../test/caught-error.js'
import { useState } from 'react'
import type { ReactNode } from 'react'
import type {
  ActionEvaluator,
  ActionRef,
  ComponentNode,
  Effect,
  FormContext,
  FormData,
  FormDocument,
  PropValue,
} from '@willowforms/core'
import {
  MAX_ROWS,
  applyChange,
  contextValues,
  validateAcross,
  validateForm,
} from '@willowforms/core'

import { FormRenderer } from './index.js'
import type { FormRendererProps, NodeRenderer, NodeRendererProps, RendererKit } from './index.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

function Field({ nodeProps, value, error, onChange }: NodeRendererProps): ReactNode {
  return (
    <div {...nodeProps}>
      <input
        aria-label={nodeProps['data-fs-key']}
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
      />
      <span data-testid={nodeProps['data-fs-key'] + '-error'}>{error ?? ''}</span>
    </div>
  )
}

const kit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field } }

function documentOf(children: ComponentNode[]): FormDocument {
  return {
    version: '1',
    id: 'doc',
    name: 'Contact',
    root: { key: 'root', type: 'Screen', props: {}, children },
    actions: {},
    // With a dialect, as `createDocument` makes: without one a bundle keyed by
    // tag and one keyed by bare code are the same string (Trap 5, write-tests).
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }
}

/** The props a kit's renderer receives for one component with this binding as its `label`. */
function resolvedLabel(label: PropValue, evaluate?: FormRendererProps['evaluate']): unknown {
  const received = vi.fn<(label: unknown) => void>()
  function Probe({ nodeProps, props }: NodeRendererProps): ReactNode {
    received(props['label'])
    return <div {...nodeProps} />
  }
  render(
    <FormRenderer
      document={documentOf([{ key: 'probe', type: 'Probe', props: { label } }])}
      rendererKit={{ id: 'probe', renderers: { Screen: Screen_, Probe } }}
      data={{}}
      evaluate={evaluate}
      onChange={() => undefined}
    />,
  )
  expect(received).toHaveBeenCalled()
  return received.mock.lastCall?.[0]
}

const field = (key: string, dataKey?: string): ComponentNode => ({
  key,
  ...(dataKey ? { dataKey } : {}),
  type: 'Field',
  props: {},
  schema: { type: 'string', validations: [] },
})

describe('action lifecycle events', () => {
  it('dispatches onMount after the node is mounted', () => {
    const document = documentOf([])
    document.root.events = {
      onMount: [{ type: 'builtin', name: 'announce', params: { message: 'Mounted' } }],
    }
    const onEffects = vi.fn()

    render(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
        onEffects={onEffects}
      />,
    )

    expect(onEffects.mock.calls).toEqual([
      [
        [{ kind: 'announce', message: 'Mounted' }],
        { nodeKey: 'root', event: 'onMount', address: 'root' },
      ],
    ])
  })

  it('dispatches onUnmount with the latest configured handler', () => {
    const document = documentOf([])
    document.root.events = {
      onUnmount: [{ type: 'builtin', name: 'announce', params: { message: 'Unmounted' } }],
    }
    const onEffects = vi.fn()
    const view = render(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
        onEffects={onEffects}
      />,
    )

    view.unmount()

    expect(onEffects.mock.calls).toEqual([
      [
        [{ kind: 'announce', message: 'Unmounted' }],
        { nodeKey: 'root', event: 'onUnmount', address: 'root' },
      ],
    ])
  })
})

describe('what a code action reads', () => {
  const recorded: ActionRef = { type: 'code', name: 'record' }
  const evaluated = (
    document: FormDocument,
    data: FormData,
    act: () => void,
  ): Parameters<ActionEvaluator>[1][] => {
    const seen: FormData[] = []
    document.actions = { record: { name: 'record', body: 'record', params: {} } }
    render(
      <FormRenderer
        document={document}
        rendererKit={actionKit}
        data={data}
        onChange={() => undefined}
        evaluateAction={(_body, answers) => {
          seen.push(answers)
          return []
        }}
      />,
    )
    act()
    return seen
  }

  function Acting(rendered: NodeRendererProps): ReactNode {
    const { nodeProps, events, onChange } = rendered
    return (
      <div {...nodeProps}>
        <input
          aria-label={nodeProps['data-fs-key']}
          value=""
          onChange={(e) => {
            onChange(e.target.value)
            events?.onChange?.(e.target.value)
          }}
          onBlur={() => events?.onBlur?.('left')}
        />
      </div>
    )
  }
  const Rows = ({ nodeProps, children }: NodeRendererProps): ReactNode => (
    <div {...nodeProps}>{children}</div>
  )
  const actionKit: RendererKit = {
    id: 'acting',
    renderers: { Screen: Screen_, Field: Acting, Rows },
  }

  it.each<[string, Partial<ComponentNode>]>([
    ['a question', { schema: { type: 'string', validations: [] } }],
    ['a component without a schema', {}],
  ])(
    'ACT-CODE-14: a change to %s is among the answers its own action is given',
    (_what, schema) => {
      const name: ComponentNode = {
        key: 'nameField',
        dataKey: 'name',
        type: 'Field',
        props: {},
        events: { onChange: [recorded] },
        ...schema,
      }

      const seen = evaluated(documentOf([name]), { name: 'Ad', city: 'York' }, () =>
        fireEvent.change(screen.getByLabelText('nameField'), { target: { value: 'Ada' } }),
      )

      expect(seen).toEqual([{ name: 'Ada', city: 'York' }])
    },
  )

  it('ACT-CODE-14: a change in a repeated row is among them in its own row', () => {
    const list: ComponentNode = {
      key: 'peopleList',
      dataKey: 'people',
      type: 'Rows',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [{ ...field('nameField', 'name'), events: { onChange: [recorded] } }],
    }

    const seen = evaluated(documentOf([list]), { people: [{ name: 'Bo' }, { name: 'Ad' }] }, () =>
      fireEvent.change(screen.getAllByLabelText('nameField')[1]!, { target: { value: 'Ada' } }),
    )

    expect(seen).toEqual([{ people: [{ name: 'Bo' }, { name: 'Ada' }] }])
  })

  it('leaves the answers alone for a value that is not a change', () => {
    const name = { ...field('nameField', 'name'), events: { onBlur: [recorded] } }

    const seen = evaluated(documentOf([name]), { name: 'Ada' }, () =>
      fireEvent.blur(screen.getByLabelText('nameField')),
    )

    expect(seen).toEqual([{ name: 'Ada' }])
  })
})

describe('what a dispatched action does to the form', () => {
  const Press = ({ nodeProps, events }: NodeRendererProps): ReactNode => (
    <button {...nodeProps} type="button" onClick={() => events?.onClick?.()}>
      {nodeProps['data-fs-key']}
    </button>
  )
  const pressKit: RendererKit = { ...kit, renderers: { ...kit.renderers, Press } }
  const press = (key: string, refs: ActionRef[]): ComponentNode => ({
    key,
    type: 'Press',
    props: {},
    events: { onClick: refs },
  })

  it('ACT-EFF-11: hands effects to the host and applies none of them itself', () => {
    const effects: Effect[] = [
      { kind: 'setValue', address: 'name', value: 'Grace' },
      { kind: 'clearValue', address: 'name' },
      { kind: 'setContext', path: 'member', value: true },
      { kind: 'focus', nodeKey: 'name' },
      { kind: 'validate' },
    ]
    const refs = effects.map(({ kind, ...params }): ActionRef => ({
      type: 'builtin',
      name: kind,
      params,
    }))
    const members: ComponentNode = {
      ...field('memberNumber'),
      renderWhen: {
        kind: 'condition',
        condition: {
          op: 'eq',
          left: { kind: 'context', path: 'member' },
          right: { kind: 'literal', value: true },
        },
      },
    }
    const missing: ComponentNode = {
      ...field('email'),
      schema: { type: 'string', validations: [{ key: 'required' }] },
    }
    const onChange = vi.fn()
    const onEffects = vi.fn()
    const form = (data: FormData, context: FormContext, errors = {}): ReactNode => (
      <FormRenderer
        document={documentOf([field('name'), missing, members, press('go', refs)])}
        rendererKit={pressKit}
        data={data}
        context={context}
        errors={errors}
        onChange={onChange}
        onEffects={onEffects}
      />
    )
    const answers = { name: 'Ada' }
    const context = { member: false }
    const view = render(form(answers, context))
    fireEvent.click(screen.getByRole('button', { name: 'go' }))

    expect(onEffects.mock.calls.map(([batch]) => batch as Effect[])).toEqual([effects])
    expect(onChange).not.toHaveBeenCalled()
    expect([answers, context]).toEqual([{ name: 'Ada' }, { member: false }])
    expect(screen.getByLabelText('name')).toHaveProperty('value', 'Ada')
    expect(screen.queryByLabelText('memberNumber')).toBeNull()
    expect(document.activeElement).toBe(document.body)
    expect(screen.getByTestId('email-error').textContent).toBe('')

    view.rerender(form({ name: 'Grace' }, { member: true }, { email: 'Enter an email.' }))
    expect(screen.getByLabelText('name')).toHaveProperty('value', 'Grace')
    expect(screen.queryByLabelText('memberNumber')).not.toBeNull()
    expect(screen.getByTestId('email-error').textContent).toBe('Enter an email.')
  })

  it.each<[string, ActionRef, string]>([
    ['throws', { type: 'code', name: 'throws' }, 'Code action failed.'],
    [
      'returns no list',
      { type: 'code', name: 'returnsText' },
      'Code action did not return an effect list.',
    ],
    ['is not defined', { type: 'code', name: 'absent' }, 'Unknown code action.'],
    ['is an unknown built-in', { type: 'builtin', name: 'absent' }, 'Invalid built-in action.'],
  ])(
    'ACT-CODE-07, ACT-CODE-09: reports an action that %s, and keeps the form usable',
    (_what, failing, message) => {
      const source = documentOf([
        {
          key: 'guestList',
          dataKey: 'guests',
          type: 'Repeater',
          props: {},
          schema: { type: 'array', validations: [] },
          children: [field('guestName', 'name'), press('greet', [failing])],
        },
        press('other', [failing]),
      ])
      source.actions = {
        throws: { name: 'throws', body: 'throws', params: {} },
        returnsText: { name: 'returnsText', body: 'returnsText', params: {} },
      }
      const onActionError = vi.fn()
      const onEffects = vi.fn()
      const onError = vi.fn()
      function Host(): ReactNode {
        const [data, setData] = useState<FormData>({ guests: [{ name: 'Ada' }, { name: 'Grace' }] })
        return (
          <FormRenderer
            document={source}
            rendererKit={{ ...pressKit, renderers: { ...pressKit.renderers, Repeater: Screen_ } }}
            data={data}
            evaluateAction={(body) => {
              if (body === 'throws') throw new Error('the script broke')
              return 'not a list'
            }}
            onChange={(address, value) =>
              setData((current) => applyChange(current, address, value))
            }
            onEffects={onEffects}
            onActionError={onActionError}
            onError={onError}
          />
        )
      }
      render(<Host />)
      fireEvent.click(screen.getAllByRole('button', { name: 'greet' })[1]!)
      fireEvent.click(screen.getByRole('button', { name: 'other' }))

      expect(onActionError.mock.calls).toEqual([
        [message, { nodeKey: 'greet', event: 'onClick', address: 'guests[1].greet' }],
        [message, { nodeKey: 'other', event: 'onClick', address: 'other' }],
      ])
      expect(onEffects).not.toHaveBeenCalled()
      expect(onError).not.toHaveBeenCalled()

      const names = screen.getAllByLabelText('guestName')
      fireEvent.change(names[1]!, { target: { value: 'Hopper' } })
      expect(names.map((input) => (input as HTMLInputElement).value)).toEqual(['Ada', 'Hopper'])
    },
  )
})

describe('data keys in the renderer', () => {
  it('reads a value under the data key', () => {
    render(
      <FormRenderer
        document={documentOf([field('emailField', 'email')])}
        rendererKit={kit}
        data={{ email: 'a@b.com' }}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('emailField')).toHaveProperty('value', 'a@b.com')
  })

  it('reports a change under the data key', () => {
    const onChange = vi.fn()
    render(
      <FormRenderer
        document={documentOf([field('emailField', 'email')])}
        rendererKit={kit}
        data={{}}
        onChange={onChange}
      />,
    )

    fireEvent.change(screen.getByLabelText('emailField'), { target: { value: 'a@b.com' } })
    expect(onChange).toHaveBeenCalledWith('email', 'a@b.com')
  })

  it('shows an error addressed to the node key', () => {
    render(
      <FormRenderer
        document={documentOf([field('emailField', 'email')])}
        rendererKit={kit}
        data={{}}
        errors={{ emailField: 'Required.' }}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByTestId('emailField-error').textContent).toBe('Required.')
  })

  it("shows core's error, or a host's own text for it, as text", () => {
    const named: ComponentNode = {
      ...field('nameField', 'name'),
      schema: { type: 'string', validations: [{ key: 'minLength', value: 3 }] },
    }
    const form = documentOf([named, field('emailField', 'email')])
    const found = validateForm(form.root, { name: 'Al' })
    expect(found['nameField']?.code).toBe('minLength')

    render(
      <FormRenderer
        document={form}
        rendererKit={kit}
        data={{ name: 'Al' }}
        errors={{ ...found, emailField: 'Already registered.' }}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByTestId('nameField-error').textContent).toBe(
      'Too short. The minimum length is 3.',
    )
    expect(screen.getByTestId('emailField-error').textContent).toBe('Already registered.')
  })

  it.each([null, 5, {}, { message: null }])(
    'draws the field without an error for a server reply that holds %j in place of one',
    (reply) => {
      render(
        <FormRenderer
          document={documentOf([field('emailField', 'email')])}
          rendererKit={kit}
          data={{ email: 'a@b.com' }}
          errors={{ emailField: reply as unknown as string }}
          onChange={() => undefined}
        />,
      )

      expect(screen.getByLabelText('emailField')).toHaveProperty('value', 'a@b.com')
      expect(screen.getByTestId('emailField-error').textContent).toBe('')
    },
  )

  it('gives two components sharing a data key the same value and separate errors', () => {
    render(
      <FormRenderer
        document={documentOf([field('personal', 'email'), field('work', 'email')])}
        rendererKit={kit}
        data={{ email: 'a@b.com' }}
        errors={{ work: 'Use a work address.' }}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('personal')).toHaveProperty('value', 'a@b.com')
    expect(screen.getByLabelText('work')).toHaveProperty('value', 'a@b.com')
    expect(screen.getByTestId('personal-error').textContent).toBe('')
    expect(screen.getByTestId('work-error').textContent).toBe('Use a work address.')
  })

  it('keeps data-fs-key as the node key, because the canvas hit-tests on it', () => {
    const { container } = render(
      <FormRenderer
        document={documentOf([field('emailField', 'email')])}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="emailField"]')).not.toBeNull()
    expect(container.querySelector('[data-fs-key="email"]')).toBeNull()
  })
})

describe('two forms on one page', () => {
  const styled = (): FormDocument => {
    const document = documentOf([field('email')])
    document.root.children![0]!.css = { any: 'color: rgb(1, 2, 3)' }
    return document
  }

  it('gives each rendered form its own scope', () => {
    const { container } = render(
      <>
        <FormRenderer document={styled()} rendererKit={kit} data={{}} onChange={() => undefined} />
        <FormRenderer document={styled()} rendererKit={kit} data={{}} onChange={() => undefined} />
      </>,
    )

    const scopes = [...container.querySelectorAll('[data-fs-key="email"]')].map((el) =>
      el.getAttribute('data-fs-scope'),
    )

    expect(scopes).toHaveLength(2)
    expect(scopes[0]).toBeTruthy()
    expect(scopes[0]).not.toBe(scopes[1])
  })

  it('gives two forms a server renders separately their own scope', () => {
    const styledRoot = documentOf([field('email')])
    styledRoot.root.css = { any: 'color: rgb(4, 5, 6)' }
    const scopeOf = (document: FormDocument): string | undefined => {
      const host = window.document.createElement('div')
      host.innerHTML = renderToString(
        <FormRenderer document={document} rendererKit={kit} data={{}} onChange={() => undefined} />,
      )
      return host.querySelector('[data-fs-key="root"]')?.getAttribute('data-fs-scope') ?? undefined
    }

    const first = scopeOf(styled())
    const second = scopeOf(styledRoot)

    expect(first).toBeTruthy()
    expect(first).not.toBe(second)
  })

  it('confines each stylesheet to the form that owns it', () => {
    const { container } = render(
      <>
        <FormRenderer document={styled()} rendererKit={kit} data={{}} onChange={() => undefined} />
        <FormRenderer document={styled()} rendererKit={kit} data={{}} onChange={() => undefined} />
      </>,
    )

    const sheets = [...container.querySelectorAll('style')].map((el) => el.textContent ?? '')
    expect(sheets).toHaveLength(2)

    for (const sheet of sheets) expect(sheet).toContain('[data-fs-scope=')
    expect(sheets[0]).not.toBe(sheets[1])
  })

  it('contains a styled form by a rule in the same sheet, and leaves an unstyled one alone', () => {
    const { container } = render(
      <>
        <FormRenderer document={styled()} rendererKit={kit} data={{}} onChange={() => undefined} />
        <FormRenderer
          document={documentOf([field('email')])}
          rendererKit={kit}
          data={{}}
          onChange={() => undefined}
        />
      </>,
    )

    const forms = [...container.querySelectorAll('[data-fs-key="root"]')].map(
      (root) => root.parentElement?.parentElement,
    )
    expect(forms.map((form) => form?.hasAttribute('data-fs-form'))).toEqual([true, true])
    expect(forms.map((form) => form?.hasAttribute('data-fs-contained'))).toEqual([true, false])
    // An authored rule selects by key, so it cannot reach an element without one.
    expect(forms[0]?.hasAttribute('data-fs-key')).toBe(false)
    expect(forms[0]?.firstElementChild?.hasAttribute('data-fs-key')).toBe(false)
    expect(container.querySelector('style')?.textContent).toMatch(
      /^:where\(\[data-fs-contained\]\)\{[^}]+\}\n\[data-fs-contained\]>\*\{[^}]*contain:paint;overflow:auto\}\n\[data-fs-scope=/,
    )
  })

  it('keeps a field in place when the form gains its first styling', () => {
    const plain = documentOf([field('email')])
    const drawn = (document: FormDocument): ReactNode => (
      <FormRenderer document={document} rendererKit={kit} data={{}} onChange={() => undefined} />
    )
    const { container, rerender } = render(drawn(plain))
    const before = container.querySelector('[data-fs-key="email"]')
    rerender(drawn(styled()))

    expect(container.querySelector('style')).not.toBeNull()
    expect(container.querySelector('[data-fs-key="email"]')).toBe(before)
  })

  it('carries the nonce a CSP host gave it onto the style element', () => {
    const document = documentOf([field('email')])
    document.root.css = { any: 'color: rgb(4, 5, 6)' }

    const { container } = render(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{}}
        nonce="abc123"
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('style')?.getAttribute('nonce')).toBe('abc123')
  })

  it('emits no nonce attribute when the host gave none', () => {
    // An empty `nonce=""` is not absent: a browser treats it as a nonce that
    // matches nothing.
    const document = documentOf([field('email')])
    document.root.css = { any: 'color: rgb(4, 5, 6)' }

    const { container } = render(
      <FormRenderer document={document} rendererKit={kit} data={{}} onChange={() => undefined} />,
    )

    const style = container.querySelector('style')
    expect(style).not.toBeNull()
    expect(style?.hasAttribute('nonce')).toBe(false)
  })

  it('puts the scope on the root as well, which a descendant selector would miss', () => {
    const document = documentOf([field('email')])
    document.root.css = { any: 'color: rgb(4, 5, 6)' }

    const { container } = render(
      <FormRenderer document={document} rendererKit={kit} data={{}} onChange={() => undefined} />,
    )

    const scope = container.querySelector('[data-fs-key="root"]')?.getAttribute('data-fs-scope')
    expect(scope).toBeTruthy()

    const sheet = container.querySelector('style')?.textContent ?? ''
    expect(sheet).toContain('][data-fs-key="root"]')
    expect(sheet).not.toContain('] [data-fs-key="root"]')
  })
})

describe('the host context', () => {
  const gated = (key: string): ComponentNode => ({
    ...field(key),
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'user.role' },
        right: { kind: 'literal', value: 'admin' },
      },
    },
  })

  const renderWith = (context?: FormContext): void => {
    render(
      <FormRenderer
        document={documentOf([field('always'), gated('adminOnly')])}
        rendererKit={kit}
        data={{}}
        {...(context ? { context } : {})}
        onChange={() => undefined}
      />,
    )
  }

  it('shows a component whose rule the context satisfies', () => {
    renderWith({ user: { role: 'admin' } })
    expect(screen.getByLabelText('adminOnly')).toBeTruthy()
  })

  it('hides it when the context says otherwise', () => {
    renderWith({ user: { role: 'viewer' } })
    expect(screen.queryByLabelText('adminOnly')).toBeNull()
    expect(screen.getByLabelText('always')).toBeTruthy()
  })

  it('hides it when no context was supplied at all', () => {
    // Indistinguishable here from a role that is not admin; `missingContext`
    // is the check for this.
    renderWith()
    expect(screen.queryByLabelText('adminOnly')).toBeNull()
  })

  it('hands the context to a computed binding as well', () => {
    const evaluate = vi.fn().mockReturnValue('from the host')
    render(
      <FormRenderer
        document={documentOf([
          {
            ...field('a'),
            props: { label: { kind: 'computed', expression: 'ctx.user.role' } },
          },
        ])}
        rendererKit={kit}
        data={{}}
        context={{ user: { role: 'admin' } }}
        evaluate={evaluate}
        onChange={() => undefined}
      />,
    )

    expect(evaluate).toHaveBeenCalledWith('ctx.user.role', {}, { user: { role: 'admin' } })
  })
})

describe('revealing what a condition hides', () => {
  const conditional = (): FormDocument =>
    documentOf([
      field('always'),
      {
        ...field('sometimes'),
        renderWhen: {
          kind: 'condition',
          condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'consent' } },
        },
      },
    ])

  it('leaves it out by default, which is what a person filling in the form gets', () => {
    render(
      <FormRenderer
        document={conditional()}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('always')).toBeTruthy()
    expect(screen.queryByLabelText('sometimes')).toBeNull()
  })

  it('FILL-ANS-03: leaves an answer with the host while its question is hidden', () => {
    const onChange = vi.fn()
    const form = (data: FormData): ReactNode => (
      <FormRenderer document={conditional()} rendererKit={kit} data={data} onChange={onChange} />
    )
    const answers = { always: 'a', sometimes: 'kept' }
    const { rerender } = render(form({ ...answers, consent: true }))
    expect(screen.getByLabelText('sometimes')).toHaveProperty('value', 'kept')

    const held = { ...answers, consent: false }
    rerender(form(held))
    expect(screen.queryByLabelText('sometimes')).toBeNull()
    fireEvent.change(screen.getByLabelText('always'), { target: { value: 'b' } })

    expect(onChange.mock.calls).toEqual([['always', 'b']])
    expect(held).toEqual({ ...answers, consent: false })
  })

  it('FILL-ANS-06: hides everything inside a hidden container', () => {
    const consent = (key: string, children: ComponentNode[]): ComponentNode => ({
      key,
      type: 'Screen',
      props: {},
      renderWhen: {
        kind: 'condition',
        condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'consent' } },
      },
      children,
    })
    const shown: ComponentNode = {
      ...field('alwaysOn'),
      renderWhen: { kind: 'static', value: true },
    }
    const group: ComponentNode = {
      key: 'inner',
      type: 'Screen',
      props: {},
      children: [field('deep')],
    }
    const form = (consented: boolean): ReactNode => (
      <FormRenderer
        document={documentOf([consent('box', [field('child'), shown, group]), field('beside')])}
        rendererKit={kit}
        data={{ consent: consented }}
        onChange={() => undefined}
      />
    )
    const { container, rerender } = render(form(true))
    const drawn = (): (string | null)[] =>
      [...container.querySelectorAll('[data-fs-key]')].map((el) => el.getAttribute('data-fs-key'))
    expect(drawn()).toEqual(['root', 'box', 'child', 'alwaysOn', 'inner', 'deep', 'beside'])

    rerender(form(false))
    expect(drawn()).toEqual(['root', 'beside'])
  })

  it('draws it when asked, marked so the surface can tell it apart', () => {
    const { container } = render(
      <FormRenderer
        document={conditional()}
        rendererKit={kit}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('sometimes')).toBeTruthy()
    expect(
      container.querySelector('[data-fs-key="sometimes"]')?.getAttribute('data-fs-hidden'),
    ).toBe('true')
  })

  it('does not mark a component the condition actually shows', () => {
    const { container } = render(
      <FormRenderer
        document={conditional()}
        rendererKit={kit}
        data={{ consent: true }}
        revealHidden
        onChange={() => undefined}
      />,
    )

    expect(
      container.querySelector('[data-fs-key="sometimes"]')?.hasAttribute('data-fs-hidden'),
    ).toBe(false)
    expect(container.querySelector('[data-fs-key="always"]')?.hasAttribute('data-fs-hidden')).toBe(
      false,
    )
  })

  it('reveals a hidden container and everything under it', () => {
    const document = documentOf([
      {
        key: 'box',
        type: 'Screen',
        props: {},
        renderWhen: { kind: 'static', value: false },
        children: [field('buried')],
      },
    ])

    render(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('buried')).toBeTruthy()
  })

  it('marks everything under a hidden container, which a person would not be shown either', () => {
    const document = documentOf([
      {
        key: 'box',
        type: 'Screen',
        props: {},
        renderWhen: { kind: 'static', value: false },
        children: [
          field('buried'),
          { key: 'inner', type: 'Screen', props: {}, children: [field('deeper')] },
        ],
      },
      field('beside'),
    ])

    const { container } = render(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    const mark = (key: string): string | null | undefined =>
      container.querySelector(`[data-fs-key="${key}"]`)?.getAttribute('data-fs-hidden')
    expect(['box', 'buried', 'inner', 'deeper'].map(mark)).toEqual(['true', 'true', 'true', 'true'])
    expect(mark('beside'), 'a sibling of the hidden container is shown').toBeNull()
  })

  it('takes the mark off everything under a container once its condition shows it', () => {
    const document = documentOf([
      field('open'),
      {
        key: 'box',
        type: 'Screen',
        props: {},
        renderWhen: {
          kind: 'condition',
          condition: {
            op: 'eq',
            left: { kind: 'ref', dataKey: 'open' },
            right: { kind: 'literal', value: 'yes' },
          },
        },
        children: [field('buried')],
      },
    ])
    const draw = (open: string): ReactNode => (
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{ open }}
        revealHidden
        onChange={() => undefined}
      />
    )
    const view = render(draw('no'))
    const mark = (): string | null | undefined =>
      view.container.querySelector('[data-fs-key="buried"]')?.getAttribute('data-fs-hidden')
    expect(mark(), 'the container is not hidden to begin with').toBe('true')

    view.rerender(draw('yes'))

    expect(mark()).toBeNull()
  })
})

describe('a repeater', () => {
  /*
   * Every key differs from its data key on purpose: row coordinates come from
   * answers and DOM keys from components, and equal names would hide a mix-up
   * (Trap 11, write-tests).
   */
  const repeating = (): FormDocument =>
    documentOf([
      field('email'),
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [field('street', 'line1')],
      },
    ])

  const twoRows = { email: 'a@b.co', addresses: [{ line1: 'one' }, { line1: 'two' }] }

  it('follows the rows when the data gains and loses one', () => {
    const { rerender } = render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        onChange={() => undefined}
      />,
    )
    expect(screen.getAllByLabelText('street')).toHaveLength(2)

    rerender(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={{ ...twoRows, addresses: [{ line1: 'one' }, { line1: 'two' }, { line1: 'three' }] }}
        onChange={() => undefined}
      />,
    )
    expect(
      screen.getAllByLabelText('street').map((input) => (input as HTMLInputElement).value),
    ).toEqual(['one', 'two', 'three'])

    rerender(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={{ ...twoRows, addresses: [{ line1: 'two' }] }}
        onChange={() => undefined}
      />,
    )
    expect(
      screen.getAllByLabelText('street').map((input) => (input as HTMLInputElement).value),
    ).toEqual(['two'])
  })

  it('re-addresses the rows that are left after one is removed', () => {
    const { container, rerender } = render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={{ ...twoRows, addresses: [{ line1: 'one' }, { line1: 'two' }, { line1: 'three' }] }}
        onChange={() => undefined}
      />,
    )

    rerender(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={{ ...twoRows, addresses: [{ line1: 'two' }, { line1: 'three' }] }}
        onChange={() => undefined}
      />,
    )

    expect(
      [...container.querySelectorAll('[data-fs-key="street"]')].map((element) =>
        element.getAttribute('data-fs-row'),
      ),
    ).toEqual(['addresses[0]', 'addresses[1]'])
  })

  it('keeps the element in place when the row under it changes, which is the cost of index keys', () => {
    // A row has no identity to key on, so state the browser owns (a file input's contents, an
    // IME composition, the selection) stays with the position.
    const { container, rerender } = render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        onChange={() => undefined}
      />,
    )

    const first = container.querySelectorAll('[data-fs-key="street"] input')[0]
    expect(first).toBeTruthy()

    rerender(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={{ ...twoRows, addresses: [{ line1: 'two' }] }}
        onChange={() => undefined}
      />,
    )

    const remaining = container.querySelectorAll('[data-fs-key="street"] input')[0]
    expect(remaining, 'the row element was replaced rather than reused').toBe(first)
    expect((remaining as HTMLInputElement).value).toBe('two')
  })

  it('draws its children once per row, with each row holding its own answer', () => {
    render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        onChange={() => undefined}
      />,
    )

    const inputs = screen.getAllByLabelText('street')
    expect(inputs).toHaveLength(2)
    expect(inputs[0]).toHaveProperty('value', 'one')
    expect(inputs[1]).toHaveProperty('value', 'two')
  })

  it('draws nothing for a value that is not a list', () => {
    render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={{ addresses: 'nonsense' }}
        onChange={() => undefined}
      />,
    )
    expect(screen.queryByLabelText('street')).toBeNull()
  })

  it('marks which row an element is in', () => {
    const { container } = render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        onChange={() => undefined}
      />,
    )

    const rows = [...container.querySelectorAll('[data-fs-key="street"]')].map((el) =>
      el.getAttribute('data-fs-row'),
    )
    expect(rows).toEqual(['addresses[0]', 'addresses[1]'])
    expect(container.querySelectorAll('[data-fs-key="line1"]')).toHaveLength(0)
    expect(container.querySelector('[data-fs-key="addressList"]')).toBeTruthy()
    expect(container.querySelector('[data-fs-key="email"]')?.hasAttribute('data-fs-row')).toBe(
      false,
    )
  })

  it('reports a change at an address naming the row', () => {
    const onChange = vi.fn()
    render(
      <FormRenderer document={repeating()} rendererKit={kit} data={twoRows} onChange={onChange} />,
    )

    fireEvent.change(screen.getAllByLabelText('street')[1] as HTMLElement, {
      target: { value: 'edited' },
    })

    expect(onChange).toHaveBeenCalledWith('addresses[1].line1', 'edited')
  })

  it('gives each row its own error', () => {
    const { container } = render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        errors={{ 'addresses[1].street': 'Wrong.' }}
        onChange={() => undefined}
      />,
    )

    const messages = [...container.querySelectorAll('[data-testid="street-error"]')].map(
      (el) => el.textContent,
    )
    expect(messages).toEqual(['', 'Wrong.'])
  })
})

describe('a repeater on an authoring surface', () => {
  const empty = (): FormDocument =>
    documentOf([
      {
        key: 'addresses',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [field('line1')],
      },
    ])

  it('draws nothing for a person filling in the form', () => {
    render(
      <FormRenderer document={empty()} rendererKit={kit} data={{}} onChange={() => undefined} />,
    )
    expect(screen.queryByLabelText('line1')).toBeNull()
  })

  it('draws one row while editing, so the subtree can be reached', () => {
    render(
      <FormRenderer
        document={empty()}
        rendererKit={kit}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )
    expect(screen.getAllByLabelText('line1')).toHaveLength(1)
  })

  it('does not invent a row when there is real data to draw', () => {
    render(
      <FormRenderer
        document={empty()}
        rendererKit={kit}
        data={{ addresses: [{ line1: 'a' }, { line1: 'b' }] }}
        revealHidden
        onChange={() => undefined}
      />,
    )
    expect(screen.getAllByLabelText('line1')).toHaveLength(2)
  })
})

describe('an i18n binding', () => {
  const translated = (): FormDocument => ({
    ...documentOf([
      {
        key: 'greeting',
        type: 'Field',
        props: { label: { kind: 'i18n', key: 'greeting_label' } },
        schema: { type: 'string', validations: [] },
      },
    ]),
    languages: [
      { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
      { code: 'fr', name: 'French', bidi: 'ltr' },
    ],
    defaultLanguage: 'en-US',
    translations: {
      'en-US': { greeting_label: 'Your name' },
      fr: { greeting_label: 'Votre nom' },
    },
  })

  const labelOf = (container: HTMLElement): string | null =>
    container.querySelector('[data-testid="greeting-label"]')?.textContent ?? null

  const labellingKit: RendererKit = {
    id: 'labelling',
    renderers: {
      Screen: Screen_,
      Field: ({ nodeProps, props }: NodeRendererProps): ReactNode => (
        <div {...nodeProps}>
          <span data-testid={nodeProps['data-fs-key'] + '-label'}>
            {typeof props['label'] === 'string' ? props['label'] : ''}
          </span>
        </div>
      ),
    },
  }

  it('resolves the label through the default language bundle', () => {
    const { container } = render(
      <FormRenderer
        document={translated()}
        rendererKit={labellingKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(labelOf(container)).toBe('Your name')
  })

  it('follows the language the host asked for', () => {
    const { container } = render(
      <FormRenderer
        document={translated()}
        rendererKit={labellingKit}
        data={{}}
        language="fr"
        onChange={() => undefined}
      />,
    )

    expect(labelOf(container)).toBe('Votre nom')
  })

  it('reads the bundle by tag, not by bare code', () => {
    const document_ = translated()
    const { container } = render(
      <FormRenderer
        document={document_}
        rendererKit={labellingKit}
        data={{}}
        language="en"
        onChange={() => undefined}
      />,
    )

    expect(labelOf(container)).toBe('greeting_label')
  })

  it('falls back to the key when the language has no such translation', () => {
    const bare = translated()
    const { container } = render(
      <FormRenderer
        document={{ ...bare, translations: { 'en-US': {} } }}
        rendererKit={labellingKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    // Deliberate: an empty label looks like a design choice.
    expect(labelOf(container)).toBe('greeting_label')
  })
})

describe('the language a form is shown in', () => {
  const bilingual = (): FormDocument => ({
    ...documentOf([
      {
        key: 'name',
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [] },
      },
    ]),
    // The default is not first, so reading the first language instead fails.
    languages: [
      { code: 'ar', dialect: 'EG', name: 'Arabic', bidi: 'rtl' },
      { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
    ],
    defaultLanguage: 'en-US',
  })

  const root = (container: HTMLElement): Element | null =>
    container.querySelector('[data-fs-key="root"]')

  it('declares the default language and its direction on the root', () => {
    const { container } = render(
      <FormRenderer
        document={bilingual()}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(root(container)?.getAttribute('lang')).toBe('en-US')
    expect(root(container)?.getAttribute('dir')).toBe('ltr')
  })

  it("marks the renderer's own English notice as English inside a form in another language", () => {
    const document_ = bilingual()
    document_.root = { ...document_.root, type: 'Unknown' }
    const { container } = render(
      <FormRenderer
        document={document_}
        rendererKit={kit}
        data={{}}
        language="ar-EG"
        onChange={() => undefined}
      />,
    )

    const notice = within(container).getByRole('alert')
    expect(notice.getAttribute('lang')).toBe('en')
    expect(notice.getAttribute('dir')).toBe('ltr')
    expect(root(container)?.getAttribute('lang'), 'its children are not English').toBe('ar-EG')
  })

  it('declares the language the host asked for by its tag, with its direction', () => {
    const { container } = render(
      <FormRenderer
        document={bilingual()}
        rendererKit={kit}
        data={{}}
        language="ar-EG"
        onChange={() => undefined}
      />,
    )

    expect(root(container)?.getAttribute('lang')).toBe('ar-EG')
    expect(root(container)?.getAttribute('dir')).toBe('rtl')
  })

  it('marks only the root, so a component inherits rather than resetting it', () => {
    const { container } = render(
      <FormRenderer
        document={bilingual()}
        rendererKit={kit}
        data={{}}
        language="ar-EG"
        onChange={() => undefined}
      />,
    )

    expect(container.querySelectorAll('[dir]')).toHaveLength(1)
    expect(container.querySelectorAll('[lang]')).toHaveLength(1)
  })

  it('declares nothing for a language the document does not list', () => {
    const { container } = render(
      <FormRenderer
        document={bilingual()}
        rendererKit={kit}
        data={{}}
        language="ar"
        onChange={() => undefined}
      />,
    )

    expect(root(container)?.hasAttribute('lang')).toBe(false)
    expect(root(container)?.hasAttribute('dir')).toBe(false)
  })

  it('skips a language entry that is not a language rather than throwing', () => {
    const document_ = bilingual()
    ;(document_ as { languages: unknown }).languages = [null, ...document_.languages]
    const { container } = render(
      <FormRenderer
        document={document_}
        rendererKit={kit}
        data={{}}
        language="ar-EG"
        onChange={() => undefined}
      />,
    )

    expect(root(container)?.getAttribute('dir')).toBe('rtl')
  })
})

describe('a document whose translations are not a bundle', () => {
  const brokenDocument = (translations: unknown): FormDocument =>
    ({
      ...documentOf([
        { key: 'greeting', type: 'Field', props: { label: { kind: 'i18n', key: 'hello' } } },
      ]),
      translations,
    }) as unknown as FormDocument

  it.each([
    ['missing', undefined],
    ['null', null],
    ['a string', 'nope'],
    ['an array', []],
  ])('still renders the form when translations are %s', (_what, translations) => {
    render(
      <FormRenderer
        document={brokenDocument(translations)}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('greeting')).toBeTruthy()
  })

  function Labelled({ nodeProps, props }: NodeRendererProps): ReactNode {
    return (
      <div {...nodeProps}>
        <span data-testid="label">{typeof props['label'] === 'string' ? props['label'] : ''}</span>
      </div>
    )
  }

  const labelKit: RendererKit = { id: 'labelled', renderers: { Screen: Screen_, Field: Labelled } }

  it('falls back to the key when the bundle for the language is not one', () => {
    const { container } = render(
      <FormRenderer
        document={brokenDocument({ en: 'not-a-bundle' })}
        rendererKit={labelKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-testid="label"]')?.textContent).toBe('hello')
  })

  it('uses the translation when the bundle is one', () => {
    const { container } = render(
      <FormRenderer
        document={brokenDocument({ 'en-US': { hello: 'Hello there' } })}
        rendererKit={labelKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-testid="label"]')?.textContent).toBe('Hello there')
  })
})

describe('a repeater whose two names differ', () => {
  const repeating = (): FormDocument =>
    documentOf([
      field('email'),
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [field('street', 'line1')],
      },
    ])

  const twoRows: FormData = {
    email: 'a@b.co',
    addresses: [{ line1: 'one' }, { line1: 'two' }],
  }

  it('reads each row under the answer name', () => {
    render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        onChange={() => undefined}
      />,
    )

    const inputs = screen.getAllByLabelText('street')
    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual(['one', 'two'])
  })

  it('marks the row with the answer name', () => {
    const { container } = render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        onChange={() => undefined}
      />,
    )

    const rows = [...container.querySelectorAll('[data-fs-key="street"]')].map((el) =>
      el.getAttribute('data-fs-row'),
    )
    expect(rows).toEqual(['addresses[0]', 'addresses[1]'])
  })

  it('lands a keystroke, rather than reporting one nothing can place', () => {
    const onChange = vi.fn()
    render(
      <FormRenderer document={repeating()} rendererKit={kit} data={twoRows} onChange={onChange} />,
    )

    fireEvent.change(screen.getAllByLabelText('street')[1] as HTMLElement, {
      target: { value: 'edited' },
    })

    const [address, value] = onChange.mock.calls[0] as [string, string]
    const next = applyChange(twoRows, address, value)

    expect(next).not.toBe(twoRows)
    expect((next['addresses'] as FormData[])[1]).toEqual({ line1: 'edited' })
  })

  it('does not write a row edit into an unrelated list that shares the node key', () => {
    const shared: FormData = { ...twoRows, addressList: [{ line1: 'not this one' }] }
    const onChange = vi.fn()
    render(
      <FormRenderer document={repeating()} rendererKit={kit} data={shared} onChange={onChange} />,
    )

    fireEvent.change(screen.getAllByLabelText('street')[0] as HTMLElement, {
      target: { value: 'edited' },
    })

    const [address, value] = onChange.mock.calls[0] as [string, string]
    const next = applyChange(shared, address, value)

    expect(next['addressList']).toEqual([{ line1: 'not this one' }])
    expect((next['addresses'] as FormData[])[0]).toEqual({ line1: 'edited' })
  })

  it('keys an error by the row answer name and the node own key', () => {
    const { container } = render(
      <FormRenderer
        document={repeating()}
        rendererKit={kit}
        data={twoRows}
        errors={{ 'addresses[1].street': 'Wrong.' }}
        onChange={() => undefined}
      />,
    )

    const messages = [...container.querySelectorAll('[data-testid="street-error"]')].map(
      (el) => el.textContent,
    )
    expect(messages).toEqual(['', 'Wrong.'])
  })
})

describe('a property binding this code cannot read', () => {
  it('resolves to null rather than to nothing at all', () => {
    const typo = { kind: 'statc', value: 'hello' } as unknown as PropValue

    expect(resolvedLabel(typo)).toBeNull()
  })

  it('still renders the component the prop is on', () => {
    const node: ComponentNode = {
      key: 'greeting',
      type: 'Field',
      props: { label: { kind: 'statc', value: 'hello' } as unknown as PropValue },
      schema: { type: 'string', validations: [] },
    }

    render(
      <FormRenderer
        document={documentOf([node])}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('greeting')).toBeTruthy()
  })
})

describe('a component that throws while rendering', () => {
  function Boom(): ReactNode {
    throw new Error('kit exploded')
  }

  const boomKit: RendererKit = { id: 'boom', renderers: { Screen: Screen_, Field, Boom } }

  const documentWithBoom = (): FormDocument =>
    documentOf([
      { key: 'before', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
      { key: 'boom', type: 'Boom', props: {} },
      { key: 'after', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
    ])

  const expectBoom = (): void => expectCaughtError('Boom', /kit exploded/)

  it('keeps the rest of the form on the page', () => {
    expectBoom()
    render(
      <FormRenderer
        document={documentWithBoom()}
        rendererKit={boomKit}
        data={{ before: 'kept', after: 'also kept' }}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('before')).toHaveProperty('value', 'kept')
    expect(screen.getByLabelText('after')).toHaveProperty('value', 'also kept')
  })

  it('keeps the row coordinate on the fallback, so the right row stays selectable', () => {
    expectBoom()
    const document = documentOf([
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [{ key: 'boom', type: 'Boom', props: {} }],
      },
    ])

    const { container } = render(
      <FormRenderer
        document={document}
        rendererKit={boomKit}
        data={{ addresses: [{}, {}] }}
        onChange={() => undefined}
      />,
    )

    const fallbacks = [...container.querySelectorAll('[data-fs-key="boom"]')]
    expect(fallbacks).toHaveLength(2)
    expect(fallbacks.map((element) => element.getAttribute('data-fs-row'))).toEqual([
      'addresses[0]',
      'addresses[1]',
    ])
  })

  it('marks a revealed component that failed as revealed', () => {
    expectBoom()
    const document = documentOf([
      {
        key: 'boom',
        type: 'Boom',
        props: {},
        renderWhen: { kind: 'static', value: false },
      },
    ])

    const { container } = render(
      <FormRenderer
        document={document}
        rendererKit={boomKit}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    const fallback = container.querySelector('[data-fs-key="boom"]')
    expect(fallback?.getAttribute('data-fs-hidden')).toBe('true')
  })

  it('marks a failed component inside a revealed container as revealed', () => {
    expectBoom()
    const document = documentOf([
      {
        key: 'box',
        type: 'Screen',
        props: {},
        renderWhen: { kind: 'static', value: false },
        children: [{ key: 'boom', type: 'Boom', props: {} }],
      },
    ])

    const { container } = render(
      <FormRenderer
        document={document}
        rendererKit={boomKit}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    const fallback = container.querySelector('[data-fs-key="boom"][data-fs-failed]')
    expect(fallback, 'the component did not fail, so this proves nothing').not.toBeNull()
    expect(fallback?.getAttribute('data-fs-hidden')).toBe('true')
  })

  it('leaves the mark off a failed component the form really asks for', () => {
    expectBoom()
    const { container } = render(
      <FormRenderer
        document={documentWithBoom()}
        rendererKit={boomKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="boom"]')?.hasAttribute('data-fs-hidden')).toBe(
      false,
    )
  })

  it('says so where the component would have been', () => {
    expectBoom()
    const { container } = render(
      <FormRenderer
        document={documentWithBoom()}
        rendererKit={boomKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    const fallback = container.querySelector('[data-fs-key="boom"]')
    expect(fallback).toBeTruthy()
    expect(fallback?.getAttribute('role')).toBe('alert')
  })

  it('keeps the node selectable, which is how an author removes it', () => {
    expectBoom()
    const { container } = render(
      <FormRenderer
        document={documentWithBoom()}
        rendererKit={boomKit}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    const fallback = container.querySelector('[data-fs-key="boom"]')
    expect(fallback?.getAttribute('data-fs-type')).toBe('Boom')
  })

  it('hands the error to the host rather than swallowing it', () => {
    expectBoom()
    const onError = vi.fn()
    render(
      <FormRenderer
        document={documentWithBoom()}
        rendererKit={boomKit}
        data={{}}
        onError={onError}
        onChange={() => undefined}
      />,
    )

    expect(onError).toHaveBeenCalledTimes(1)
    const [error, key] = onError.mock.calls[0] as [Error, string]
    expect(error.message).toBe('kit exploded')
    expect(key).toBe('boom')
  })

  it('does nothing at all when nothing throws', () => {
    const onError = vi.fn()
    render(
      <FormRenderer
        document={documentOf([field('email')])}
        rendererKit={kit}
        data={{ email: 'a@b.co' }}
        onError={onError}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('email')).toHaveProperty('value', 'a@b.co')
    expect(onError).not.toHaveBeenCalled()
  })
})

/**
 * A kit that reports the types it was handed: a function rendered as a React
 * child draws no text, so `textContent` cannot tell a message from
 * `Object.prototype.constructor`.
 */
describe('the renderer over an untrusted document', () => {
  function Reporting({ nodeProps, props, error }: NodeRendererProps): ReactNode {
    return (
      <div {...nodeProps}>
        <span data-testid={nodeProps['data-fs-key'] + '-label-type'}>{typeof props['label']}</span>
        <span data-testid={nodeProps['data-fs-key'] + '-error-type'}>{typeof error}</span>
        <span data-testid={nodeProps['data-fs-key'] + '-error'}>
          {typeof error === 'string' ? error : ''}
        </span>
      </div>
    )
  }

  const reportingKit: RendererKit = {
    id: 'reporting',
    renderers: { Screen: Screen_, Field: Reporting },
  }

  const typeOf = (container: HTMLElement, id: string): string | null =>
    container.querySelector('[data-testid="' + id + '"]')?.textContent ?? null

  it('resolves a condition-bound prop inside the row it is in', () => {
    const node: ComponentNode = {
      key: 'addressList',
      dataKey: 'addresses',
      type: 'Screen',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [
        {
          key: 'street',
          dataKey: 'line1',
          type: 'Field',
          props: {
            disabled: {
              kind: 'condition',
              condition: { op: 'truthy', value: { kind: 'ref', dataKey: 'locked', scope: 'row' } },
            },
          },
          schema: { type: 'string', validations: [] },
        },
      ],
    }

    const seen: unknown[] = []
    function Watching({ nodeProps, props }: NodeRendererProps): ReactNode {
      seen.push(props['disabled'])
      return <div {...nodeProps} />
    }

    render(
      <FormRenderer
        document={documentOf([node])}
        rendererKit={{ id: 'watching', renderers: { Screen: Screen_, Field: Watching } }}
        data={{ addresses: [{ locked: true }, { locked: false }] }}
        onChange={() => undefined}
      />,
    )

    // One row locked, one not: without the row both resolve false.
    expect(seen).toEqual([true, false])
  })

  it('renders a node whose props are not an object', () => {
    const node = { key: 'broken', type: 'Field', props: 'nope' } as unknown as ComponentNode
    const onError = vi.fn()

    const { container } = render(
      <FormRenderer
        document={documentOf([node])}
        rendererKit={reportingKit}
        data={{}}
        onError={onError}
        onChange={() => undefined}
      />,
    )

    // The boundary would keep the page; this is about the component surviving.
    expect(onError).not.toHaveBeenCalled()
    expect(container.querySelector('[data-fs-key="broken"]')).toBeTruthy()
  })

  it('does not find a translation on Object.prototype', () => {
    const node: ComponentNode = {
      key: 'greeting',
      type: 'Field',
      props: { label: { kind: 'i18n', key: 'toString' } },
      schema: { type: 'string', validations: [] },
    }

    const { container } = render(
      <FormRenderer
        document={documentOf([node])}
        rendererKit={reportingKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(typeOf(container, 'greeting-label-type')).toBe('string')
  })

  it('does not read an error off Object.prototype', () => {
    const node: ComponentNode = {
      key: 'constructor',
      type: 'Field',
      props: {},
      schema: { type: 'string', validations: [] },
    }

    const { container } = render(
      <FormRenderer
        document={documentOf([node])}
        rendererKit={reportingKit}
        data={{}}
        errors={{}}
        onChange={() => undefined}
      />,
    )

    expect(typeOf(container, 'constructor-error-type')).toBe('undefined')
  })

  it('shows the error on a component whose type no kit has', () => {
    const node: ComponentNode = {
      key: 'mystery',
      type: 'NotInThisKit',
      props: {},
      schema: { type: 'string', validations: [{ key: 'required' }] },
    }

    const { container } = render(
      <FormRenderer
        document={documentOf([node])}
        rendererKit={kit}
        data={{}}
        errors={{ mystery: 'This field is required.' }}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="mystery"]')?.textContent).toContain(
      'This field is required.',
    )
  })
})

describe('a container whose type the kit does not have', () => {
  const card: ComponentNode = {
    key: 'card',
    type: 'NotInThisKit',
    props: {},
    children: [
      { ...field('name'), schema: { type: 'string', validations: [{ key: 'required' }] } },
    ],
  }

  it('FILL-RES-09: draws the questions inside it, each with its error, so the form can be sent', () => {
    const document = documentOf([card])
    const onChange = vi.fn()
    render(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{}}
        errors={validateForm(document.root, {})}
        onChange={onChange}
      />,
    )

    expect(screen.getByTestId('name-error').textContent).toBe('This field is required.')
    fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Ada' } })
    expect(onChange.mock.calls).toEqual([['name', 'Ada']])
  })

  it('keeps those questions out of the alert, which reads out every change inside it', () => {
    const { container } = render(
      <FormRenderer
        document={documentOf([card])}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByRole('alert').textContent).toBe(
      'No renderer for component type NotInThisKit (key card).',
    )
    expect(container.querySelector('[data-fs-key="card"] [data-fs-key="name"]')).not.toBeNull()
  })
})

describe('a component type named after an Object.prototype member', () => {
  it.each(Object.getOwnPropertyNames(Object.prototype))(
    'FILL-RES-06, FILL-ERR-03: %s gets the notice and its error, on a server too',
    (type) => {
      const node: ComponentNode = { key: 'mystery', type, props: {} }

      const html = renderToString(
        <FormRenderer
          document={documentOf([node])}
          rendererKit={kit}
          data={{}}
          errors={{ mystery: 'This field is required.' }}
          onChange={() => undefined}
        />,
      )

      const shown = new DOMParser().parseFromString(html, 'text/html')
      expect(shown.querySelector('[data-fs-key="mystery"]')?.textContent).toBe(
        'No renderer for component type ' + type + ' (key mystery).This field is required.',
      )
    },
  )
})

describe('a throw from RenderNode before it reaches the kit component', () => {
  const kitThrowingOn = (type: string): RendererKit => ({
    id: 'hostile',
    renderers: new Proxy(
      { Screen: Screen_, Field },
      {
        get: (target, name) => {
          if (name === type) throw new Error('the kit blew up looking up ' + type)
          return target[name as keyof typeof target]
        },
      },
    ) as RendererKit['renderers'],
  })

  const field = (key: string): ComponentNode => ({
    key,
    type: 'Field',
    props: {},
    schema: { type: 'string', validations: [] },
  })

  it('draws the fallback for the node that threw', () => {
    expectCaughtError('RenderNodeBody', /the kit blew up looking up Field/)
    const onError = vi.fn()
    const { container } = render(
      <FormRenderer
        document={documentOf([field('broken')])}
        rendererKit={kitThrowingOn('Field')}
        data={{}}
        onError={onError}
        onChange={() => undefined}
      />,
    )

    const element = container.querySelector('[data-fs-key="broken"]')
    expect(element, 'the node vanished instead of falling back').not.toBeNull()
    expect(element?.hasAttribute('data-fs-failed')).toBe(true)
    expect(onError).toHaveBeenCalled()
  })

  it('keeps the rest of the form, which is what per-node means', () => {
    expectCaughtError('RenderNodeBody', /the kit blew up looking up Field/)
    const { container } = render(
      <FormRenderer
        document={documentOf([field('broken'), { key: 'ok', type: 'Screen', props: {} }])}
        rendererKit={kitThrowingOn('Field')}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="ok"]')?.hasAttribute('data-fs-failed')).toBe(
      false,
    )
  })

  it('draws a fallback when the document root itself throws, rather than a blank tree', () => {
    expectCaughtError('RenderNodeBody', /the kit blew up looking up Screen/)
    const onError = vi.fn()
    const { container } = render(
      <FormRenderer
        document={documentOf([])}
        rendererKit={kitThrowingOn('Screen')}
        data={{}}
        onError={onError}
        onChange={() => undefined}
      />,
    )

    const element = container.querySelector('[data-fs-key="root"]')
    expect(element, 'the whole tree was unmounted').not.toBeNull()
    expect(element?.hasAttribute('data-fs-failed')).toBe(true)
    expect(onError).toHaveBeenCalled()
  })

  it('keeps the fallback when the kit throws on reading its own fallback', () => {
    expectCaughtError('FailingField', /the field failed/)
    function FailingField(): ReactNode {
      throw new Error('the field failed')
    }
    const hostile: RendererKit = {
      id: 'hostile',
      renderers: { Screen: Screen_, Field: FailingField },
      get fallback(): NodeRenderer {
        throw new Error('the kit blew up reading its fallback')
      },
    }
    // A host sibling, because a throw past the root boundary unmounts the whole tree.
    const { container } = render(
      <div>
        <span data-testid="host">still here</span>
        <FormRenderer
          document={documentOf([field('broken'), { key: 'ok', type: 'Screen', props: {} }])}
          rendererKit={hostile}
          data={{}}
          onChange={() => undefined}
        />
      </div>,
    )

    expect(screen.getByTestId('host').textContent).toBe('still here')
    expect(container.querySelector('[data-fs-key="broken"]')?.hasAttribute('data-fs-failed')).toBe(
      true,
    )
    expect(container.querySelector('[data-fs-key="ok"]')?.hasAttribute('data-fs-failed')).toBe(
      false,
    )
  })

  it('still renders an ordinary document, with no fallback anywhere', () => {
    const { container } = render(
      <FormRenderer
        document={documentOf([field('email')])}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelectorAll('[data-fs-failed]')).toHaveLength(0)
    expect(container.querySelector('[data-fs-key="email"]')).not.toBeNull()
  })
})

describe('an evaluator that throws while resolving a prop', () => {
  const boom = (): never => {
    throw new Error('the host evaluator blew up')
  }

  const computed: ComponentNode = {
    key: 'greeting',
    type: 'Field',
    props: { label: { kind: 'computed', expression: 'boom()' } },
    schema: { type: 'string', validations: [] },
  }

  it('does not take the form down', () => {
    const { container } = render(
      <FormRenderer
        document={documentOf([computed])}
        rendererKit={kit}
        data={{}}
        evaluate={boom}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="greeting"]')).not.toBeNull()
    expect(container.querySelector('[data-fs-failed]'), 'a boundary caught it').toBeNull()
  })

  it('renders the component rather than the boundary fallback', () => {
    const { container } = render(
      <FormRenderer
        document={documentOf([computed])}
        rendererKit={kit}
        data={{}}
        evaluate={boom}
        onChange={() => undefined}
      />,
    )

    const element = container.querySelector('[data-fs-key="greeting"]')
    expect(element).not.toBeNull()
    expect(element?.hasAttribute('data-fs-failed')).toBe(false)
  })

  it('still evaluates an expression that works', () => {
    expect(resolvedLabel({ kind: 'computed', expression: 'x' }, () => 'Hello')).toBe('Hello')
  })
})

describe('a document shaped in ways the type forbids', () => {
  const asDocument = (root: unknown): FormDocument => ({
    ...documentOf([]),
    root: root as ComponentNode,
  })

  it.each([
    ['a string', 'not-a-binding'],
    ['null', null],
    ['a list', []],
    ['a number', 7],
  ])('renders a prop holding %s rather than throwing', (_what, prop_) => {
    const { container } = render(
      <FormRenderer
        document={asDocument({
          key: 'root',
          type: 'Screen',
          props: {},
          children: [{ key: 'field', type: 'Field', props: { label: prop_ } }],
        })}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="field"]')).not.toBeNull()
    expect(container.querySelector('[data-fs-failed]')).toBeNull()
  })

  it('renders a node whose children are not a list', () => {
    const { container } = render(
      <FormRenderer
        document={asDocument({
          key: 'root',
          type: 'Screen',
          props: {},
          children: 'nope',
        })}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="root"]')).not.toBeNull()
    expect(container.querySelector('[data-fs-failed]')).toBeNull()
  })

  it('draws no more rows than validation will check', () => {
    const rows = Array.from({ length: MAX_ROWS + 25 }, () => ({ line1: 'x' }))
    const { container } = render(
      <FormRenderer
        document={asDocument({
          key: 'root',
          type: 'Screen',
          props: {},
          children: [
            {
              key: 'addressList',
              dataKey: 'addresses',
              type: 'Screen',
              props: {},
              schema: { type: 'array', validations: [] },
              children: [
                {
                  key: 'street',
                  dataKey: 'line1',
                  type: 'Field',
                  props: {},
                  schema: { type: 'string', validations: [] },
                },
              ],
            },
          ],
        })}
        rendererKit={kit}
        data={{ addresses: rows }}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelectorAll('[data-fs-key="street"]')).toHaveLength(MAX_ROWS)
  })
})

describe('a boundary after the cause has gone', () => {
  it('draws the component again when the node it wraps changes', () => {
    expectCaughtError('Broken', /this type never renders/)
    const throwing: RendererKit = {
      id: 'sometimes',
      renderers: {
        Screen: Screen_,
        Field,
        Broken: () => {
          throw new Error('this type never renders')
        },
      },
    }

    const { container, rerender } = render(
      <FormRenderer
        document={documentOf([{ key: 'thing', type: 'Broken', props: {} }])}
        rendererKit={throwing}
        data={{}}
        onChange={() => undefined}
      />,
    )
    expect(container.querySelector('[data-fs-failed]')).not.toBeNull()

    rerender(
      <FormRenderer
        document={documentOf([{ key: 'thing', type: 'Field', props: {} }])}
        rendererKit={throwing}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-failed]')).toBeNull()
    expect(container.querySelector('[data-fs-key="thing"]')).not.toBeNull()
  })

  it('keeps the fallback while the cause is still there', () => {
    expectCaughtError('Broken', /this type never renders/)
    const throwing: RendererKit = {
      id: 'always',
      renderers: {
        Screen: Screen_,
        Broken: () => {
          throw new Error('this type never renders')
        },
      },
    }

    const { container, rerender } = render(
      <FormRenderer
        document={documentOf([{ key: 'thing', type: 'Broken', props: {} }])}
        rendererKit={throwing}
        data={{}}
        onChange={() => undefined}
      />,
    )
    rerender(
      <FormRenderer
        document={documentOf([{ key: 'thing', type: 'Broken', props: {} }])}
        rendererKit={throwing}
        data={{ anything: 'else' }}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-failed]')).not.toBeNull()
  })
})

describe('a translation that is not text', () => {
  const translated = (value: unknown): FormDocument => {
    const document = documentOf([
      { key: 'email', type: 'Field', props: { label: { kind: 'i18n', key: 'email_label' } } },
    ])
    return { ...document, translations: { 'en-US': { email_label: value } } } as FormDocument
  }

  const labelOf = (document: FormDocument): unknown => {
    let seen: unknown
    const watching: RendererKit = {
      id: 'watching',
      renderers: {
        Screen: Screen_,
        Field: ({ nodeProps, props }: NodeRendererProps): ReactNode => {
          seen = props['label']
          return <div {...nodeProps} />
        },
      },
    }

    render(
      <FormRenderer
        document={document}
        rendererKit={watching}
        data={{}}
        onChange={() => undefined}
      />,
    )
    return seen
  }

  it.each([
    ['an object', { a: 1 }],
    ['a list', ['a']],
    ['a number', 42],
    ['null', null],
  ])('falls back to the key when the translation is %s', (_what, value) => {
    expect(labelOf(translated(value))).toBe('email_label')
  })

  it('still uses a translation that is text', () => {
    expect(labelOf(translated('Courriel'))).toBe('Courriel')
  })
})

describe('a computed prop inside a repeater', () => {
  const labelled = (): FormDocument =>
    documentOf([
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [
          {
            key: 'street',
            dataKey: 'line1',
            type: 'Field',
            props: { label: { kind: 'computed', expression: 'line1' } },
            schema: { type: 'string', validations: [] },
          },
        ],
      },
    ])

  // A real evaluator: a stub returning a constant answers the same for every
  // row whether or not the row scope reached it.
  const evaluate = (expression: string, data: FormData): string =>
    typeof data[expression] === 'string' ? data[expression] : '(none)'

  function Labelled({ nodeProps, props }: NodeRendererProps): ReactNode {
    return <div {...nodeProps}>{typeof props['label'] === 'string' ? props['label'] : ''}</div>
  }

  const labelKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field: Labelled } }

  it('reads the row it is in, not the top of the form', () => {
    const { container } = render(
      <FormRenderer
        document={labelled()}
        rendererKit={labelKit}
        data={{ addresses: [{ line1: 'one' }, { line1: 'two' }] }}
        evaluate={evaluate}
        onChange={() => undefined}
      />,
    )

    const drawn = [...container.querySelectorAll('[data-fs-key="street"]')].map(
      (each) => each.textContent,
    )

    expect(drawn, 'the repeater drew the wrong number of rows').toHaveLength(2)
    expect(drawn).toEqual(['one', 'two'])
  })

  it('still reads the form when there is no row around it', () => {
    const { container } = render(
      <FormRenderer
        document={documentOf([
          {
            key: 'greeting',
            type: 'Field',
            props: { label: { kind: 'computed', expression: 'name' } },
            schema: { type: 'string', validations: [] },
          },
        ])}
        rendererKit={labelKit}
        data={{ name: 'Ada' }}
        evaluate={evaluate}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="greeting"]')?.textContent).toBe('Ada')
  })

  it('lets the row shadow a form answer of the same name', () => {
    const { container } = render(
      <FormRenderer
        document={labelled()}
        rendererKit={labelKit}
        data={{ line1: 'the form answer', addresses: [{ line1: 'the row answer' }] }}
        evaluate={evaluate}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="street"]')?.textContent).toBe('the row answer')
  })
})

describe('the node boundary letting go', () => {
  function Fussy({ nodeProps, props }: NodeRendererProps): ReactNode {
    if (props['label'] === 'boom') throw new Error('the kit refused this label')
    return <div {...nodeProps}>{typeof props['label'] === 'string' ? props['label'] : ''}</div>
  }

  const fussyKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field: Fussy } }

  const withLabel = (label: string): FormDocument =>
    documentOf([
      {
        key: 'one',
        type: 'Field',
        props: { label: { kind: 'static', value: label } },
        schema: { type: 'string', validations: [] },
      },
    ])

  it('comes back when the prop that broke it is repaired', () => {
    expectCaughtError('Fussy', /the kit refused this label/)
    const { container, rerender } = render(
      <FormRenderer
        document={withLabel('boom')}
        rendererKit={fussyKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(
      container.querySelector('[data-fs-failed]'),
      'the kit did not throw, so nothing below this proves anything',
    ).not.toBeNull()

    rerender(
      <FormRenderer
        document={withLabel('fine')}
        rendererKit={fussyKit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-failed]')).toBeNull()
    expect(container.querySelector('[data-fs-key="one"]')?.textContent).toBe('fine')
  })

  it('stays down while the prop is still broken', () => {
    expectCaughtError('Fussy', /the kit refused this label/)
    // A fresh but equal document, as from a host that rebuilds it each render,
    // must not retry: a host that sets state in `onError` would otherwise retry
    // a node that always throws, forever.
    const onError = vi.fn()
    const { container, rerender } = render(
      <FormRenderer
        document={withLabel('boom')}
        rendererKit={fussyKit}
        data={{}}
        onChange={() => undefined}
        onError={onError}
      />,
    )

    rerender(
      <FormRenderer
        document={withLabel('boom')}
        rendererKit={fussyKit}
        data={{}}
        onChange={() => undefined}
        onError={onError}
      />,
    )

    expect(container.querySelector('[data-fs-failed]')).not.toBeNull()
    expect(onError, 'the equal document retried the failed node').toHaveBeenCalledTimes(1)
  })

  it('recovers when the renderer kit changes', () => {
    expectCaughtError('Field', /the first kit failed/)
    const document = withLabel('fine')
    const data = {}
    const onChange = (): void => undefined
    const brokenKit: RendererKit = {
      id: 'same-id',
      renderers: {
        Screen: Screen_,
        Field: () => {
          throw new Error('the first kit failed')
        },
      },
    }
    const workingKit: RendererKit = {
      id: 'same-id',
      renderers: { Screen: Screen_, Field: Fussy },
    }
    const { container, rerender } = render(
      <FormRenderer document={document} rendererKit={brokenKit} data={data} onChange={onChange} />,
    )
    expect(container.querySelector('[data-fs-failed]')).not.toBeNull()

    rerender(
      <FormRenderer document={document} rendererKit={workingKit} data={data} onChange={onChange} />,
    )

    expect(container.querySelector('[data-fs-failed]')).toBeNull()
    expect(container.querySelector('[data-fs-key="one"]')?.textContent).toBe('fine')
  })

  it('recovers when the field data changes', () => {
    expectCaughtError('ValueFussy', /the value failed/)
    const ValueFussy = ({ nodeProps, value }: NodeRendererProps): ReactNode => {
      if (value === 'boom') throw new Error('the value failed')
      return <div {...nodeProps}>{typeof value === 'string' ? value : ''}</div>
    }
    const kit: RendererKit = {
      id: 'value-sensitive',
      renderers: { Screen: Screen_, Field: ValueFussy },
    }
    const document = withLabel('fine')
    const onChange = (): void => undefined
    const { container, rerender } = render(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{ one: 'boom' }}
        onChange={onChange}
      />,
    )
    expect(container.querySelector('[data-fs-failed]')).not.toBeNull()

    rerender(
      <FormRenderer
        document={document}
        rendererKit={kit}
        data={{ one: 'fine' }}
        onChange={onChange}
      />,
    )

    expect(container.querySelector('[data-fs-failed]')).toBeNull()
    expect(container.querySelector('[data-fs-key="one"]')?.textContent).toBe('fine')
  })
})

describe('a host that sets state on every failure report', () => {
  // Without a limit a regression hangs the run instead of failing it.
  const LIMIT = 20

  const Broken = (): ReactNode => {
    throw new Error('this component always fails')
  }
  const failingKit: RendererKit = { id: 'failing', renderers: { Screen: Screen_, Broken } }

  const onStep = (step: string): NonNullable<ComponentNode['renderWhen']> => ({
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'step' },
      right: { kind: 'literal', value: step },
    },
  })
  // Two steps, so the failing node has an active navigation entry, and a translation, so a
  // rebuilt document also rebuilds the translations.
  const steps = (type: string): FormDocument => ({
    ...documentOf([
      { key: 'first', type, props: {}, renderWhen: onStep('first') },
      { key: 'second', type: 'Screen', props: {}, renderWhen: onStep('second') },
    ]),
    translations: { 'en-US': { greeting: 'Hello' } },
  })

  type Inline =
    | 'onError alone'
    | 'data'
    | 'errors'
    | 'navigation'
    | 'onChange'
    | 'document'
    | 'context'
    | 'kit'
    | 'evaluate'

  const stable = {
    document: steps('Broken'),
    data: {},
    errors: {},
    context: { step: 'first' },
    navigation: { onNavigate: (): void => undefined },
    onChange: (): void => undefined,
    evaluate: (): null => null,
  }

  it.each<Inline>([
    'onError alone',
    'data',
    'errors',
    'navigation',
    'onChange',
    'document',
    'context',
    'kit',
    'evaluate',
  ])('reports a component that always throws once when %s is written inline', (inline) => {
    expectCaughtError('Broken', /this component always fails/)
    let reports = 0
    function Host(): ReactNode {
      const [, setShown] = useState(0)
      return (
        <FormRenderer
          document={inline === 'document' ? steps('Broken') : stable.document}
          rendererKit={inline === 'kit' ? { ...failingKit } : failingKit}
          data={inline === 'data' ? {} : stable.data}
          errors={inline === 'errors' ? {} : stable.errors}
          context={inline === 'context' ? { step: 'first' } : stable.context}
          navigation={inline === 'navigation' ? { onNavigate: () => undefined } : stable.navigation}
          evaluate={inline === 'evaluate' ? () => null : stable.evaluate}
          onChange={inline === 'onChange' ? () => undefined : stable.onChange}
          onError={() => {
            reports += 1
            if (reports < LIMIT) setShown(reports)
          }}
        />
      )
    }

    const { container } = render(<Host />)

    expect(
      container.querySelector('[data-fs-key="first"]')?.hasAttribute('data-fs-failed'),
      'the component did not fail, so the count proves nothing',
    ).toBe(true)
    expect(reports).toBe(1)
  })

  type HostProps = Omit<FormRendererProps, 'onError' | 'onChange'>

  const picky = (broken: (given: NodeRendererProps) => boolean): NodeRenderer =>
    function Picky(given: NodeRendererProps): ReactNode {
      if (broken(given)) throw new Error('this input breaks the component')
      return <div {...given.nodeProps}>drawn</div>
    }
  const kitWith = (Field: NodeRenderer): RendererKit => ({
    id: 'picky',
    renderers: { Screen: Screen_, Field },
  })
  const labelled = (label: PropValue): FormDocument =>
    documentOf([{ key: 'first', type: 'Field', props: { label } }])
  const labelIs =
    (value: unknown) =>
    ({ props }: NodeRendererProps): boolean =>
      props['label'] === value

  const sharedRenderers = { Screen: Screen_ }
  const underDensity = (density: string): FormDocument =>
    documentOf([
      {
        key: 'group',
        type: 'Screen',
        props: { density: { kind: 'static', value: density } },
        children: [{ key: 'first', type: 'Field', props: {} }],
      },
    ])

  const plain = labelled({ kind: 'static', value: 'x' })
  const byContext = labelled({
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'mode' },
      right: { kind: 'literal', value: 'bad' },
    },
  })
  const unknownType = documentOf([{ key: 'first', type: 'Unknown', props: {} }])

  // One kit and document per case, shared by both renders, so only the named input changes.
  const recoveries: [string, HostProps, Partial<HostProps>][] = [
    [
      'its error text',
      {
        document: plain,
        rendererKit: kitWith(picky(({ error }) => error === 'broken')),
        data: {},
        errors: { first: 'broken' },
      },
      { errors: { first: 'readable' } },
    ],
    [
      'its answer',
      {
        document: plain,
        rendererKit: kitWith(picky(({ value }) => value === 'broken')),
        data: { first: 'broken' },
      },
      { data: { first: 'fine' } },
    ],
    [
      'the language',
      {
        document: {
          ...labelled({ kind: 'i18n', key: 'greeting' }),
          translations: { 'en-US': { greeting: 'broken' }, fr: { greeting: 'Bonjour' } },
        },
        rendererKit: kitWith(picky(labelIs('broken'))),
        data: {},
        language: 'en-US',
      },
      { language: 'fr' },
    ],
    [
      'the context',
      {
        document: byContext,
        rendererKit: kitWith(picky(labelIs(true))),
        data: {},
        context: { mode: 'bad' },
      },
      { context: { mode: 'good' } },
    ],
    [
      'the evaluator',
      {
        document: labelled({ kind: 'computed', expression: 'label' }),
        rendererKit: kitWith(picky(labelIs('broken'))),
        data: {},
        evaluate: () => 'broken',
      },
      { evaluate: () => 'fine' },
    ],
    [
      'its navigation',
      {
        document: steps('Field'),
        rendererKit: kitWith(picky(({ navigation }) => navigation === undefined)),
        data: {},
        context: { step: 'first' },
      },
      { navigation: { onNavigate: () => undefined } },
    ],
    [
      'the density it inherits',
      {
        document: underDensity('comfortable'),
        rendererKit: kitWith(picky(({ density }) => density === 'comfortable')),
        data: {},
      },
      { document: underDensity('compact') },
    ],
    [
      'the kit fallback',
      {
        document: unknownType,
        rendererKit: { id: 'fallback', renderers: sharedRenderers, fallback: picky(() => true) },
        data: {},
      },
      { rendererKit: { id: 'fallback', renderers: sharedRenderers, fallback: picky(() => false) } },
    ],
  ]

  it.each(recoveries)('draws the component again once %s changes', (_what, before, change) => {
    const after: HostProps = { ...before, ...change }
    expectCaughtError('Picky', /this input breaks the component/)
    let reports = 0
    function Host(props: HostProps): ReactNode {
      const [, setShown] = useState(0)
      return (
        <FormRenderer
          {...props}
          onChange={stable.onChange}
          onError={() => {
            reports += 1
            if (reports < LIMIT) setShown(reports)
          }}
        />
      )
    }

    const { container, rerender } = render(<Host {...before} />)
    expect(
      container.querySelector('[data-fs-key="first"]')?.hasAttribute('data-fs-failed'),
      'the component did not fail, so the recovery proves nothing',
    ).toBe(true)

    rerender(<Host {...after} />)

    expect(container.querySelector('[data-fs-failed]')).toBeNull()
    expect(container.querySelector('[data-fs-key="first"]')?.textContent).toBe('drawn')
  })

  it('lets go of a hidden component once the host stops revealing it', () => {
    expectCaughtError('Broken', /this component always fails/)
    const document = documentOf([
      { key: 'first', type: 'Broken', props: {}, renderWhen: { kind: 'static', value: false } },
    ])
    const { container, rerender } = render(
      <FormRenderer
        document={document}
        rendererKit={failingKit}
        data={{}}
        revealHidden
        onChange={stable.onChange}
      />,
    )
    expect(container.querySelector('[data-fs-failed]')).not.toBeNull()

    rerender(
      <FormRenderer
        document={document}
        rendererKit={failingKit}
        data={{}}
        revealHidden={false}
        onChange={stable.onChange}
      />,
    )

    expect(container.querySelector('[data-fs-key="first"]')).toBeNull()
  })
})

describe('a document with no root', () => {
  const rootless = (root: unknown): FormDocument =>
    ({ ...documentOf([]), root }) as unknown as FormDocument

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a string', 'root'],
    ['an object with no key', { type: 'Screen' }],
  ])('renders a message rather than throwing when the root is %s', (_name, root) => {
    // Asserts on a host sibling: `render` not throwing would miss an unmount.
    const { container } = render(
      <div>
        <span data-testid="host">still here</span>
        <FormRenderer
          document={rootless(root)}
          rendererKit={kit}
          data={{}}
          onChange={() => undefined}
        />
      </div>,
    )

    expect(screen.getByTestId('host').textContent).toBe('still here')
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('no root component')
  })

  it('renders the form normally when there is a root', () => {
    render(
      <FormRenderer
        document={documentOf([field('email')])}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(screen.getByLabelText('email')).toBeTruthy()
  })
})

describe('children that are not nodes', () => {
  it('costs the junk entry and nothing else', () => {
    const { key: _, ...keyless } = field('keyless')
    const withJunk = documentOf([
      field('first'),
      null as unknown as ComponentNode,
      [field('nested')] as unknown as ComponentNode,
      keyless as ComponentNode,
      field('second'),
    ])

    const { container } = render(
      <FormRenderer document={withJunk} rendererKit={kit} data={{}} onChange={() => undefined} />,
    )

    expect(screen.getByLabelText('first')).toBeTruthy()
    expect(screen.getByLabelText('second')).toBeTruthy()
    expect(container.querySelectorAll('input')).toHaveLength(2)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(container.querySelector('[data-fs-failed]'), 'a boundary caught something').toBeNull()
  })
})

describe('a repeater inside a repeater', () => {
  const nested = (): FormDocument =>
    documentOf([
      {
        key: 'orderList',
        dataKey: 'orders',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [
          field('reference', 'ref'),
          {
            key: 'lineList',
            dataKey: 'lines',
            type: 'Screen',
            props: {},
            schema: { type: 'array', validations: [] },
            children: [field('description', 'text')],
          },
        ],
      },
    ])

  // Different line counts per order, so reading the wrong index cannot still
  // land on something.
  const twoOrders = {
    orders: [
      { ref: 'A', lines: [{ text: 'first' }, { text: 'second' }] },
      { ref: 'B', lines: [{ text: 'third' }] },
    ],
  }

  it('draws every inner row of every outer row', () => {
    render(
      <FormRenderer
        document={nested()}
        rendererKit={kit}
        data={twoOrders}
        onChange={() => undefined}
      />,
    )

    expect(screen.getAllByLabelText('reference')).toHaveLength(2)
    expect(screen.getAllByLabelText('description')).toHaveLength(3)
  })

  it('gives an inner field the whole coordinate, not just its own row', () => {
    const { container } = render(
      <FormRenderer
        document={nested()}
        rendererKit={kit}
        data={twoOrders}
        onChange={() => undefined}
      />,
    )

    const rows = [...container.querySelectorAll('[data-fs-key="description"]')].map((each) =>
      each.getAttribute('data-fs-row'),
    )

    expect(rows, 'the inner repeater drew the wrong number of rows').toHaveLength(3)
    expect(new Set(rows).size, 'two inner fields share a row coordinate').toBe(3)
    for (const row of rows) expect(row).toContain('orders')
  })

  it('writes an inner answer to the address the outer row names', () => {
    const changes: [string, string][] = []
    render(
      <FormRenderer
        document={nested()}
        rendererKit={kit}
        data={twoOrders}
        onChange={(address, value) => changes.push([address, value as string])}
      />,
    )

    const inputs = screen.getAllByLabelText('description')
    fireEvent.change(inputs[inputs.length - 1] as HTMLElement, { target: { value: 'edited' } })

    expect(changes, 'the kit never called onChange').toHaveLength(1)
    const [address, value] = changes[0] as [string, string]

    const after = applyChange(twoOrders, address, value)
    const orders = after['orders'] as { ref: string; lines: { text: string }[] }[]

    expect(orders[1]?.lines[0]?.text, 'the edit landed outside order B').toBe('edited')
    expect(orders[0]?.lines[0]?.text, 'order A was disturbed').toBe('first')
    expect(orders[0]?.lines[1]?.text).toBe('second')
  })
})

describe("a kit's own fallback renderer", () => {
  function Placeholder({ nodeProps, node }: NodeRendererProps): ReactNode {
    return <div {...nodeProps}>the kit does not draw {node.type}</div>
  }

  const withFallback: RendererKit = {
    id: 'fake',
    renderers: { Screen: Screen_ },
    fallback: Placeholder,
  }

  const unknownType = (): FormDocument => documentOf([{ key: 'odd', type: 'Sparkline', props: {} }])

  it('draws in place of a type the kit has no renderer for', () => {
    const { container } = render(
      <FormRenderer
        document={unknownType()}
        rendererKit={withFallback}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="odd"]')?.textContent).toBe(
      'the kit does not draw Sparkline',
    )
  })

  it('is preferred to the built-in one', () => {
    const { container } = render(
      <FormRenderer
        document={unknownType()}
        rendererKit={withFallback}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="odd"]')?.textContent).not.toContain(
      'No renderer for component type',
    )
  })

  it('leaves a type the kit does draw alone', () => {
    const { container } = render(
      <FormRenderer
        document={documentOf([])}
        rendererKit={withFallback}
        data={{}}
        onChange={() => undefined}
      />,
    )

    expect(container.querySelector('[data-fs-key="root"]')?.textContent).not.toContain(
      'does not draw',
    )
  })
})

describe('the stylesheet in server HTML', () => {
  const PADDED = { any: 'padding: 4px' }
  const serverSheet = (document: FormDocument): string => {
    document.root.css = PADDED
    const html = renderToString(
      <FormRenderer document={document} rendererKit={kit} data={{}} onChange={() => undefined} />,
    )
    return html.slice(html.indexOf('<style>') + '<style>'.length, html.indexOf('</style>'))
  }

  // Red only on React 18, which CI runs in its oldest-peers job.
  it('HOST-REND-09: is the text the browser draws with, quotes and all', () => {
    expect(serverSheet(documentOf([]))).toContain('[data-fs-key="root"]')
  })

  it('is not ended early by a key that holds markup', () => {
    const key = 'a</style><i>'
    const sheet = serverSheet(documentOf([{ ...field(key), css: PADDED }]))

    expect(sheet).not.toContain('<')
    expect(sheet.match(/padding: 4px/g)).toHaveLength(2)
  })
})

describe('the device the styles are written for', () => {
  const styled = (): FormDocument =>
    documentOf([
      {
        key: 'banner',
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [] },
        css: { any: 'color: red', mobile: 'color: blue' },
      },
    ])

  const sheetOf = (container: HTMLElement): string =>
    container.querySelector('style')?.textContent ?? ''

  it('writes the mobile rule flat when mobile is the device', () => {
    const { container } = render(
      <FormRenderer
        document={styled()}
        rendererKit={kit}
        data={{}}
        device="mobile"
        onChange={() => undefined}
      />,
    )

    const sheet = sheetOf(container)
    expect(sheet, 'no stylesheet was emitted at all').toContain('color: blue')
    expect(sheet).not.toContain('@media')
  })

  it('writes it as a media query when no device is simulated', () => {
    const { container } = render(
      <FormRenderer document={styled()} rendererKit={kit} data={{}} onChange={() => undefined} />,
    )

    const sheet = sheetOf(container)
    expect(sheet).toContain('@media')
    expect(sheet).toContain('color: blue')
  })

  it('leaves out a rule for a device that is not the one being simulated', () => {
    const { container } = render(
      <FormRenderer
        document={styled()}
        rendererKit={kit}
        data={{}}
        device="desktop"
        onChange={() => undefined}
      />,
    )

    expect(sheetOf(container)).not.toContain('color: blue')
  })
})

describe('rows that move rather than arrive or leave', () => {
  const listing = (): FormDocument =>
    documentOf([
      {
        key: 'addressList',
        dataKey: 'addresses',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [field('street', 'line1')],
      },
    ])

  const streets = (): string[] =>
    screen.getAllByLabelText('street').map((each) => (each as HTMLInputElement).value)

  it('redraws the rows in their new order', () => {
    const { rerender } = render(
      <FormRenderer
        document={listing()}
        rendererKit={kit}
        data={{ addresses: [{ line1: 'one' }, { line1: 'two' }, { line1: 'three' }] }}
        onChange={() => undefined}
      />,
    )
    expect(streets()).toEqual(['one', 'two', 'three'])

    rerender(
      <FormRenderer
        document={listing()}
        rendererKit={kit}
        data={{ addresses: [{ line1: 'three' }, { line1: 'one' }, { line1: 'two' }] }}
        onChange={() => undefined}
      />,
    )

    expect(streets()).toEqual(['three', 'one', 'two'])
  })

  it('addresses the moved row by where it now is', () => {
    const changes: string[] = []
    const { rerender } = render(
      <FormRenderer
        document={listing()}
        rendererKit={kit}
        data={{ addresses: [{ line1: 'one' }, { line1: 'two' }] }}
        onChange={(address) => changes.push(address)}
      />,
    )

    rerender(
      <FormRenderer
        document={listing()}
        rendererKit={kit}
        data={{ addresses: [{ line1: 'two' }, { line1: 'one' }] }}
        onChange={(address) => changes.push(address)}
      />,
    )

    const inputs = screen.getAllByLabelText('street')
    fireEvent.change(inputs[0] as HTMLElement, { target: { value: 'edited' } })

    expect(changes, 'the kit never called onChange').toHaveLength(1)
    const after = applyChange(
      { addresses: [{ line1: 'two' }, { line1: 'one' }] },
      changes[0] as string,
      'edited',
    )
    const rows = after['addresses'] as { line1: string }[]

    expect(rows[0]?.line1, 'the edit landed on the row that moved away').toBe('edited')
    expect(rows[1]?.line1).toBe('one')
  })
})

describe('an answer under a condition that flips back', () => {
  const gated = (): FormDocument =>
    documentOf([
      field('trigger'),
      {
        key: 'detail',
        type: 'Field',
        props: {},
        schema: { type: 'string', validations: [] },
        renderWhen: {
          kind: 'condition',
          condition: {
            op: 'eq',
            left: { kind: 'ref', dataKey: 'trigger' },
            right: { kind: 'literal', value: 'yes' },
          },
        },
      } as unknown as ComponentNode,
    ])

  const valueOfInput = (label: string): string => {
    const element = screen.getByLabelText(label)
    return 'value' in element && typeof element.value === 'string' ? element.value : ''
  }

  const draw = (data: FormData, reveal: boolean): ReturnType<typeof render> =>
    render(
      <FormRenderer
        document={gated()}
        rendererKit={kit}
        data={data}
        revealHidden={reveal}
        onChange={() => undefined}
      />,
    )

  it('is still there when the condition turns true again', () => {
    const view = draw({ trigger: 'yes', detail: 'typed earlier' }, false)
    expect(valueOfInput('detail')).toBe('typed earlier')

    view.rerender(
      <FormRenderer
        document={gated()}
        rendererKit={kit}
        data={{ trigger: 'no', detail: 'typed earlier' }}
        onChange={() => undefined}
      />,
    )
    expect(screen.queryByLabelText('detail'), 'the condition never hid it').toBeNull()

    view.rerender(
      <FormRenderer
        document={gated()}
        rendererKit={kit}
        data={{ trigger: 'yes', detail: 'typed earlier' }}
        onChange={() => undefined}
      />,
    )

    expect(valueOfInput('detail')).toBe('typed earlier')
  })

  it('keeps drawing the answer while the canvas reveals what is hidden', () => {
    const view = draw({ trigger: 'no', detail: 'typed earlier' }, true)

    expect(valueOfInput('detail')).toBe('typed earlier')
    expect(
      view.container.querySelector('[data-fs-key="detail"]')?.getAttribute('data-fs-hidden'),
      'the fixture is not actually hidden, so this proves nothing',
    ).toBe('true')
  })
})

describe('a step inside a container', () => {
  const onStep = (step: string): NonNullable<ComponentNode['renderWhen']> => ({
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'step' },
      right: { kind: 'literal', value: step },
    },
  })

  const ALWAYS_HIDDEN: NonNullable<ComponentNode['renderWhen']> = { kind: 'static', value: false }
  const ALWAYS_SHOWN: NonNullable<ComponentNode['renderWhen']> = { kind: 'static', value: true }

  const wrapped = (containerWhen: NonNullable<ComponentNode['renderWhen']>): FormDocument =>
    documentOf([
      {
        key: 'wrapper',
        type: 'Screen',
        props: {},
        renderWhen: containerWhen,
        children: [
          {
            key: 'first',
            type: 'Screen',
            props: {},
            renderWhen: onStep('first'),
            children: [
              {
                ...field('buried'),
                schema: { type: 'string', validations: [{ key: 'required' }] },
              },
            ],
          },
        ],
      },
      { key: 'second', type: 'Screen', props: {}, renderWhen: onStep('second') },
    ])

  const Navigating = ({ nodeProps, navigation, children }: NodeRendererProps): ReactNode => (
    <div
      {...nodeProps}
      data-position={navigation?.position}
      data-back={navigation?.back ? 'yes' : 'no'}
    >
      {children}
    </div>
  )

  const secondStep = (
    document: FormDocument,
    extra: Partial<Pick<FormRendererProps, 'data' | 'evaluate'>> = {},
  ): { position: string | null; back: string | null } => {
    const view = render(
      <FormRenderer
        document={document}
        rendererKit={{ id: 'navigating', renderers: { Screen: Navigating, Field } }}
        data={{}}
        context={{ step: 'second' }}
        navigation={{ onNavigate: () => undefined }}
        onChange={() => undefined}
        {...extra}
      />,
    )
    const step = view.container.querySelector('[data-fs-key="second"]')
    if (!step) throw new Error('the second step is not on the page')
    return { position: step.getAttribute('data-position'), back: step.getAttribute('data-back') }
  }

  it('does not count a step whose container is always hidden, which validation never checks', () => {
    const document = wrapped(ALWAYS_HIDDEN)
    const scopes = contextValues(document.root, 'step').map((step) => ({ context: { step } }))
    expect(
      validateAcross(document.root, {}, scopes),
      'core checks the buried required field, so the step is reachable after all',
    ).toEqual({})

    expect(secondStep(document)).toEqual({ position: '1', back: 'no' })
  })

  it('counts a step whose container is shown, which validation checks', () => {
    const document = wrapped(ALWAYS_SHOWN)
    const scopes = contextValues(document.root, 'step').map((step) => ({ context: { step } }))
    expect(Object.keys(validateAcross(document.root, {}, scopes))).toEqual(['buried'])

    expect(secondStep(document)).toEqual({ position: '2', back: 'yes' })
  })

  it('counts a step whose container an evaluator shows, as validation with that evaluator does', () => {
    const document = wrapped({ kind: 'computed', expression: 'shown' })
    const evaluate = (): boolean => true
    const scopes = contextValues(document.root, 'step').map((step) => ({
      evaluate,
      context: { step },
    }))
    expect(Object.keys(validateAcross(document.root, {}, scopes))).toEqual(['buried'])

    expect(secondStep(document, { evaluate })).toEqual({ position: '2', back: 'yes' })
  })

  it('counts a step under a container that a repeater row shows, as validation of that row does', () => {
    const document = documentOf([
      {
        key: 'itemList',
        dataKey: 'items',
        type: 'Screen',
        props: {},
        schema: { type: 'array', validations: [] },
        children: [
          {
            key: 'wrapper',
            type: 'Screen',
            props: {},
            renderWhen: {
              kind: 'condition',
              condition: {
                op: 'eq',
                left: { kind: 'ref', dataKey: 'kind', scope: 'row' },
                right: { kind: 'literal', value: 'x' },
              },
            },
            children: [
              {
                key: 'first',
                type: 'Screen',
                props: {},
                renderWhen: onStep('first'),
                children: [
                  {
                    ...field('buried'),
                    schema: { type: 'string', validations: [{ key: 'required' }] },
                  },
                ],
              },
            ],
          },
        ],
      },
      { key: 'second', type: 'Screen', props: {}, renderWhen: onStep('second') },
    ])
    const data = { items: [{ kind: 'x' }] }
    const scopes = contextValues(document.root, 'step').map((step) => ({ context: { step } }))
    expect(Object.keys(validateAcross(document.root, data, scopes))).toEqual(['items[0].buried'])

    expect(secondStep(document, { data })).toEqual({ position: '2', back: 'yes' })
  })
})
