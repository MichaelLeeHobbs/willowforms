import { expect, test } from '@playwright/test'

for (const kit of ['html', 'mui']) {
  test(`A11Y-FORM-24, A11Y-FORM-30: ${kit} moves the keyboard to the top of the step Next or Back opens`, async ({
    page,
  }) => {
    await page.goto('/steps.html?kit=' + kit)
    const position = (at: number): ReturnType<typeof page.getByRole> =>
      page.getByRole('group', { name: 'Step ' + String(at), exact: true })
    const press = async (name: string): Promise<void> => {
      await page.getByRole('button', { name, exact: true }).focus()
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
      await page.keyboard.press('Enter')
    }

    await expect(position(1)).toBeVisible()
    await expect(page.locator('body')).toBeFocused()

    await press('Next')
    await expect(position(2)).toBeFocused()
    await expect(page.getByRole('textbox', { name: 'address 1', exact: true })).toBeInViewport()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('textbox', { name: 'address 1', exact: true })).toBeFocused()
    await expect(position(2)).not.toHaveAttribute('tabindex')

    await press('Back')
    await expect(position(1)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('textbox', { name: 'about 1', exact: true })).toBeFocused()
  })
}
