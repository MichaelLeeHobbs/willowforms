import { expect, test } from '@playwright/test'
import { STORAGE_KEY } from './harness.js'

test('preserves an unreadable saved draft and explains that local saving is paused', async ({
  page,
}) => {
  await page.addInitScript((key) => localStorage.setItem(key, '{broken draft'), STORAGE_KEY)
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Local saving is paused to preserve it')
  await page.getByRole('tab', { name: 'Settings' }).click()
  await page.getByRole('textbox', { name: 'Form name' }).fill('Recovery session')
  await expect(page.getByRole('heading', { name: 'Recovery session' })).toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe('{broken draft')
})

test('discards an unreadable saved draft on request and saves the design on screen', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate((key) => localStorage.setItem(key, '{broken draft'), STORAGE_KEY)
  await page.reload()
  await page.getByRole('tab', { name: 'Settings' }).click()
  const name = page.getByRole('textbox', { name: 'Form name' })
  await name.fill('Recovery session')
  await name.press('Enter')

  await page.getByRole('button', { name: 'Discard saved draft and resume saving' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  const note = page.getByRole('status').filter({ hasText: 'Design saved in this browser' })
  await expect(note).toBeFocused()
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled()

  await page.reload()
  await page.getByRole('tab', { name: 'Settings' }).click()
  await expect(name).toHaveValue('Recovery session')
})

test('says that resetting an example discards the saved draft it could not load', async ({
  page,
}) => {
  await page.goto('/?example=customer-feedback')
  const reset = page.getByRole('button', { name: 'Reset example', exact: true })
  const confirmation = page.getByRole('dialog', { name: 'Reset this example?' })
  const warning = 'This also discards the saved draft that could not be loaded'
  await reset.click()
  await expect(confirmation).not.toContainText(warning)

  await page.evaluate(
    (key) => localStorage.setItem(key, '{broken draft'),
    STORAGE_KEY + '.customer-feedback',
  )
  await page.reload()
  await reset.click()
  await expect(confirmation).toContainText(warning)
})

test('neither saves edits to the component catalogue nor says it does', async ({ page }) => {
  await page.goto('/?example=catalogue')
  await page.getByRole('tab', { name: 'Settings' }).click()
  const name = page.getByRole('textbox', { name: 'Form name' })
  await name.fill('Changed catalogue')
  await name.press('Enter')
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled()
  await expect(page.getByText('Edits on this page are not kept')).toBeVisible()
  expect(
    await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY + '.catalogue'),
  ).toBeNull()
})

test('reports failed local writes while keeping the form editable', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    }
  })
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Local saving is unavailable')
  await page.getByRole('tab', { name: 'Settings' }).click()
  await page.getByRole('textbox', { name: 'Form name' }).fill('Unsaved changes')
  await page.getByRole('button', { name: 'JSON', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Form document JSON' })).toHaveValue(
    /Unsaved changes/,
  )
})
