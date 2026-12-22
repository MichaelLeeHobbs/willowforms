/**
 * @vitest-environment jsdom
 */

/** The kit contract. A new kit is added to KITS in `kits.tsx` and nothing else. */

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { applyChange, prop } from '@willowforms/core'
import { describe, expect, it, vi } from 'vitest'
import type { IconName } from '@willowforms/core'
import type {
  ActionRef,
  ComponentDef,
  ComponentNode,
  EventName,
  FormData,
  JsonValue,
  Kit,
  PropValue,
} from '@willowforms/core'
import { emptyRoot, indexKit, instantiate } from '@willowforms/core'
import { groupKit } from '@willowforms/core/internal'
import { FormRenderer } from '@willowforms/renderer'
import type { ActionDispatch, RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import { Icon } from '../packages/designer/src/Icon.js'
import { FormUnderTest, KITS, documentOf, failOnCaughtErrors } from './kits.js'

failOnCaughtErrors()

/** Marks a sighted respondent sees and a screen reader does not repeat. */
function markers(element: HTMLElement): Element[] {
  return [...element.querySelectorAll('[aria-hidden="true"]')].filter(
    (each) => each.textContent?.trim() === '*',
  )
}

const HEADINGS = 'h1, h2, h3, h4, h5, h6'

function headingIn(element: Element | null): Element | null {
  return element?.matches(HEADINGS) ? element : (element?.querySelector(HEADINGS) ?? null)
}

function EditableRepeater({
  renderers,
  rows = 1,
  maxItems = 2,
}: {
  renderers: RendererKit
  rows?: number
  maxItems?: number
}): ReactElement {
  const [data, setData] = useState<FormData>({ guests: Array.from({ length: rows }, () => ({})) })
  const repeater: ComponentNode = {
    key: 'guests',
    dataKey: 'guests',
    type: 'Repeater',
    props: { label: prop('Guest'), gap: prop(8) },
    schema: {
      type: 'array',
      validations: [
        { key: 'minItems', value: 1 },
        { key: 'maxItems', value: maxItems },
      ],
    },
    children: [
      {
        key: 'guest-name',
        dataKey: 'name',
        type: 'TextField',
        props: { label: prop('Name') },
        schema: { type: 'string' },
      },
    ],
  }

  return (
    <FormUnderTest
      document={documentOf(repeater)}
      rendererKit={renderers}
      data={data}
      onChange={(address, value) => setData((current) => applyChange(current, address, value))}
    />
  )
}

function BranchingSteps({ renderers }: { renderers: RendererKit }): ReactElement {
  const [step, setStep] = useState('step_one')
  const stepWhen = (key: string): NonNullable<ComponentNode['renderWhen']> => ({
    kind: 'condition',
    condition: {
      op: 'eq',
      left: { kind: 'context', path: 'step' },
      right: { kind: 'literal', value: key },
    },
  })
  const root: ComponentNode = {
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      {
        key: 'introduction',
        type: 'Text',
        props: { text: prop('Introduction to the first page') },
        renderWhen: stepWhen('step_one'),
      },
      {
        key: 'step_one',
        type: 'Step',
        props: { gap: prop(8) },
        renderWhen: stepWhen('step_one'),
        children: [{ key: 'first_copy', type: 'Text', props: { text: prop('First step') } }],
      },
      {
        key: 'step_two',
        type: 'Step',
        props: { gap: prop(8) },
        renderWhen: {
          kind: 'condition',
          condition: {
            op: 'and',
            conditions: [
              {
                op: 'eq',
                left: { kind: 'context', path: 'step' },
                right: { kind: 'literal', value: 'step_two' },
              },
              {
                op: 'eq',
                left: { kind: 'ref', dataKey: 'country' },
                right: { kind: 'literal', value: 'GB' },
              },
            ],
          },
        },
        children: [{ key: 'second_copy', type: 'Text', props: { text: prop('Second step') } }],
      },
      {
        key: 'step_three',
        type: 'Step',
        props: { gap: prop(8) },
        renderWhen: stepWhen('step_three'),
        children: [{ key: 'third_copy', type: 'Text', props: { text: prop('Third step') } }],
      },
      {
        key: 'closing_note',
        type: 'Text',
        props: { text: prop('Closing note on the last page') },
        renderWhen: stepWhen('step_three'),
      },
    ],
  }

  return (
    <FormUnderTest
      document={documentOf(root)}
      rendererKit={renderers}
      data={{ country: 'US' }}
      context={{ step }}
      navigation={{
        onNavigate: (value) => {
          if (typeof value === 'string') setStep(value)
        },
      }}
      onChange={() => undefined}
    />
  )
}

/*
 * The two kits here share component types so a document moves between them
 * (`03-components.md`: "Built means both kits implement it"). The contract does
 * not ask that of a third-party kit.
 */
/**
 * Known gaps in that agreement, named so the comparison stays strict everywhere
 * else.
 */
const DIVERGENT_VOCABULARY = new Set(['Button.variant'])

/**
 * Components this suite drives, and the props it drives them through. A renamed
 * type or prop would turn a rule off rather than fail it, so both are asserted.
 */
const DRIVEN: Record<string, readonly string[]> = {
  Alert: ['severity'],
  Breadcrumbs: ['label'],
  NumberField: [],
  RadioGroup: ['options'],
  Select: ['options'],
  Stack: ['gap'],
  Text: ['text', 'variant'],
  TextArea: [],
  TextField: [],
}

/**
 * Returns whether the kit offers it, so a caller can stop before a second
 * failure from the same cause.
 */
function requires(kit: Kit, type: string): boolean {
  const offered = kit.components.some((def) => def.type === type)
  expect(
    offered,
    type + ' is a component this suite drives: dropping it must fail a rule, not silence one',
  ).toBe(true)
  return offered
}

const made = (def: ComponentDef, root: ComponentNode): ComponentNode => {
  const node = instantiate(def, root)
  if (!node) throw new Error('instantiate refused a definition this test expects it to accept')
  return node
}

/**
 * Props whose values are CSS pixels (`02-kit-contract.md`). Their defaults must
 * be equal across kits, not just agree on the unit: `defaultProps` is written
 * into every node the designer creates and leaves with the document. Named
 * rather than inferred from the editor, because `columns`, `index` and
 * `maxLength` are numbers too.
 */
const LENGTHS = ['gap', 'padding', 'radius', 'maxWidth', 'width', 'minColumnWidth', 'inputWidth']

const TWO_CHOICES: JsonValue = [
  { label: 'One', value: 1 },
  // A number, so a kit reporting the DOM string instead of the declared value
  // fails.
  { label: 'Two', value: 2 },
]

function must(element: HTMLElement, selector: string, what: string): HTMLElement {
  const hit = element.matches(selector) ? element : element.querySelector<HTMLElement>(selector)
  if (!hit) {
    throw new Error(
      'no ' + what + ' to drive. The driver did nothing, so the rule would have passed on silence.',
    )
  }
  return hit
}

const enterText =
  (text: string) =>
  (element: HTMLElement): void => {
    fireEvent.change(must(element, 'input, textarea', 'text control'), {
      target: { value: text },
    })
  }

const toggle = (element: HTMLElement): void => {
  fireEvent.click(must(element, 'input[type="checkbox"]', 'checkbox'))
}

const chooseTwo = (element: HTMLElement): void => {
  const native = element.querySelector<HTMLSelectElement>('select')
  if (native) {
    const option = [...native.options].find((o) => o.textContent === 'Two')
    if (!option) throw new Error('the select never offered the option this drives')
    fireEvent.change(native, { target: { value: option.value } })
    return
  }
  fireEvent.mouseDown(must(element, '[role="combobox"]', 'select control'))
  const listed = screen.getAllByRole('option').find((o) => o.textContent === 'Two')
  if (!listed) throw new Error('the listbox never opened, so nothing was chosen')
  fireEvent.click(listed)
}

const pickTwo = (element: HTMLElement): void => {
  fireEvent.click(within(element).getByLabelText('Two'))
}

type Answer = {
  props?: Record<string, JsonValue>
  enter: (el: HTMLElement) => void
  is: JsonValue
}

const ENTERED: Record<string, Answer> = {
  TextField: { enter: enterText('typed'), is: 'typed' },
  TextArea: { enter: enterText('typed'), is: 'typed' },
  NumberField: { enter: enterText('42'), is: 42 },
  DatePicker: { enter: enterText('2026-09-02'), is: '2026-09-02' },
  Checkbox: { enter: toggle, is: true },
  Switch: { enter: toggle, is: true },
  Select: { props: { options: TWO_CHOICES }, enter: chooseTwo, is: 2 },
  RadioGroup: { props: { options: TWO_CHOICES }, enter: pickTwo, is: 2 },
}

/** What a respondent presses. Without an address a Link is text. */
const PRESSED: Record<string, Answer['props']> = { Button: {}, Link: { href: '#top' } }

const CONTROLS = 'input, textarea, select, button, a'
const EVENTS: EventName[] = ['onChange', 'onClick', 'onBlur', 'onFocus']

interface Drawn {
  element: HTMLElement
  answers: JsonValue[]
  raised: ActionDispatch[]
  /** The host's own write, which no respondent made. */
  setAnswer: (value: JsonValue) => void
  unmount: () => void
}

/** Draws one component with an action on every event a control can raise. */
function drawn(renderers: RendererKit, def: ComponentDef, props: Answer['props'] = {}): Drawn {
  const base = made(def, { key: 'r', type: 'r', props: {} })
  const node: ComponentNode = {
    ...base,
    key: 'target',
    props: {
      ...base.props,
      ...Object.fromEntries(Object.entries(props).map(([name, value]) => [name, prop(value)])),
    },
    events: Object.fromEntries(
      EVENTS.map((event) => [event, [{ type: 'builtin', name: 'halt', params: {} }]]),
    ),
  }
  const answers: JsonValue[] = []
  const raised: ActionDispatch[] = []
  const form = (data: FormData): ReactElement => (
    <FormUnderTest
      document={documentOf(node)}
      rendererKit={renderers}
      data={data}
      onChange={(address, value) => {
        if (address === 'target') answers.push(value)
      }}
      onEffects={(_effects, dispatch) => raised.push(dispatch)}
    />
  )
  const { container, rerender, unmount } = render(form({}))
  const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
  if (!element) throw new Error(def.type + ' did not render')
  return {
    element,
    answers,
    raised,
    setAnswer: (value) => rerender(form({ target: value })),
    unmount,
  }
}

