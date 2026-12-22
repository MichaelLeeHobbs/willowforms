/**
 * @vitest-environment jsdom
 */

import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { flatten } from '@willowforms/core'
import type { ComponentNode, Device, FormDocument, Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}
function Field({ nodeProps }: NodeRendererProps): ReactNode {
  return <div {...nodeProps} />
}

const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_, Field } }

const kit: Kit = {
  id: 'fake',
  label: 'Fake',
  components: [
    {
      type: 'Screen',
      label: 'Screen',
      icon: 'screen',
      group: 'layout',
      container: true,
      root: true,
      defaultProps: {},
      props: [],
      events: [],
    },
    {
      type: 'Field',
      label: 'Field',
      icon: 'text',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [
        { name: 'label', label: 'Label', editor: 'string' },
        {
          name: 'gap',
          label: 'Gap',
          editor: 'number',
          section: 'style',
          conditional: true,
        },
        { name: 'disabled', label: 'Disabled', editor: 'boolean', section: 'advanced' },
      ],
      events: ['onChange'],
    },
  ],
}

interface Harness {
  user: ReturnType<typeof userEvent.setup>
  latest: () => ComponentNode | undefined
  openStyle: () => Promise<void>
}

function setup(node: ComponentNode, selectKey: string = node.key): Harness {
  const user = userEvent.setup()
  let current: FormDocument = {
    version: '1',
    id: 'doc',
    name: 'Styling',
    root: { key: 'root', type: 'Screen', props: {}, children: [node] },
    actions: {},
    // `en-US`, as `createDocument` ships: a dialect-free fixture hides tag and
    // code mix-ups (write-tests skill, Trap 5).
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
    translations: {},
    settings: {},
  }

  const view = render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(document) => {
        current = document
      }}
    />,
  )
  fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))

  return {
    user,
    latest: () => flatten(current.root).find((each) => each.node.key === selectKey)?.node,
    openStyle: async () => {
      const row = view.container.querySelector<HTMLElement>(
        '[data-fs-tree-row="' + selectKey + '"]',
      )
      if (!row) throw new Error('no tree row')
      await user.click(row)
      await user.click(screen.getByRole('tab', { name: 'Style' }))
      await user.click(screen.getByText('Advanced CSS'))
    },
  }
}

const field = (): ComponentNode => ({
  key: 'email',
  type: 'Field',
  props: {},
  schema: { type: 'string', validations: [] },
})

