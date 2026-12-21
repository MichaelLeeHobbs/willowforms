// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createDocument, indexKit, instantiate, prop } from '@willowforms/core'
import { htmlKit } from '@willowforms/kit-html'
import { muiKit } from '@willowforms/kit-mui'
import { ActionFields } from '../packages/designer/src/panels/ActionFields.js'

for (const kit of [htmlKit, muiKit]) {
  describe(`ACT-AUTH-07: the Set field value box for the ${kit.id} kit`, () => {
    it.each([
      ['a Text area', 'TextArea', {}, 'TEXTAREA'],
      ['a Text field', 'TextField', {}, 'INPUT'],
      ['a Text field with Multiline on', 'TextField', { multiline: prop(true) }, 'TEXTAREA'],
    ])('suits %s', (_what, type, props, tag) => {
      const document = createDocument('Lines', 'lines')
      const node = instantiate(indexKit(kit).get(type)!, document.root)!
      document.root.children = [
        { ...node, key: 'note', props: { ...node.props, label: prop('Note'), ...props } },
      ]
      render(
        <ActionFields
          action={{ type: 'builtin', name: 'setValue', params: { address: 'note' } }}
          document={document}
          kit={kit}
          onChange={() => {}}
        />,
      )
      expect(screen.getByLabelText('Value').tagName).toBe(tag)
    })
  })
}
