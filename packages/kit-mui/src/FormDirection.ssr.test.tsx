import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { prop } from '@willowforms/core'
import type { FormDocument } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'

import { muiRendererKit } from './renderers.js'

const arabic: FormDocument = {
  version: '1',
  id: 'ssr',
  name: 'SSR',
  root: {
    key: 'root',
    type: 'Stack',
    props: {},
    children: [{ key: 'name', type: 'TextField', props: { label: prop('name') } }],
  },
  actions: {},
  languages: [{ code: 'ar', dialect: 'EG', name: 'Arabic', bidi: 'rtl' }],
  defaultLanguage: 'ar-EG',
  translations: {},
  settings: {},
}

describe('a right-to-left form rendered on a server with no host cache', () => {
  it('ships its flipped styles with every page, not only the first', () => {
    const page = (): string =>
      renderToString(
        <FormRenderer
          document={arabic}
          kit={muiRendererKit}
          data={{}}
          onChange={() => undefined}
        />,
      )

    expect(page(), 'the first page').toContain('data-emotion="muirtl')
    expect(page(), 'the second page').toContain('data-emotion="muirtl')
  })
})
