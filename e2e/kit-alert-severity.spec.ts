import { createDocument, prop } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

for (const kit of ['html', 'mui']) {
  test(`A11Y-FORM-28: ${kit} names an alert's severity to a screen reader without drawing the word`, async ({
    page,
  }) => {
    const document = createDocument('Alerts', 'alerts')
    document.root.children = [
      {
        key: 'notice',
        type: 'Alert',
        props: { title: prop('Doors'), text: prop('Open at nine.'), severity: prop('warning') },
      },
    ]
    await page.addInitScript(
      ({ key, json, kitId }) => {
        localStorage.setItem(key, json)
        localStorage.setItem('willowforms.playground.kit', kitId)
      },
      { key: STORAGE_KEY, json: JSON.stringify(document), kitId: kit },
    )
    await page.goto('/')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()

    const alert = page.getByRole('note')
    await expect(alert).toContainText('Doors')
    const word = alert.getByText('Warning', { exact: true })
    await expect(word).toHaveCount(1)
    const box = await word.boundingBox()
    if (!box) throw new Error('the severity word is not in the layout at all')
    expect(box.width).toBeLessThanOrEqual(1)
    expect(box.height).toBeLessThanOrEqual(1)
    expect(await word.evaluate((element) => getComputedStyle(element).clipPath)).toBe('inset(50%)')
  })
}
