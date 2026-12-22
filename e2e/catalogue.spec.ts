import type { Locator, Page } from '@playwright/test'

import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode, FormDocument, JsonValue } from '../packages/core/src/index.js'
import { expect, previewForm, test } from './harness.js'

const node = (
  key: string,
  type: string,
  props: Record<string, JsonValue> = {},
  children?: ComponentNode[],
): ComponentNode => ({
  key,
  type,
  props: Object.fromEntries(Object.entries(props).map(([name, value]) => [name, prop(value)])),
  ...(children ? { children } : {}),
})

const formOf = (...children: ComponentNode[]): FormDocument => {
  const document = createDocument('Catalogue', 'catalogue')
  document.root.children = children
  return document
}

const at = (page: Page, key: string): Locator => page.locator(`[data-fs-key="${key}"]`)

const edges = async (
  target: Locator,
): Promise<{ left: number; right: number; top: number; bottom: number }> => {
  const box = await target.boundingBox()
  if (!box) throw new Error('Not drawn')
  return { left: box.x, right: box.x + box.width, top: box.y, bottom: box.y + box.height }
}

const isBelow = async (lower: Locator, upper: Locator): Promise<boolean> =>
  (await edges(lower)).top >= (await edges(upper)).bottom

/** To the right of it, on the same line. */
const isBeside = async (second: Locator, first: Locator): Promise<boolean> => {
  const [a, b] = [await edges(first), await edges(second)]
  return b.left >= a.right && b.top < a.bottom && a.top < b.bottom
}

const EMPHASES = {
  html: { filled: 'solid', outlined: 'outline', bare: 'plain' },
  mui: { filled: 'contained', outlined: 'outlined', bare: 'text' },
}

for (const kit of ['html', 'mui'] as const) {
  test(`CAT-LAY-05, CAT-INP-15: ${kit} sets a Stack and a Button group in a column or a row`, async ({
    page,
  }) => {
    const pair = (key: string, type: string, props: Record<string, JsonValue>): ComponentNode =>
      node(key, type, props, [
        node(key + 'First', 'Button', { text: 'First' }),
        node(key + 'Second', 'Button', { text: 'Second' }),
      ])
    await previewForm(
      page,
      kit,
      formOf(
        pair('stackColumn', 'Stack', { direction: 'column' }),
        pair('stackRow', 'Stack', { direction: 'row' }),
        pair('groupColumn', 'ButtonGroup', { orientation: 'vertical' }),
        pair('groupRow', 'ButtonGroup', { orientation: 'horizontal' }),
      ),
    )
    await expect(at(page, 'groupRowSecond')).toBeVisible()

    for (const container of ['stack', 'group']) {
      const [column, row] = [container + 'Column', container + 'Row']
      expect(await isBelow(at(page, column + 'Second'), at(page, column + 'First')), column).toBe(
        true,
      )
      expect(await isBeside(at(page, row + 'Second'), at(page, row + 'First')), row).toBe(true)
    }
  })

  test(`CAT-LAY-12: ${kit} draws the title and subtitle of a Card above its children`, async ({
    page,
  }) => {
    await previewForm(
      page,
      kit,
      formOf(
        node('card', 'Card', { title: 'Delivery', subtitle: 'Where to send it' }, [
          node('inside', 'Text', { text: 'Weekdays only' }),
        ]),
      ),
    )
    const card = at(page, 'card')
    const inside = card.getByText('Weekdays only')
    await expect(inside).toBeVisible()

    expect(await isBelow(inside, card.getByText('Delivery', { exact: true }))).toBe(true)
    expect(await isBelow(inside, card.getByText('Where to send it', { exact: true }))).toBe(true)
  })

  test(`CAT-DISP-05: ${kit} draws body, small and caption Text at three sizes`, async ({
    page,
  }) => {
    const variants = ['body', 'small', 'caption']
    await previewForm(
      page,
      kit,
      formOf(...variants.map((variant) => node(variant, 'Text', { text: variant, variant }))),
    )
    await expect(at(page, 'caption')).toBeVisible()
    const [body, small, caption] = await Promise.all(
      variants.map((variant) =>
        at(page, variant).evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
      ),
    )

    expect(small).toBeLessThan(body!)
    expect(caption).toBeLessThan(small!)
  })

  test(`CAT-INP-13, KIT-SWAP-07: ${kit} draws a Button filled, outlined or bare, and filled when it does not know the emphasis`, async ({
    page,
  }) => {
    const names = { ...EMPHASES[kit], unknown: 'loud' }
    await previewForm(
      page,
      kit,
      formOf(
        ...Object.entries(names).map(([look, variant]) =>
          node(look, 'Button', { text: 'As ' + look, variant }),
        ),
      ),
    )
    const drawnAs = (look: string): Promise<string> =>
      page.getByRole('button', { name: 'As ' + look, exact: true }).evaluate((button) => {
        const style = getComputedStyle(button)
        const seen = (color: string): boolean => !/, 0\)$/.test(color)
        if (seen(style.backgroundColor)) return 'filled'
        const border = parseFloat(style.borderTopWidth) > 0 && seen(style.borderTopColor)
        return border ? 'outlined' : 'bare'
      })

    for (const look of ['filled', 'outlined', 'bare']) expect(await drawnAs(look)).toBe(look)
    expect(await drawnAs('unknown')).toBe('filled')
  })

  test(`CAT-DISP-13, CAT-DISP-14, CAT-DISP-15: ${kit} draws Progress as a bar or a circle, filled to its percent or running`, async ({
    page,
  }) => {
    const shown: [string, JsonValue, number | 'running'][] = [
      ['below', -20, 0],
      ['part', 40, 0.4],
      ['above', 250, 1],
      ['empty', '', 'running'],
      ['words', 'half', 'running'],
    ]
    await previewForm(
      page,
      kit,
      formOf(
        ...['linear', 'circular'].flatMap((variant) =>
          shown.map(([name, value]) =>
            node(variant + name, 'Progress', { label: variant + ' ' + name, variant, value }),
          ),
        ),
      ),
    )

    for (const variant of ['linear', 'circular'])
      for (const [name, , expected] of shown) {
        const label = variant + ' ' + name
        const progress = page.getByRole('progressbar', { name: label })
        await expect(progress).toBeVisible()
        const drawn = await progress.evaluate((element) => {
          const { offsetWidth: width, offsetHeight: height } = element as HTMLElement
          const whole = element.getBoundingClientRect()
          const ring = element.querySelector('circle')
          const round = ring !== null || getComputedStyle(element).borderTopLeftRadius === '50%'
          const shape = round && width === height ? 'circle' : width > height * 10 ? 'bar' : 'other'
          if (element.getAnimations({ subtree: true }).length > 0)
            return { shape, filled: 'running' as const }
          if (ring) {
            const { strokeDasharray, strokeDashoffset } = getComputedStyle(ring)
            const left = parseFloat(strokeDashoffset) / parseFloat(strokeDasharray)
            return { shape, filled: 1 - left }
          }
          const part = element.querySelector('span')!.getBoundingClientRect()
          return { shape, filled: (part.right - whole.left) / whole.width }
        })

        expect(drawn.shape, label).toBe(variant === 'circular' ? 'circle' : 'bar')
        if (expected === 'running') expect(drawn.filled, label).toBe('running')
        else expect(drawn.filled, label).toBeCloseTo(expected, 2)
      }
  })
}
