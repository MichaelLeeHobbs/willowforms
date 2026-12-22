import { StrictMode, useState } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import { StyledEngineProvider, ThemeProvider, createTheme } from '@mui/material/styles'
import rtlPlugin from '@mui/stylis-plugin-rtl'
import { prefixer } from 'stylis'
import { applyChange, createDocument, languageTag, prop } from '@willowforms/core'
import type { FormData, FormDocument, Language } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import { muiRendererKit } from '@willowforms/kit-mui'

/*
 * A host page set up as https://mui.com/material-ui/customization/right-to-left/ describes, or
 * left to right, around a form in the other direction: `?host=rtl` holds an English form and
 * `?host=ltr` an Arabic one. `?host=layered` puts MUI in a cascade layer below the host's
 * `utilities` layer, as https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4/ sets up,
 * around an English and an Arabic form, and `?host=layered-modular` adds `modularCssLayers`.
 */

const ENGLISH: Language = { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }
const ARABIC: Language = { code: 'ar', dialect: 'EG', name: 'العربية', bidi: 'rtl' }

function formIn(language: Language): FormDocument {
  const document = createDocument('Writing direction', 'direction-host')
  document.languages = [language]
  document.defaultLanguage = languageTag(language)
  document.root.children = [
    {
      key: 'first',
      type: 'TextField',
      props: { label: prop('first') },
      schema: { type: 'string', validations: [] },
    },
    {
      key: 'choice',
      type: 'Select',
      props: { label: prop('choice'), options: prop(['one', 'two']) },
      schema: { type: 'string', validations: [] },
    },
  ]
  return document
}

function Form({ document }: { document: FormDocument }): ReactNode {
  const [data, setData] = useState<FormData>({})
  return (
    <FormRenderer
      document={document}
      rendererKit={muiRendererKit}
      data={data}
      onChange={(address, value) => setData((current) => applyChange(current, address, value))}
    />
  )
}

const hostKind = new URLSearchParams(window.location.search).get('host')
const rtlHost = hostKind === 'rtl'
const container = window.document.getElementById('host')
if (!container) throw new Error('Missing #host')

// Material UI 7.0 and 7.1 do not know the option, and this page is typechecked against them too.
const LAYERED_THEME = { modularCssLayers: hostKind === 'layered-modular' } as object

let page: ReactNode
if (hostKind === 'layered' || hostKind === 'layered-modular') {
  const hostStyles = window.document.createElement('style')
  hostStyles.textContent =
    '@layer theme, base, mui, components, utilities;' +
    '@layer utilities { .MuiInputBase-input { padding-top: 3px; } }'
  window.document.head.prepend(hostStyles)
  page = (
    <StyledEngineProvider enableCssLayer>
      <ThemeProvider theme={createTheme(LAYERED_THEME)}>
        <Form document={formIn(ENGLISH)} />
        <Form document={formIn(ARABIC)} />
      </ThemeProvider>
    </StyledEngineProvider>
  )
} else if (rtlHost) {
  window.document.documentElement.dir = 'rtl'
  page = (
    <CacheProvider value={createCache({ key: 'muirtl', stylisPlugins: [prefixer, rtlPlugin] })}>
      <ThemeProvider theme={createTheme({ direction: 'rtl' })}>
        <Form document={formIn(ENGLISH)} />
      </ThemeProvider>
    </CacheProvider>
  )
} else {
  page = <Form document={formIn(ARABIC)} />
}

createRoot(container).render(<StrictMode>{page}</StrictMode>)
