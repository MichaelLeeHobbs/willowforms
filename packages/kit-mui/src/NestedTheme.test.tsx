// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { THEME_ID, ThemeProvider, createTheme, useTheme } from '@mui/material/styles'
import type { ThemeOptions } from '@mui/material/styles'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDocument, prop } from '@willowforms/core'
import type { ComponentNode, FormDocument } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import type { RendererKit } from '@willowforms/renderer'

import { FormDirection } from './FormDirection.js'
import { muiRendererKit } from './renderers.js'

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.removeAttribute('class')
})

const field = (key: string): ComponentNode => ({
  key,
  type: 'TextField',
  props: { label: prop(key), helperText: prop(key + ' hint') },
  schema: { type: 'string', validations: [] },
})
const agree: ComponentNode = {
  key: 'agree',
  type: 'Checkbox',
  props: { label: prop('Agree') },
  schema: { type: 'boolean', validations: [] },
}

function form(density: string | undefined, children: ComponentNode[]): FormDocument {
  const document = createDocument('Nested theme', 'nested-theme')
  if (density) document.root.props['density'] = prop(density)
  document.root.children = children
  return document
}

const arabic = (document: FormDocument): FormDocument => ({
  ...document,
  languages: [{ code: 'ar', dialect: 'EG', name: 'Arabic', bidi: 'rtl' }],
  defaultLanguage: 'ar-EG',
})

const Form = ({ document }: { document: FormDocument }): ReactNode => (
  <FormRenderer
    document={document}
    rendererKit={muiRendererKit}
    data={{}}
    onChange={() => undefined}
  />
)

const styleOf = (element: Element): CSSStyleDeclaration => getComputedStyle(element)
const input = (key: string): Element =>
  screen.getByRole('textbox', { name: key }).closest('.MuiInputBase-root')!
const hint = (key: string): Element => screen.getByText(key + ' hint')

describe('a host that scopes its colour scheme to a container', () => {
  const theme = createTheme({
    cssVariables: { colorSchemeSelector: 'class' },
    colorSchemes: { light: true, dark: true },
  })

  it.each([
    ['a compact form', form('compact', [field('Name')])],
    ['a comfortable form', form('comfortable', [field('Name')])],
    ['a right-to-left form', arabic(form(undefined, [field('Name')]))],
  ])('keeps its scheme and its variables off the page around %s', (_name, document) => {
    const container = window.document.createElement('div')
    // Spread, because MUI types it only for a program that augments its theme with CSS variables.
    const scoped = { colorSchemeNode: container }
    render(
      <ThemeProvider theme={theme} defaultMode="dark" {...scoped}>
        <Form document={document} />
      </ThemeProvider>,
    )

    expect(container.className).toBe('dark')
    expect(window.document.documentElement.className).toBe('')
    const written = [...window.document.querySelectorAll('style')]
      .map((sheet) => sheet.textContent)
      .join('')
      .split('--mui-palette-primary-main:').length
    // Once for each of the host's two schemes.
    expect(written - 1).toBe(2)
  })
})

