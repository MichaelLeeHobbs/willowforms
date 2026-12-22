import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import { renderToString } from 'react-dom/server'
import { StyledEngineProvider } from '@mui/material/styles'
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

describe('a right-to-left form rendered on a server', () => {
  it('ships its flipped styles with every page, not only the first', () => {
    const page = (): string =>
      renderToString(
        <FormRenderer
          document={arabic}
          rendererKit={muiRendererKit}
          data={{}}
          onChange={() => undefined}
        />,
      )

    expect(page(), 'the first page').toContain('data-emotion="muirtl')
    expect(page(), 'the second page').toContain('data-emotion="muirtl')
  })

  it('ships them with every page when the host keeps one cache across requests', () => {
    const host = createCache({ key: 'css' })
    const page = (): string =>
      renderToString(
        <CacheProvider value={host}>
          <FormRenderer
            document={arabic}
            rendererKit={muiRendererKit}
            data={{}}
            onChange={() => undefined}
          />
        </CacheProvider>,
      )
    const sheets = (html: string): number => html.split('data-emotion="muirtl').length - 1

    const first = sheets(page())
    expect(first).toBeGreaterThan(0)
    expect(sheets(page())).toBe(first)
  })
})

describe('a server host that puts Material UI in a cascade layer', () => {
  const english: FormDocument = {
    ...arabic,
    languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en-US',
  }
  const page = (document: FormDocument): string =>
    renderToString(
      <StyledEngineProvider enableCssLayer>
        <FormRenderer
          document={document}
          rendererKit={muiRendererKit}
          data={{}}
          onChange={() => undefined}
        />
      </StyledEngineProvider>,
    )

  it('HOST-THM-17: layers a right-to-left form under the host', () => {
    expect(page(arabic)).toMatch(/data-emotion="muirtl[^"]*">@layer muis*{/)
  })

  it("leaves a later page's host-direction styles under the host's own selectors", () => {
    page(arabic)
    const later = page(english)

    expect(later, 'the later page drew no layered host styles').toContain('@layer mui')
    expect(later).not.toContain('muirtl')
  })
})
