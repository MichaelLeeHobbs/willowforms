import { createDocument, prop } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

test('the HTML kit sizes card and text styles from its own scale, not the host root', async ({
  page,
}) => {
  const document = createDocument('Text sizes', 'text-sizes')
  document.root.children = [
    {
      key: 'card',
      type: 'Card',
      props: { title: prop('Card title'), subtitle: prop('Card subtitle') },
      children: [
        { key: 'body', type: 'Text', props: { text: prop('Body'), variant: prop('body') } },
        { key: 'small', type: 'Text', props: { text: prop('Small'), variant: prop('small') } },
        {
          key: 'caption',
          type: 'Text',
          props: { text: prop('Caption'), variant: prop('caption') },
        },
      ],
    },
  ]
  await page.addInitScript(
    ({ key, text }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', 'html')
    },
    { key: STORAGE_KEY, text: JSON.stringify(document) },
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  const card = page.locator('[data-fs-key="card"]')
  const elements = {
    title: card.locator('.fsh-card__title'),
    subtitle: card.locator('.fsh-card__subtitle'),
    body: card.locator('[data-fs-key="body"]'),
    small: card.locator('[data-fs-key="small"]'),
    caption: card.locator('[data-fs-key="caption"]'),
  }
  const sizes = async (): Promise<Record<keyof typeof elements, number>> => {
    const entries = await Promise.all(
      Object.entries(elements).map(async ([name, element]) => [
        name,
        await element.evaluate((each) => parseFloat(getComputedStyle(each).fontSize)),
      ]),
    )
    return Object.fromEntries(entries) as Record<keyof typeof elements, number>
  }
  const drawn = { title: 18, subtitle: 14, body: 16, small: 14, caption: 13 }

  await expect(elements.caption).toBeVisible()
  expect(await sizes(), 'as the kit draws them').toEqual(drawn)

  await page.addStyleTag({ content: 'html { font-size: 62.5% }' })
  expect(await sizes(), 'under a host root of 10px').toEqual(drawn)

  await page.addStyleTag({
    content:
      '.fsh-screen { --fsh-font-size-lg: 19px; --fsh-font-size-sm: 15px; --fsh-font-size-xs: 12px }',
  })
  expect(await sizes(), 'with the steps overridden').toEqual({
    title: 19,
    subtitle: 15,
    body: 16,
    small: 15,
    caption: 12,
  })

  await page.addStyleTag({ content: '.fsh-screen { --fsh-font-size: 22px }' })
  expect((await sizes()).title, 'a title is never smaller than the base').toBe(22)
})