describe('a density over a host with its own typography', () => {
  const options: ThemeOptions = {
    typography: { body1: { fontSize: 20 }, caption: { fontSize: 11 } },
  }

  it('leaves the text of a comfortable form as the host sets it', () => {
    render(
      <ThemeProvider theme={createTheme(options)}>
        <Form document={form('comfortable', [field('Name'), agree])} />
      </ThemeProvider>,
    )

    expect(styleOf(input('Name')).fontSize).toBe('20px')
    expect(styleOf(screen.getByText('Agree')).fontSize).toBe('20px')
    expect(styleOf(hint('Name')).fontSize).toBe('11px')
  })

  it('scales a compact form from the host’s text', () => {
    render(
      <ThemeProvider theme={createTheme(options)}>
        <Form document={form('compact', [field('Name'), agree])} />
      </ThemeProvider>,
    )

    expect(styleOf(input('Name')).fontSize).toBe('17.5px')
    expect(styleOf(screen.getByText('Agree')).fontSize).toBe('16.25px')
    expect(styleOf(hint('Name')).fontSize).toBe('11px')
  })

  it('lets a host override win over the compact text', () => {
    render(
      <ThemeProvider
        theme={createTheme({
          components: { MuiInputBase: { styleOverrides: { root: { fontSize: 19 } } } },
        })}
      >
        <Form document={form('compact', [field('Name')])} />
      </ThemeProvider>,
    )

    expect(styleOf(input('Name')).fontSize).toBe('19px')
  })

  it.each(['MuiInputBase', 'MuiOutlinedInput'])(
    "lets a host's own size for the gap in an outline, set on %s, win over the compact one",
    (component) => {
      const theme = createTheme({
        components: {
          [component]: { styleOverrides: { root: { '& legend': { fontSize: 21 } } } },
        },
      })
      render(
        <ThemeProvider theme={theme}>
          <Form document={form('compact', [field('Name')])} />
        </ThemeProvider>,
      )

      expect(styleOf(window.document.querySelector('legend')!).fontSize).toBe('21px')
    },
  )

  it('scales the size a responsive host sets in a media rule', () => {
    const theme = createTheme({
      typography: {
        body1: { fontSize: '1.25rem', '@media (min-width:600px)': { fontSize: '1.5rem' } },
      },
    })
    render(
      <ThemeProvider theme={theme}>
        <Form document={form('compact', [field('Name'), agree])} />
      </ThemeProvider>,
    )
    const css = [...window.document.querySelectorAll('style')]
      .map((sheet) => sheet.textContent)
      .join('')

    expect(css).toContain('@media (min-width:600px){')
    expect(css).toContain('font-size:calc(1.5rem * 0.875)')
    expect(css).toContain('font-size:calc(1.5rem * 0.8125)')
  })

  it('returns a comfortable section of a compact form to the host’s text', () => {
    render(
      <ThemeProvider theme={createTheme(options)}>
        <Form
          document={form('compact', [
            {
              key: 'roomy',
              type: 'Stack',
              props: { density: prop('comfortable') },
              children: [field('Name')],
            },
          ])}
        />
      </ThemeProvider>,
    )

    expect(styleOf(input('Name')).fontSize).toBe('20px')
    expect(screen.getByText('Name', { selector: 'label' }).dataset['shrink']).toBe('false')
  })
})

describe('a density inside another, with a provider in between', () => {
  const section = (density: string): ComponentNode => ({
    key: 'brand',
    type: 'Brand',
    props: {},
    children: [
      { key: 'inner', type: 'Stack', props: { density: prop(density) }, children: [field('Name')] },
    ],
  })
  const Probe = (): ReactNode => {
    const { palette, direction } = useTheme()
    return <output>{palette.primary.main + ' ' + direction}</output>
  }
  const kitWith = (provider: (children: ReactNode) => ReactNode): RendererKit => ({
    ...muiRendererKit,
    renderers: {
      ...muiRendererKit.renderers,
      Brand: ({ children }) => provider(children),
      TextField: Probe,
    },
  })
  const seen = (kit: RendererKit, density: string): string | null => {
    render(
      <FormRenderer
        document={form('compact', [section(density)])}
        rendererKit={kit}
        data={{}}
        onChange={() => undefined}
      />,
    )
    return screen.getByRole('status').textContent
  }

  it.each(['compact', 'comfortable'])('keeps a palette set in between, %s', (density) => {
    const red = createTheme({ palette: { primary: { main: '#ff0000' } } })
    const kit = kitWith((children) => <ThemeProvider theme={red}>{children}</ThemeProvider>)

    expect(seen(kit, density)).toBe('#ff0000 ltr')
  })

  it.each(['compact', 'comfortable'])('keeps a direction set in between, %s', (density) => {
    const kit = kitWith((children) => <FormDirection rtl>{children}</FormDirection>)

    expect(seen(kit, density)).toBe('#1976d2 rtl')
  })
})

describe('a host that scopes its theme beside another library’s', () => {
  it.each([
    ['its styles', createTheme()],
    ['its styles, with CSS variables', createTheme({ cssVariables: true })],
  ])('gets a compact form’s sizes and %s', (_name, theme) => {
    render(
      <ThemeProvider theme={{ [THEME_ID]: theme }}>
        <Form document={form('compact', [field('Name')])} />
      </ThemeProvider>,
    )

    expect(input('Name').classList).toContain('MuiInputBase-sizeSmall')
    expect(styleOf(hint('Name')).marginTop).toBe('2px')
  })
})

it('raises no warning from Material UI when a density or direction nests a plain theme', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  render(
    <ThemeProvider theme={createTheme()}>
      <Form document={arabic(form('compact', [field('Name')]))} />
    </ThemeProvider>,
  )

  expect(error.mock.calls).toEqual([])
  error.mockRestore()
})