describe('the Style tab', () => {
  it('writes a structured control into the CSS for the chosen device', async () => {
    const harness = setup(field())
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('Padding'), '8px')
    await harness.user.tab()

    expect(harness.latest()?.css?.any).toContain('padding: 8px')
  })

  it('reads a value back out of hand-written CSS', async () => {
    const harness = setup({ ...field(), css: { any: 'padding: 12px; color: red' } })
    await harness.openStyle()

    expect(screen.getByLabelText('Padding')).toHaveProperty('value', '12px')
  })

  it('leaves declarations it has no control for alone', async () => {
    const harness = setup({ ...field(), css: { any: 'grid-template-areas: "a b"' } })
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('Radius'), '4px')
    await harness.user.tab()

    expect(harness.latest()?.css?.any).toContain('grid-template-areas')
    expect(harness.latest()?.css?.any).toContain('border-radius: 4px')
  })

  it('removes the entry when its last declaration goes', async () => {
    const harness = setup({ ...field(), css: { any: 'padding: 8px' } })
    await harness.openStyle()

    await harness.user.clear(screen.getByLabelText('Padding'))
    await harness.user.tab()

    expect(harness.latest()?.css).toBeUndefined()
  })

  it('edits each device separately', async () => {
    const harness = setup({ ...field(), css: { any: 'padding: 8px' } })
    await harness.openStyle()

    await harness.user.selectOptions(screen.getByLabelText('Applies to'), 'mobile')
    await harness.user.type(screen.getByLabelText('Padding'), '4px')
    await harness.user.tab()

    expect(harness.latest()?.css?.any).toContain('8px')
    expect(harness.latest()?.css?.mobile).toContain('4px')
  })

  it('shows a structured edit in the raw box, which is the direction never tested', async () => {
    const harness = setup({ ...field(), css: { any: 'color: red' } })
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('Padding'), '12px')
    await harness.user.tab()

    const raw = screen.getByLabelText('CSS')
    expect(raw).toHaveProperty('value', expect.stringContaining('padding: 12px'))
    expect(raw).toHaveProperty('value', expect.stringContaining('color: red'))
  })

  it('says so rather than silently dropping CSS that would escape the component', async () => {
    const harness = setup(field())
    await harness.openStyle()

    const raw = screen.getByLabelText('CSS')
    await harness.user.type(raw, 'color: red }} body {{ display: none')
    await harness.user.tab()

    expect(screen.getByRole('alert').textContent).toMatch(/Declarations only/)
    expect(raw).toHaveProperty('ariaInvalid', 'true')
    expect(harness.latest()?.css?.any ?? '').not.toContain('body')
    expect(harness.latest()?.css?.any ?? '').not.toContain('}')
  })

  it.each([
    ['color: red }', 'braces'],
    ['color: <b', '<'],
    ['@import x', '@'],
    ['color: \\72 ed', 'backslashes'],
    ['color: red /* x', '/* and */'],
    ['color: red */', '/* and */'],
    ["content: 'x", 'unclosed quotes'],
    ["content: 'x{Enter}'", 'a line break inside quotes'],
    ['width: calc(1px', 'unclosed quotes or brackets'],
    ['background: url(https://example.com/x)', 'url()'],
    ['background: src(x)', 'src()'],
    ['background: image(x)', 'image()'],
    ['background: filter(x, none)', 'filter()'],
    ['background: image-set(x 1x)', 'image-set()'],
    ['background: -moz-element(#x)', 'element()'],
    ['background: cross-fade(a, b)', 'cross-fade()'],
    ['view-transition-name: x', 'view-transition-name'],
  ])('refuses %s and names %s as the reason', async (typed, reason) => {
    const harness = setup(field())
    await harness.openStyle()

    const raw = screen.getByLabelText('CSS')
    await harness.user.type(raw, typed)
    await harness.user.tab()

    const hint = document.getElementById(raw.getAttribute('aria-describedby') ?? '')
    expect(raw).toHaveProperty('ariaInvalid', 'true')
    expect(hint?.getAttribute('role')).toBe('alert')
    expect(hint?.textContent).toContain(reason)
    expect(harness.latest()?.css?.any ?? '').toBe('')
  })

  it('drops the refusal when the value moves underneath it', async () => {
    const harness = setup(field())
    await harness.openStyle()

    const radius = screen.getByLabelText('Radius')
    await harness.user.clear(radius)
    await harness.user.type(radius, '4px')
    await harness.user.tab()

    await harness.user.clear(radius)
    await harness.user.type(radius, '6px}')
    await harness.user.tab()

    expect(screen.getByRole('alert'), 'the refusal never happened').toBeTruthy()
    expect(radius).toHaveProperty('ariaInvalid', 'true')

    await harness.user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(screen.queryByRole('alert'), 'the refusal outlived the value it was about').toBeNull()
    expect(radius).not.toHaveProperty('ariaInvalid', 'true')
  })

  it('drops the refusal when the typed text is repaired back to the written value', async () => {
    const harness = setup(field())
    await harness.openStyle()

    const radius = screen.getByLabelText('Radius')
    await harness.user.clear(radius)
    await harness.user.type(radius, '4px')
    await harness.user.tab()

    await harness.user.type(radius, '}')
    await harness.user.tab()

    expect(screen.getByRole('alert'), 'the refusal never happened').toBeTruthy()
    expect(radius).toHaveProperty('ariaInvalid', 'true')

    await harness.user.type(radius, '{backspace}')
    await harness.user.tab()

    expect(radius).toHaveProperty('value', '4px')
    expect(screen.queryByRole('alert'), 'the refusal outlived the text it was about').toBeNull()
    expect(radius).not.toHaveProperty('ariaInvalid', 'true')
  })

  it('keeps the refused text in the box so it can be repaired', async () => {
    const harness = setup(field())
    await harness.openStyle()

    const raw = screen.getByLabelText('CSS')
    await harness.user.type(raw, 'color: red }} body {{ display: none')
    await harness.user.tab()

    expect(raw).toHaveProperty('value', 'color: red }} body { display: none')
  })

  it('accepts the same declarations once the brace is gone', async () => {
    const harness = setup(field())
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('CSS'), 'color: red')
    await harness.user.tab()

    expect(screen.queryByRole('alert')).toBeNull()
    expect(harness.latest()?.css?.any).toContain('color: red')
  })

  it('shows the kit properties that are styling, and Properties does not', async () => {
    const harness = setup(field())
    await harness.openStyle()

    expect(screen.getByLabelText('Gap')).toBeTruthy()

    await harness.user.click(screen.getByRole('tab', { name: 'Properties' }))
    expect(screen.queryByLabelText('Gap')).toBeNull()
  })
})

describe('property sections', () => {
  it('folds advanced properties away instead of giving them equal weight', async () => {
    const harness = setup(field())
    const row = document.querySelector<HTMLElement>('[data-fs-tree-row="email"]')
    if (!row) throw new Error('no tree row')
    await harness.user.click(row)

    const disclosure = screen.getByText('Advanced').closest('details')
    expect(disclosure).toBeTruthy()
    expect(disclosure?.open).toBe(false)
    expect(screen.getByLabelText('Label')).toBeTruthy()

    // A closed `<details>` still renders its children and `getByLabelText`
    // ignores visibility, so check which side of the fold each property is on.
    const advanced = screen.getByLabelText('Disabled')
    expect(advanced.closest('details'), 'an advanced property outside the fold').toBe(disclosure)
    expect(
      screen.getByLabelText('Label').closest('details'),
      'the main property was folded away',
    ).toBeNull()
  })

  it('opens on demand, and what was inside is still the same set', async () => {
    const harness = setup(field())
    const row = document.querySelector<HTMLElement>('[data-fs-tree-row="email"]')
    if (!row) throw new Error('no tree row')
    await harness.user.click(row)

    const disclosure = screen.getByText('Advanced').closest('details')
    if (!disclosure) throw new Error('no disclosure')
    await harness.user.click(screen.getByText('Advanced'))

    expect(disclosure.open).toBe(true)
    expect(screen.getByLabelText('Disabled').closest('details')).toBe(disclosure)
  })
})

