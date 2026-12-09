import { createDocument, prop } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

const SEVERITIES = ['info', 'success', 'warning', 'error'] as const

test('the HTML kit draws each alert severity as a visible icon in the stripe colour', async ({
  page,
}) => {
  const document = createDocument('Alerts', 'alerts')
  document.root.children = SEVERITIES.map((severity) => ({
    key: severity,
    type: 'Alert',
    props: { text: prop('A ' + severity + ' notice'), severity: prop(severity) },
  }))
  await page.addInitScript(
    ({ key, text }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', 'html')
    },
    { key: STORAGE_KEY, text: JSON.stringify(document) },
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  const drawn = []
  for (const severity of SEVERITIES) {
    const alert = page.locator(`[data-fs-key="${severity}"]`)
    const icon = alert.locator('svg')
    await expect(icon).toBeVisible()
    drawn.push(
      await alert.evaluate((element) => {
        const svg = element.querySelector('svg')
        if (!svg) throw new Error('no icon')
        const box = svg.getBoundingClientRect()
        return {
          width: box.width,
          height: box.height,
          stroke: getComputedStyle(svg).stroke,
          stripe: getComputedStyle(element).borderInlineStartColor,
          shape: svg.innerHTML,
        }
      }),
    )
  }

  for (const [index, each] of drawn.entries()) {
    const severity = SEVERITIES[index]
    expect(each.width, severity).toBeGreaterThanOrEqual(16)
    expect(each.height, severity).toBeGreaterThanOrEqual(16)
    expect(each.stroke, severity).toBe(each.stripe)
  }
  expect(new Set(drawn.map((each) => each.stripe)).size, 'stripe colours').toBe(4)
  expect(new Set(drawn.map((each) => each.shape)).size, 'icon shapes').toBe(4)
})
