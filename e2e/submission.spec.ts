import { expect, test } from '@playwright/test'

const submit = 'Submit application'

test('a failed submit moves focus to the first error, on the step that has it', async ({
  page,
}) => {
  await page.goto('/submission-host.html?example=job-application')
  const next = page.getByRole('button', { name: 'Next' })
  await next.click()
  await next.click()
  await page.getByRole('button', { name: submit }).click()

  await expect(page.getByRole('status')).toHaveText('Please correct the highlighted fields.')
  const fullName = page.locator('[data-fs-key="fullName"] input')
  await expect(fullName).toBeFocused()
  await expect(fullName).toHaveAttribute('aria-invalid', 'true')
})

test('answering one field keeps the other errors on screen', async ({ page }) => {
  await page.goto('/submission-host.html?example=job-application')
  const next = page.getByRole('button', { name: 'Next' })
  await next.click()
  await next.click()
  await page.getByRole('button', { name: submit }).click()

  const alerts = page.getByRole('alert')
  const before = await alerts.count()
  expect(before).toBeGreaterThan(1)
  await page.keyboard.type('A')
  await expect(page.locator('[data-fs-key="fullName"]').getByRole('alert')).toHaveCount(0)
  await expect(alerts).toHaveCount(before - 1)
})

test('a list with too few rows sends focus to its add button', async ({ page }) => {
  await page.goto('/submission-host.html?example=expense-report')
  for (const key of ['employeeName', 'department', 'purpose'])
    await page.locator(`[data-fs-key="${key}"] input`).fill('Answer')
  await page.locator('[data-fs-key="currency"]').getByRole('combobox').click()
  await page.getByRole('option', { name: 'USD' }).click()
  await page.getByRole('button', { name: 'Submit', exact: false }).last().click()

  const list = page.locator('[data-fs-key="expensesList"]')
  await expect(list.getByRole('alert')).toHaveText('Add at least one expense.')
  await expect(list.getByRole('button')).toBeFocused()
  await list.getByRole('button').click()
  await expect(list.getByRole('alert')).toHaveCount(0)
})
