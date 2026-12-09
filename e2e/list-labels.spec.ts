import { createDocument, prop } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

test('at the narrowest pane, translating breadcrumb labels takes the whole row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  const document = createDocument('Trail', 'trail')
  document.languages.push({ code: 'fr', dialect: 'CA', name: 'French', bidi: 'ltr' })
  document.root.children = [
    {
      key: 'trail',
      type: 'Breadcrumbs',
      props: { items: prop([{ label: 'Home', href: '/' }, { label: 'Profile' }]) },
    },
  ]
  await page.addInitScript(
    ({ key, text }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', 'html')
    },
    { key: STORAGE_KEY, text: JSON.stringify(document) },
  )
  await page.goto('/')
  await page.getByRole('separator', { name: 'Resize Component properties' }).press('Home')
  const panel = page.locator('aside.fs-panel--right')
  await expect(panel).toHaveCSS('width', '240px')
  await page.getByRole('tab', { name: 'Tree', exact: true }).click()
  await page.locator('[data-fs-tree-row="trail"]').click()

  const toggle = panel.getByRole('checkbox', { name: 'Translate each label in Items' })
  await toggle.scrollIntoViewIfNeeded()
  await toggle.check()
  // `page`, not `panel`: `has` resolves its locator inside each row.
  const row = panel.locator('.fs-prop-row').filter({
    has: page.getByRole('checkbox', { name: 'Translate each label in Items' }),
  })
  await expect(row).toHaveClass(/fs-prop-row--wide/)

  const french = row.getByRole('group', { name: '2. Profile' }).getByLabel('French')
  await french.scrollIntoViewIfNeeded()
  const [field, whole] = [await french.boundingBox(), await row.boundingBox()]
  if (!field || !whole) throw new Error('the row or its field has no box')
  // Past the 96px label column: the field is not squeezed into the control column.
  expect(field.width).toBeGreaterThan(whole.width - 96)
  expect(field.x + field.width).toBeLessThanOrEqual(whole.x + whole.width + 0.5)
})
