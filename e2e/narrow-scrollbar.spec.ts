// Headless Chromium hides scrollbars, and here one has to take width.

import { expect, fillWindow, previewForm, test } from './harness.js'

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

test('WORK-NARR-01: the designer’s own scrollbar does not tip a 960 pixel Preview between layouts', async ({
  page,
  browserName,
}) => {
  // Short enough that the wide layout scrolls and the narrow one does not.
  await page.setViewportSize({ width: 960, height: 340 })
  await previewForm(page, 'html', {
    version: '1',
    id: 'short',
    name: 'Short window',
    root: { key: 'root', type: 'Screen', props: {} },
  })
  await fillWindow(page)

  const seen = await page.locator('.fs-shell').evaluate(async (shell: HTMLElement) => {
    const layouts: string[] = []
    let bar = 0
    for (let frame = 0; frame < 30; frame += 1) {
      await new Promise((next) => requestAnimationFrame(next))
      layouts.push(shell.querySelector('.fs-more__open') ? 'one row' : 'wide')
      bar = Math.max(bar, shell.offsetWidth - shell.clientWidth)
    }
    return { width: shell.offsetWidth, bar, layouts: [...new Set(layouts.slice(5))] }
  })
  test.skip(browserName !== 'chromium' && seen.bar === 0, 'Its scrollbars take no width here.')
  expect(seen.width).toBe(960)
  expect(seen.bar).toBeGreaterThan(0)
  expect(seen.layouts).toEqual(['wide'])
})
