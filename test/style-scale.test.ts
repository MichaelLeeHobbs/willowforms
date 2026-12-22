/**
 * The type, spacing and radius scales of `docs/spec/11-theming.md`, held against the two
 * stylesheets. Each list of exceptions must match exactly, so a value that moves onto a step leaves
 * its list too.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { styleRules } from './css.js'

const read = (path: string): string =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')

const SPEC = read('../docs/spec/11-theming.md')

/** The backticked values on the spec's line that starts with `name`. */
function stepsIn(name: string): string[] {
  const line = SPEC.split('\n').find((each) => each.startsWith(name + ':'))
  if (line === undefined) throw new Error('The theming spec has no line starting ' + name)
  // The list is the first sentence; later ones mention values that are not steps.
  return [...(line.split('. ')[0] ?? '').matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? '')
}

const SPACING = /^(?:margin|padding)(?:-|$)|(?:^|-)gap$/

function cornersOf(value: string): string[] {
  const corners: string[] = []
  let depth = 0
  let current = ''
  for (const char of value) {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (depth === 0 && /\s/.test(char)) {
      if (current !== '') corners.push(current)
      current = ''
    } else {
      current += char
    }
  }
  if (current !== '') corners.push(current)
  return corners
}

interface Sheet {
  css: string
  sizeToken: RegExp
  radiusToken: string
  fontSizes: string[]
  spacing: string[]
}

const SHEETS: [name: string, sheet: Sheet][] = [
  [
    'the designer',
    {
      css: read('../packages/designer/src/designer.css'),
      sizeToken: /^--fs-font-size(?:-|$)/,
      radiusToken: '--fs-radius',
      fontSizes: [
        '.fs-toolbar__title calc(var(--fs-font-size-lg) + 1px)',
        '.fs-canvas__notice:not(:empty) calc(var(--fs-font-size-sm) + 1px)',
        // A glyph, not text.
        '.fs-dialog__close calc(var(--fs-font-size-lg) + 2px)',
        '.fs-binding__default calc(var(--fs-font-size-xs) - 1px)',
        '.fs-rules__count calc(var(--fs-font-size-xs) - 1px)',
        '.fs-prop-row label, .fs-prop-row__caption calc(var(--fs-font-size-sm) + 1px)',
      ],
      spacing: [
        '.fs-visually-hidden -1px',
        '.fs-panel__heading 14px',
        // One border short of 8px.
        ':where(.fs-toolbar, .fs-panel, .fs-canvas__bar, .fs-mobile-panels, .fs-add-error) button 7px',
        ':where(.fs-panel) input, :where(.fs-panel) select, :where(.fs-panel) textarea, ' +
          ':where(.fs-toolbar) input, :where(.fs-toolbar, .fs-canvas__bar) select 7px',
        // One border short of 6px.
        '.fs-dialog__actions button, .fs-dialog__file 5px',
        '.fs-palette__preset small 3px',
        // Room above the first component for its selection toolbar.
        '.fs-canvas__surface 40px',
        '.fs-tabs__tab 9px',
        '.fs-actions__event + .fs-actions__event 18px',
        '.fs-drag-label 3px',
        '.fs-selection__toolbar button 3px',
        '.fs-selection__label 1px',
      ],
    },
  ],
  [
    'the HTML kit',
    {
      css: read('../packages/kit-html/src/kit-html.css'),
      sizeToken: /^--fsh-font-size(?:-|$)/,
      radiusToken: '--fsh-radius',
      fontSizes: [],
      spacing: [
        // One border short of 10px.
        '.fsh-button 9px',
        '.fsh-alert__severity -1px',
      ],
    },
  ],
]

