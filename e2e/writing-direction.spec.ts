import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode, FormDocument } from '../packages/core/src/index.js'

/*
 * The dialect keeps a language's tag apart from its code, and the default is listed second, so a
 * renderer reading the first language instead of the default fails here.
 */
function bilingual(): FormDocument {
  const document = createDocument('Writing direction', 'writing-direction')
  document.languages = [
    { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' },
    { code: 'ar', dialect: 'EG', name: 'العربية', bidi: 'rtl' },
  ]
  document.defaultLanguage = 'ar-EG'
  const field = (key: string): ComponentNode => ({
    key,
    type: 'TextField',
    props: { label: prop(key) },
    schema: { type: 'string', validations: [] },
  })
  document.root.children = [
    {
      key: 'pair',
      type: 'Grid',
      props: { columns: prop(2), gap: prop(16) },
      children: [field('first'), field('second')],
    },
  ]
  return document
}

async function open(page: Page, kit: string): Promise<void> {
  await page.addInitScript(
    ({ doc, kitId }) => {
      localStorage.setItem('willowforms.playground.document', doc)
      localStorage.setItem('willowforms.playground.kit', kitId)
    },
    { doc: JSON.stringify(bilingual()), kitId: kit },
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
}

async function left(target: Locator): Promise<number> {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error('That field was never drawn.')
  return box.x
}

async function expectDirection(page: Page, dir: 'rtl' | 'ltr', lang: string): Promise<void> {
  const root = page.locator('[data-fs-key="root"]')
  await expect(root).toHaveAttribute('dir', dir)
  await expect(root).toHaveAttribute('lang', lang)
  const first = await left(page.locator('[data-fs-key="first"]'))
  const second = await left(page.locator('[data-fs-key="second"]'))
  if (dir === 'rtl') expect(first).toBeGreaterThan(second)
  else expect(first).toBeLessThan(second)
}

for (const kit of ['html', 'mui']) {
  test(`${kit} draws a right-to-left form right to left, in its language, on the canvas and in Preview`, async ({
    page,
  }) => {
    await open(page, kit)
    await expectDirection(page, 'rtl', 'ar-EG')

    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Back to editing' })).toBeVisible()
    await expectDirection(page, 'rtl', 'ar-EG')
  })

  test(`${kit} turns the canvas left to right when it shows a left-to-right language`, async ({
    page,
  }) => {
    await open(page, kit)
    await page.getByLabel('Canvas language', { exact: true }).selectOption('en-US')
    await expectDirection(page, 'ltr', 'en-US')
  })
}
