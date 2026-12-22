// @vitest-environment jsdom

/** The names of the shipped kits, which a host's own tables are keyed by. */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { render } from '@testing-library/react'
import { createDocument, instantiate, kitNames, withKitNames } from '@willowforms/core'
import type { ComponentNode, Kit } from '@willowforms/core'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import { FormRenderer } from '@willowforms/renderer'
import type { RendererKit } from '@willowforms/renderer'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'

const KITS: [string, Kit][] = [
  ['htmlKit', htmlKit],
  ['muiKit', muiKit],
]

/** What a definition holds that no author reads as a name. A new field that is one is not here. */
const NOT_NAMES = new Set([
  ...['id', 'language', 'type', 'group', 'icon', 'dataType', 'multiline', 'events'],
  ...['defaultProps', 'initialProps', 'name', 'editor', 'section', 'requiredUnless', 'value'],
])

function textsIn(value: unknown, where: string): string[] {
  if (typeof value === 'string') return [where + ': ' + value]
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([key, inner]) =>
    NOT_NAMES.has(key) ? [] : textsIn(inner, where + '.' + key),
  )
}

const RENDERERS: Record<string, RendererKit> = { html: htmlRendererKit, mui: muiRendererKit }

describe.each(KITS)('the names of %s', (_name, kit) => {
  /**
   * A line that goes breaks the tables hosts keep: say so in the changelog. A key is made from
   * identifiers, so one whose English takes another meaning keeps its old translation: say that too.
   * A new line only shows in English until they add it.
   */
  it('are the table hosts were promised', () => {
    const promised: unknown = JSON.parse(
      readFileSync(join(import.meta.dirname, 'kit-names.json'), 'utf8'),
    )
    expect(kitNames(kit)).toEqual(promised)
  })

  it('KIT-CUST-17: are every text its definitions show an author', () => {
    const names = Object.fromEntries(Object.keys(kitNames(kit)).map((key) => [key, '名']))
    const { components } = withKitNames(kit, { language: 'ja', names })
    const shown = textsIn(components, 'components')
    expect(shown.length).toBeGreaterThan(200)
    expect(shown.filter((text) => !text.endsWith(': 名'))).toEqual([])
  })

  it('KIT-CUST-20: start a new component in the language of the kit, and leave a saved one alone', () => {
    const names = Object.fromEntries(Object.keys(kitNames(kit)).map((key) => [key, '名']))
    const translated = withKitNames(kit, { language: 'ja', names })
    const drawn = (node: ComponentNode): string => {
      const document = createDocument('Form', 'form')
      document.root.children = [node]
      const { container } = render(
        createElement(FormRenderer, {
          document,
          rendererKit: RENDERERS[translated.id]!,
          data: {},
          onChange: () => undefined,
        }),
      )
      return container.textContent
    }
    const { root } = createDocument('Form', 'form')
    for (const [type, english] of [
      ['TextField', 'Label'],
      ['Heading', 'Heading'],
      ['Button', 'Submit'],
    ] as const) {
      const def = translated.components.find((each) => each.type === type)!
      const added = instantiate(def, root)!
      expect(drawn(added), type).toContain('名')
      expect(drawn(added), type).not.toContain(english)
      expect(drawn({ key: 'saved', type, props: {} }), type).toContain(english)
    }
  })
})
