import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'

import { sha256Hex } from './digest.js'

const reference = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex')

describe('sha256Hex', () => {
  it.each([
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    ],
  ])('gives the published FIPS 180-4 digest of %j', (text, digest) => {
    expect(sha256Hex(text)).toBe(digest)
  })

  // 55, 56 and 64 bytes are where the length no longer fits the final block.
  it.each([1, 55, 56, 63, 64, 65, 119, 120, 1000])(
    'agrees with node:crypto on a %i-byte input',
    (length) => {
      const text = 'x'.repeat(length)
      expect(sha256Hex(text)).toBe(reference(text))
    },
  )

  it('hashes text as UTF-8, not as UTF-16 code units', () => {
    const text = '[data-fs-key="名前"]{content:"é😀"}'
    expect(sha256Hex(text)).toBe(reference(text))
  })
})
