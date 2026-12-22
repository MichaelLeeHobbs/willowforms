import { expect, test } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import { audit, PIXEL_PNG, previewForm } from './harness.js'

const PICTURE = {
  contentType: 'image/svg+xml',
  body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#2563eb"/></svg>',
}

for (const kit of ['html', 'mui']) {
  test(`${kit}: images and backgrounds load, fit, embed, clear, and undo`, async ({ page }) => {
    const document = createDocument('Image controls', 'images')
    document.root.children = [
      {
        type: 'Box',
        key: 'backdrop',
        props: {},
        children: [
          { type: 'Text', key: 'caption', props: { text: prop('Conference') } },
          { type: 'Image', key: 'art', props: { alt: prop('Community illustration') } },
        ],
      },
    ]
    await page.addInitScript(
      (text) => localStorage.setItem('willowforms.playground.document', text),
      JSON.stringify(document),
    )
    await page.route('**/visual-test.svg', (route) => route.fulfill(PICTURE))
    await page.goto('/')
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    const art = page.locator('[data-fs-key="art"]')
    await art.click()
    const panel = page.getByRole('complementary', { name: 'Component properties' })
    const source = panel.getByLabel(/^Source(?: \(modified\))?$/)
    await source.fill('/visual-test.svg')
    await source.press('Tab')
    await expect
      .poll(() => art.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBe(400)
    await expect(panel.getByRole('img', { name: 'Preview' })).toBeVisible()
    await page.getByRole('tab', { name: 'Style', exact: true }).click()
    await panel.getByLabel(/^Height(?: \(modified\))?$/).fill('100')
    await panel.getByRole('spinbutton', { name: /^Width(?: \(modified\))?$/ }).fill('240')
    await panel.getByLabel(/^Fit(?: \(modified\))?$/).selectOption('contain')
    await expect(art).toHaveCSS('height', '100px')
    await expect(art).toHaveCSS('width', '240px')
    await expect(art).toHaveCSS('object-fit', 'contain')
    await page.getByRole('tab', { name: 'Properties', exact: true }).click()
    await panel
      .getByLabel('Embed an image')
      .setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: PIXEL_PNG })
    await expect(art).toHaveAttribute('src', /^data:image\/png;base64,/)
    await expect
      .poll(() => art.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBe(1)
    await expect(source).toHaveValue('Embedded image')
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(source).toHaveValue('/visual-test.svg')
    await page.getByRole('button', { name: 'Redo', exact: true }).click()
    await panel.getByRole('button', { name: 'Remove image' }).click()
    await expect(art).not.toHaveAttribute('src')
    await source.fill('javascript:alert(1)')
    await source.press('Tab')
    await expect(panel.getByRole('alert')).toContainText('Use an image URL')
    await expect(art).not.toHaveAttribute('src')
    await page.route('**/missing-image.png', (route) => route.abort())
    await source.fill('/missing-image.png')
    await source.press('Tab')
    await expect(panel.getByRole('alert')).toContainText('could not be loaded')
    await source.fill('/visual-test.svg')
    await source.press('Tab')
    await panel.getByLabel('Embed an image').setInputFiles({
      name: 'huge.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
    })
    await expect(panel.getByRole('alert')).toContainText('up to 2 MiB')
    await expect(art).toHaveAttribute('src', '/visual-test.svg')
    await page.getByRole('tab', { name: 'Tree', exact: true }).click()
    await page.getByRole('treeitem', { name: /backdrop/ }).click()
    await page.getByRole('tab', { name: 'Style', exact: true }).click()
    await panel
      .locator('summary')
      .filter({ hasText: /^Background image$/ })
      .click()
    const background = panel.getByLabel(/^Background image(?: \(modified\))?$/)
    await background.fill('/visual-test.svg')
    await background.press('Tab')
    const box = page.locator('[data-fs-key="backdrop"]')
    await expect(box).toHaveCSS('background-image', /visual-test\.svg/)
    await expect(box).toHaveCSS('background-size', 'cover')
    await panel.getByLabel(/^Image fit(?: \(modified\))?$/).selectOption('tile')
    await panel.getByLabel(/^Image position(?: \(modified\))?$/).selectOption('right bottom')
    await panel.getByLabel(/^Readability overlay(?: \(modified\))?$/).selectOption('dark')
    await expect(box).toHaveCSS(
      'background-image',
      /^linear-gradient\(rgba\(0, 0, 0, 0\.6\), rgba\(0, 0, 0, 0\.6\)\), url\(.*visual-test\.svg"\)$/,
    )
    await expect(box).toHaveCSS('background-size', 'auto')
    // Chromium reports the one specified value, not a copy per layer; it applies to both.
    await expect(box).toHaveCSS('background-repeat', 'repeat')
    await expect(box).toHaveCSS('background-position', '100% 100%')
    expect(await audit(page.locator('.fs-panel--right'), { rules: 'all' })).toEqual([])
    await panel.getByRole('button', { name: 'Remove image' }).click()
    await expect(box).toHaveCSS('background-image', 'none')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await expect(art).toHaveAttribute('alt', 'Community illustration')
    await expect
      .poll(() => art.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBe(400)
  })

  test(`CAT-DISP-07, CAT-DISP-08, CAT-DISP-09, CAT-DISP-10: ${kit} draws an Image at its authored size, inside the space it has`, async ({
    page,
  }) => {
    await page.route('**/picture.svg', (route) => route.fulfill(PICTURE))
    const sizes = {
      narrow: { width: 240, height: 0 },
      whole: { width: 0, height: 0 },
      wide: { width: 5000, height: 0 },
      cover: { width: 240, height: 90, fit: 'cover' },
      contain: { width: 240, height: 90, fit: 'contain' },
      fill: { width: 240, height: 90, fit: 'fill' },
    }
    const document = createDocument('Image sizes', 'image-sizes')
    document.root.children = [
      {
        key: 'space',
        type: 'Box',
        props: { padding: prop(0) },
        children: Object.entries(sizes).map(([key, size]) => ({
          key,
          type: 'Image',
          props: {
            src: prop('/picture.svg'),
            alt: prop(key),
            ...Object.fromEntries(Object.entries(size).map(([name, value]) => [name, prop(value)])),
          },
        })),
      },
    ]
    await previewForm(page, kit, document)
    const drawn = async (key: string): Promise<{ width: number; height: number; fit: string }> => {
      const image = page.getByRole('img', { name: key, exact: true })
      await expect
        .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
        .toBe(400)
      return image.evaluate((element) => ({
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
        fit: getComputedStyle(element).objectFit,
      }))
    }
    const space = (await page.locator('[data-fs-key="space"]').boundingBox())!.width
    expect(space, 'the space must differ from the picture and from every authored width').not.toBe(
      400,
    )

    expect(await drawn('narrow')).toMatchObject({ width: 240, height: 120 })
    expect(await drawn('whole')).toMatchObject({ width: space, height: space / 2 })
    expect(await drawn('wide')).toMatchObject({ width: space, height: space / 2 })
    for (const fit of ['cover', 'contain', 'fill'])
      expect(await drawn(fit)).toEqual({ width: 240, height: 90, fit })
  })
}