// A structured control holds a draft: `setDeclaration` trims, so writing per
// keystroke would eat the space in `8px auto` (write-tests skill, Trap 10).
describe('a value being typed into a structured control', () => {
  it.each([
    ['Margin', '0, or 8px auto', '8px auto', 'margin'],
    ['Border', '1px solid #ccc', '1px solid #ccc', 'border'],
    ['Padding', '8px, or 8px 16px', '8px 16px', 'padding'],
  ])('survives being typed into %s', async (label, placeholder, typed, property) => {
    const harness = setup(field())
    await harness.openStyle()

    const input = screen.getByLabelText(label)
    expect(input.getAttribute('placeholder')).toBe(placeholder)

    await harness.user.type(input, typed)
    await harness.user.tab()

    expect(harness.latest()?.css?.any).toContain(property + ': ' + typed)
  })

  it('shows what was typed while it is being typed', async () => {
    const harness = setup(field())
    await harness.openStyle()

    const input = screen.getByLabelText('Margin')
    await harness.user.type(input, '8px auto')

    expect(input).toHaveProperty('value', '8px auto')
  })

  it('still reads a value back out of the document', async () => {
    // The control. A draft that never re-syncs would pass every test above and
    // show the previous component's styling.
    const harness = setup({ ...field(), css: { any: 'margin: 4px 8px' } })
    await harness.openStyle()

    expect(screen.getByLabelText('Margin')).toHaveProperty('value', '4px 8px')
  })

  it('re-syncs when the raw field rewrites the same declaration', async () => {
    const harness = setup({ ...field(), css: { any: 'margin: 4px' } })
    await harness.openStyle()

    const raw = screen.getByLabelText('CSS')
    await harness.user.clear(raw)
    await harness.user.type(raw, 'margin: 99px')
    await harness.user.tab()

    expect(screen.getByLabelText('Margin')).toHaveProperty('value', '99px')
  })
})

const SIDES = ['top', 'right', 'bottom', 'left']

/** One declaration per side, as the border controls write them. */
const onEverySide = (part: string, value: string): string[] =>
  SIDES.map((side) => `border-${side}-${part}: ${value}`)

it('takes the border away with its thickness, rather than leaving the browser to size one', async () => {
  const border = [...onEverySide('width', '2px'), ...onEverySide('style', 'dashed')]
  const harness = setup({
    key: 'plain',
    type: 'Field',
    props: {},
    css: { any: ['color: red', ...border].join('; ') },
  })
  await harness.openStyle()

  await harness.user.clear(screen.getByLabelText('Border thickness'))
  await harness.user.tab()

  expect(harness.latest()?.css?.any).toBe('color: red')
})

it.each([
  ['a shorthand', { any: 'border: 2px solid red' }],
  ['the base layer', { any: 'border: 2px solid red', tablet: 'color: red' }],
])('keeps the appearance when %s still gives a thickness', async (_where, css) => {
  const device = 'tablet' in css ? 'tablet' : 'any'
  const layer = [css[device as 'any'], ...onEverySide('style', 'dashed')].join('; ')
  const harness = setup({
    key: 'plain',
    type: 'Field',
    props: {},
    css: { ...css, [device]: [layer, ...onEverySide('width', '5px')].join('; ') },
  })
  await harness.openStyle()
  await harness.user.selectOptions(screen.getByLabelText('Applies to'), device)
  expect(screen.getByLabelText('Border thickness')).toHaveProperty('value', '5')

  await harness.user.clear(screen.getByLabelText('Border thickness'))
  await harness.user.tab()

  expect(harness.latest()?.css?.[device]?.split(/;\s*/)).toEqual(layer.split('; '))
  expect(screen.getByLabelText('Border thickness')).toHaveProperty('value', '2')
})

const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left']

const styled = async (css: ComponentNode['css'] = {}): Promise<Harness> => {
  const harness = setup({ key: 'plain', type: 'Field', props: {}, css })
  await harness.openStyle()
  return harness
}

const leave = async (harness: Harness, name: string, text: string): Promise<void> => {
  const box = screen.getByLabelText(name)
  await harness.user.clear(box)
  await harness.user.type(box, text)
  await harness.user.tab()
}

