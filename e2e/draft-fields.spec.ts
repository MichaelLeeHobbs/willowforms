import { createDocument } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

test('the click that leaves an edited Parameters box still presses the button it lands on', async ({
  page,
}) => {
  const document = createDocument('Drafts', 'drafts')
  document.actions = { prepare: { name: 'prepare', body: '', params: { id: 1 } } }
  await page.addInitScript(([key, text]) => localStorage.setItem(key, text), [
    STORAGE_KEY,
    JSON.stringify(document),
  ] as const)
  await page.goto('/')
  await page.getByRole('tab', { name: 'Settings', exact: true }).click()

  await page.getByLabel('Default parameters', { exact: true }).fill('{ "id":   2 }')
  await page.getByRole('button', { name: 'Remove prepare', exact: true }).click()

  await expect(page.getByLabel('Default parameters', { exact: true })).toHaveCount(0)
})

test('a refused size says so under the number and its unit, which stay side by side', async ({
  designer,
}) => {
  const { page } = designer
  await designer.select('email')
  await designer.openTab('Style')
  const size = page.getByLabel('Text size', { exact: true })
  const unit = page.getByLabel('Text size unit', { exact: true })
  // Focusing a field the pane cuts off scrolls it into view, which is not the message moving it.
  await size.scrollIntoViewIfNeeded()
  const before = [await size.boundingBox(), await unit.boundingBox()]

  await size.fill('-4')
  await size.press('Tab')

  const alert = page.getByRole('alert').filter({ hasText: 'Enter a valid size.' })
  await expect(alert).toBeVisible()
  expect([await size.boundingBox(), await unit.boundingBox()]).toEqual(before)
  const bottom = before[0]!.y + before[0]!.height
  expect((await alert.boundingBox())!.y).toBeGreaterThanOrEqual(bottom)
})
