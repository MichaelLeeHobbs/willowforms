import { expect, test } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'

for (const kit of ['html', 'mui']) {
  test(`${kit} names an alert's severity to a screen reader without drawing the word`, async ({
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
      ({ json, kitId }) => {
        localStorage.setItem('willowforms.playground.document', json)
        localStorage.setItem('willowforms.playground.kit', kitId)
      },
      { json: JSON.stringify(document), kitId: kit },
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