describe.each(SHEETS)('the scale of %s', (_name, sheet) => {
  const declarations = styleRules(sheet.css).flatMap((rule) =>
    rule.declarations.map(([property, value]) => ({ selector: rule.selector, property, value })),
  )
  // In any rule: one that moved a step for part of the page would be a second scale.
  const tokens = declarations
    .filter(({ property }) => sheet.sizeToken.test(property))
    .map(({ property, value }) => [property, value])

  it('declares each type step the spec names, at the size the spec gives it', () => {
    const named = [...SPEC.matchAll(/`(--fsh?-font-size[a-z0-9-]*)` \((\d+px)\)/g)]
      .map((match) => [match[1] ?? '', match[2] ?? ''])
      .filter(([token]) => sheet.sizeToken.test(token ?? ''))

    expect(tokens.length).toBeGreaterThan(2)
    expect([...tokens].sort()).toEqual(named.sort())
  })

  it('declares no font size off the type scale beyond the listed ones', () => {
    const steps = new Set([
      ...tokens.map(([token]) => 'var(' + token + ')'),
      'inherit',
      // The form starts from the browser's own size, not the chrome's.
      'initial',
    ])
    const tokenSteps = new Set(tokens.map(([token]) => 'var(' + token + ')'))
    const onScale = (value: string): boolean => {
      const larger = /^max\((.+)\)$/.exec(value)?.[1]
      return larger === undefined
        ? steps.has(value)
        : larger.split(/,\s*/).every((each) => tokenSteps.has(each))
    }
    const sizes = declarations.filter(({ property }) => property === 'font-size')

    expect(sizes.length).toBeGreaterThan(8)
    expect(
      sizes
        .filter(({ value }) => !onScale(value))
        .map(({ selector, value }) => selector + ' ' + value)
        .sort(),
    ).toEqual([...sheet.fontSizes].sort())
  })

  it('sets a font only through the properties checked here', () => {
    const shorthands = declarations.filter(({ property }) => property === 'font')

    expect(shorthands.length).toBeGreaterThan(0)
    expect(shorthands.filter(({ value }) => value !== 'inherit')).toEqual([])
  })

  it('uses only the font weights the spec names', () => {
    const weights = stepsIn('Font weights')
    const used = declarations.filter(({ property }) => property === 'font-weight')

    expect(weights).toHaveLength(2)
    expect(used.length).toBeGreaterThan(2)
    expect(used.filter(({ value }) => !weights.includes(value))).toEqual([])
  })

  it('rounds a corner only from its radius token, or not at all, or fully', () => {
    const shapes = new Set(['0', 'inherit', '50%', '999px', '/'])
    const fromToken = (corner: string): boolean =>
      corner.includes('var(' + sheet.radiusToken) &&
      !/\d[a-z%]/i.test(corner.replace(/var\([^)]*\)/g, ''))
    const radii = declarations.filter(
      ({ property }) => !property.startsWith('--') && property.endsWith('radius'),
    )
    const derived = declarations.filter(({ property }) =>
      property.startsWith(sheet.radiusToken + '-'),
    )

    expect(radii.length).toBeGreaterThan(5)
    expect(
      radii
        .filter(
          ({ value }) => !cornersOf(value).every((each) => shapes.has(each) || fromToken(each)),
        )
        .map(({ selector, value }) => selector + ' ' + value),
    ).toEqual([])
    expect(
      derived
        .filter(({ value }) => !value.includes('var(' + sheet.radiusToken + ')'))
        .map(({ property, value }) => property + ' ' + value),
    ).toEqual([])
  })

  it('declares no margin, padding or gap off the spacing steps beyond the listed ones', () => {
    const steps = stepsIn('Spacing steps')
    const allowed = new Set(['0', 'auto', ...steps, ...steps.map((step) => '-' + step)])
    const lengths = declarations
      .filter(({ property }) => SPACING.test(property))
      .flatMap(({ selector, value }) => value.split(/\s+/).map((length) => ({ selector, length })))

    expect(steps.length).toBeGreaterThan(7)
    expect(lengths.length).toBeGreaterThan(30)
    expect(
      lengths
        .filter(({ length }) => !allowed.has(length))
        .map(({ selector, length }) => selector + ' ' + length)
        .sort(),
    ).toEqual([...sheet.spacing].sort())
  })
})

it('HOST-THM-08: every colour, shadow, typeface and text size the designer draws comes from a token', () => {
  const [, designer] = SHEETS[0]!
  const drawn = styleRules(designer.css).flatMap((rule) =>
    rule.declarations
      .filter(([property]) => !property.startsWith('--'))
      .map(([property, value]) => ({ property, value, text: rule.selector + ' ' + value })),
  )
  const literalColour = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|white|black)\b/i
  const withoutTokens = (value: string): string =>
    value.replace(/var\((?:[^()]|\([^()]*\))*\)/g, '')
  const fonts = drawn.filter(({ property }) => /^font-(?:size|family)$/.test(property))

  expect(fonts.length).toBeGreaterThan(20)
  expect(
    fonts
      // The canvas starts the form from the browser's own font, not the chrome's.
      .filter(
        ({ value }) => !/^(?:inherit|initial)$/.test(value) && !value.includes('var(--fs-font'),
      )
      .map(({ text }) => text),
  ).toEqual([])
  expect(
    drawn.filter(({ value }) => literalColour.test(withoutTokens(value))).map(({ text }) => text),
  ).toEqual([])
})

it('gives each heading level of the HTML kit the step the spec names, or the base if larger', () => {
  const named = [...SPEC.matchAll(/^\| Heading level (\d) .*`(--fsh-font-size-\w+)`/gm)]
    .map((match) => [
      '.fsh-heading:where(h' + match[1] + ')',
      'max(var(' + match[2] + '), var(--fsh-font-size))',
    ])
    .sort()
  const sized = styleRules(read('../packages/kit-html/src/kit-html.css'))
    .filter(({ selector }) => selector.includes('.fsh-heading'))
    .flatMap(({ selector, declarations }) =>
      declarations
        .filter(([property]) => property === 'font-size')
        .map(([, value]) => [selector, value]),
    )

  expect(named).toHaveLength(4)
  expect(sized.sort()).toEqual([['.fsh-heading', 'var(--fsh-font-size)'], ...named])
})
