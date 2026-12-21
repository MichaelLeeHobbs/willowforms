import { describe, expect, it } from 'vitest'
import { MAX_EMBEDDED_IMAGE_BYTES, safeImageSource } from './image.js'

const PNG = Buffer.from('\x89PNG\r\n\x1a\n', 'latin1')

describe('image sources', () => {
  it.each([
    'https://example.com/logo.svg',
    'http://example.com/photo.jpg',
    '/images/logo.svg',
    'image.png',
  ])('accepts %s', (source) => {
    expect(safeImageSource(source)).toBe(source)
  })
  it.each([
    'mailto:a@example.com',
    'tel:123',
    'javascript:alert(1)',
    'java\nscript:alert(1)',
    '//example.com/a.png',
    '\\example.com/a.png',
    'data:image/svg+xml;base64,PHN2Zy8+',
    'data:text/html;base64,PHN2Zy8+',
    'data:image/png;base64,abc',
    'data:image/png;base64,',
    'data:image/png;base64,a===',
    'data:image/png;base64,iVBORw0KGgo=)',
    'data:text/html,data:image/png;base64,iVBORw0KGgo=',
    // PNG bytes from here on, so what refuses each is its declared type or its length.
    'data:image/svg+xml;base64,iVBORw0KGgo=',
    'data:image/bmp;base64,iVBORw0KGgo=',
    'data:text/html;base64,iVBORw0KGgo=',
    'data:image/png;base64,iVBORw0KG',
    'data:image/png;base64,iVBORw0KGgoAAAAAA',
  ])('refuses %s', (source) => {
    expect(safeImageSource(source)).toBeUndefined()
  })
  it.each([
    // A colon later in a relative address names no scheme.
    '/photos/10:30.png',
    'https://example.com/metadata:large.png',
  ])('accepts %s, whose colon comes after the start', (source) => {
    expect(safeImageSource(source)).toBe(source)
  })
  it('refuses a link scheme that merely mentions a web address later on', () => {
    expect(safeImageSource('mailto:a@example.com?body=https://example.com')).toBeUndefined()
  })
  it.each([5, true, null, ['https://example.com/a.png'], { src: 'https://example.com/a.png' }])(
    'refuses a source that is not text: %j',
    (source) => {
      expect(safeImageSource(source)).toBeUndefined()
    },
  )
  it('accepts an embedded image pasted with space around it, without the space', () => {
    const embedded = 'data:image/png;base64,iVBORw0KGgo='

    expect(safeImageSource('  ' + embedded + '\n')).toBe(embedded)
  })
  it('allows exactly the embedded byte budget and refuses one byte more', () => {
    const ofSize = (size: number): string => {
      const bytes = Buffer.alloc(size)
      PNG.copy(bytes)
      return 'data:image/png;base64,' + bytes.toString('base64')
    }
    const source = ofSize(MAX_EMBEDDED_IMAGE_BYTES)
    expect(safeImageSource(source)).toBe(source)
    expect(safeImageSource(ofSize(MAX_EMBEDDED_IMAGE_BYTES + 1))).toBeUndefined()
  })

  const embed = (type: string, bytes: Buffer): string =>
    `data:image/${type};base64,${bytes.toString('base64')}`
  const latin1 = (text: string): Buffer => Buffer.from(text, 'latin1')

  it.each([
    ['PNG', 'png', PNG],
    ['JPEG', 'jpeg', latin1('\xff\xd8\xff\xe0\x00\x10JFIF')],
    ['the shortest JPEG start', 'jpeg', latin1('\xff\xd8\xff')],
    ['GIF87a', 'gif', latin1('GIF87a\x01\x00')],
    ['GIF89a', 'gif', latin1('GIF89a\x01\x00')],
    ['WebP', 'webp', latin1('RIFF\n\r\x00\xffWEBPVP8 ')],
    ['a JPEG labelled PNG, which browsers draw all the same', 'png', latin1('\xff\xd8\xff\xe0')],
  ])('accepts embedded %s data', (_, type, bytes) => {
    const source = embed(type, bytes)
    expect(safeImageSource(source)).toBe(source)
  })

  it.each([
    ['BMP', latin1('BM\x46\x00\x00\x00\x00\x00\x00\x00\x36\x00\x00\x00')],
    ['ICO', latin1('\x00\x00\x01\x00\x01\x00\x10\x10')],
    ['AVIF', latin1('\x00\x00\x00\x20ftypavif\x00\x00')],
    ['TIFF', latin1('II*\x00\x08\x00\x00\x00')],
    ['an SVG', latin1('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ['a RIFF file that is not WebP, a WAV', latin1('RIFF\x24\x00\x00\x00WAVEfmt ')],
    ['a GIF of no known version', latin1('GIF88a\x01\x00')],
    ['a PNG start whose line ending a text transfer rewrote', latin1('\x89PNG\n\x1a\n')],
    ['a PNG start one byte in', Buffer.concat([latin1('\x00'), PNG])],
    ['a GIF start one byte in', latin1('\x00GIF89a')],
    ['a JPEG start one byte in', latin1('\x00\xff\xd8\xff')],
    ['a WebP start one byte in', latin1('\x00RIFF\x00\x00\x00\x00WEBP')],
  ])('SEC-DOCS-05: refuses %s, whichever accepted type it is labelled', (_, bytes) => {
    for (const type of ['png', 'jpeg', 'gif', 'webp']) {
      expect(safeImageSource(embed(type, bytes)), type).toBeUndefined()
    }
  })
})