describe('CONF-STYLE-04: a plain control for', () => {
  it.each([
    ['Left', 'text-align: left'],
    ['Center', 'text-align: center'],
    ['Right', 'text-align: right'],
    ['Bold', 'font-weight: 700'],
    ['Italic', 'font-style: italic'],
    ['Underline', 'text-decoration-line: underline'],
    ['Strikethrough', 'text-decoration-line: line-through'],
  ])('%s', async (name, css) => {
    const harness = await styled()
    const button = screen.getByRole('button', { name })
    expect(button.getAttribute('aria-pressed')).toBe('false')

    await harness.user.click(button)

    expect(harness.latest()?.css?.any).toBe(css)
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('font family', async () => {
    const harness = await styled()
    await harness.user.selectOptions(screen.getByLabelText('Font family'), 'Georgia')
    expect(harness.latest()?.css?.any).toBe('font-family: Georgia, serif')
  })

  it.each([
    ['Text size', '18', 'rem', 'font-size: 18rem'],
    ['Component width', '50', '%', 'width: 50%'],
  ])('%s, in the unit chosen', async (name, size, unit, css) => {
    const harness = await styled()
    await harness.user.selectOptions(screen.getByLabelText(name + ' unit'), unit)
    await leave(harness, name, size)
    expect(harness.latest()?.css?.any).toBe(css)
  })

  it('text colour', async () => {
    const harness = await styled()
    await leave(harness, 'Text color', 'teal')
    expect(harness.latest()?.css?.any).toBe('color: teal')
    fireEvent.change(screen.getByLabelText('Choose text color'), { target: { value: '#112233' } })
    expect(harness.latest()?.css?.any).toBe('color: #112233')
  })
})

describe('CONF-STYLE-07: a plain control for', () => {
  const written = (harness: Harness): string[] =>
    (harness.latest()?.css?.any ?? '').split(/;\s*/).filter(Boolean).sort()
  const each = (names: string[], property: (name: string) => string, value: string): string[] =>
    names.map((name) => property(name) + ': ' + value).sort()

  it('background colour', async () => {
    const harness = await styled()
    await leave(harness, 'Background color', 'teal')
    expect(written(harness)).toEqual(['background-color: teal'])
  })

  it('border colour, on all four sides', async () => {
    const harness = await styled()
    await leave(harness, 'Border color', 'teal')
    expect(written(harness)).toEqual(each(SIDES, (side) => `border-${side}-color`, 'teal'))
  })

  it('border thickness, on all four sides, with a line to draw it in', async () => {
    const harness = await styled()
    await leave(harness, 'Border thickness', '3')
    expect(written(harness)).toEqual(
      [
        ...each(SIDES, (side) => `border-${side}-width`, '3px'),
        ...each(SIDES, (side) => `border-${side}-style`, 'solid'),
      ].sort(),
    )
  })

  it.each(['None', 'Solid', 'Dashed', 'Dotted', 'Double'])(
    'border appearance %s, on all four sides',
    async (name) => {
      const harness = await styled()
      await harness.user.selectOptions(screen.getByLabelText('Border appearance'), name)
      expect(written(harness)).toEqual(
        each(SIDES, (side) => `border-${side}-style`, name.toLowerCase()),
      )
    },
  )

  it('corner rounding, on all four corners', async () => {
    const harness = await styled()
    await leave(harness, 'Corner rounding', '6')
    expect(written(harness)).toEqual(each(CORNERS, (corner) => `border-${corner}-radius`, '6px'))
  })
})

describe('CONF-STYLE-09: the plain controls, for styling written in Advanced CSS', () => {
  const write = (harness: Harness, css: string, device: Device = 'any'): void => {
    fireEvent.change(screen.getByLabelText('CSS'), { target: { value: css } })
    fireEvent.blur(screen.getByLabelText('CSS'))
    expect(harness.latest()?.css?.[device]).toBe(css)
  }
  const shown = (names: string[]): Record<string, string> =>
    Object.fromEntries(
      names.map((name) => [name, screen.getByLabelText<HTMLInputElement>(name).value]),
    )
  const pressed = (name: string): string | null =>
    screen.getByRole('button', { name }).getAttribute('aria-pressed')

  it('show each value it sets, shorthand included', async () => {
    const harness = await styled()
    write(
      harness,
      'text-align: center; font-weight: bold; font-style: italic; ' +
        'text-decoration-line: underline line-through; font-family: Georgia, serif; ' +
        'font-size: 18px; color: teal; width: 50%; padding: 1px 2px 3px 4px; margin: 5px 6px; ' +
        'background-color: pink; border: 2px dashed red; border-radius: 7%',
    )
    expect(['Center', 'Bold', 'Italic', 'Underline', 'Strikethrough'].map(pressed)).toEqual(
      Array(5).fill('true'),
    )
    expect(pressed('Left')).toBe('false')
    const expected = {
      'Font family': 'Georgia, serif',
      'Text size': '18',
      'Text color': 'teal',
      'Component width': '50',
      'Component width unit': '%',
      'Inside top': '1',
      'Inside right': '2',
      'Inside bottom': '3',
      'Inside left': '4',
      'Outside top': '5',
      'Outside right': '6',
      'Outside bottom': '5',
      'Outside left': '6',
      'Background color': 'pink',
      'Border thickness': '2',
      'Border appearance': 'dashed',
      'Border color': 'red',
      'Corner rounding': '7',
      'Corner rounding unit': '%',
    }
    expect(shown(Object.keys(expected))).toEqual(expected)
  })

  const says = (name: string): string | undefined => {
    const hint = screen.getByLabelText(name).getAttribute('aria-describedby') ?? ''
    return document.getElementById(hint)?.textContent ?? undefined
  }
  const groupSays = (name: string): string | undefined => {
    const hint = screen.getByRole('group', { name }).getAttribute('aria-describedby') ?? ''
    return document.getElementById(hint)?.textContent ?? undefined
  }

  it('show an alignment or a format that has no button as a custom value', async () => {
    const harness = await styled()
    const buttons = ['Left', 'Center', 'Right', 'Bold', 'Italic', 'Underline', 'Strikethrough']
    write(harness, 'text-align: center; font-weight: 700; text-decoration-line: underline')
    expect([groupSays('Text alignment'), groupSays('Text formatting')]).toEqual([
      undefined,
      undefined,
    ])

    write(
      harness,
      'text-align: start; font-weight: 500; font-style: oblique; text-decoration-line: overline',
    )
    expect(buttons.map(pressed)).toEqual(Array(7).fill('false'))
    expect(groupSays('Text alignment')).toBe(
      'Custom: start. Edit in Advanced CSS or choose another.',
    )
    expect(groupSays('Text formatting')).toBe(
      'Custom: 500, oblique, overline. Edit in Advanced CSS.',
    )

    write(harness, 'color: teal')
    for (const name of [...buttons, ...buttons.slice(3)]) {
      await harness.user.click(screen.getByRole('button', { name }))
      expect([groupSays('Text alignment'), groupSays('Text formatting')], name).toEqual([
        undefined,
        undefined,
      ])
    }
    expect(harness.latest()?.css?.any).toContain('font-weight: 400')
  })

  it('show a shorthand that holds a variable as a custom value, until a side is set on its own', async () => {
    const harness = await styled()
    write(
      harness,
      'padding: var(--gap) 4px; background: var(--brand); border: 1px solid var(--line); ' +
        'border-radius: var(--round); font: var(--type)',
    )
    for (const [name, value] of [
      ['Inside top', 'var(--gap) 4px'],
      ['Inside left', 'var(--gap) 4px'],
      ['Background color', 'var(--brand)'],
      ['Border thickness', '1px solid var(--line)'],
      ['Border appearance', '1px solid var(--line)'],
      ['Border color', '1px solid var(--line)'],
      ['Corner rounding', 'var(--round)'],
      ['Text size', 'var(--type)'],
    ] as const)
      expect(says(name), name).toContain('Custom: ' + value + '.')
    expect(groupSays('Text formatting')).toContain('Custom: var(--type).')
    expect(shown(['Font family', 'Background color', 'Border color', 'Outside top'])).toEqual({
      'Font family': 'var(--type)',
      'Background color': '',
      'Border color': '',
      'Outside top': '',
    })
    expect(says('Outside top')).toBeUndefined()

    write(harness, 'border-top: var(--edge); border-color: var(--line)')
    expect(says('Border thickness')).toContain('Custom: top var(--edge).')
    expect(says('Border color')).toContain('Custom: var(--line).')
    expect(says('Corner rounding')).toBeUndefined()

    write(harness, 'border: 1px solid red; border-left: var(--edge); padding: var(--gap)')
    expect(says('Border thickness')).toContain(
      'Custom: top 1px, right 1px, bottom 1px, left var(--edge).',
    )
    await leave(harness, 'Inside top', '9')
    expect(shown(['Inside top'])).toEqual({ 'Inside top': '9' })
    expect(says('Inside top')).toBeUndefined()
    expect(says('Inside left')).toContain('Custom: var(--gap).')
  })

  it('show the shorthand that applies, by order, importance and device', async () => {
    const harness = await styled()
    write(
      harness,
      'background: var(--brand); background-color: teal; padding: max(4px, env(safe-area-inset-top))',
    )
    expect(shown(['Background color'])).toEqual({ 'Background color': 'teal' })
    expect(says('Background color')).toBeUndefined()
    expect(says('Inside top')).toContain('Custom: max(4px, env(safe-area-inset-top)).')

    write(harness, 'padding: var(--first) !important; padding: var(--second); margin: var(--gap)')
    expect(says('Inside top')).toContain('Custom: var(--first) !important.')

    await harness.user.selectOptions(screen.getByLabelText('Applies to'), 'tablet')
    write(harness, 'margin-top: 4px; padding: 6px', 'tablet')
    expect(says('Outside left')).toContain('Custom: var(--gap).')
    expect(shown(['Outside top'])).toEqual({ 'Outside top': '4' })
    expect(says('Inside top')).toContain('Custom: var(--first) !important.')
  })

  it('show a logical property as a custom value on each side it can set', async () => {
    const harness = await styled()
    write(
      harness,
      'padding: 4px; padding-inline: 12px; margin-block-start: 6px; inline-size: 50%; ' +
        'border: 1px solid blue; border-inline-start: 4px dashed red; ' +
        'border-radius: 2px; border-end-end-radius: 6px',
    )
    expect(shown(['Inside top', 'Inside left', 'Inside right', 'Outside top'])).toEqual({
      'Inside top': '4',
      'Inside left': '',
      'Inside right': '',
      'Outside top': '',
    })
    expect(says('Inside top')).toBeUndefined()
    for (const [name, value] of [
      ['Inside left', 'padding-inline: 12px'],
      ['Inside right', 'padding-inline: 12px'],
      ['Outside top', 'margin-block-start: 6px'],
      ['Component width', 'inline-size: 50%'],
      ['Border thickness', 'top 1px, border-inline-start: 4px dashed red or 1px, bottom 1px'],
      ['Border color', 'top blue, border-inline-start: 4px dashed red or blue, bottom blue'],
      ['Corner rounding', 'top left 2px, top right 2px, 2px or border-end-end-radius: 6px'],
    ] as const)
      expect(says(name), name).toContain('Custom: ' + value + '.')
    expect(says('Outside bottom')).toBeUndefined()

    // Which side a line starts on is the form's language's to say, so each side names both ends.
    for (const [css, value] of [
      ['padding-inline-start: 4px', 'padding-inline-start: 4px'],
      ['padding-inline-end: 8px', 'padding-inline-end: 8px'],
      [
        'padding-inline-start: 4px; padding-inline-end: 8px',
        'padding-inline-start: 4px or padding-inline-end: 8px',
      ],
      [
        'padding-inline: 12px; padding-inline-start: 4px',
        'padding-inline-start: 4px or padding-inline: 12px',
      ],
      ['padding: 4px; padding-inline-end: 12px', '4px or padding-inline-end: 12px'],
      [
        'padding-inline-start: 6px !important; padding: 4px',
        'padding-inline-start: 6px !important or 4px',
      ],
    ] as const) {
      write(harness, css)
      for (const name of ['Inside left', 'Inside right'])
        expect(says(name), css).toContain('Custom: ' + value + '.')
    }

    write(harness, 'border-inline-start: 4px solid red; border-inline-end: 1px solid blue')
    expect(says('Border thickness')).toContain(
      'Custom: border-inline-start: 4px solid red or border-inline-end: 1px solid blue.',
    )

    for (const end of ['start', 'end']) {
      write(harness, `padding-inline-${end}: 6px !important; padding: 4px`)
      await leave(harness, 'Inside left', '9')
      expect(harness.latest()?.css?.any, end).toContain('padding-left: 9px !important')
      expect(shown(['Inside left']), end).toEqual({ 'Inside left': '9' })
    }

    write(harness, 'padding-inline: 12px')
    await leave(harness, 'Inside left', '9')
    expect(shown(['Inside left'])).toEqual({ 'Inside left': '9' })
    write(harness, 'padding-inline: 12px; padding: 4px')
    expect(shown(['Inside left']), 'the later one applies').toEqual({ 'Inside left': '4' })
  })

  it('keep an appearance they cannot read when the thickness changes', async () => {
    const harness = await styled()
    write(harness, 'border: 2px dashed var(--line)')
    await leave(harness, 'Border thickness', '3')
    expect(harness.latest()?.css?.any).toBe(
      ['border: 2px dashed var(--line)', ...SIDES.map((side) => `border-${side}-width: 3px`)].join(
        ';\n',
      ),
    )

    const appearance = SIDES.map((side) => `border-${side}-style: dotted`)
    const shorthand = ['border: 2px solid var(--line)', ...appearance].join(';\n')
    write(harness, [shorthand, ...SIDES.map((side) => `border-${side}-width: 5px`)].join(';\n'))
    await harness.user.clear(screen.getByLabelText('Border thickness'))
    await harness.user.tab()
    expect(harness.latest()?.css?.any).toBe(shorthand)
  })

  it('show a border or a rounding that differs by side as a custom value', async () => {
    const harness = await styled()
    const names = ['Border thickness', 'Border appearance', 'Border color', 'Corner rounding']
    const boxes = ['Border thickness', 'Border color', 'Corner rounding']
    const placeholders = (): string[] =>
      boxes.map((name) => screen.getByLabelText<HTMLInputElement>(name).placeholder)
    expect(placeholders()).toEqual(['Default', 'Default', 'Default'])
    write(harness, 'border-left: 4px solid red; border-radius: 6px 6px 0 0')
    expect(shown(names)).toEqual({
      'Border thickness': '',
      'Border appearance': 'custom',
      'Border color': '',
      'Corner rounding': '',
    })
    expect(placeholders()).toEqual(['Custom', 'Custom', 'Custom'])
    expect(says('Border appearance')).toBe(
      'Custom: left solid. Edit in Advanced CSS or choose another.',
    )
    expect(says('Border thickness')).toBe('Custom: left 4px. Edit in Advanced CSS or enter a size.')
    expect(says('Border color')).toBe('Custom: left red. Edit in Advanced CSS or enter a color.')
    expect(says('Corner rounding')).toContain(
      'Custom: top left 6px, top right 6px, bottom right 0px, bottom left 0px.',
    )

    // The top side alone is not the whole border either.
    write(harness, 'border: 1px solid blue; border-top: 2px dashed red')
    expect(shown(names)).toMatchObject({
      'Border thickness': '',
      'Border appearance': 'custom',
      'Border color': '',
    })
    expect(says('Border appearance')).toContain('top dashed, right solid, bottom solid, left solid')
    expect(says('Border color')).toContain('top red, right blue, bottom blue, left blue')

    // Visiting a control that shows a custom value writes nothing.
    const before = harness.latest()?.css
    for (const name of boxes) fireEvent.blur(screen.getByLabelText(name))
    expect(harness.latest()?.css).toEqual(before)

    await leave(harness, 'Border color', 'teal')
    await harness.user.selectOptions(screen.getByLabelText('Border appearance'), 'double')
    expect(shown(names)).toMatchObject({
      'Border appearance': 'double',
      'Border color': 'teal',
    })
    expect(says('Border color')).toBeUndefined()
    expect(says('Border appearance')).toBeUndefined()
  })

  it('show a device override at that device, over the value for every width', async () => {
    const harness = await styled()
    const names = ['Inside top', 'Inside left', 'Text size', 'Text color']
    const base = { 'Inside top': '4', 'Inside left': '8', 'Text size': '18', 'Text color': 'teal' }
    write(harness, 'padding: 4px 8px; font-size: 18px; color: teal')
    expect(shown(names)).toEqual(base)

    await harness.user.selectOptions(screen.getByLabelText('Applies to'), 'tablet')
    expect(shown(names), 'before the override').toEqual(base)
    write(harness, 'padding: 12px; color: red', 'tablet')
    expect(shown(names)).toEqual({
      'Inside top': '12',
      'Inside left': '12',
      'Text size': '18',
      'Text color': 'red',
    })

    await harness.user.selectOptions(screen.getByLabelText('Applies to'), 'mobile')
    expect(shown(names), 'at a device with no override').toEqual(base)
    await harness.user.selectOptions(screen.getByLabelText('Applies to'), 'any')
    expect(shown(names), 'back at every width').toEqual(base)
  })
})

it('CONF-STYLE-18: the Style tab and the canvas share a device, and choosing every width leaves the canvas where it is', async () => {
  const harness = await styled()
  const devices = screen.getByLabelText<HTMLSelectElement>('Applies to')
  const viewport = within(screen.getByRole('group', { name: 'Viewport' }))
  const canvas = (): (string | null)[] => [
    document.querySelector('.fs-canvas__frame')?.getAttribute('data-fs-viewport') ?? null,
    ...viewport
      .getAllByRole('button', { pressed: true })
      .map((button) => button.getAttribute('aria-label') ?? button.textContent),
  ]
  expect([devices.value, ...canvas()]).toEqual(['any', 'desktop', 'Desktop'])

  for (const [device, name] of [
    ['tablet', 'Tablet'],
    ['mobile', 'Mobile'],
    ['desktop', 'Desktop'],
  ] as const) {
    await harness.user.selectOptions(devices, device)
    expect(canvas(), 'chosen in the Style tab').toEqual([device, name])
  }
  for (const [name, device] of [
    ['Mobile', 'mobile'],
    ['Tablet', 'tablet'],
    ['Desktop', 'desktop'],
    ['Mobile', 'mobile'],
  ] as const) {
    await harness.user.click(viewport.getByRole('button', { name }))
    expect(devices.value, 'chosen for the canvas').toBe(device)
    await leave(harness, 'Text size', '9')
    expect(harness.latest()?.css?.[device]).toBe('font-size: 9px')
  }

  // Away from desktop, where the canvas starts, or staying put would look like going back.
  await harness.user.selectOptions(devices, 'any')
  expect(devices.value).toBe('any')
  expect(canvas()).toEqual(['mobile', 'Mobile'])
})

it('clears one of two declarations of a property, uncovering the other', async () => {
  const harness = setup({
    key: 'plain',
    type: 'Field',
    props: {},
    css: { any: 'width: 100%; width: fit-content' },
  })
  await harness.openStyle()

  await harness.user.clear(screen.getByLabelText('Width'))
  await harness.user.tab()

  expect(harness.latest()?.css?.any).toBe('width: fit-content')
})

describe('a layer that already holds a declaration the sanitizer refuses', () => {
  const refused = 'background: url(https://example.com/a.png)'
  const describedBy = (control: HTMLElement): string =>
    document.getElementById(control.getAttribute('aria-describedby') ?? '')?.textContent ?? ''

  it('still takes a safe value, from a structured control and a friendly one', async () => {
    const harness = await styled({ any: refused })

    await harness.user.type(screen.getByLabelText('Padding'), '4px')
    await harness.user.tab()
    expect(harness.latest()?.css?.any).toBe(refused + ';\npadding: 4px')

    await harness.user.click(screen.getByRole('button', { name: 'Center' }))
    expect(harness.latest()?.css?.any).toBe(refused + ';\npadding: 4px;\ntext-align: center')
  })

  it('lets the refused declaration be corrected in its own control', async () => {
    const harness = await styled({ any: refused })

    await harness.user.clear(screen.getByLabelText('Background'))
    await harness.user.type(screen.getByLabelText('Background'), '#eee')
    await harness.user.tab()

    expect(harness.latest()?.css?.any).toBe('background: #eee')
  })

  it('is told which declaration is refused', async () => {
    await styled({ any: 'padding: 4px; ' + refused })

    expect(describedBy(screen.getByLabelText('CSS'))).toMatch(/because of background:/)
  })

  it.each([
    ['a stored quote', 'font-family: "Arial', '4px', /in the CSS below/],
    ['a stored bracket', 'width: calc(100% - 10px', '4px', /in the CSS below/],
    ['a bracket in the value typed', 'color: red', 'calc(100% - 4px', /That value .* brackets/],
  ])('is told to close %s that would take in the next one', async (_what, css, typed, where) => {
    const harness = await styled({ any: css })

    await harness.user.type(screen.getByLabelText('Padding'), typed)
    await harness.user.tab()

    expect(describedBy(screen.getByLabelText('Padding'))).toMatch(where)
    expect(harness.latest()?.css?.any).toBe(css)
  })
})

it.each(['4px; color: red', '4px !important'])(
  'refuses %s in a control that holds one value',
  async (typed) => {
    const harness = setup({ key: 'plain', type: 'Field', props: {} })
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('Padding'), typed)
    await harness.user.tab()

    expect(screen.getByRole('alert').textContent).toContain('one value may not contain ; or !')
    expect(harness.latest()?.css).toBeUndefined()
  },
)

it('shows a border appearance its list does not hold', async () => {
  const harness = setup(
    { key: 'plain', type: 'Field', props: {}, css: { any: 'border: 2px groove red' } },
    'plain',
  )
  await harness.openStyle()

  const appearance = screen.getByLabelText<HTMLSelectElement>('Border appearance')
  expect(appearance.selectedOptions[0]?.textContent).toBe('Other: groove')
  await harness.user.selectOptions(appearance, 'none')

  expect(appearance.value).toBe('none')
})

describe('a style property bound to a condition inside a row', () => {
  const inRow = (): ComponentNode => ({
    key: 'addressList',
    type: 'Field',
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
  })

  const openStyleFor = async (key: string): Promise<Harness> => {
    const harness = setup(inRow(), key)
    await harness.openStyle()
    return harness
  }

  it('offers the row own answers as the subject', async () => {
    const harness = await openStyleFor('street')

    await harness.user.selectOptions(screen.getByLabelText('Gap binding'), 'condition')

    const subject = screen.getByLabelText<HTMLSelectElement>('Subject')
    const options = [...subject.querySelectorAll('option')].map((option) => option.value)

    // Scoped to the row, and named by the data key: a condition inside a
    // repeater that names a form-level key reads nothing at all.
    expect(options).toContain('row:line1')
  })

  it('seeds the condition against a field in the same row', async () => {
    const harness = await openStyleFor('street')

    await harness.user.selectOptions(screen.getByLabelText('Gap binding'), 'condition')

    // Seeded on the row, not on the form: a condition inside a repeater that
    // names a top-level key is false from the moment it is created, and hides
    // the component it was authored on.
    expect(harness.latest()?.props['gap']).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'line1', scope: 'row' } },
    })
  })

  it('offers the form fields to a component outside every row', async () => {
    // The control. Row scope everywhere would be as wrong as form scope
    // everywhere, and would satisfy the two tests above by accident.
    const harness = setup(
      { key: 'plain', type: 'Field', props: {}, schema: { type: 'string', validations: [] } },
      'plain',
    )
    await harness.openStyle()

    await harness.user.selectOptions(screen.getByLabelText('Gap binding'), 'condition')

    expect(harness.latest()?.props['gap']).toEqual({
      kind: 'condition',
      condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'plain' } },
    })
  })
})