describe('the two kits in this repository agree', () => {
  const html = new Map(htmlKit.components.map((c) => [c.type, c]))
  const mui = new Map(muiKit.components.map((c) => [c.type, c]))

  it.each(KITS)('$name offers every component this suite drives', ({ kit }) => {
    const offered = new Set(kit.components.map((def) => def.type))
    expect(Object.keys(DRIVEN).filter((type) => !offered.has(type))).toEqual([])
  })

  it.each(KITS)('$name still declares every property this suite drives through', ({ kit }) => {
    const missing = Object.entries(DRIVEN).flatMap(([type, names]) => {
      const declared = new Set(
        kit.components.find((def) => def.type === type)?.props.map((p) => p.name),
      )
      return names.filter((name) => !declared.has(name)).map((name) => type + '.' + name)
    })

    expect(
      missing,
      'a property this suite drives through was renamed or dropped: that turns a rule off rather ' +
        'than failing it, because a node carries whatever props a fixture sets',
    ).toEqual([])
  })

  it.each([...DIVERGENT_VOCABULARY])(
    '%s still diverges, so the exemption still earns its place',
    (entry) => {
      const [type, name] = entry.split('.')
      const a = html.get(type ?? '')?.props.find((prop) => prop.name === name)
      const b = mui.get(type ?? '')?.props.find((prop) => prop.name === name)

      expect(a, entry + ' is not a property either kit has').toBeDefined()
      expect(b, entry + ' is not a property either kit has').toBeDefined()
      expect(
        a?.options,
        entry + ' agrees now: delete the exemption rather than keeping a hole open',
      ).not.toEqual(b?.options)
    },
  )

  const raising = [...html].filter(([, def]) => def.events.some((event) => EVENTS.includes(event)))

  it.each(raising)('ACT-EVT-07: %s raises the same events in both kits', (type, def) => {
    const raisedBy = (renderers: RendererKit, def: ComponentDef | undefined): EventName[] => {
      if (!def) throw new Error('a kit stopped offering ' + type)
      const answer = ENTERED[type]
      const { element, raised, unmount } = drawn(renderers, def, answer?.props ?? PRESSED[type])
      const control = element.matches(CONTROLS) ? element : element.querySelector(CONTROLS)
      act(() => (control as HTMLElement | null)?.focus())
      if (answer) answer.enter(element)
      else fireEvent.click(element)
      act(() => (document.activeElement as HTMLElement | null)?.blur())
      const events = raised.map(({ event }) => event)
      unmount()
      return events
    }

    const events = raisedBy(htmlRendererKit, def)
    expect([...events].sort()).toEqual([...def.events].sort())
    expect(raisedBy(muiRendererKit, mui.get(type))).toEqual(events)
  })

  it('offers the same component types', () => {
    expect([...html.keys()].sort()).toEqual([...mui.keys()].sort())
  })

  it.each([...new Set([...html.keys(), ...mui.keys()])].sort())(
    '%s is described identically by both',
    (type) => {
      const a = html.get(type)
      const b = mui.get(type)
      expect(a, type + ' is missing from @willowforms/kit-html').toBeDefined()
      expect(b, type + ' is missing from @willowforms/kit-mui').toBeDefined()
      if (!a || !b) return

      // Not `defaultProps`: a kit may pick its own defaults, except lengths,
      // which are checked below.
      expect(a.label).toBe(b.label)
      expect(a.icon).toBe(b.icon)
      expect(a.group).toBe(b.group)
      expect(a.container ?? false).toBe(b.container ?? false)
      expect(a.root ?? false).toBe(b.root ?? false)
      expect(a.dataBound ?? false).toBe(b.dataBound ?? false)
      expect(a.dataType).toBe(b.dataType)
      // Every field of a property: `localizable`, `conditional` and `section`
      // decide which bindings and which tab an author gets.
      const described = (def: ComponentDef): unknown[] =>
        def.props.map((prop) => ({
          name: prop.name,
          label: prop.label,
          editor: prop.editor,
          options: DIVERGENT_VOCABULARY.has(type + '.' + prop.name)
            ? 'a divergence named below'
            : (prop.options ?? null),
          hint: prop.hint ?? null,
          computable: prop.computable ?? true,
          localizable: prop.localizable ?? false,
          conditional: prop.conditional ?? false,
          section: prop.section ?? 'main',
        }))

      expect(described(a)).toEqual(described(b))
      expect([...a.events].sort()).toEqual([...b.events].sort())
    },
  )
})

/**
 * MUI multiplies a numeric `sx` `borderRadius` by `theme.shape.borderRadius`.
 * Reads the CSS each kit wrote, not `getComputedStyle`: jsdom has no layout.
 */
describe('a length means the same thing in both kits', () => {
  const box = (): ComponentNode => ({
    key: 'target',
    type: 'Box',
    props: { padding: prop(8), radius: prop(24), background: prop('') },
    children: [],
  })

  function formOf(renderers: RendererKit): ReactElement {
    return (
      <FormUnderTest
        document={documentOf(box())}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />
    )
  }

  function declarationsFor(renderers: RendererKit): string {
    /*
     * Style tags are not cleared between renders: emotion does not re-insert a
     * rule it has seen, so the next render would emit nothing. Sheets are
     * matched by the element's own class instead.
     */
    const { container } = render(formOf(renderers))

    const el = container.querySelector('[data-fs-key="target"]')
    if (!el) throw new Error('the Box did not render')

    const inline = el.getAttribute('style') ?? ''
    const classes = (el.getAttribute('class') ?? '')
      .split(/\s+/)
      .filter((c) => c.startsWith('css-'))
    const sheets = Array.from(document.querySelectorAll('style'))
      .map((tag) => tag.textContent ?? '')
      .filter((text) => classes.some((c) => text.includes('.' + c)))
      .join('')

    return (inline + ';' + sheets).replace(/\s+/g, '')
  }

  function valueOfDeclaration(css: string, name: string): string | undefined {
    return new RegExp('[;{]' + name + ':([^;}]+)').exec(';' + css)?.[1]
  }

  it('renders an authored radius as the same pixels through both kits', () => {
    const mui = declarationsFor(muiRendererKit)
    const html = declarationsFor(htmlRendererKit)

    expect(valueOfDeclaration(html, 'border-radius')).toBe('24px')
    expect(valueOfDeclaration(mui, 'border-radius')).toBe(valueOfDeclaration(html, 'border-radius'))
  })

  it('renders an authored padding as the same pixels through both kits', () => {
    const mui = declarationsFor(muiRendererKit)
    const html = declarationsFor(htmlRendererKit)

    expect(valueOfDeclaration(html, 'padding')).toBe('8px')
    expect(valueOfDeclaration(mui, 'padding')).toBe(valueOfDeclaration(html, 'padding'))
  })
})

/**
 * React clears a removed longhand without setting a shorthand beside it again, so
 * a style that mixes the two can differ from a fresh render. React warns when it
 * does, and `console-errors.ts` fails the test.
 */
describe('a Box that gains and loses a background image', () => {
  const IMAGE = '/picture.png'
  const BACKGROUNDS = ['', '#ff0000', 'linear-gradient(red, blue)']

  function formOf(renderers: RendererKit, background: string, image: string): ReactElement {
    const node: ComponentNode = {
      key: 'target',
      type: 'Box',
      props: { background: prop(background), backgroundImage: prop(image) },
      children: [],
    }
    return (
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />
    )
  }

  function inlineStyle(container: HTMLElement): string {
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error('the Box did not render')
    return element.style.cssText
  }

  const CASES = KITS.flatMap(({ name, renderers }) =>
    BACKGROUNDS.map((background) => ({ name, renderers, background })),
  )

  it.each(CASES)(
    '$name ends up as a fresh render does, with background "$background"',
    ({ renderers, background }) => {
      const fresh = (image: string): string => {
        const { container, unmount } = render(formOf(renderers, background, image))
        const style = inlineStyle(container)
        unmount()
        return style
      }
      const plain = fresh('')
      const pictured = fresh(IMAGE)
      expect(pictured, 'the image reached no style, so nothing changes below').toContain(IMAGE)

      const { container, rerender } = render(formOf(renderers, background, ''))
      rerender(formOf(renderers, background, IMAGE))
      expect(inlineStyle(container)).toBe(pictured)

      rerender(formOf(renderers, background, ''))
      expect(inlineStyle(container)).toBe(plain)
    },
  )

  const CHANGES = KITS.flatMap(({ name, renderers }) =>
    ['', '#0000ff', 'linear-gradient(red, blue)', 'none'].map((to) => ({ name, renderers, to })),
  )

  it.each(CHANGES)('$name replaces the colour under an image with "$to"', ({ renderers, to }) => {
    const { container: fresh } = render(formOf(renderers, to, IMAGE))
    const expected = inlineStyle(fresh)

    const { container, rerender } = render(formOf(renderers, '#ff0000', IMAGE))
    rerender(formOf(renderers, to, IMAGE))

    expect(inlineStyle(container)).toBe(expected)
  })
})

describe('what a data-bound control has to say about itself', () => {
  // Not containers: a repeater is data-bound, but marking a container invalid
  // or required says nothing a screen reader can use.
  function bound(kit: Kit): { type: string; def: ComponentDef }[] {
    return kit.components
      .filter((def) => def.dataBound && !def.container)
      .map((def) => ({ type: def.type, def }))
  }

  function drawField(
    renderers: RendererKit,
    def: ComponentDef,
    extra: Partial<ComponentNode>,
  ): HTMLElement {
    const node: ComponentNode = {
      ...made(def, { key: 'r', type: 'r', props: {} }),
      key: 'target',
      ...extra,
    }

    const { container } = render(
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={{}}
        revealHidden
        errors={extra.schema ? { target: 'Something is wrong.' } : {}}
        onChange={() => undefined}
      />,
    )
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error(def.type + ' did not render')
    return element
  }

  /**
   * ARIA widget roles too, because a kit need not use a native element. Every role
   * listed supports `aria-invalid`, and all but `slider` support `aria-required`.
   */
  const WIDGET =
    'input, select, textarea, [role="combobox"], [role="textbox"], [role="listbox"],' +
    ' [role="spinbutton"], [role="checkbox"], [role="radiogroup"], [role="switch"], [role="slider"]'

  function control(element: HTMLElement): HTMLElement | null {
    return element.matches(WIDGET) ? element : element.querySelector<HTMLElement>(WIDGET)
  }

  it.each(KITS)('$name marks a failing control invalid', ({ kit, renderers }) => {
    const missing = bound(kit)
      .filter(({ def }) => {
        const element = drawField(renderers, def, {
          schema: { type: def.dataType ?? 'string', validations: [] },
        })
        const target = control(element)

        // No widget at all: nothing can tell a screen reader it is invalid.
        if (!target) return true

        return (
          target.getAttribute('aria-invalid') !== 'true' &&
          element.getAttribute('aria-invalid') !== 'true'
        )
      })
      .map(({ type }) => type)

    expect(missing).toEqual([])
  })

  it.each(KITS)('$name marks a required control required', ({ kit, renderers }) => {
    // WCAG 3.3.2.
    const missing = bound(kit)
      .filter(({ def }) => {
        const element = drawField(renderers, def, {
          schema: { type: def.dataType ?? 'string', validations: [{ key: 'required' }] },
        })
        const target = control(element)
        return (
          target?.getAttribute('aria-required') !== 'true' &&
          target?.hasAttribute('required') !== true &&
          element.getAttribute('aria-required') !== 'true'
        )
      })
      .map(({ type }) => type)

    expect(missing).toEqual([])
  })

  it.each(KITS)('$name leaves an unrequired control unmarked', ({ kit, renderers }) => {
    const wrong = bound(kit)
      .filter(({ def }) => {
        const element = drawField(renderers, def, {
          schema: { type: def.dataType ?? 'string', validations: [] },
        })
        const target = control(element)
        return target?.getAttribute('aria-required') === 'true' || target?.hasAttribute('required')
      })
      .map(({ type }) => type)

    expect(wrong).toEqual([])
  })

  // RadioGroup too: a container, but a question of its own.
  const questions = (kit: Kit): ComponentDef[] =>
    kit.components.filter((def) => def.dataBound && def.type !== 'Repeater')

  it.each(KITS)('$name draws a required mark on a required question only', ({ kit, renderers }) => {
    const drawn = (validations: { key: 'required' }[]): Record<string, number> =>
      Object.fromEntries(
        questions(kit).map((def) => [
          def.type,
          markers(
            drawField(renderers, def, { schema: { type: def.dataType ?? 'string', validations } }),
          ).length,
        ]),
      )
    const each = (count: number): Record<string, number> =>
      Object.fromEntries(questions(kit).map((def) => [def.type, count]))

    expect(drawn([{ key: 'required' }])).toEqual(each(1))
    expect(drawn([])).toEqual(each(0))
  })

  it.each(KITS)('$name leaves validation to the form, not the browser', ({ kit, renderers }) => {
    const native = questions(kit)
      .filter((def) =>
        drawField(renderers, def, {
          schema: { type: def.dataType ?? 'string', validations: [{ key: 'required' }] },
        }).querySelector('[required]'),
      )
      .map((def) => def.type)

    expect(native).toEqual([])
  })
})

