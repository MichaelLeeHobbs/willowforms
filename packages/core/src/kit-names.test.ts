import { describe, expect, it } from 'vitest'

import { createDocument, instantiate } from './factory.js'
import type { ComponentDef, Kit, PropSchema } from './kit.js'
import { kitNames, nameLanguage, withKitNames } from './kit-names.js'

const component = (type: string, label: string, props: PropSchema[]): ComponentDef => ({
  type,
  label,
  group: 'inputs',
  defaultProps: { label: 'Untitled', prompt: 'Choose…', size: 'small', note: '' },
  props,
  events: ['onChange'],
})

const labelled = (label: string, hint?: string): PropSchema => ({
  name: 'label',
  label,
  editor: 'string',
  localizable: true,
  ...(hint === undefined ? {} : { hint }),
})

const kit: Kit = {
  id: 'acme',
  label: 'Acme',
  components: [
    component('Question', 'Question', [
      labelled('Label'),
      {
        name: 'size',
        label: 'Size',
        editor: 'select',
        hint: 'How wide it is.',
        options: [
          { label: 'Not set', value: '' },
          { label: 'Small', value: 'small' },
          { label: 'One column', value: 1 },
        ],
      },
    ]),
    component('Rating', 'Rating', [labelled('Label', 'Shown above the stars.')]),
    component('Trail', 'Trail', [
      labelled('Landmark name'),
      {
        name: 'size',
        label: 'Size',
        editor: 'select',
        options: [{ label: 'Tiny', value: 'small' }],
      },
    ]),
  ],
}

const german = (names: Record<string, string | undefined>): Kit =>
  withKitNames(kit, { language: 'de', names })
const of = (from: Kit, type: string): ComponentDef =>
  from.components.find((def) => def.type === type)!
const prop = (from: Kit, type: string, name: string): PropSchema =>
  of(from, type).props.find((schema) => schema.name === name)!

describe('kitNames', () => {
  it('gives a shared name once, and its own key to a component that differs', () => {
    expect(kitNames(kit)).toEqual({
      'component.Question': 'Question',
      'property.label': 'Label',
      'property.size': 'Size',
      'hint.size': 'How wide it is.',
      'option.size.': 'Not set',
      'option.size.small': 'Small',
      'option.size.1': 'One column',
      'Question.text.label': 'Untitled',
      'component.Rating': 'Rating',
      'Rating.text.label': 'Untitled',
      'Trail.text.label': 'Untitled',
      'Rating.hint.label': 'Shown above the stars.',
      'component.Trail': 'Trail',
      'Trail.property.label': 'Landmark name',
      'Trail.option.size.small': 'Tiny',
    })
  })

  it('keeps the shared name with most components when a host replaces the first of them', () => {
    const own = component('Question', 'Question', [labelled('Prompt')])
    const more = component('Notes', 'Notes', [labelled('Label')])
    const names = kitNames({ ...kit, components: [...kit.components, more, own] })
    expect(names['property.label']).toBe('Label')
    expect(names['Question.property.label']).toBe('Prompt')
  })

  it('shares a hint only where most components with the property have it', () => {
    const hinted = component('Notes', 'Notes', [labelled('Label', 'Shown above.')])
    const again = { ...hinted, type: 'Remarks' }
    expect(kitNames({ ...kit, components: [hinted, again, ...kit.components] })).toMatchObject({
      'hint.label': 'Shown above.',
      'Rating.hint.label': 'Shown above the stars.',
    })
  })

  it('reads the later of two declarations of a type, as the designer does', () => {
    const own = component('Question', 'My question', [labelled('Label')])
    const names = kitNames({ ...kit, components: [...kit.components, own] })
    expect(names['component.Question']).toBe('My question')
    expect(names).not.toHaveProperty(['Question.property.label'])
  })
})

