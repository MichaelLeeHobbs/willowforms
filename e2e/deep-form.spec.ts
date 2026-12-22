// How deep a form a browser tab can draw depends on its stack, so it needs a browser.

import type { Locator } from '@playwright/test'

import { MAX_TREE_DEPTH } from '../packages/core/src/index.js'
import { deepForm } from '../test/deep-form.js'
import { STORAGE_KEY, dragOnto, expect, previewForm, test } from './harness.js'

const LAST = 'field' + String(MAX_TREE_DEPTH)

for (const kit of ['html', 'mui']) {
  test(`${kit}: a form nested to the limit is drawn and answered at its deepest field`, async ({
    page,
  }) => {
    await previewForm(page, kit, deepForm(['Box', 'Card', 'Stack', 'Grid']).document)

    const field = page.locator(`[data-fs-key="${LAST}"] input`)
    await field.fill('Ada')
    await expect(field).toHaveValue('Ada')
  })

  test(`${kit}: repeaters nested to the limit are drawn on the canvas and in the tree`, async ({
    page,
  }) => {
    await page.addInitScript(
      ({ key, text, kitId }) => {
        localStorage.setItem(key, text)
        localStorage.setItem('willowforms.playground.kit', kitId)
      },
      { key: STORAGE_KEY, text: JSON.stringify(deepForm(['Repeater']).document), kitId: kit },
    )
    await page.goto('/')
    await expect(page.locator(`[data-fs-key="${LAST}"]`).first()).toBeAttached()

    await page.getByRole('tab', { name: 'Tree' }).click()
    const row = page.locator(`[data-fs-tree-row="${LAST}"]`)
    await row.click()
    await expect(row).toHaveAttribute('aria-selected', 'true')
  })
}

test('WORK-SHELL-15: a tree drop that would nest too deep says why and moves nothing', async ({
  page,
}) => {
  const { document } = deepForm(['Box'])
  document.root.children?.push({
    key: 'pair',
    type: 'Box',
    props: {},
    children: [{ key: 'held', type: 'Box', props: {}, children: [] }],
  })
  await page.addInitScript(({ key, text }) => localStorage.setItem(key, text), {
    key: STORAGE_KEY,
    text: JSON.stringify(document),
  })
  await page.setViewportSize({ width: 1280, height: 1400 })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Tree' }).click()
  const row = (key: string): Locator => page.locator(`[data-fs-tree-row="${key}"]`)
  await row('pair').click()

  await dragOnto(page, row('pair'), row('level' + String(MAX_TREE_DEPTH - 1)), 'middle')

  await expect(page.getByRole('alert')).toHaveText(
    `pair could not be moved: a form can nest at most ${String(MAX_TREE_DEPTH)} components deep.`,
  )
  await expect(row('pair')).toHaveAttribute('aria-level', '2')
})