/**
 * A driver must throw when it finds nothing to drive, or its rule passes on
 * silence. The last rule runs the drivers against a kit that drops the answer.
 */
describe('a data-bound control hands back what the person entered', () => {
  function reported(renderers: RendererKit, def: ComponentDef, answer: Answer): JsonValue[] {
    const { element, answers } = drawn(renderers, def, answer.props)
    answer.enter(element)
    return answers
  }

  /*
   * Containers count here, unlike in the aria rules: `RadioGroup` holds
   * `RadioItem`s and is still answered. `Repeater` is out because the form
   * builds its value from its rows.
   */
  const NOT_ENTERED = new Set(['Repeater'])
  const answered = (kit: Kit): ComponentDef[] =>
    kit.components.filter((def) => def.dataBound && !NOT_ENTERED.has(def.type))

  const ENTERED_CASES = KITS.flatMap(({ name, kit, renderers }) =>
    answered(kit).map((def) => ({ name, type: def.type, def, renderers })),
  )

  it.each(KITS)('$name has a driver for every control this rule covers', ({ kit }) => {
    const undriven = answered(kit)
      .map((def) => def.type)
      .filter((type) => !(type in ENTERED))

    expect(
      undriven,
      'a data-bound control with no driver here is one this rule silently skips: teach it how to be ' +
        'driven, or exclude it in NOT_ENTERED with a reason, rather than letting it opt out quietly',
    ).toEqual([])
  })

  it.each(ENTERED_CASES)(
    '$name reports what was entered into $type',
    ({ type, def, renderers }) => {
      const entry = ENTERED[type]
      if (!entry) throw new Error(type + ' has no driver, which the rule above exists to catch')

      expect(
        reported(renderers, def, entry),
        type + ' never told the form what was entered',
      ).toEqual([entry.is])
    },
  )

  it.each(ENTERED_CASES)(
    'ACT-EVT-01: $name raises one change event for an answer entered into $type',
    ({ type, def, renderers }) => {
      const answer = ENTERED[type]!
      const { element, raised } = drawn(renderers, def, answer.props)
      answer.enter(element)

      expect(raised.filter(({ event }) => event === 'onChange')).toEqual([
        { nodeKey: 'target', event: 'onChange', address: 'target' },
      ])
    },
  )

  const shown = (element: HTMLElement): (string | boolean)[] =>
    [element, ...element.querySelectorAll('input, textarea, select')].flatMap<string | boolean>(
      (control) =>
        control instanceof HTMLInputElement && ['checkbox', 'radio'].includes(control.type)
          ? [control.checked]
          : 'value' in control
            ? [control.value as string]
            : [],
    )

  it.each(ENTERED_CASES)(
    'ACT-EVT-14: $name raises nothing when the host changes the answer of $type',
    ({ type, def, renderers }) => {
      const answer = ENTERED[type]!
      const { element, raised, setAnswer } = drawn(renderers, def, answer.props)
      const before = shown(element)
      setAnswer(answer.is)

      expect(shown(element), 'the new answer never reached the control').not.toEqual(before)
      expect(raised).toEqual([])
    },
  )

  it('reports nothing for a kit that drops the answer, which is what the rules above rest on', () => {
    const deaf: RendererKit = {
      ...htmlRendererKit,
      renderers: {
        ...htmlRendererKit.renderers,
        TextField: ({ nodeProps }) => <input {...nodeProps} defaultValue="" />,
      },
    }
    const def = htmlKit.components.find((c) => c.type === 'TextField')
    if (!def) throw new Error('the HTML kit stopped offering a TextField')
    const entry = ENTERED['TextField']
    if (!entry) throw new Error('TextField lost its driver')

    expect(reported(deaf, def, entry)).toEqual([])
    expect(reported(htmlRendererKit, def, entry)).toEqual([entry.is])
  })
})

describe('a number typed one key at a time', () => {
  function Amount({ renderers }: { renderers: RendererKit }): ReactElement {
    const [data, setData] = useState<FormData>({})
    return (
      <>
        <FormUnderTest
          document={documentOf({
            key: 'amountField',
            dataKey: 'amount',
            type: 'NumberField',
            props: { label: prop('Amount') },
            schema: { type: 'number', validations: [] },
          })}
          rendererKit={renderers}
          data={data}
          onChange={(address, value) => setData((current) => applyChange(current, address, value))}
        />
        <output>{JSON.stringify(data)}</output>
      </>
    )
  }

  it.each(KITS)('$name keeps every digit of a decimal', async ({ kit, renderers }) => {
    if (!requires(kit, 'NumberField')) return
    render(<Amount renderers={renderers} />)
    const input = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Amount' })

    await userEvent.type(input, '2.50')
    expect(input.value).toBe('2.50')
    await userEvent.clear(input)
    await userEvent.type(input, '1.05')

    expect(input.value).toBe('1.05')
    expect(screen.getByRole('status').textContent).toBe('{"amount":1.05}')
  })
})

