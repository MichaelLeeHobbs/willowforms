// Whether a browser applies a `<style>` element under a content security policy needs a browser.

import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import { STORAGE_KEY } from './harness.js'

const NONCE = 'e2e-style-nonce'

/** Serves the playground as a host with a nonce-based style policy would, header and meta both. */
async function openUnderPolicy(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname === '/',
    async (route) => {
      const response = await route.fetch()
      const html = await response.text()
      if (!html.includes('<head>'))
        throw new Error('The playground page has no <head> to write into.')
      // Without the origin's length and encoding: they describe the body before the meta went in.
      const {
        'content-length': _length,
        'content-encoding': _encoding,
        ...headers
      } = response.headers()
      await route.fulfill({
        status: response.status(),
        body: html.replace('<head>', `<head><meta property="csp-nonce" nonce="${NONCE}" />`),
        headers: { ...headers, 'content-security-policy': `style-src 'self' 'nonce-${NONCE}'` },
      })
    },
  )
  await page.addInitScript((key: string) => {
    window.localStorage.removeItem(key)
  }, STORAGE_KEY)

  await page.goto('/')
  await expect(page.locator('[data-fs-key="root"]')).toBeVisible()
}

const paddingOf = (page: Page, key: string): Promise<string> =>
  page.evaluate((k) => {
    const element = document.querySelector(`[data-fs-key="${k}"]`)
    return element ? getComputedStyle(element).paddingTop : ''
  }, key)

test('the canvas keeps authored styling under a nonce-based style policy', async ({ page }) => {
  await openUnderPolicy(page)

  // A control: without it, a policy that never arrived would pass this test too.
  const unnonced = await page.evaluate(() => {
    const probe = document.createElement('style')
    probe.textContent = 'body { --csp-probe: applied }'
    document.head.append(probe)
    const seen = getComputedStyle(document.body).getPropertyValue('--csp-probe')
    probe.remove()
    return seen
  })
  expect(unnonced, 'the style policy is not in force').toBe('')

  await page.getByRole('tab', { name: 'Tree' }).click()
  await page.locator('[data-fs-tree-row="website"]').click()
  await page.getByRole('tab', { name: 'Style' }).click()
  await page.getByText('Advanced CSS', { exact: true }).click()
  await page.getByLabel('Padding').fill('24px')
  await page.getByLabel('Padding').press('Enter')

  await expect.poll(() => paddingOf(page, 'website')).toBe('24px')

  await page.getByRole('button', { name: 'Preview' }).click()
  await expect(page.getByRole('button', { name: 'Back to editing' })).toBeVisible()
  await expect.poll(() => paddingOf(page, 'website')).toBe('24px')
})
