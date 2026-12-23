import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import { formOf, previewForm } from './harness.js'

const question = (key: string): ComponentNode => ({
  key,
  type: 'TextField',
  props: { label: prop(key) },
  schema: { type: 'string', validations: [{ key: 'required' }] },
})

const checkingLink = (href: string, props: ComponentNode['props'] = {}): ComponentNode => ({
  key: 'go',
  type: 'Link',
  props: { text: prop('Go'), href: prop(href), ...props },
  events: { onClick: [{ type: 'builtin', name: 'validate', params: {} }] },
})

/**
 * Puts the designer far below the top of the page, and two places far below it: one takes focus and
 * one cannot. A link to the top scrolls the page and leaves focus alone.
 */
async function addPlaces(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('afterbegin', '<div style="height: 1500px"></div>')
    document.body.insertAdjacentHTML(
      'beforeend',
      '<p id="text" style="margin-top: 1500px">A place</p><button id="button">A button</button>',
    )
  })
}

/** Does what makes the browser move within the page, and waits until it has. */
async function movedBy(page: Page, act: () => Promise<void>): Promise<void> {
  await page.evaluate(() => {
    const followed = new Promise((resolve) => {
      window.addEventListener('popstate', resolve, { once: true })
    })
    Object.assign(window, { followed })
  })
  await act()
  await page.evaluate(async () => {
    await (window as unknown as { followed: Promise<void> }).followed
    for (let frame = 0; frame < 3; frame += 1)
      await new Promise((resolve) => requestAnimationFrame(resolve))
  })
}

const follow = (link: Locator, how: 'click' | 'Enter'): Promise<void> =>
  movedBy(link.page(), () => (how === 'click' ? link.click() : link.press('Enter')))