describe('a brace typed into a structured control', () => {
  /*
   * Without the structured control's own `safeDeclarations` check, a brace would be stored and the
   * renderer would drop the component's whole block.
   */
  it('is refused rather than written', async () => {
    const harness = setup(field())
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('Padding'), '8px')
    await harness.user.tab()
    expect(harness.latest()?.css?.any, 'nothing was written at all').toContain('padding: 8px')

    await harness.user.type(screen.getByLabelText('Radius'), '6px}')
    await harness.user.tab()

    expect(harness.latest()?.css?.any).not.toContain('6px}')
    expect(harness.latest()?.css?.any, 'the earlier declaration was lost too').toContain(
      'padding: 8px',
    )
  })

  it('says why, and keeps what was typed', async () => {
    const harness = setup(field())
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('Radius'), '6px}')
    await harness.user.tab()

    expect(screen.getByRole('alert').textContent).toMatch(/cannot be written as CSS/i)
    expect(screen.getByLabelText('Radius')).toHaveProperty('value', '6px}')
  })

  it('names a fetching function as the reason, not a character the value lacks', async () => {
    const harness = setup(field())
    await harness.openStyle()

    const background = screen.getByLabelText('Background')
    await harness.user.type(background, 'url(https://example.com/a.png)')
    await harness.user.tab()

    const error = document.getElementById(background.getAttribute('aria-describedby') ?? '')
    expect(error?.textContent).toContain('url()')
    expect(harness.latest()?.css?.any ?? '').not.toContain('url(')
  })

  it('clears the refusal once the value is corrected', async () => {
    const harness = setup(field())
    await harness.openStyle()

    await harness.user.type(screen.getByLabelText('Radius'), '6px}')
    await harness.user.tab()
    expect(screen.queryByRole('alert')).not.toBeNull()

    await harness.user.clear(screen.getByLabelText('Radius'))
    await harness.user.type(screen.getByLabelText('Radius'), '6px')
    await harness.user.tab()

    expect(screen.queryByRole('alert')).toBeNull()
    expect(harness.latest()?.css?.any).toContain('6px')
  })
})