describe('FILL-ANS-07: a choice whose value is an object or array', () => {
  // Two values of one non-scalar kind, so a kit that renders them alike submits the first for both.
  const OPTIONS: JsonValue = [
    { label: 'Alpha', value: { a: 1 } },
    { label: 'Beta', value: { b: 2 } },
    { label: 'List', value: [3] },
  ]

  function Answering({
    renderers,
    type,
    seen,
    options = OPTIONS,
  }: {
    renderers: RendererKit
    type: 'Select' | 'RadioGroup'
    seen: JsonValue[]
    options?: JsonValue
  }): ReactElement {
    const [data, setData] = useState<FormData>({})
    const node: ComponentNode = {
      key: 'target',
      type,
      props: { label: prop('Pick'), options: prop(options) },
      schema: { type: 'object', validations: [] },
    }
    return (
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={data}
        onChange={(address, value) => {
          if (address === 'target') seen.push(value)
          setData((current) => applyChange(current, address, value))
        }}
      />
    )
  }

  function choose(element: HTMLElement, label: string): void {
    const native = element.querySelector<HTMLSelectElement>('select')
    if (native) {
      const option = [...native.options].find((o) => o.textContent === label)
      if (!option) throw new Error('the select never offered ' + label)
      fireEvent.change(native, { target: { value: option.value } })
      return
    }
    const combobox = element.querySelector<HTMLElement>('[role="combobox"]')
    if (combobox) {
      fireEvent.mouseDown(combobox)
      const listed = screen.getAllByRole('option').find((o) => o.textContent === label)
      if (!listed) throw new Error('the listbox never offered ' + label)
      fireEvent.click(listed)
      return
    }
    const radio = [...element.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find(
      (input) => input.closest('label')?.textContent === label,
    )
    if (!radio) throw new Error('no radio labelled ' + label)
    fireEvent.click(radio)
  }

  function shown(element: HTMLElement): string {
    const native = element.querySelector<HTMLSelectElement>('select')
    if (native) return native.selectedOptions[0]?.textContent ?? ''
    const combobox = element.querySelector<HTMLElement>('[role="combobox"]')
    if (combobox) return combobox.textContent ?? ''
    const checked = [...element.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter(
      (input) => input.checked,
    )
    return checked.map((input) => input.closest('label')?.textContent ?? '').join(',')
  }

  const CHOICE_CASES = KITS.flatMap(({ name, renderers }) =>
    (['Select', 'RadioGroup'] as const).map((type) => ({ name, type, renderers })),
  )

  it.each(CHOICE_CASES)(
    '$name $type submits and shows the object or array chosen',
    ({ type, renderers }) => {
      const seen: JsonValue[] = []
      const { container } = render(<Answering renderers={renderers} type={type} seen={seen} />)
      const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
      if (!element) throw new Error(type + ' did not render')

      choose(element, 'Beta')
      expect(shown(element)).toBe('Beta')
      choose(element, 'List')
      expect(shown(element)).toBe('List')
      choose(element, 'Alpha')
      expect(shown(element)).toBe('Alpha')
      expect(seen).toEqual([{ b: 2 }, [3], { a: 1 }])
    },
  )

  it.each(CHOICE_CASES)(
    'CAT-CHO-06: $name $type shows an option holding null or blank text only once it is chosen',
    ({ type, renderers }) => {
      const options = [
        { label: 'None', value: null },
        { label: 'Blank', value: '' },
        { label: 'Yes', value: 'y' },
      ]
      const seen: JsonValue[] = []
      const { container } = render(
        <Answering renderers={renderers} type={type} seen={seen} options={options} />,
      )
      const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
      if (!element) throw new Error(type + ' did not render')

      expect(['None', 'Blank', 'Yes']).not.toContain(shown(element))
      for (const { label } of options) {
        choose(element, label)
        expect(shown(element)).toBe(label)
      }
      expect(seen).toEqual([null, '', 'y'])
    },
  )

  it.each(CHOICE_CASES)(
    'CAT-CHO-06: $name $type keeps options of different types apart when they are spelled alike',
    ({ type, renderers }) => {
      const options = [
        { label: 'Text', value: '1' },
        { label: 'Number', value: 1 },
        { label: 'Bool', value: true },
        { label: 'Word', value: 'true' },
      ]
      const seen: JsonValue[] = []
      const { container } = render(
        <Answering renderers={renderers} type={type} seen={seen} options={options} />,
      )
      const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
      if (!element) throw new Error(type + ' did not render')

      for (const { label } of options) {
        choose(element, label)
        expect(shown(element)).toBe(label)
      }
      expect(seen).toEqual(['1', 1, true, 'true'])
    },
  )

  it.each(KITS)('$name Select submits nothing for its placeholder', ({ renderers }) => {
    const seen: JsonValue[] = []
    const { container } = render(<Answering renderers={renderers} type="Select" seen={seen} />)
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error('Select did not render')

    choose(element, 'Beta')
    choose(element, 'Choose…')
    expect(seen).toEqual([{ b: 2 }, ''])
  })
})

describe('FILL-ANS-09: a Radio item spelled like an option position', () => {
  function Answering({
    renderers,
    options,
    seen,
    saved = {},
  }: {
    renderers: RendererKit
    options: JsonValue
    seen: JsonValue[]
    saved?: FormData
  }): ReactElement {
    const [data, setData] = useState<FormData>(saved)
    const node: ComponentNode = {
      key: 'target',
      type: 'RadioGroup',
      props: { label: prop('Pick'), options: prop(options) },
      schema: { type: 'string', validations: [] },
      children: [
        { key: 'item', type: 'RadioItem', props: { label: prop('Item'), value: prop('1') } },
      ],
    }
    return (
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={data}
        onChange={(address, value) => {
          if (address === 'target') seen.push(value)
          setData((current) => applyChange(current, address, value))
        }}
      />
    )
  }

  const radios = (element: HTMLElement): HTMLInputElement[] => [
    ...element.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ]
  const labelOf = (input: HTMLInputElement): string => input.closest('label')?.textContent ?? ''

  function choose(element: HTMLElement, label: string): void {
    const radio = radios(element).find((input) => labelOf(input) === label)
    if (!radio) throw new Error('no radio labelled ' + label)
    fireEvent.click(radio)
  }

  const checked = (element: HTMLElement): string[] =>
    radios(element)
      .filter((input) => input.checked)
      .map(labelOf)

  function open(renderers: RendererKit, options: JsonValue, seen: JsonValue[]): HTMLElement {
    const { container } = render(<Answering renderers={renderers} options={options} seen={seen} />)
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error('RadioGroup did not render')
    return element
  }

  it.each(KITS)('$name shows a text answer saved beside the number 1', ({ renderers }) => {
    const { container } = render(
      <Answering
        renderers={renderers}
        options={[{ label: 'Number', value: 1 }]}
        seen={[]}
        saved={{ target: '1' }}
      />,
    )

    // Both radios answer alike and share a name, so the browser marks one of them.
    expect(checked(container)).toHaveLength(1)
  })

  it.each(KITS)(
    '$name checks only the item, and the option at that position answers differently',
    ({ renderers }) => {
      const seen: JsonValue[] = []
      const element = open(renderers, [{ label: 'A' }, { label: 'B' }], seen)

      choose(element, 'Item')
      expect(checked(element)).toEqual(['Item'])
      choose(element, 'B')
      expect(checked(element)).toEqual(['B'])
      choose(element, 'Item')
      expect(checked(element)).toEqual(['Item'])

      expect(seen[0]).toBe('1')
      expect(seen[1]).not.toBe('1')
      expect(seen[2]).toBe('1')
    },
  )

  it.each(KITS)(
    '$name submits the item, not the object option at that position',
    ({ renderers }) => {
      const seen: JsonValue[] = []
      const options = [
        { label: 'A', value: { a: 1 } },
        { label: 'B', value: { b: 2 } },
      ]
      const element = open(renderers, options, seen)

      choose(element, 'Item')
      expect(checked(element)).toEqual(['Item'])
      choose(element, 'B')
      expect(checked(element)).toEqual(['B'])

      expect(seen).toEqual(['1', { b: 2 }])
    },
  )

  it.each(KITS)(
    '$name still submits the declared value of an option the item spells',
    ({ renderers }) => {
      const seen: JsonValue[] = []
      const element = open(renderers, [{ label: 'One', value: 1 }], seen)

      choose(element, 'Item')
      expect(seen).toEqual([1])
    },
  )
})

/**
 * A value a host seeded, shown in the control that holds it. Drawn as empty, a number
 * would pass `required` while looking unanswered, and the first keystroke would
 * overwrite it.
 */
describe('a control holding a value that is not a string', () => {
  const holding = (type: string, dataType: string): ComponentNode => ({
    key: 'target',
    type,
    props: {},
    schema: { type: dataType as 'string', validations: [] },
  })

  // Not `DatePicker`: a `type="date"` input clears a value that is not a date,
  // whatever the kit hands it.
  const TEXTUAL = ['TextField', 'TextArea', 'NumberField']

  const VALUE_CASES = KITS.flatMap(({ name, kit, renderers }) =>
    TEXTUAL.filter((type) => kit.components.some((def) => def.type === type)).map(
      (type) => [name + ' ' + type, renderers, type] as const,
    ),
  )

  it('drives every value-holding control in every kit', () => {
    // An `it.each` over an empty table registers no tests and passes.
    expect(VALUE_CASES).toHaveLength(KITS.length * TEXTUAL.length)
  })

  it.each(VALUE_CASES)('%s shows it', (_what, renderers, type) => {
    const { container } = render(
      <FormUnderTest
        document={documentOf(holding(type, 'string'))}
        rendererKit={renderers}
        data={{ target: 30 }}
        revealHidden
        onChange={() => undefined}
      />,
    )

    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    const field = element?.querySelector('input, textarea') ?? element
    expect((field as HTMLInputElement | null)?.value).toBe('30')
  })
})

describe('a document value a kit puts somewhere structural', () => {
  function nodeWith(type: string, props: Record<string, unknown>): ComponentNode {
    return {
      key: 'target',
      type,
      props: Object.fromEntries(Object.entries(props).map(([k, v]) => [k, prop(v as never)])),
    }
  }

  function draw(renderers: RendererKit, node: ComponentNode): HTMLElement {
    const { container } = render(
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error('the component did not render')
    return element
  }

  /**
   * `data-fs-scope` starts with a `useId` value, so it and every `id` and `aria-*`
   * built from `useId` differ between two renders of the same component.
   */
  function withoutScope(element: HTMLElement): string {
    const scope = element.getAttribute('data-fs-scope')
    if (!scope) throw new Error('no data-fs-scope to normalise: the seam this relies on has moved')
    return element.outerHTML.split(scope).join('«scope»')
  }

  it.each(KITS)('$name does not let a Text variant add classes of its own', ({ renderers }) => {
    // React escapes the attribute, but under a utility CSS framework these
    // classes cover the viewport.
    const element = draw(
      renderers,
      nodeWith('Text', { text: 'hello', variant: 'body fixed inset-0 z-50' }),
    )

    expect(element.className).not.toContain('inset-0')
  })

  it.each(KITS)('$name still tells its own variants apart', ({ kit, renderers }) => {
    // Compares output, not class names: MUI spells variants as its own classes.
    const declared = (
      kit.components.find((def) => def.type === 'Text')?.props.find((p) => p.name === 'variant')
        ?.options ?? []
    ).map((option) => (typeof option.value === 'string' ? option.value : ''))

    expect(
      declared.length,
      'Text.variant needs two declared options, or telling variants apart proves nothing',
    ).toBeGreaterThan(1)

    const [first, second] = declared as [string, string]
    const a = draw(renderers, nodeWith('Text', { text: 'hello', variant: first }))
    const b = draw(renderers, nodeWith('Text', { text: 'hello', variant: second }))

    expect(withoutScope(a), 'two declared variants drew the same thing').not.toBe(withoutScope(b))
  })

  it.each(KITS)('$name gives an unrecognised Alert severity a role anyway', ({ renderers }) => {
    const element = draw(
      renderers,
      nodeWith('Alert', { text: 'Something failed', severity: 'eror' }),
    )

    expect(element.className).not.toContain('eror')
    // An unrecognised severity narrows to `info`, and only an error interrupts.
    expect(element.getAttribute('role')).toBe('note')
  })

  it.each(KITS)('$name still announces an Alert that really is an error', ({ renderers }) => {
    const element = draw(
      renderers,
      nodeWith('Alert', { text: 'Something failed', severity: 'error' }),
    )

    expect(element.getAttribute('role')).toBe('alert')
  })

  it.each(KITS)(
    'A11Y-FORM-28: $name names each Alert severity in the text a screen reader reads',
    ({ renderers }) => {
      const words = {
        info: 'Information',
        success: 'Success',
        warning: 'Warning',
        error: 'Error',
      } as const
      for (const [severity, word] of Object.entries(words)) {
        const element = draw(renderers, nodeWith('Alert', { text: 'Doors open at nine', severity }))
        expect(element.textContent, severity).toBe(word + 'Doors open at nine')
      }
    },
  )

  it.each(KITS)(
    'A11Y-FORM-28: $name names an Alert severity in the words the document sets',
    ({ renderers }) => {
      const element = draw(
        renderers,
        nodeWith('Alert', {
          title: 'Doors',
          text: 'Doors open at nine',
          severity: 'warning',
          severityText: 'Avis',
        }),
      )

      expect(element.textContent).toBe('AvisDoorsDoors open at nine')
    },
  )

  it.each(KITS)(
    'A11Y-VIS-10: $name draws each Alert severity with a glyph of its own',
    ({ renderers }) => {
      const glyphs = (['info', 'success', 'warning', 'error'] as const).map((severity) => {
        const glyph = draw(
          renderers,
          nodeWith('Alert', { text: 'Something happened', severity }),
        ).querySelector('svg')
        if (!glyph) throw new Error('the ' + severity + ' Alert draws no glyph')
        expect(glyph.getAttribute('aria-hidden'), severity).toBe('true')
        return glyph.innerHTML
      })

      expect(new Set(glyphs).size, 'two severities share a glyph').toBe(glyphs.length)
    },
  )

  /** A Link to the address, and a crumb to it that is not the last. */
  const linked = (renderers: RendererKit, href: string): HTMLElement[] => [
    draw(renderers, nodeWith('Link', { text: 'Terms', href })),
    draw(
      renderers,
      nodeWith('Breadcrumbs', { items: [{ label: 'Terms', href }, { label: 'End' }] }),
    ),
  ]
  const linkTo = (element: HTMLElement): string | null | undefined =>
    (element.matches('a') ? element : element.querySelector('a'))?.getAttribute('href')

  it.each(KITS)('SEC-DOCS-01: $name links to every address a document may use', ({ renderers }) => {
    for (const href of [
      'https://example.com/a',
      'http://example.com',
      'mailto:someone@example.com',
      'tel:+15550100',
      '/help',
      'help/index.html',
      '#top',
    ])
      expect(linked(renderers, href).map(linkTo), href).toEqual([href, href])
  })

  it.each(KITS)(
    'SEC-DOCS-01, SEC-DOCS-02: $name draws a link to any other address as text',
    ({ renderers }) => {
      for (const href of [
        'javascript:alert(1)',
        'JavaScript:alert(1)',
        'java\tscript:alert(1)',
        'data:text/html,hello',
        'vbscript:msgbox(1)',
        'file:///etc/passwd',
        'ftp://example.com',
        '//example.com',
      ])
        for (const element of linked(renderers, href)) {
          expect(linkTo(element), href).toBeUndefined()
          expect(element.outerHTML, href).not.toContain('href')
          expect(element.textContent, href).toContain('Terms')
        }
    },
  )

  it.each(KITS)('$name does not put an arbitrary scheme in an image src', ({ renderers }) => {
    const refused = [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      '//evil.example.com/a.png',
    ]

    const kept = refused.filter((src) => {
      const element = draw(renderers, nodeWith('Image', { src, alt: 'x' }))
      const img = element.tagName === 'IMG' ? element : element.querySelector('img')
      const drawn = img?.getAttribute('src') ?? ''
      return drawn !== '' && src.startsWith(drawn.slice(0, 6))
    })

    expect(kept).toEqual([])
  })

  it.each(KITS)('$name still shows an image with an ordinary address', ({ renderers }) => {
    const element = draw(
      renderers,
      nodeWith('Image', { src: 'https://example.com/a.png', alt: 'x' }),
    )
    const img = element.tagName === 'IMG' ? element : element.querySelector('img')

    expect(img?.getAttribute('src')).toBe('https://example.com/a.png')
  })

  const imageIn = (element: Element): Element | null =>
    element.tagName === 'IMG' ? element : element.querySelector('img')

  it.each(KITS)('$name hides an image that has no alt text', ({ renderers }) => {
    const img = imageIn(
      draw(renderers, nodeWith('Image', { src: 'https://example.com/a.png', alt: '' })),
    )

    expect(img?.getAttribute('alt')).toBe('')
  })

  it.each(KITS)(
    'A11Y-FORM-27: $name offers Decorative as a switch a new Image starts without',
    ({ kit }) => {
      const image = indexKit(kit).get('Image')

      expect(image?.props.find((schema) => schema.name === 'decorative')?.editor).toBe('boolean')
      expect(image?.defaultProps['decorative']).toBe(false)
      expect(image?.props.find((schema) => schema.name === 'alt')?.requiredUnless).toBe(
        'decorative',
      )
    },
  )

  it.each(
    KITS.flatMap((entry) => ['script', 'iframe', 'img'].map((level) => ({ ...entry, level }))),
  )('$name builds a Heading level of $level as h2', ({ renderers, level }) => {
    const element = draw(renderers, nodeWith('Heading', { text: 'Title', level }))

    expect(headingIn(element)?.tagName.toLowerCase()).toBe('h2')
    expect(element.matches(level) || element.querySelector(level) !== null).toBe(false)
  })

  it.each(KITS)('$name falls back when a text prop is cleared to empty', ({ renderers }) => {
    // Clearing a label in the panel is the most natural way to try to remove it, and a
    // control with no text has no name.
    const element = draw(renderers, nodeWith('Button', { text: '' }))

    expect(element.textContent?.trim()).not.toBe('')
  })
})

describe('a component whose options a document got wrong', () => {
  const RUBBISH: unknown[] = [null, undefined, 'a bare string', 42, [], { label: 'fine', value: 7 }]

  function listNode(type: string, propName: string): ComponentNode {
    return {
      key: 'target',
      type,
      props: { [propName]: prop(RUBBISH as never), label: prop('Pick one') },
      schema: { type: 'string', validations: [] },
    }
  }

  const LISTY: [string, string][] = [
    ['Select', 'options'],
    ['RadioGroup', 'options'],
    ['Breadcrumbs', 'items'],
  ]

  const LIST_CASES = KITS.flatMap(({ name, kit, renderers }) =>
    LISTY.filter(([type]) => kit.components.some((def) => def.type === type)).map(
      ([type, propName]) => [name + ' ' + type, renderers, type, propName] as const,
    ),
  )

  it('drives every listy component in every kit', () => {
    // An `it.each` over an empty table registers no tests and passes.
    expect(LIST_CASES).toHaveLength(KITS.length * LISTY.length)
  })

  it.each(LIST_CASES)('%s renders anyway', (_what, renderers, type, propName) => {
    const onError = vi.fn()

    const { container } = render(
      <FormUnderTest
        document={documentOf(listNode(type, propName))}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onError={onError}
        onChange={() => undefined}
      />,
    )

    // The boundary alone keeps the page alive; the component itself must render.
    expect(onError).not.toHaveBeenCalled()
    expect(container.querySelector('[data-fs-key="target"]')?.getAttribute('role')).not.toBe(
      'alert',
    )
  })

  it.each(KITS)('$name still shows an option it can read', ({ kit, renderers }) => {
    if (!requires(kit, 'Select')) return

    const { container } = render(
      <FormUnderTest
        document={documentOf(listNode('Select', 'options'))}
        rendererKit={renderers}
        data={{ target: 7 }}
        revealHidden
        onChange={() => undefined}
      />,
    )

    expect(chosenText(container)).toContain('fine')
  })
})

/**
 * Not `container.textContent`: a native `<select>` holds every option, while
 * MUI keeps them in a closed menu and shows only the selected label.
 */
function chosenText(container: HTMLElement): string {
  const combobox = container.querySelector('[role="combobox"]')
  if (combobox) return combobox.textContent ?? ''

  const select = container.querySelector('select')
  return select?.selectedOptions[0]?.textContent ?? ''
}

/**
 * A numeric option value survives being chosen. Drawn as nothing selected, the data
 * would hold the choice while the control showed blank.
 */
describe('a select holding a number', () => {
  function numeric(): ComponentNode {
    return {
      key: 'target',
      type: 'Select',
      props: {
        label: prop('Quantity'),
        options: prop([
          { label: 'One', value: 1 },
          { label: 'Two', value: 2 },
        ]),
      },
      schema: { type: 'number', validations: [] },
    }
  }

  it.each(KITS)('$name shows the option the data names', ({ kit, renderers }) => {
    if (!requires(kit, 'Select')) return

    const { container } = render(
      <FormUnderTest
        document={documentOf(numeric())}
        rendererKit={renderers}
        data={{ target: 2 }}
        revealHidden
        onChange={() => undefined}
      />,
    )

    expect(chosenText(container)).toBe('Two')
  })

  it.each(KITS)('$name shows nothing when the data names no option', ({ kit, renderers }) => {
    if (!requires(kit, 'Select')) return

    const { container } = render(
      <FormUnderTest
        document={documentOf(numeric())}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    expect(chosenText(container)).not.toContain('Two')
  })
})

describe.each(KITS)('$name', ({ kit, renderers }) => {
  const drawn = (node: ComponentNode): HTMLElement => {
    const { container } = render(
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error('nothing rendered')
    return element
  }

  it('puts a radio group role on the element carrying its group state', () => {
    // A `<fieldset>` maps to `group`, which does not support `aria-required`.
    const element = drawn({
      key: 'target',
      type: 'RadioGroup',
      props: {},
      schema: { type: 'string', validations: [{ key: 'required' }] },
      children: [],
    })

    const group =
      element.getAttribute('role') === 'radiogroup'
        ? element
        : element.querySelector('[role="radiogroup"]')

    expect(group, 'no element in this component has role="radiogroup"').not.toBeNull()
    expect(group?.getAttribute('aria-required')).toBe('true')
  })

  it('marks a required select on an element a screen reader reads', () => {
    // MUI's select renders an `aria-hidden` native input beside the control a
    // screen reader reads.
    const element = drawn({
      key: 'target',
      type: 'Select',
      props: {},
      schema: { type: 'string', validations: [{ key: 'required' }] },
    })

    const marked = [...element.querySelectorAll('[aria-required="true"]')].filter(
      (node) => node.closest('[aria-hidden="true"]') === null,
    )

    expect(
      marked.length,
      'every aria-required on this Select is inside aria-hidden',
    ).toBeGreaterThan(0)
  })

  it('does not report a progress value that is not a number', () => {
    // `NaN` is a number, so a bare `typeof` check lets it through.
    const element = drawn({
      key: 'target',
      type: 'Progress',
      props: { value: prop(Number.NaN) },
    })

    const bar =
      element.getAttribute('role') === 'progressbar'
        ? element
        : element.querySelector('[role="progressbar"]')

    expect(bar).not.toBeNull()
    expect(bar?.getAttribute('aria-valuenow')).not.toBe('NaN')
  })

  it('still reports a progress value that is one', () => {
    const element = drawn({ key: 'target', type: 'Progress', props: { value: prop(40) } })
    const bar =
      element.getAttribute('role') === 'progressbar'
        ? element
        : element.querySelector('[role="progressbar"]')

    expect(bar?.getAttribute('aria-valuenow')).toBe('40')
  })

  /*
   * `docs/spec/02-kit-contract.md`: a length-valued prop is CSS pixels. Read
   * with `getComputedStyle`, which resolves the declaration without layout.
   */

  const drawWith = (type: string, props: Record<string, JsonValue>): HTMLElement => {
    const node: ComponentNode = {
      key: 'target',
      type,
      props: Object.fromEntries(Object.entries(props).map(([name, value]) => [name, prop(value)])),
      children: [],
    }
    const { container } = render(
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )
    const element = container.querySelector<HTMLElement>('[data-fs-key="target"]')
    if (!element) throw new Error(type + ' drew nothing')
    return element
  }

  const has = (type: string, name: string): boolean =>
    kit.components.some((def) => def.type === type && def.props.some((p) => p.name === name))

  // Rows come from what the kit declares: which components a kit ships is its
  // own business, but what a number means is not.
  const PIXEL_PROPERTY: Record<string, string> = {
    gap: 'gap',
    padding: 'padding-top',
    radius: 'border-radius',
    maxWidth: 'max-width',
    width: 'width',
  }

  // Grid tracks contain these lengths; browser geometry tests cover their rendered widths.
  const NOT_A_PROPERTY = new Set(['minColumnWidth', 'inputWidth'])

  const declaredLengths = kit.components.flatMap((def) =>
    def.props
      .filter((p) => LENGTHS.includes(p.name))
      .map((p) => ({ type: def.type, name: p.name })),
  )

  it('maps every length-valued prop the kit declares, or excludes it with a reason', () => {
    const unmapped = declaredLengths
      .filter(({ name }) => !(name in PIXEL_PROPERTY) && !NOT_A_PROPERTY.has(name))
      .map(({ type, name }) => type + '.' + name)

    expect(
      unmapped,
      'a length-valued prop with no CSS property here is one this rule skips: map it, or put it in ' +
        'NOT_A_PROPERTY with a reason',
    ).toEqual([])
  })

  const PIXEL_CASES = declaredLengths
    .filter(({ name }) => name in PIXEL_PROPERTY)
    .map(({ type, name }, index) => ({
      what: type + '.' + name,
      type,
      name,
      css: PIXEL_PROPERTY[name] as string,
      // A different number per row, so a kit hardcoding one cannot satisfy two.
      value: 4 + index * 3,
    }))

  it.each(PIXEL_CASES)('$what is in CSS pixels', ({ what, type, name, css, value }) => {
    const element = drawWith(type, { [name]: value })

    // Anywhere in the component: a kit may put the property on any element it
    // composes the component from.
    const wanted = String(value) + 'px'
    const carries = (node: Element): boolean =>
      getComputedStyle(node).getPropertyValue(css) === wanted
    const found = carries(element) || [...element.querySelectorAll('*')].some(carries)

    expect(found, what + ' is not ' + wanted + ' anywhere in what the kit drew').toBe(true)
  })

  it('found lengths to drive at all', () => {
    expect(PIXEL_CASES.length, 'no length-valued props were found to drive').toBeGreaterThan(0)
  })

  it('reads a different number differently, so the rows above are not a fixed value', () => {
    expect(has('Stack', 'gap'), 'Stack.gap is the control for the rows above').toBe(true)

    expect(getComputedStyle(drawWith('Stack', { gap: 24 })).gap).toBe('24px')
  })

  const container = kit.components.find((c) => c.container)

  it('names itself the same on both halves', () => {
    // The designer takes the metadata half and the runtime takes the renderers.
    // Mismatched ids make a mixed-up pairing impossible to spot.
    expect(renderers.id).toBe(kit.id)
  })

  it('has a renderer for every component it puts in the palette', () => {
    const missing = kit.components.map((c) => c.type).filter((type) => !renderers.renderers[type])
    expect(missing).toEqual([])
  })

  it('has no renderer the palette does not offer', () => {
    const declared = new Set(kit.components.map((c) => c.type))
    const orphans = Object.keys(renderers.renderers).filter((type) => !declared.has(type))
    expect(orphans).toEqual([])
  })

  it('offers at least one container to hold the rest', () => {
    expect(container).toBeDefined()
  })

  it('gives every component a unique type', () => {
    const types = kit.components.map((c) => c.type)
    expect(new Set(types).size).toBe(types.length)
  })

  it('declares a data type for every data-bound component', () => {
    // Without one the Rules tab has nothing to validate against.
    const bad = kit.components.filter((c) => c.dataBound && !c.dataType).map((c) => c.type)
    expect(bad).toEqual([])
  })

  it('gives every prop schema a name and a label', () => {
    const bad = kit.components.flatMap((c) =>
      c.props.filter((p) => !p.name || !p.label).map((p) => c.type + '.' + p.name),
    )
    expect(bad).toEqual([])
  })

  it('supplies options for every select prop', () => {
    const bad = kit.components.flatMap((c) =>
      c.props
        .filter((p) => p.editor === 'select' && (p.options?.length ?? 0) === 0)
        .map((p) => c.type + '.' + p.name),
    )
    expect(bad).toEqual([])
  })

  describe('every renderer', () => {
    const root = container
      ? made(container, { key: 'seed', type: container.type, props: {} })
      : undefined

    it.each(kit.components.map((c) => [c.type, c] as const))(
      '%s spreads nodeProps onto a real element',
      (type, def) => {
        const node = made(def, root ?? { key: 'r', type: 'r', props: {} })
        node.key = 'target'

        // `revealHidden`: a component such as `Step` is hidden by a condition the
        // moment it is dropped.
        const { container: dom } = render(
          <FormUnderTest
            document={documentOf(node)}
            rendererKit={renderers}
            data={{}}
            revealHidden
            onChange={() => undefined}
          />,
        )

        const element = dom.querySelector('[data-fs-key="target"]')
        expect(
          element,
          `${type} does not put data-fs-key in the DOM, so the designer cannot select it. ` +
            'Spread nodeProps onto the outermost element.',
        ).not.toBeNull()
        expect(
          element?.hasAttribute('data-fs-failed'),
          `${type} threw, and the boundary's fallback answered for it`,
        ).toBe(false)
        expect(element?.getAttribute('data-fs-type')).toBe(type)
      },
    )

    it.each(kit.components.map((c) => [c.type, c] as const))(
      '%s carries the scope of the form it was rendered in',
      (type, def) => {
        // A kit that picks attributes by name instead of spreading passes the
        // check above and fails this one.
        const node = made(def, root ?? { key: 'r', type: 'r', props: {} })
        node.key = 'target'

        const { container: dom } = render(
          <FormUnderTest
            document={documentOf(node)}
            rendererKit={renderers}
            data={{}}
            revealHidden
            onChange={() => undefined}
          />,
        )

        const element = dom.querySelector('[data-fs-key="target"]')
        expect(
          element?.hasAttribute('data-fs-failed'),
          `${type} threw, and the boundary's fallback answered for it`,
        ).toBe(false)
        expect(
          element?.getAttribute('data-fs-scope'),
          `${type} does not put data-fs-scope in the DOM, so its per-component CSS is not ` +
            'confined to one form. Spread all of nodeProps rather than picking attributes out.',
        ).toBeTruthy()
      },
    )

    it('renders children inside every container', () => {
      const containers = kit.components.filter((c) => c.container)
      expect(containers.length).toBeGreaterThan(0)

      for (const def of containers) {
        const child: ComponentNode = { key: 'child', type: def.type, props: {} }
        const parent: ComponentNode = {
          key: 'parent',
          type: def.type,
          props: {},
          children: [child],
        }

        const { container: dom } = render(
          <FormUnderTest
            document={documentOf(parent)}
            rendererKit={renderers}
            data={{}}
            onChange={() => undefined}
          />,
        )

        const outer = dom.querySelector('[data-fs-key="parent"]')
        const inner = dom.querySelector('[data-fs-key="child"]')
        expect(inner, `${def.type} did not render its children`).not.toBeNull()
        expect(
          outer?.contains(inner ?? null),
          `${def.type} rendered its children outside itself, which breaks drop targeting`,
        ).toBe(true)
      }
    })

    it('renders a data-bound component without crashing on an absent value', () => {
      for (const def of kit.components.filter((c) => c.dataBound)) {
        const node = made(def, { key: 'r', type: 'r', props: {} })
        node.key = 'target'

        const { container: dom } = render(
          <FormUnderTest
            document={documentOf(node)}
            rendererKit={renderers}
            data={{}}
            revealHidden
            onChange={() => undefined}
          />,
        )

        const element = dom.querySelector('[data-fs-key="target"]')
        expect(element, `${def.type} rendered nothing at all with no value`).not.toBeNull()
        expect(
          element?.hasAttribute('data-fs-failed'),
          `${def.type} threw on an absent value, so a freshly dropped field breaks the canvas`,
        ).toBe(false)
      }
    })

    it('shows an error message when one is passed', () => {
      const bound = kit.components.filter((c) => c.dataBound)
      expect(bound.length).toBeGreaterThan(0)

      for (const def of bound) {
        const node = made(def, { key: 'r', type: 'r', props: {} })
        node.key = 'field'

        const { container: dom } = render(
          <FormUnderTest
            document={documentOf(node)}
            rendererKit={renderers}
            data={{}}
            errors={{ field: 'Something is wrong.' }}
            onChange={() => undefined}
          />,
        )

        expect(
          dom.textContent,
          `${def.type} swallowed its error, so a failed submit would say nothing`,
        ).toContain('Something is wrong.')
      }
    })

    it('marks the message as an alert when it holds an error', () => {
      for (const def of kit.components.filter((c) => c.dataBound)) {
        const node = made(def, { key: 'r', type: 'r', props: {} })
        node.key = 'field'

        const { container: dom } = render(
          <FormUnderTest
            document={documentOf(node)}
            rendererKit={renderers}
            data={{}}
            errors={{ field: 'Something is wrong.' }}
            onChange={() => undefined}
          />,
        )

        const alert = dom.querySelector('[role="alert"]')
        expect(
          alert?.textContent,
          `${def.type} shows its error without role="alert", so a screen reader ` +
            'never announces a validation failure the user did not cause.',
        ).toContain('Something is wrong.')
      }
    })

    it('points every data-bound control at a message element that already exists', () => {
      for (const def of kit.components.filter((c) => c.dataBound)) {
        const node = made(def, { key: 'r', type: 'r', props: {} })
        node.key = 'field'

        // No error yet: the description has to be attached before its text changes.
        const { container: dom } = render(
          <FormUnderTest
            document={documentOf(node)}
            rendererKit={renderers}
            data={{}}
            onChange={() => undefined}
          />,
        )

        // Every describer, not the first: a component can hold several controls.
        const host = dom.querySelector('[data-fs-key="field"]')
        const describers = [
          ...(host?.matches('[aria-describedby]') ? [host] : []),
          ...(host?.querySelectorAll('[aria-describedby]') ?? []),
        ]

        expect(
          describers.length,
          `${def.type} has no control carrying aria-describedby`,
        ).toBeGreaterThan(0)

        for (const described of describers) {
          for (const id of (described.getAttribute('aria-describedby') ?? '').split(/\s+/)) {
            expect(
              dom.querySelector('[id="' + id + '"]'),
              `${def.type} points aria-describedby at #${id}, which is not in the DOM`,
            ).not.toBeNull()
          }
        }
      }
    })
  })

  it('gives every palette entry an icon', () => {
    // `ComponentDef.icon` is optional, but the kits here are what a kit author
    // copies, so they carry one.
    const bare = kit.components.filter((c) => !c.icon).map((c) => c.type)
    expect(bare).toEqual([])
  })

  it('declares exactly one root component and keeps it out of the palette', () => {
    // The root exists in every document; offering it would let a screen be
    // dropped inside a screen.
    const roots = kit.components.filter((c) => c.root === true)
    expect(
      roots.map((c) => c.type),
      'a kit declares exactly one root, and it is the type emptyRoot() produces',
    ).toEqual([emptyRoot().type])

    const offered = groupKit(kit).flatMap((g) => g.components.map((c) => c.type))
    expect(offered, 'the root must not be draggable out of the palette').not.toContain(
      emptyRoot().type,
    )
  })

  it('lets a RadioItem child take part in its group', () => {
    // `03-components.md`: a RadioGroup "also accepts RadioItem children".
    const group = kit.components.find((c) => c.type === 'RadioGroup')
    const item = kit.components.find((c) => c.type === 'RadioItem')

    expect(
      { group: Boolean(group), item: Boolean(item) },
      'a RadioGroup and its RadioItem ship together or not at all',
    ).toEqual({ group: Boolean(group), item: Boolean(group) })
    if (!group || !item) return

    const node: ComponentNode = {
      key: 'choice',
      type: 'RadioGroup',
      props: {
        label: { kind: 'static', value: 'Pick one' },
        options: { kind: 'static', value: [] },
      },
      schema: { type: 'string', validations: [] },
      children: [
        {
          key: 'custom',
          type: 'RadioItem',
          props: {
            label: { kind: 'static', value: 'The custom one' },
            value: { kind: 'static', value: 'custom' },
          },
        },
      ],
    }

    const onChange = vi.fn()
    render(
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={{}}
        onChange={onChange}
      />,
    )

    fireEvent.click(screen.getByLabelText('The custom one'))

    expect(
      onChange,
      'clicking a RadioItem did not reach the group it is inside',
    ).toHaveBeenCalledWith('choice', 'custom')
  })

  it('builds a palette index without collisions', () => {
    expect(indexKit(kit).size).toBe(kit.components.length)
  })
})

describe('a default copied between kits', () => {
  // `Step` renders as a `Stack` in both kits, with the same pass-through of `gap`, so
  // the two defaults must agree within a kit.
  it.each(KITS)('$name gives Step the same gap as the Stack it renders as', ({ kit }) => {
    const gapOf = (type: string): unknown =>
      kit.components.find((def) => def.type === type)?.defaultProps['gap']

    expect(gapOf('Step'), 'Step has no gap default').toBeTypeOf('number')
    expect(gapOf('Step')).toBe(gapOf('Stack'))
  })
})

describe('a heading whose document names no rank', () => {
  it.each(KITS)('$name renders it at the same rank as the other kit', ({ renderers }) => {
    const node: ComponentNode = { key: 'target', type: 'Heading', props: { text: prop('Title') } }

    const { container } = render(
      <FormUnderTest
        document={documentOf(node)}
        rendererKit={renderers}
        data={{}}
        revealHidden
        onChange={() => undefined}
      />,
    )

    const heading = headingIn(container.querySelector('[data-fs-key="target"]'))

    expect(heading?.tagName.toLowerCase(), 'no heading element was rendered').toBe('h2')
  })
})

/**
 * Types make a glyph exist for every icon name, not draw something. Checked here
 * because the designer may not import a kit (invariant 2).
 */
describe('the icons the kits ask for', () => {
  it.each(KITS)('$name declares only icons that draw something', ({ kit }) => {
    const declared = [...new Set(kit.components.map((def) => def.icon).filter(Boolean))]
    expect(declared.length, 'no icons were declared, so this checked nothing').toBeGreaterThan(5)

    const blank = declared.filter((name) => {
      const { container } = render(<Icon name={name as IconName} />)
      const svg = container.querySelector('svg')
      return !svg || svg.children.length === 0
    })

    expect(blank).toEqual([])
  })
})

describe('a length means the same number of pixels in both kits', () => {
  const html = new Map(htmlKit.components.map((c) => [c.type, c]))
  const mui = new Map(muiKit.components.map((c) => [c.type, c]))
  const shared = [...html.keys()].filter((type) => mui.has(type)).sort()

  const lengthsOf = (def: ComponentDef | undefined): Record<string, JsonValue> => {
    const defaults = def?.defaultProps ?? {}
    const found: Record<string, JsonValue> = {}
    for (const name of LENGTHS) {
      const value = defaults[name]
      if (value !== undefined) found[name] = value
    }
    return found
  }

  it('found lengths to compare at all', () => {
    // Otherwise the `it.each` below could compare `{}` to `{}` for every type.
    const counted = shared.reduce(
      (total, type) => total + Object.keys(lengthsOf(html.get(type))).length,
      0,
    )
    expect(
      counted,
      'no component defaults any length, so nothing below compares anything',
    ).toBeGreaterThan(4)

    expect(shared.filter((type) => 'gap' in lengthsOf(mui.get(type))).length).toBeGreaterThan(3)
  })

  it.each(shared)('%s defaults its lengths identically', (type) => {
    expect(lengthsOf(mui.get(type)), 'kit-mui').toEqual(lengthsOf(html.get(type)))
  })

  it.each(shared)('%s defaults no length to a spacing-scale number', (type) => {
    /*
     * Under 4px is a spacing unit that escaped a conversion, not a hairline. The
     * type is checked first: a string breaks `02-kit-contract.md` and is never
     * `< 4`.
     */
    for (const [kit, def] of [
      ['kit-mui', mui.get(type)],
      ['kit-html', html.get(type)],
    ] as const) {
      for (const [name, value] of Object.entries(lengthsOf(def))) {
        const where = kit + ' ' + type + '.' + name

        expect(typeof value, where + ' is a length, which the contract says is a number').toBe(
          'number',
        )
        expect(
          typeof value === 'number' && value > 0 && value < 4,
          where + ' is on the spacing scale rather than in pixels',
        ).toBe(false)
      }
    }
  })
})

/**
 * Named `*_CASES`, not built inline: `test/docs.test.ts` counts a per-kit rule
 * only as `it.each(KITS)` or `it.each(SOMETHING_CASES)`.
 */
const SEAM_CASES = KITS.flatMap(({ name, kit, renderers }) =>
  [
    'TextField',
    'NumberField',
    'Select',
    'TextArea',
    'Checkbox',
    'Switch',
    'DatePicker',
    'RadioGroup',
  ].map((type) => ({
    name,
    kit,
    renderers,
    type,
  })),
)

describe('the seam a document is addressed through', () => {
  /*
   * The element carrying `data-fs-key` must be the one the kit styles, so CSS
   * written against the seam has one shape. Pinned as a shape, not a class name,
   * so it holds whatever a kit calls its classes.
   */
  it.each(SEAM_CASES)(
    '$name puts $type on one element, not on a wrapper around it',
    ({ kit, renderers, type }) => {
      if (!requires(kit, type)) return

      const def = kit.components.find((each) => each.type === type)
      if (!def) return

      const root = emptyRoot()
      const node = made(def, root)
      const { container } = render(
        <FormRenderer
          document={documentOf({ ...root, children: [node] })}
          rendererKit={renderers}
          data={{}}
          onChange={() => undefined}
        />,
      )

      const seam = container.querySelector('[data-fs-key="' + node.key + '"]')
      expect(seam, type + ' rendered nothing carrying data-fs-key').not.toBeNull()

      const bare =
        (seam?.getAttribute('class') ?? '') === '' &&
        seam?.children.length === 1 &&
        (seam.children[0]?.getAttribute('class') ?? '') !== ''

      expect(bare, type + ' spreads nodeProps onto an unclassed wrapper').toBe(false)
    },
  )
})

describe.each(KITS)('$name editable repeaters', ({ kit, renderers }) => {
  it('adds and removes rows without crossing authored bounds', () => {
    if (!requires(kit, 'Repeater') || !requires(kit, 'TextField')) return

    render(<EditableRepeater renderers={renderers} />)

    const add = screen.getByRole('button', { name: 'Add Guest' })
    const firstRemove = screen.getByRole('button', { name: 'Remove Guest item 1' })
    expect(screen.getAllByRole('textbox', { name: 'Name' })).toHaveLength(1)
    expect(firstRemove.hasAttribute('disabled')).toBe(true)
    expect(add.hasAttribute('disabled')).toBe(false)

    fireEvent.click(add)

    expect(screen.getAllByRole('textbox', { name: 'Name' })).toHaveLength(2)
    expect(add.hasAttribute('disabled')).toBe(true)
    expect(firstRemove.hasAttribute('disabled')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Remove Guest item 2' }))

    expect(screen.getAllByRole('textbox', { name: 'Name' })).toHaveLength(1)
    expect(firstRemove.hasAttribute('disabled')).toBe(true)
    expect(add.hasAttribute('disabled')).toBe(false)
  })

  it('A11Y-FORM-32: names each row, so the same question in two rows can be told apart', () => {
    if (!requires(kit, 'Repeater') || !requires(kit, 'TextField')) return
    render(<EditableRepeater renderers={renderers} rows={2} />)
    const [first, second] = screen.getAllByRole('textbox', { name: 'Name' })

    const row = (name: string): HTMLElement => screen.getByRole('group', { name })
    expect(row('Guest 1').contains(first!)).toBe(true)
    expect(row('Guest 1').contains(second!)).toBe(false)
    expect(row('Guest 2').contains(second!)).toBe(true)
    expect(row('Guest').contains(row('Guest 2'))).toBe(true)
  })

  it('A11Y-FORM-31: keeps focus on a control of the list when a row is removed', () => {
    if (!requires(kit, 'Repeater') || !requires(kit, 'TextField')) return
    render(<EditableRepeater renderers={renderers} rows={4} maxItems={4} />)
    const remove = (item: number): void => {
      const button = screen.getByRole('button', { name: `Remove Guest item ${String(item)}` })
      act(() => button.focus())
      fireEvent.click(button)
    }
    const focused = (): string | null | undefined =>
      document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent

    remove(2)
    expect(focused(), 'the next row took its place').toBe('Remove Guest item 2')
    remove(3)
    expect(focused(), 'the last row left').toBe('Add Guest')
    remove(1)
    expect(focused(), 'no more rows can go').toBe('Add Guest')
    expect(screen.getAllByRole('textbox', { name: 'Name' })).toHaveLength(1)
  })

  it('A11Y-FORM-31: moves focus to the list while it still has too many rows to add one', () => {
    if (!requires(kit, 'Repeater') || !requires(kit, 'TextField')) return
    render(<EditableRepeater renderers={renderers} rows={4} maxItems={2} />)
    const last = screen.getByRole('button', { name: 'Remove Guest item 4' })
    act(() => last.focus())
    fireEvent.click(last)
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Guest' }))
  })

  const repeater = (label: string, required = false): HTMLElement => {
    if (!requires(kit, 'Repeater')) throw new Error('This kit has no Repeater.')
    const { container } = render(
      <FormUnderTest
        document={documentOf({
          key: 'guests',
          type: 'Repeater',
          props: { label: prop(label) },
          schema: { type: 'array', validations: required ? [{ key: 'required' }] : [] },
          children: [],
        })}
        rendererKit={renderers}
        data={{}}
        onChange={() => undefined}
      />,
    )
    return container.querySelector<HTMLElement>('[data-fs-key="guests"]')!
  }

  it('FLOW-REP-31: draws the label above the rows, once, and names the group by it', () => {
    const drawn = repeater('Emergency contacts')

    expect(within(drawn).getAllByText('Emergency contacts')).toHaveLength(1)
    expect(within(drawn).getByRole('group', { name: 'Emergency contacts' })).toBeTruthy()
    expect(markers(drawn)).toHaveLength(0)
  })

  it('marks a required list beside its label and leaves the mark out of the name', () => {
    const drawn = repeater('Emergency contacts', true)

    expect(markers(drawn)).toHaveLength(1)
    expect(within(drawn).getByRole('group', { name: 'Emergency contacts' })).toBeTruthy()
  })

  it('still names the group of a list with no label', () => {
    const drawn = repeater('', true)

    expect(within(drawn).getByRole('group', { name: 'guests' })).toBeTruthy()
    expect(markers(drawn)).toHaveLength(0)
  })
})

describe.each(KITS)('$name controlled step navigation', ({ kit, renderers }) => {
  it('A11Y-FORM-24, A11Y-FORM-30: moves focus from the pressed control to the step it opens, named by its position', () => {
    if (!requires(kit, 'Step') || !requires(kit, 'Text')) return
    render(<BranchingSteps renderers={renderers} />)
    const press = (name: string): void => {
      const button = screen.getByRole('button', { name })
      act(() => button.focus())
      fireEvent.click(button)
    }

    press('Next')
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Step 2' }))
    expect(within(document.activeElement as HTMLElement).getByText('Third step')).toBeTruthy()

    // The first page opens with a paragraph of its own before the step.
    press('Back')
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Step 1' }))
  })

  it('counts shared page content once and navigates through reachable branches', () => {
    if (!requires(kit, 'Step') || !requires(kit, 'Text')) return

    render(<BranchingSteps renderers={renderers} />)

    const back = screen.getByRole('button', { name: 'Back' })
    const next = screen.getByRole('button', { name: 'Next' })
    expect(screen.getByText('First step')).toBeTruthy()
    expect(screen.getByText('Step 1')).toBeTruthy()
    expect(back.hasAttribute('disabled')).toBe(true)
    expect(next.hasAttribute('disabled')).toBe(false)

    fireEvent.click(next)

    expect(screen.queryByText('First step')).toBeNull()
    expect(screen.queryByText('Second step')).toBeNull()
    expect(screen.getByText('Third step')).toBeTruthy()
    expect(screen.getByText('Step 2')).toBeTruthy()
    const lastBack = screen.getByRole('button', { name: 'Back' })
    const lastNext = screen.getByRole('button', { name: 'Next' })
    expect(lastBack.hasAttribute('disabled')).toBe(false)
    expect(lastNext.hasAttribute('disabled')).toBe(true)

    fireEvent.click(lastBack)
    expect(screen.getByText('First step')).toBeTruthy()
  })
})

describe.each(KITS)('$name action events', ({ kit, renderers }) => {
  it('dispatches a button click as a validated effect batch', () => {
    if (!requires(kit, 'Button')) return
    const onEffects = vi.fn()
    const button: ComponentNode = {
      key: 'submit',
      type: 'Button',
      props: { text: prop('Submit') },
      events: {
        onClick: [{ type: 'builtin', name: 'announce', params: { message: 'Submitting' } }],
      },
    }

    render(
      <FormUnderTest
        document={documentOf(button)}
        rendererKit={renderers}
        data={{}}
        onChange={() => undefined}
        onEffects={onEffects}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(onEffects).toHaveBeenCalledTimes(1)
    expect(onEffects.mock.calls[0]).toEqual([
      [{ kind: 'announce', message: 'Submitting' }],
      { nodeKey: 'submit', event: 'onClick', address: 'submit' },
    ])
  })

  it('raises a field event once alongside its ordinary data change', () => {
    if (!requires(kit, 'TextField')) return
    const onChange = vi.fn()
    const onEffects = vi.fn()
    const field: ComponentNode = {
      key: 'name',
      type: 'TextField',
      props: { label: prop('Name') },
      schema: { type: 'string' },
      events: {
        onChange: [{ type: 'builtin', name: 'announce', params: { message: 'Changed' } }],
      },
    }

    render(
      <FormUnderTest
        document={documentOf(field)}
        rendererKit={renderers}
        data={{}}
        onChange={onChange}
        onEffects={onEffects}
      />,
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
      target: { value: 'Ada' },
    })

    expect(onChange).toHaveBeenCalledWith('name', 'Ada')
    expect(onEffects).toHaveBeenCalledOnce()
  })

  it.each(Object.entries(PRESSED))(
    'ACT-EVT-02: %s raises a click event for each click and key press',
    async (type, props) => {
      if (!requires(kit, type)) return
      const def = kit.components.find((each) => each.type === type)!
      const { element, raised } = drawn(renderers, def, props)
      const click = { nodeKey: 'target', event: 'onClick', address: 'target' }

      await userEvent.click(element)
      expect(raised.filter(({ event }) => event === 'onClick')).toEqual([click])
      element.focus()
      await userEvent.keyboard('{Enter}')
      expect(raised.filter(({ event }) => event === 'onClick')).toEqual([click, click])
    },
  )

  it('ACT-EVT-12: gives an event raised in a Repeater row the address of that row', () => {
    if (!requires(kit, 'Repeater')) return
    const raised: ActionDispatch[] = []
    const note: ActionRef[] = [{ type: 'builtin', name: 'halt', params: {} }]
    const repeater: ComponentNode = {
      key: 'guestList',
      dataKey: 'guests',
      type: 'Repeater',
      props: { label: prop('Guest') },
      schema: { type: 'array', validations: [] },
      children: [
        {
          key: 'guestName',
          dataKey: 'name',
          type: 'TextField',
          props: { label: prop('Name') },
          schema: { type: 'string', validations: [] },
          events: { onChange: note },
        },
        { key: 'greet', type: 'Button', props: { text: prop('Greet') }, events: { onClick: note } },
      ],
    }
    render(
      <FormUnderTest
        document={documentOf(repeater)}
        rendererKit={renderers}
        data={{ guests: [{ name: 'Ada' }, { name: 'Grace' }] }}
        onChange={() => undefined}
        onEffects={(_effects, dispatch) => raised.push(dispatch)}
      />,
    )
    fireEvent.change(screen.getByDisplayValue('Grace'), { target: { value: 'Hopper' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Greet' })[1]!)

    expect(raised).toEqual([
      { nodeKey: 'guestName', event: 'onChange', address: 'guests[1].name' },
      { nodeKey: 'greet', event: 'onClick', address: 'guests[1].greet' },
    ])
  })

  const focusable = kit.components.filter((def) =>
    def.events.some((event) => event === 'onFocus' || event === 'onBlur'),
  )

  it.each(focusable.map((def) => [def.type, def] as const))(
    'ACT-EVT-03, ACT-EVT-04: %s raises each focus or blur event it declares',
    (_type, def) => {
      const declared = (['onFocus', 'onBlur'] as const).filter((event) =>
        def.events.includes(event),
      )
      const onEffects = vi.fn()
      const node: ComponentNode = {
        ...made(def, { key: 'r', type: 'r', props: {} }),
        key: 'target',
        events: Object.fromEntries(
          declared.map((event) => [
            event,
            [{ type: 'builtin', name: 'announce', params: { message: event } }],
          ]),
        ),
      }
      const { container } = render(
        <FormUnderTest
          document={documentOf(node)}
          rendererKit={renderers}
          data={{}}
          onChange={() => undefined}
          onEffects={onEffects}
        />,
      )
      const field = container.querySelector<HTMLElement>(
        '[data-fs-key="target"] :is(input, textarea, select)',
      )
      if (!field) throw new Error(def.type + ' rendered no form control')

      const raised = (): string[] =>
        onEffects.mock.calls.map(([, context]) => (context as { event: string }).event)

      act(() => field.focus())
      expect(raised()).toEqual(declared.filter((event) => event === 'onFocus'))
      act(() => field.blur())
      expect(raised()).toEqual(declared)
    },
  )

  it('runs code actions only through the supplied action evaluator', () => {
    if (!requires(kit, 'Button')) return
    const evaluateAction = vi.fn((): JsonValue => [{ kind: 'announce', message: 'Prepared' }])
    const onEffects = vi.fn()
    const button: ComponentNode = {
      key: 'prepare',
      type: 'Button',
      props: { text: prop('Prepare') },
      events: { onClick: [{ type: 'code', name: 'prepare' }] },
    }
    const document = documentOf(button)
    document.actions['prepare'] = {
      name: 'prepare',
      body: 'return effects',
      params: { target: 'status' },
    }

    render(
      <FormUnderTest
        document={document}
        rendererKit={renderers}
        data={{}}
        onChange={() => undefined}
        evaluateAction={evaluateAction}
        onEffects={onEffects}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Prepare' }))

    expect(evaluateAction).toHaveBeenCalledOnce()
    expect(onEffects).toHaveBeenCalledWith([{ kind: 'announce', message: 'Prepared' }], {
      nodeKey: 'prepare',
      event: 'onClick',
      address: 'prepare',
    })
  })
})

describe('a breadcrumb landmark in the form language', () => {
  const crumbs = (label: PropValue | undefined): ComponentNode => ({
    key: 'trail',
    type: 'Breadcrumbs',
    props: {
      items: prop([{ label: 'Accueil', href: 'https://example.com' }, { label: 'Profil' }]),
      ...(label === undefined ? {} : { label }),
    },
  })

  const landmarkIn = (renderers: RendererKit, node: ComponentNode, root: ComponentNode): string => {
    const { container } = render(
      <FormRenderer
        document={documentOf({ ...root, children: [node] })}
        rendererKit={renderers}
        data={{}}
        onChange={() => undefined}
      />,
    )
    const nav = container.querySelector('[data-fs-key="trail"]')
    expect(nav, 'no breadcrumbs rendered').not.toBeNull()
    return nav?.getAttribute('aria-label') ?? ''
  }

  it.each(KITS)('$name declares the property its renderer reads', ({ kit }) => {
    const def = kit.components.find((each) => each.type === 'Breadcrumbs')
    expect(def, 'this kit has no Breadcrumbs').toBeDefined()

    const label = def?.props.find((each) => each.name === 'label')
    expect(label, 'the renderer reads a label the kit does not declare').toBeDefined()
    // Localizable, or the landmark name cannot be translated.
    expect(label?.localizable).toBe(true)
  })

  it.each(KITS)('$name names the landmark from the document', ({ renderers }) => {
    const root = emptyRoot()
    expect(landmarkIn(renderers, crumbs(prop("Fil d'Ariane")), root)).toBe("Fil d'Ariane")
  })

  it.each(KITS)('$name falls back when the document says nothing', ({ renderers }) => {
    const root = emptyRoot()
    expect(landmarkIn(renderers, crumbs(undefined), root)).toBe('Breadcrumb')
  })
})

describe('a Radio item', () => {
  const item = (key: string): ComponentNode => ({
    key,
    type: 'RadioItem',
    props: { value: prop('yes'), label: prop('Yes') },
  })

  const radioIn = (renderers: RendererKit, root: ComponentNode): HTMLInputElement => {
    const { container } = render(
      <FormUnderTest
        document={documentOf(root)}
        rendererKit={renderers}
        data={{}}
        onChange={() => undefined}
      />,
    )
    const radio = container.querySelector<HTMLInputElement>(
      '[data-fs-key="lonely"] input[type="radio"]',
    )
    if (!radio) throw new Error('no radio was drawn for the item')
    return radio
  }

  const group = (disabled: boolean): ComponentNode => ({
    key: 'answer',
    type: 'RadioGroup',
    props: { label: prop('Agree?'), ...(disabled ? { disabled: prop(true) } : {}) },
    schema: { type: 'string', validations: [] },
    children: [item('lonely')],
  })

  it.each(KITS)('CAT-CHO-10: $name disables one outside a group', ({ kit, renderers }) => {
    if (!requires(kit, 'RadioItem')) return
    const radio = radioIn(renderers, {
      key: 'layout',
      type: 'Stack',
      props: {},
      children: [item('lonely')],
    })

    expect(radio.matches(':disabled')).toBe(true)
    fireEvent.click(radio)
    expect(radio.checked).toBe(false)
  })

  it.each(KITS)('CAT-CHO-10: $name leaves one inside a group enabled', ({ kit, renderers }) => {
    if (!requires(kit, 'RadioGroup')) return
    expect(radioIn(renderers, group(false)).matches(':disabled')).toBe(false)
  })

  it.each(KITS)('$name disables one inside a disabled group', ({ kit, renderers }) => {
    if (!requires(kit, 'RadioGroup')) return
    // `:disabled`, not `.disabled`: a disabled `<fieldset>` disables what it holds.
    expect(radioIn(renderers, group(true)).matches(':disabled')).toBe(true)
  })

  // What the designer writes once an author ticks Disabled and unticks it again.
  it.each(KITS)(
    '$name disables one inside a disabled group whatever its own unticked switch says',
    ({ kit, renderers }) => {
      if (!requires(kit, 'RadioGroup')) return
      const root = group(true)
      root.children![0]!.props['disabled'] = prop(false)
      expect(radioIn(renderers, root).matches(':disabled')).toBe(true)
    },
  )
})

describe('a radio group with an option valued empty text', () => {
  it.each(KITS)('$name leaves it unchosen and choosable before an answer', ({ kit, renderers }) => {
    if (!requires(kit, 'RadioGroup')) return
    const onChange = vi.fn()
    render(
      <FormUnderTest
        document={documentOf({
          key: 'pick',
          type: 'RadioGroup',
          props: {
            label: prop('Pick'),
            options: prop([
              { label: 'None', value: '' },
              { label: 'A', value: 'a' },
            ]),
          },
          schema: { type: 'string', validations: [] },
        })}
        rendererKit={renderers}
        data={{}}
        onChange={onChange}
      />,
    )
    const none = screen.getByRole<HTMLInputElement>('radio', { name: 'None' })

    expect(none.checked).toBe(false)
    fireEvent.click(none)
    expect(onChange).toHaveBeenCalledWith('pick', '')
  })
})
