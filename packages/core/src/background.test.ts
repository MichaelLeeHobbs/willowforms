import { describe, expect, it } from 'vitest'
import { backgroundImageStyle } from './background.js'

const IMAGE = 'https://example.com/hills.jpg'

describe('backgroundImageStyle', () => {
  it('draws an image source the allowlist accepts, covering the container once, centred', () => {
    expect(backgroundImageStyle({ backgroundImage: IMAGE })).toEqual({
      backgroundImage: 'url("https://example.com/hills.jpg")',
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center',
    })
  })

  it.each([
    ['no image', {}],
    ['an empty image', { backgroundImage: '' }],
    ['a script address', { backgroundImage: 'javascript:alert(1)' }],
    ['an embedded SVG', { backgroundImage: 'data:image/svg+xml;base64,PHN2Zy8+' }],
    ['an image that is not text', { backgroundImage: 5 }],
  ])('draws nothing at all for %s, whatever else is set', (_what, image) => {
    expect(
      backgroundImageStyle({
        ...image,
        backgroundFit: 'tile',
        backgroundPosition: 'left top',
        backgroundOverlay: 'dark',
      }),
    ).toEqual({})
  })

  it('keeps a source that tries to close the url() inside one quoted string', () => {
    const style = backgroundImageStyle({ backgroundImage: 'a.png"), url("https://evil.example/x' })

    expect(style['backgroundImage']).toBe('url("a.png\\"), url(\\"https://evil.example/x")')
  })

  it.each([
    'top',
    'left',
    'right',
    'bottom',
    'left top',
    'right top',
    'left bottom',
    'right bottom',
  ])('places the image at %s', (position) => {
    expect(
      backgroundImageStyle({ backgroundImage: IMAGE, backgroundPosition: position })[
        'backgroundPosition'
      ],
    ).toBe(position)
  })

  it.each([
    ['a position the menu does not offer', 'top left'],
    ['a position carrying a second declaration', 'left; color: red'],
    ['a position that is not text', 5],
  ])('centres the image for %s', (_what, position) => {
    expect(
      backgroundImageStyle({ backgroundImage: IMAGE, backgroundPosition: position })[
        'backgroundPosition'
      ],
    ).toBe('center')
  })

  it.each([
    ['light', 'rgb(255 255 255 / 70%)'],
    ['dark', 'rgb(0 0 0 / 60%)'],
  ])('lays a %s readability overlay over the image', (overlay, colour) => {
    expect(
      backgroundImageStyle({ backgroundImage: IMAGE, backgroundOverlay: overlay })[
        'backgroundImage'
      ],
    ).toBe(`linear-gradient(${colour}, ${colour}), url("https://example.com/hills.jpg")`)
  })

  it.each(['none', 'sepia', 5])('lays no overlay for %j', (overlay) => {
    expect(
      backgroundImageStyle({ backgroundImage: IMAGE, backgroundOverlay: overlay })[
        'backgroundImage'
      ],
    ).toBe('url("https://example.com/hills.jpg")')
  })

  it.each([
    ['cover', 'cover', 'no-repeat'],
    ['contain', 'contain', 'no-repeat'],
    ['tile', 'auto', 'repeat'],
    ['stretch', 'cover', 'no-repeat'],
  ])('sizes a fit of %s as %s, %s', (fit, size, repeat) => {
    const style = backgroundImageStyle({ backgroundImage: IMAGE, backgroundFit: fit })

    expect([style['backgroundSize'], style['backgroundRepeat']]).toEqual([size, repeat])
  })
})