for (const kit of ['html', 'mui']) {
  test(`${kit}: button emphasis survives switching kits`, async ({ page }) => {
    const document = createDocument('Button styles', 'button-styles')
    document.root.children = ['solid', 'contained', 'outline', 'outlined', 'plain', 'text'].map(
      (variant) => ({
        key: variant,
        type: 'Button',
        props: { text: prop(variant), variant: prop(variant) },
      }),
    )
    await page.addInitScript(
      (document) => localStorage.setItem('willowforms.playground.document', document),
      JSON.stringify(document),
    )
    await page.goto('/')
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const form = page.locator('[data-fs-key="root"]')
    for (const variant of ['solid', 'contained'])
      await expect(form.getByRole('button', { name: variant, exact: true })).not.toHaveCSS(
        'background-color',
        'rgba(0, 0, 0, 0)',
      )
    for (const variant of ['outline', 'outlined', 'plain', 'text']) {
      const button = form.getByRole('button', { name: variant, exact: true })
      await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      if (variant === 'outline' || variant === 'outlined')
        await expect(button).toHaveCSS('border-top-width', '1px')
    }
  })

  test(`${kit}: example buttons validate answers and simulate submission without a request`, async ({
    page,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST') requests.push(request.url())
    })
    await page.goto('/?example=customer-feedback')
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const canvas = page.getByRole('main', { name: 'Form canvas' })
    const form = canvas.locator('[data-fs-key="root"]')
    const status = canvas.getByRole('status')
    await form.getByRole('button', { name: 'Send feedback', exact: true }).click()
    await expect(status).toHaveText('Check 1 field before submitting.')
    await expect(
      form.getByRole('radiogroup', { name: 'How was your experience?' }),
    ).toHaveAttribute('aria-invalid', 'true')
    await form.getByRole('radio', { name: 'Good', exact: true }).check()
    await expect(status).toBeEmpty()
    await form.getByRole('button', { name: 'Check answers', exact: true }).click()
    await expect(status).toHaveText('All answers are valid.')
    await form.getByRole('checkbox', { name: 'I would like someone to follow up' }).check()
    await form.getByRole('button', { name: 'Check answers', exact: true }).click()
    await expect(form.getByRole('textbox', { name: 'Email', exact: true })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    await form.getByRole('textbox', { name: 'Email', exact: true }).fill('reader@example.com')
    await form.getByRole('button', { name: 'Send feedback', exact: true }).click()
    await expect(status).toHaveText('Form is valid. Submission simulated; no data was sent.')
    expect(requests).toEqual([])
    await canvas.getByRole('button', { name: 'Clear data', exact: true }).click()
    await expect(status).toBeEmpty()
    await form.getByRole('button', { name: 'Send feedback', exact: true }).click()
    await expect(status).toHaveText('Check 1 field before submitting.')
  })

  test(`${kit}: PREV-RUN-36: a refused submit brings the first error into view and focuses it`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 500 })
    await page.goto('/?example=expense-report')
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const form = page.getByRole('main', { name: 'Form canvas' }).locator('[data-fs-key="root"]')
    const submit = form.getByRole('button', { name: 'Submit expenses', exact: true })
    const first = form.locator('[aria-invalid="true"]').first()
    await submit.scrollIntoViewIfNeeded()

    await submit.click()

    await expect(first).toBeFocused()
    await expect(first).toBeInViewport()
    await expect(submit).not.toBeInViewport()
  })

  for (const how of ['click', 'Enter'] as const) {
    for (const place of ['text', 'button', 'top']) {
      test(`${kit}: PREV-RUN-36: a link to #${place} within the page, followed by ${how}, leaves focus on the first error`, async ({
        page,
      }) => {
        await previewForm(page, kit, formOf(question('name'), checkingLink('#' + place)))
        await addPlaces(page)
        const form = page.locator('[data-fs-key="root"]')
        const link = form.getByRole('link', { name: 'Go' })
        const first = form.getByRole('textbox', { name: 'name' })

        // Twice, because the second leads to the address the page already has.
        for (const _press of [1, 2]) {
          await follow(link, how)
          expect(await first.evaluate((input) => input === document.activeElement)).toBe(true)
          // Not all of it: WebKit scrolls to a whole pixel, which can leave a sliver outside.
          await expect(first).toBeInViewport({ ratio: 0.9 })
          expect(new URL(page.url()).hash).toBe('#' + place)
        }

        await first.fill('Mira')
        await follow(link, how)
        if (place === 'top') expect(await page.evaluate(() => window.scrollY)).toBe(0)
        else await expect(page.locator('#' + place)).toBeInViewport()
        expect(await first.evaluate((input) => input === document.activeElement)).toBe(false)
      })
    }
  }

  test(`${kit}: PREV-RUN-36: Back after a button that found an error leaves focus where the author put it`, async ({
    page,
  }) => {
    const { events } = checkingLink('')
    await previewForm(
      page,
      kit,
      formOf(question('name'), {
        key: 'check',
        type: 'Button',
        props: { text: prop('Check') },
        events: events!,
      }),
    )
    await addPlaces(page)
    await page.evaluate(() => history.pushState(null, '', '#text'))
    await page.getByRole('button', { name: 'Check', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'name' })).toBeFocused()

    // The browser's own Back button gives the page no key and no press.
    await movedBy(page, async () => {
      await page.evaluate(() => {
        document.getElementById('button')?.focus()
        history.back()
      })
    })

    expect(new URL(page.url()).hash).toBe('')
    await expect(page.locator('#button')).toBeFocused()
  })

  test(`${kit}: PREV-RUN-14: a link within the page whose check changes the step leaves focus on the step switcher`, async ({
    page,
  }) => {
    const onStep = (name: string, ...children: ComponentNode[]): ComponentNode => ({
      key: name,
      type: 'Step',
      props: { title: prop(name) },
      children,
      renderWhen: {
        kind: 'condition',
        condition: {
          op: 'eq',
          left: { kind: 'context', path: 'step' },
          right: { kind: 'literal', value: name },
        },
      },
    })
    await previewForm(
      page,
      kit,
      formOf(onStep('one', question('name')), onStep('two', checkingLink('#text'))),
    )
    await addPlaces(page)
    const step = page.getByRole('combobox', { name: 'Step', exact: true })
    await step.selectOption({ label: 'two' })

    await follow(page.getByRole('link', { name: 'Go' }), 'click')

    await expect(step).toHaveValue('"one"')
    expect(await step.evaluate((select) => select === document.activeElement)).toBe(true)
    await expect(step).toBeInViewport({ ratio: 0.9 })
  })

  test(`${kit}: PREV-RUN-36: a link to a new tab opens it and focuses the first error`, async ({
    page,
  }) => {
    await previewForm(
      page,
      kit,
      formOf(question('name'), checkingLink('#text', { target: prop('blank') })),
    )
    const opened = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Go' }).click()
    await (await opened).waitForURL(/#text$/)
    await expect(page.getByRole('textbox', { name: 'name' })).toBeFocused()
    expect(new URL(page.url()).hash).toBe('')
  })

  test(`${kit}: submitting from the last page checks earlier pages and keeps answers`, async ({
    page,
  }) => {
    await page.goto('/?example=job-application')
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const canvas = page.getByRole('main', { name: 'Form canvas' })
    const form = canvas.locator('[data-fs-key="root"]')
    const submit = form.getByRole('button', { name: 'Submit application', exact: true })
    await expect(submit).toHaveCount(0)
    const step = canvas.getByRole('combobox', { name: 'Step', exact: true })
    await step.selectOption({ label: 'Practical details' })
    await form.getByRole('checkbox', { name: 'You may contact me about this application' }).check()
    await submit.click()
    await expect(step).toHaveValue(JSON.stringify('About you'))
    await expect(form.getByRole('textbox', { name: 'Full name', exact: true })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    await expect(canvas.getByRole('status')).toHaveText('Check 3 fields before submitting.')
    await form.getByRole('textbox', { name: 'Full name', exact: true }).fill('Mira Ashvale')
    await form.getByRole('textbox', { name: 'Email', exact: true }).fill('reader@example.com')
    const role = form.getByRole('combobox', { name: 'Role', exact: true })
    if (kit === 'html') await role.selectOption({ label: 'Software engineer' })
    else {
      await role.click()
      await page.getByRole('option', { name: 'Software engineer', exact: true }).click()
    }
    await step.selectOption({ label: 'Practical details' })
    await expect(
      form.getByRole('checkbox', { name: 'You may contact me about this application' }),
    ).toBeChecked()
    await submit.click()
    await expect(canvas.getByRole('status')).toHaveText(
      'Form is valid. Submission simulated; no data was sent.',
    )
  })
}
