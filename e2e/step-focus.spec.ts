// `:focus`, scrolling, and where focus goes when its element leaves are the browser's own.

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
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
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

  for (const root of ['shadow', 'frame']) {
    test(`A11Y-FORM-30, A11Y-FORM-31: ${kit} keeps the keyboard in a form inside a ${root}`, async ({
      page,
    }) => {
      await page.goto(`/steps.html?root=${root}&kit=${kit}`)
      const form = root === 'frame' ? page.frameLocator('iframe') : page
      const position = (at: number): ReturnType<typeof page.getByRole> =>
        form.getByRole('group', { name: 'Step ' + String(at), exact: true })
      const button = (name: string): ReturnType<typeof page.getByRole> =>
        form.getByRole('button', { name, exact: true })

      await button('Next').press('Enter')
      await expect(position(2)).toBeFocused()
      await button('Next').press('Enter')
      await expect(position(3)).toBeFocused()

      await button('Add Guest').press('Enter')
      await button('Add Guest').press('Enter')
      await expect(button('Remove Guest item 2')).toBeVisible()
      await button('Remove Guest item 1').press('Enter')
      await expect(button('Remove Guest item 2')).toHaveCount(0)
      await expect(button('Remove Guest item 1')).toBeFocused()
      await button('Remove Guest item 1').press('Enter')
      await expect(button('Remove Guest item 1')).toHaveCount(0)
      await expect(button('Add Guest')).toBeFocused()
    })
  }
}
