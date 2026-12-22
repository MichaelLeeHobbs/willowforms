// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createDocument, findNode, indexKit, instantiate, prop } from '@willowforms/core'
import type { FormDocument } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import { Designer } from '../packages/designer/src/Designer.js'

const CHOICES = {
  'Image fit': ['Cover', 'Contain', 'Tile'],
  'Image position': [
    'Center',
    'Top',
    'Bottom',
    'Left',
    'Right',
    'Left top',
    'Right top',
    'Left bottom',
    'Right bottom',
  ],
  'Readability overlay': ['None', 'Light', 'Dark'],
}

it.each([
  ['kit-html', htmlKit, htmlRendererKit],
  ['kit-mui', muiKit, muiRendererKit],
] as const)(
  'CONF-STYLE-15: %s offers every layout container a background image, a fit, a position and an overlay',
  (_id, kit, rendererKit) => {
    const definitions = indexKit(kit)
    const document = createDocument('Backgrounds', 'backgrounds')
    const containers = kit.components.filter((each) => each.container && each.group === 'layout')
    expect(containers.map((each) => each.type).sort()).toEqual([
      'Box',
      'Card',
      'Grid',
      'Repeater',
      'Screen',
      'Stack',
      'Step',
    ])
    const inner = containers
      .filter((each) => !each.root)
      .map((each) => instantiate(definitions.get(each.type)!, document.root)!)
    document.root.children = inner
    let latest: FormDocument = document
    const view = render(
      <Designer
        initialDocument={document}
        kit={kit}
        rendererKit={rendererKit}
        onChange={(next) => {
          latest = next
        }}
      />,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))

    for (const key of ['root', ...inner.map((each) => each.key)]) {
      fireEvent.click(view.container.querySelector(`[data-fs-tree-row="${key}"]`)!)
      fireEvent.click(screen.getByRole('tab', { name: 'Style' }))
      const panel = within(screen.getByRole('tabpanel', { name: 'Style' }))
      // A property a new component starts with is set, so its label says "(modified)".
      const control = (label: string): HTMLElement =>
        panel.getByLabelText(new RegExp('^' + label + '( ?\\(modified\\))?$'))
      const image = control('Background image')
      fireEvent.change(image, { target: { value: '/a.png' } })
      fireEvent.blur(image)
      const props = (): unknown => findNode(latest.root, key)?.props
      expect(props(), key).toMatchObject({ backgroundImage: prop('/a.png') })

      for (const [label, names] of Object.entries(CHOICES)) {
        const picker = control(label)
        const offered = [...picker.querySelectorAll('option')].filter(
          (option) => option.value !== '',
        )
        expect(
          offered.map((option) => option.textContent),
          key + ' ' + label,
        ).toEqual(names)
      }
      for (const [label, name, value] of [
        ['Image fit', 'backgroundFit', 'tile'],
        ['Image position', 'backgroundPosition', 'left top'],
        ['Readability overlay', 'backgroundOverlay', 'dark'],
      ] as const) {
        fireEvent.change(control(label), { target: { value } })
        expect(props(), key).toMatchObject({ [name]: prop(value) })
      }
    }
  },
)
