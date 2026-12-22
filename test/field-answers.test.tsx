// @vitest-environment jsdom
/** What each standard kit's fields report as an answer, and how they show one they are given. */

import { fireEvent, render, screen } from '@testing-library/react'
import { applyChange, prop } from '@willowforms/core'
import type { FormData, JsonValue } from '@willowforms/core'
import type { RendererKit } from '@willowforms/renderer'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { documentOf, failOnCaughtErrors, FormUnderTest, KITS } from './kits.js'

failOnCaughtErrors()

/** One field labelled Question, on a page that keeps its answers. */
function Asking({
  renderers,
  type,
  props = {},
  saved,
  seen = [],
}: {
  renderers: RendererKit
  type: string
  props?: Record<string, JsonValue>
  saved?: JsonValue
  seen?: JsonValue[]
}): ReactElement {
  const [data, setData] = useState<FormData>(saved === undefined ? {} : { answer: saved })
  return (
    <FormUnderTest
      document={documentOf({
        key: 'answer',
        type,
        props: Object.fromEntries(
          Object.entries({ label: 'Question', ...props }).map(([name, value]) => [
            name,
            prop(value),
          ]),
        ),
        schema: { type: 'string', validations: [] },
      })}
      rendererKit={renderers}
      data={data}
      onChange={(address, value) => {
        seen.push(value)
        setData((now) => applyChange(now, address, value))
      }}
    />
  )
}

const type = (box: HTMLElement, value: string): void => {
  fireEvent.change(box, { target: { value } })
}

describe.each(KITS)('$name', ({ renderers }) => {
  describe('a typed answer', () => {
    it("CAT-INP-03: reports a Text area's lines exactly as entered", () => {
      const seen: JsonValue[] = []
      render(<Asking renderers={renderers} type="TextArea" seen={seen} />)
      const box = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Question' })
      const entered = '  First line \n\n\tThird line\n'

      type(box, entered)

      expect(seen).toEqual([entered])
      expect(box.value).toBe(entered)
    })

    it.each([
      { field: 'NumberField', entered: '7', answer: 7 },
      { field: 'DatePicker', entered: '2026-03-04', answer: '2026-03-04' },
    ])('CAT-INP-06: reports a cleared $field as unanswered', ({ field, entered, answer }) => {
      const seen: JsonValue[] = []
      render(<Asking renderers={renderers} type={field} seen={seen} />)
      const box = screen.getByLabelText<HTMLInputElement>('Question')

      type(box, entered)
      type(box, '')

      expect(seen).toEqual([answer, null])
      expect(box.value).toBe('')
    })
  })

  describe('a Select', () => {
    const chosen = (): string | null | undefined => {
      const select = screen.getByRole('combobox', { name: /Question/ })
      return select instanceof HTMLSelectElement
        ? select.selectedOptions[0]?.textContent
        : select.textContent
    }

    it('CAT-CHO-03: offers its placeholder first, and shows it until an option is picked', () => {
      const seen: JsonValue[] = []
      render(
        <Asking
          renderers={renderers}
          type="Select"
          props={{ placeholder: 'Pick a size', options: ['Small', 'Large'] }}
          seen={seen}
        />,
      )

      expect(chosen()).toBe('Pick a size')
      expect(offered('Select')).toEqual(['Pick a size', 'Small', 'Large'])
      pick('Select', 'Large')
      expect(chosen()).toBe('Large')
      expect(seen).toEqual(['Large'])
    })
  })

  describe.each(['Select', 'RadioGroup'] as const)('a %s with a malformed option list', (field) => {
    it('CAT-CHO-09: offers and reports the options it can read', () => {
      const seen: JsonValue[] = []
      const options = [null, 'Bare text', [], { label: 'Labelled', value: 7 }, { label: {} }]
      render(<Asking renderers={renderers} type={field} props={{ options }} seen={seen} />)

      expect(offered(field)).toEqual(expect.arrayContaining(['Bare text', 'Labelled']))
      pick(field, 'Labelled')
      pick(field, 'Bare text')
      expect(seen).toEqual([7, 'Bare text'])
    })

    it.each([{ options: 'Small, Large' }, { options: { small: 'Small' } }, { options: null }])(
      'CAT-CHO-09: is still drawn when its options are $options',
      ({ options }) => {
        render(<Asking renderers={renderers} type={field} props={{ options }} />)

        const role = field === 'Select' ? 'combobox' : 'radiogroup'
        expect(screen.getAllByRole(role, { name: /Question/ })).toHaveLength(1)
        expect(offered(field)).toEqual(field === 'Select' ? ['Choose…'] : [])
      },
    )
  })

  describe.each([
    { field: 'Checkbox', role: 'checkbox' },
    { field: 'Switch', role: 'switch' },
  ])('a $field', ({ field, role }) => {
    const isOn = (): boolean =>
      screen.getByRole<HTMLInputElement>(role, { name: 'Question' }).checked

    it('CAT-CHO-11, A11Y-FORM-18: reports true when turned on and false when turned off', () => {
      const seen: JsonValue[] = []
      render(<Asking renderers={renderers} type={field} seen={seen} />)

      fireEvent.click(screen.getByRole(role, { name: 'Question' }))
      expect(isOn()).toBe(true)
      fireEvent.click(screen.getByRole(role, { name: 'Question' }))
      expect(isOn()).toBe(false)
      expect(seen).toEqual([true, false])
    })

    it.each([
      { saved: true, on: true },
      { saved: undefined, on: false },
      { saved: null, on: false },
      { saved: false, on: false },
      { saved: 'true', on: false },
      { saved: 1, on: false },
      { saved: [true], on: false },
    ])('CAT-CHO-12: is shown on ($on) for a stored $saved', ({ saved, on }) => {
      render(
        <Asking
          renderers={renderers}
          type={field}
          {...(saved === undefined ? {} : { saved })}
        />,
      )
      expect(isOn()).toBe(on)
    })
  })
})

type Choice = 'Select' | 'RadioGroup'

/** Opens Material UI's menu, whose options are not in the page until then. */
function choices(field: Choice): HTMLElement[] {
  if (field === 'RadioGroup') return screen.queryAllByRole('radio')
  const listed = screen.queryAllByRole('option')
  if (listed.length > 0) return listed
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Question/ }))
  return screen.getAllByRole('option')
}

const labelOf = (choice: HTMLElement): string | null | undefined =>
  choice instanceof HTMLInputElement ? choice.labels?.[0]?.textContent : choice.textContent

const offered = (field: Choice): (string | null | undefined)[] => choices(field).map(labelOf)

function pick(field: Choice, label: string): void {
  const choice = choices(field).find((each) => labelOf(each) === label)
  if (!choice) throw new Error('Never offered ' + label)
  const select = choice.closest('select')
  if (select) type(select, (choice as HTMLOptionElement).value)
  else fireEvent.click(choice)
}
