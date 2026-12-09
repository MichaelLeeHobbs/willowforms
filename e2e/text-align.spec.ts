import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

const ALIGNS = ['start', 'center', 'end'] as const

interface Gaps {
  left: number
  right: number
  spare: number
}

const DRAWN_BY = { html: /\bfsh-text\b/, mui: /\bMuiTypography-root\b/ }

for (const kit of ['html', 'mui'] as const) {
  for (const direction of ['ltr', 'rtl'] as const) {
    test(`CAT-DISP-06, LOC-DIR-06: the ${kit} kit aligns Text in a ${direction} form`, async ({
      page,
    }) => {
      const text = (align: string): ComponentNode => ({
        key: align,
        type: 'Text',
        props: { text: prop('Short'), align: prop(align) },
      })
      const formDocument = createDocument('Alignment', 'alignment')
      formDocument.root.children = ALIGNS.map(text)
      await page.addInitScript(
        ({ key, document, kitId }) => {
          localStorage.setItem(key, document)
          localStorage.setItem('willowforms.playground.kit', kitId)
        },
        { key: STORAGE_KEY, document: JSON.stringify(formDocument), kitId: kit },
      )
      await page.goto('/')
      await page.getByRole('button', { name: 'Preview', exact: true }).click()
      const root = page.locator('[data-fs-key="root"]')
      await expect(root).toBeVisible()
      await expect(page.locator('[data-fs-key="start"]')).toHaveClass(DRAWN_BY[kit])
      // As a host page in a right-to-left language sets it.
      await root.evaluate((element, dir) => element.setAttribute('dir', dir), direction)

      const gaps = (align: string): Promise<Gaps> =>
        page.locator(`[data-fs-key="${align}"]`).evaluate((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          const words = range.getBoundingClientRect()
          const box = element.getBoundingClientRect()
          return {
            left: words.left - box.left,
            right: box.right - words.right,
            spare: box.width - words.width,
          }
        })

      const start = direction === 'ltr' ? 'left' : 'right'
      const end = direction === 'ltr' ? 'right' : 'left'
      for (const align of ALIGNS) {
        const measured = await gaps(align)
        // Text that fills its line sits in the same place whatever the alignment.
        expect(measured.spare, align + ' has no room to move').toBeGreaterThan(100)
        if (align === 'start') expect(measured[start], align).toBeLessThan(2)
        if (align === 'end') expect(measured[end], align).toBeLessThan(2)
        if (align === 'center')
          expect(Math.abs(measured.left - measured.right), align).toBeLessThan(2)
      }
    })
  }
}
