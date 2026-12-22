/** @vitest-environment jsdom */

import { fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { describe, expect, it } from 'vitest'
import { AUTOFILL_PURPOSES, jsonToString, prop } from '@willowforms/core'
import type { ComponentNode, JsonValue, Kit, PropOption } from '@willowforms/core'
import type { RendererKit } from '@willowforms/renderer'
import { Designer } from '../packages/designer/src/Designer.js'
import { FormUnderTest, KITS, documentOf, failOnCaughtErrors } from './kits.js'

failOnCaughtErrors()

const FIELDS = {
  TextField: AUTOFILL_PURPOSES.text,
  TextArea: AUTOFILL_PURPOSES.lines,
  DatePicker: AUTOFILL_PURPOSES.date,
  Select: AUTOFILL_PURPOSES.text,
}

const offeredBy = (kit: Kit, type: string): PropOption[] | undefined =>
  kit.components.find((def) => def.type === type)?.props.find(({ name }) => name === 'autocomplete')
    ?.options

const field = (type: string, autocomplete?: JsonValue, key = 'target'): ComponentNode => ({
  key,
  type,
  props: {
    label: prop('Question ' + key),
    ...(autocomplete === undefined ? {} : { autocomplete: prop(autocomplete) }),
  },
  schema: { type: 'string', validations: [] },
})

function draw(renderers: RendererKit, ...children: ComponentNode[]): HTMLElement {
  return render(
    <FormUnderTest
      document={documentOf({ key: 'root', type: 'Screen', props: {}, children })}
      rendererKit={renderers}
      data={{}}
      onChange={() => undefined}
    />,
  ).container
}

const stated = (container: HTMLElement): (string | null)[] =>
  [...container.querySelectorAll('[autocomplete]')].map((each) => each.getAttribute('autocomplete'))

describe.each(KITS)('CAT-INP-16, CAT-INP-17: $name', ({ kit, renderers }) => {
  it('offers autofill purposes on the fields that can hold one, and no others', () => {
    const offering = kit.components.flatMap(({ type }) => (offeredBy(kit, type) ? [type] : []))
    expect(offering.sort()).toEqual(Object.keys(FIELDS).sort())
    for (const [type, options] of Object.entries(FIELDS))
      expect(offeredBy(kit, type)).toEqual(options)
  })

  it.each(Object.entries(FIELDS))('states each purpose a %s offers', (type, options) => {
    const purposes = options.map(({ value }) => jsonToString(value)).filter((value) => value !== '')
    expect(purposes).not.toEqual([])
    const container = draw(renderers, ...purposes.map((purpose) => field(type, purpose, purpose)))
    expect(stated(container)).toEqual(purposes)
  })

  it.each(Object.keys(FIELDS))('states nothing on a %s with no purpose the kit offers', (type) => {
    for (const nothing of [undefined, '', null, 'off', 'on', 'cc-number', 'made up', 7, ['email']])
      expect(stated(draw(renderers, field(type, nothing))), JSON.stringify(nothing)).toEqual([])
  })

  it('states purposes an accessibility checker accepts', async () => {
    const nodes = Object.entries(FIELDS).flatMap(([type, options]) =>
      options.map(({ value }) => field(type, value, type + jsonToString(value))),
    )
    const container = draw(renderers, ...nodes)
    const { violations, passes } = await axe.run(container, {
      runOnly: { type: 'rule', values: ['autocomplete-valid'] },
    })
    expect(violations).toEqual([])
    expect(passes).toHaveLength(1)
  })

  it('lets an author choose a purpose by its plain name', () => {
    const { container } = render(
      <Designer
        initialDocument={documentOf({
          key: 'root',
          type: 'Screen',
          props: {},
          children: [field('TextField', 'email')],
        })}
        kit={kit}
        rendererKit={renderers}
      />,
    )
    const drawn = container.querySelector('[data-fs-key="target"]')
    if (!drawn) throw new Error('The canvas did not draw the field')
    fireEvent.click(drawn)
    const autofill = screen.getByRole<HTMLSelectElement>('combobox', { name: /^Autofill/ })
    expect(autofill.selectedOptions[0]?.text).toBe('Email address')
    expect([...autofill.options].map(({ text }) => text)).toContain('First name')
  })
})