describe('withKitNames', () => {
  it('KIT-CUST-17: names every component, property, hint and choice from the table', () => {
    const names = Object.fromEntries(Object.keys(kitNames(kit)).map((key, at) => [key, `n${at}`]))
    const translated = german(names)
    expect(kitNames(translated)).toEqual(names)
    expect(translated.language).toBe('de')
  })

  it('changes nothing else, and leaves the kit it was given alone', () => {
    const before = JSON.stringify(kit)
    const same = withKitNames(kit, { language: 'en', names: kitNames(kit) })
    const components = kit.components.map((def) => ({
      ...def,
      initialProps: { label: 'Untitled' },
    }))
    expect(JSON.stringify(same)).toBe(JSON.stringify({ ...kit, components, language: 'en' }))
    expect(JSON.stringify(kit)).toBe(before)
  })

  it('keeps a function a definition holds', () => {
    const defaultRenderWhen: ComponentDef['defaultRenderWhen'] = () => ({
      kind: 'static',
      value: true,
    })
    const components = [{ ...of(kit, 'Rating'), defaultRenderWhen }]
    const translated = withKitNames({ ...kit, components }, { language: 'de', names: {} })
    expect(of(translated, 'Rating').defaultRenderWhen).toBe(defaultRenderWhen)
  })

  it('KIT-CUST-20: starts a new component with the text the table gives', () => {
    const translated = german({ 'Question.text.label': 'Ohne Titel' })
    const { root } = createDocument('Form', 'form')
    const text = (type: string): unknown => instantiate(of(translated, type), root)!.props['label']
    expect(text('Question')).toEqual({ kind: 'static', value: 'Ohne Titel' })
    expect(text('Rating')).toEqual({ kind: 'static', value: 'Untitled' })
    expect(of(translated, 'Rating')).not.toHaveProperty('initialProps')
  })

  it('KIT-CUST-20: takes starting text from `initialProps` first, and keeps the rest of it', () => {
    const def = { ...of(kit, 'Question'), initialProps: { label: 'New', size: 1 } }
    const started: Kit = { ...kit, components: [def] }
    expect(kitNames(started)['Question.text.label']).toBe('New')
    const names = { 'Question.text.label': 'Neu' }
    const translated = withKitNames(started, { language: 'de', names })
    expect(of(translated, 'Question').initialProps).toEqual({ label: 'Neu', size: 1 })
    const blank: Kit = { ...kit, components: [{ ...def, initialProps: { label: '' } }] }
    expect(kitNames(blank)).not.toHaveProperty(['Question.text.label'])
    expect(of(withKitNames(blank, { language: 'de', names }), 'Question').initialProps).toEqual({
      label: '',
    })
  })

  it('takes only text an author can translate as starting text', () => {
    const names = Object.keys(kitNames(kit)).filter((key) => key.startsWith('Question.text.'))
    expect(names).toEqual(['Question.text.label'])
  })

  it('KIT-CUST-19: leaves default text and the value of each choice as they are', () => {
    const translated = german({ 'Question.text.label': 'Neu', 'option.size.1': 'Eine Spalte' })
    expect(of(translated, 'Question').defaultProps).toBe(of(kit, 'Question').defaultProps)
    expect(prop(translated, 'Question', 'size').options!.map(({ value }) => value)).toEqual([
      '',
      'small',
      1,
    ])
  })

  it("prefers a component's own key, even one the kit's table does not list", () => {
    const translated = german({
      'property.label': 'Beschriftung',
      'Rating.property.label': 'Sternzeile',
    })
    expect(prop(translated, 'Question', 'label').label).toBe('Beschriftung')
    expect(prop(translated, 'Rating', 'label').label).toBe('Sternzeile')
  })

  it('KIT-CUST-18: does not give a component the shared name where its own words differ', () => {
    const translated = german({ 'property.label': 'Beschriftung', 'option.size.small': 'Klein' })
    expect(prop(translated, 'Trail', 'label').label).toBe('Landmark name')
    expect(prop(translated, 'Trail', 'size').options![0]!.label).toBe('Tiny')
  })

  it('gives no hint to a property that has none, nor the shared key to a hint that is rare', () => {
    const translated = german({ 'hint.label': 'Falsch', 'Question.hint.label': 'Falsch' })
    expect(prop(translated, 'Question', 'label')).not.toHaveProperty('hint')
    expect(prop(translated, 'Rating', 'label').hint).toBe('Shown above the stars.')
  })

  it.each([undefined, '', '  ', 7, null])('KIT-CUST-18: takes %j as a missing name', (name) => {
    const translated = german({ 'component.Rating': name as string })
    expect(of(translated, 'Rating').label).toBe('Rating')
  })

  it('keeps the names of the kit where the table did not arrive', () => {
    const names = undefined as unknown as Record<string, string>
    const translated = withKitNames(kit, { language: 'de', names })
    expect(kitNames(translated)).toEqual(kitNames(kit))
  })
})

describe('the language of a name', () => {
  const languages = (from: Kit): (string | undefined)[] => {
    const size = prop(from, 'Question', 'size')
    return [
      nameLanguage(from, of(from, 'Question'), of(from, 'Question').label),
      nameLanguage(from, size, size.label),
      nameLanguage(from, size, size.hint!),
      ...size.options!.map((option) => nameLanguage(from, option, option.label)),
    ]
  }

  it('is what the kit states', () => {
    expect(new Set(languages(kit))).toEqual(new Set([undefined]))
    expect(new Set(languages({ ...kit, language: 'fr' }))).toEqual(new Set(['fr']))
  })

  it('KIT-CUST-18: is that of the kit it came from for a name left out', () => {
    const names = {
      'component.Question': 'Frage',
      'property.size': 'Größe',
      'option.size.1': 'Eins',
    }
    expect(languages(german(names))).toEqual(['de', 'de', 'en', 'en', 'en', 'de'])
    expect(languages(withKitNames({ ...kit, language: 'fr' }, { language: 'de', names }))).toEqual([
      'de',
      'de',
      'fr',
      'fr',
      'fr',
      'de',
    ])
  })

  it('stays with a name through a second table', () => {
    const austrian = withKitNames(german({ 'property.size': 'Größe' }), {
      language: 'de-AT',
      names: { 'component.Question': 'Frage' },
    })
    expect(languages(austrian)).toEqual(['de-AT', 'de', 'en', 'en', 'en', 'en'])
  })

  it("goes with a definition into another kit, but not onto a host's own label", () => {
    const { components } = german({ 'property.size': 'Größe' })
    const own = { ...components[0]!, label: 'Meine Frage' }
    const mixed: Kit = { id: 'mixed', label: 'Mixed', language: 'de', components: [own] }
    expect(languages(mixed)).toEqual(['de', 'de', 'en', 'en', 'en', 'en'])
  })
})
