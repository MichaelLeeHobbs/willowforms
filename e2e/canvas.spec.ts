// Needs real layout: jsdom gives every rectangle zero size.

import { prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import {
  TALL,
  applyDocument,
  dragFrom,
  dragOnto,
  dragOver,
  expect,
  formOf,
  openForm,
  stableBox,
  test,
} from './harness.js'

test('BUILD-SEL-23: clicking a component on the canvas selects it and shows its properties', async ({
  designer,
}) => {
  await designer.node('email').click()

  const frame = designer.page.locator('.fs-selection--active')
  await expect(frame).toBeVisible()
  await expect(designer.page.locator('.fs-selection__label')).toHaveText('Text field')
  await expect(designer.page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue(
    'email',
  )
})

for (const kit of ['mui', 'html']) {
  test(`BUILD-SEL-03: clicking a checkbox on the ${kit} canvas selects it and does not tick it`, async ({
    designer,
  }) => {
    const { page } = designer
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    const box = designer.node('subscribe').getByRole('checkbox')
    // MUI draws its own box over an invisible input.
    const target = await dragFrom(box)
    const center = { x: target.x + target.width / 2, y: target.y + target.height / 2 }

    await page.mouse.click(center.x, center.y)
    await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue('subscribe')
    await expect(box).not.toBeChecked()

    await designer.node('subscribe').getByText('Send me occasional product updates').click()
    await expect(box).not.toBeChecked()

    // The control: the same click ticks it in Preview.
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await box.click()
    await expect(box).toBeChecked()
  })
}

test('BUILD-PAL-15: a palette click puts a question ahead of the Send button', async ({
  designer,
}) => {
  const before = await designer.rootChildren()
  expect(before.at(-1)).toBe('submit')

  await designer.openTab('Components')
  await designer.page.getByRole('button', { name: 'Checkbox', exact: true }).click()

  await expect
    .poll(() => designer.rootChildren())
    .toEqual([...before.slice(0, -1), 'checkbox', 'submit'])
})

for (const kit of ['mui', 'html']) {
  test(`BUILD-SEL-02: clicking a disabled component on the ${kit} canvas selects it and not its parent`, async ({
    designer,
  }) => {
    const { page } = designer
    await page.getByLabel('Kit', { exact: true }).selectOption(kit)
    const disabled = (key: string, type: string): ComponentNode => ({
      key,
      type,
      props: { label: prop(key), disabled: prop(true) },
    })
    const children = [
      disabled('answer', 'TextField'),
      disabled('agree', 'Checkbox'),
      disabled('send', 'Button'),
    ]
    await applyDocument(page, formOf({ key: 'group', type: 'Stack', props: {}, children }))

    for (const [key, control] of [
      ['answer', designer.node('answer').getByRole('textbox')],
      ['agree', designer.node('agree').getByRole('checkbox')],
      ['send', page.locator('[data-fs-key="send"]:is(button), [data-fs-key="send"] button')],
    ] as const) {
      await expect(control).toBeDisabled()
      const box = await stableBox(control)
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue(key)
    }

    // A drag let go over the control it began on selects nothing, as with an enabled one.
    const box = await stableBox(designer.node('answer').getByRole('textbox'))
    await page.mouse.move(box.x + 40, box.y + 8)
    await page.mouse.down()
    await page.mouse.move(box.x + 60, box.y + 14, { steps: 4 })
    await expect(page.locator('.fs-drag-label')).toBeVisible()
    await page.mouse.up()
    await expect(page.locator('.fs-drag-label')).toHaveCount(0)
    await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue('send')

    // Nor one that Escape abandoned, or a right press after a press that ended off the canvas.
    await page.mouse.move(box.x + 40, box.y + 8)
    await page.mouse.down()
    await page.mouse.move(box.x + 60, box.y + 14, { steps: 4 })
    await expect(page.locator('.fs-drag-label')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.fs-drag-label')).toHaveCount(0)
    await page.mouse.up()
    await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue('send')

    await page.mouse.move(box.x + 40, box.y + 8)
    await page.mouse.down()
    await page.mouse.move(2, 2)
    await page.mouse.up()
    await page.mouse.click(box.x + 40, box.y + 8, { button: 'right' })
    await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue('send')
  })
}

test('BUILD-SEL-08: hover and selection marks move nothing in the form', async ({ designer }) => {
  const { page } = designer
  const surface = page.locator('.fs-canvas__surface')
  // From the form's own corner, so a canvas that scrolls to show a selection is not a change.
  const layout = (): Promise<unknown> =>
    surface.evaluate((element) => {
      const corner = element.querySelector('[data-fs-key]')!.getBoundingClientRect()
      return {
        scroll: [element.scrollWidth, element.scrollHeight],
        boxes: [...element.querySelectorAll<HTMLElement>('[data-fs-key]')].map((each) => {
          const box = each.getBoundingClientRect()
          // Rounded, because Firefox measures the same box a few millionths apart.
          return [
            each.dataset['fsKey'],
            ...[box.x - corner.x, box.y - corner.y, box.width, box.height].map((px) =>
              px.toFixed(2),
            ),
          ]
        }),
      }
    })
  await expect(page.locator('.fs-selection')).toHaveCount(0)
  const before = await layout()

  for (const key of ['heading', 'firstName', 'name', 'message', 'submit']) {
    await designer.node(key).hover()
    await expect(page.locator('.fs-selection--hover')).toBeVisible()
    expect(await layout(), 'hovering ' + key).toEqual(before)
    await designer.node(key).click()
    await expect(page.locator('.fs-selection--active')).toBeVisible()
    expect(await layout(), 'selecting ' + key).toEqual(before)
  }
})

test('the selection frame sits on the component it selected', async ({ designer }) => {
  await designer.node('email').click()

  const frame = await designer.page.locator('.fs-selection--active').boundingBox()
  const node = await designer.node('email').boundingBox()
  if (!frame || !node) throw new Error('nothing to measure')

  // All four sides: forgetting the scroll offset can leave the position right and the height wrong.
  expect(Math.abs(frame.x - node.x)).toBeLessThanOrEqual(1)
  expect(Math.abs(frame.y - node.y)).toBeLessThanOrEqual(1)
  expect(Math.abs(frame.width - node.width)).toBeLessThanOrEqual(1)
  expect(Math.abs(frame.height - node.height)).toBeLessThanOrEqual(1)
})

test('BUILD-SEL-07: the frame follows the component when the canvas resizes', async ({
  designer,
}) => {
  const { page } = designer
  await designer.node('message').click()
  const followed = async (): Promise<number> => {
    const frame = await page.locator('.fs-selection--active').boundingBox()
    const node = await designer.node('message').boundingBox()
    if (!frame || !node) return Infinity
    return Math.max(
      ...(['x', 'y', 'width', 'height'] as const).map((side) => Math.abs(frame[side] - node[side])),
    )
  }

  for (const [what, resize] of [
    ['the window', () => page.setViewportSize({ width: 1060, height: 720 })],
    [
      'a pane',
      () => page.getByRole('button', { name: 'Hide Component properties', exact: true }).click(),
    ],
    ['the device', () => page.getByRole('button', { name: 'Mobile', exact: true }).click()],
  ] as const) {
    const before = await stableBox(designer.node('message'))
    await resize()
    await expect
      .poll(async () => {
        const now = await stableBox(designer.node('message'))
        return Math.abs(now.x - before.x) + Math.abs(now.width - before.width)
      }, what + ' moved nothing')
      .toBeGreaterThan(20)
    await expect.poll(followed, what).toBeLessThanOrEqual(1)
  }
})

test('BUILD-SEL-07: the frame follows the component when the canvas scrolls', async ({
  designer,
}) => {
  await designer.page.setViewportSize({ width: 1280, height: 420 })

  const surface = designer.page.locator('.fs-canvas__surface')
  const overflow = await surface.evaluate((element) => element.scrollHeight - element.clientHeight)
  expect(overflow, 'the canvas has to overflow or there is no scroll to follow').toBeGreaterThan(
    120,
  )

  await designer.node('message').click()
  const before = await stableBox(designer.node('message'))

  await surface.evaluate((element) => {
    element.scrollTop = 120
    element.dispatchEvent(new Event('scroll'))
  })

  // Distance, not direction: the click already scrolled the target into view, so it may move down.
  expect(await surface.evaluate((element) => element.scrollTop)).toBe(120)
  const node = await stableBox(designer.node('message'))
  expect(Math.abs(before.y - node.y)).toBeGreaterThan(100)

  const frame = await designer.page.locator('.fs-selection--active').boundingBox()
  if (!frame) throw new Error('nothing to measure')
  expect(Math.abs(frame.y - node.y)).toBeLessThanOrEqual(1)
})

test('selecting a component above the view brings its toolbar and name into view with it', async ({
  designer,
}) => {
  await designer.page.setViewportSize({ width: 1280, height: 420 })
  const surface = designer.page.locator('.fs-canvas__surface')
  await designer.select('submit')
  const view = await stableBox(surface)
  expect((await stableBox(designer.node('email'))).y).toBeLessThan(view.y)

  await designer.select('email')
  for (const part of ['.fs-selection__toolbar', '.fs-selection__label']) {
    expect((await stableBox(designer.page.locator(part))).y, part).toBeGreaterThanOrEqual(view.y)
  }
})

test('selecting a component taller than the view shows its top, toolbar and name', async ({
  designer,
}) => {
  const { page } = designer
  await page.setViewportSize({ width: 1280, height: 420 })
  await page.addStyleTag({ content: '[data-fs-key="message"] { min-height: 600px }' })
  await designer.select('heading')
  const view = await stableBox(page.locator('.fs-canvas__surface'))
  const below = await stableBox(designer.node('message'))
  expect(below.height).toBeGreaterThan(view.height)
  expect(below.y).toBeGreaterThan(view.y)

  await designer.select('message')
  await expect.poll(async () => (await stableBox(designer.node('message'))).y).toBeLessThan(below.y)
  for (const part of ['.fs-selection__toolbar', '.fs-selection__label']) {
    const { y } = await stableBox(page.locator(part))
    expect(y, part).toBeGreaterThanOrEqual(view.y)
    expect(y, part).toBeLessThan(view.y + 36)
  }
})

test('selecting a field does not type into it, and the keystrokes reach the shell', async ({
  designer,
}) => {
  const input = designer.node('email').locator('input')
  await designer.node('email').locator('input').click()
  await designer.page.keyboard.type('typed')

  await expect(input).toHaveValue('')

  await expect(
    designer.page.evaluate(() => document.activeElement?.classList.contains('fs-shell') === true),
  ).resolves.toBe(true)
})

test('clicking a select does not open its dropdown', async ({ designer }) => {
  await designer.node('topic').click()

  // Waits for the frame first: `toHaveCount(0)` passes at once, before a dropdown could open.
  await expect(designer.page.locator('.fs-selection--active')).toBeVisible()
  await expect(designer.page.locator('.MuiPopover-root, .MuiMenu-root')).toHaveCount(0)
})

test('BUILD-DND-05: dragging from the palette drops the component where the bar showed', async ({
  designer,
}) => {
  await designer.page.setViewportSize(TALL)
  await designer.openTab('Components')
  const before = await designer.rootChildren()
  expect(before).not.toContain('checkbox')

  const middle = (box: { y: number; height: number }): number => box.y + box.height / 2

  for (const [key, where, index] of [
    ['email', 'top', before.indexOf('email')],
    ['email', 'bottom', before.indexOf('email') + 1],
    ['website', 'bottom', before.indexOf('website') + 1],
  ] as const) {
    await dragOver(
      designer.page,
      designer.page.getByRole('button', { name: 'Checkbox', exact: true }),
      designer.node(key),
      where,
    )
    const bar = middle(await stableBox(designer.page.locator('.fs-drop--bar')))
    let above = 0
    for (const child of before) if (middle(await stableBox(designer.node(child))) < bar) above += 1
    expect(above, 'the bar at the ' + where + ' of ' + key).toBe(index)
    await designer.page.mouse.up()

    await expect.poll(async () => (await designer.rootChildren()).indexOf('checkbox')).toBe(above)
    await designer.undo()
  }
})

test('dragging a component on the canvas moves it', async ({ designer }) => {
  await designer.page.setViewportSize(TALL)
  await dragOnto(designer.page, designer.node('heading'), designer.node('submit'), 'bottom')

  await expect.poll(async () => (await designer.rootChildren()).at(-1)).toBe('heading')
})

test('dropping into a row container infers the horizontal axis', async ({ designer }) => {
  await designer.openTab('Components')
  const palette = designer.page.getByRole('button', { name: 'Text field', exact: true })
  const start = await dragFrom(palette)
  const first = await stableBox(designer.node('firstName'))

  await designer.page.mouse.move(start.x + 40, start.y + start.height / 2)
  await designer.page.mouse.down()
  await designer.page.mouse.move(start.x + 50, start.y + 12, { steps: 4 })
  // The right half of firstName: between firstName and lastName.
  await designer.page.mouse.move(first.x + first.width - 4, first.y + first.height / 2, {
    steps: 12,
  })
  await designer.page.mouse.up()

  await expect
    .poll(() => designer.childrenOf('name'))
    .toEqual(['firstName', 'textField', 'lastName'])
})

test('a plain click is still a click, not a swallowed drag', async ({ designer }) => {
  await designer.openTab('Components')
  await designer.page.getByRole('button', { name: 'Checkbox', exact: true }).click()

  await expect.poll(() => designer.rootChildren()).toContain('checkbox')
})

test('Escape abandons a drag without changing the document', async ({ designer }) => {
  const before = await designer.rootChildren()
  const from = await dragFrom(designer.node('heading'))
  // In the window: Playwright's Firefox reports a pointer outside it with no button down.
  const to = await stableBox(designer.node('email'))

  await designer.page.mouse.move(from.x + 40, from.y + from.height / 2)
  await designer.page.mouse.down()
  await designer.page.mouse.move(from.x + 50, from.y + 20, { steps: 4 })
  await designer.page.mouse.move(to.x + 40, to.y + to.height - 3, { steps: 12 })
  await expect(designer.page.locator('.fs-drag-label')).toBeVisible()

  await designer.page.keyboard.press('Escape')
  await designer.page.mouse.up()

  await expect(designer.page.locator('.fs-drag-label')).toHaveCount(0)

  // Polled: the playground persists from a passive effect, after `press()` has resolved.
  await expect.poll(() => designer.rootChildren()).toEqual(before)
})

test('the palette does not offer the root component', async ({ designer }) => {
  await designer.openTab('Components')
  const panel = designer.page.locator('.fs-panel').first()
  await expect(panel.getByRole('button', { name: 'Screen', exact: true })).toHaveCount(0)

  // A control: the palette is not simply empty.
  await expect(panel.getByRole('button', { name: 'Stack', exact: true })).toBeVisible()
})

test('every palette entry carries an icon beside its label', async ({ designer }) => {
  await designer.openTab('Components')
  const items = designer.page.locator('.fs-palette__item')
  const count = await items.count()
  expect(count).toBeGreaterThan(5)

  // An icon that renders no geometry is a blank square, which looks like a bug.
  for (let i = 0; i < count; i++) {
    const glyph = items.nth(i).locator('svg.fs-icon')
    await expect(glyph).toHaveCount(1)
    expect(await glyph.locator('*').count()).toBeGreaterThan(0)
  }
})

test('the selection frame carries a toolbar, and the root does not', async ({ designer }) => {
  await designer.node('email').click()
  await expect(designer.page.locator('.fs-selection__toolbar')).toBeVisible()

  await designer.row('root').click()
  await expect(designer.page.locator('.fs-selection__toolbar')).toHaveCount(0)
})

test('BUILD-SEL-24: the toolbar stays on the canvas, and in view as it moves a component', async ({
  designer,
}) => {
  const { page } = designer
  await page.setViewportSize({ width: 1280, height: 420 })
  await page.addStyleTag({
    content: '[data-fs-key="email"] { width: 40px } [data-fs-key="message"] { min-height: 500px }',
  })
  const toolbar = page.locator('.fs-selection__toolbar')
  const surface = page.locator('.fs-canvas__surface')
  const fits = async (): Promise<void> => {
    const view = await stableBox(surface)
    const box = await stableBox(toolbar)
    expect(box.width).toBeGreaterThan(60)
    expect(box.x).toBeGreaterThanOrEqual(view.x)
    expect(box.x + box.width).toBeLessThanOrEqual(view.x + view.width)
    expect(box.y).toBeGreaterThanOrEqual(view.y)
    expect(box.y + box.height).toBeLessThanOrEqual(view.y + view.height)
  }
  await designer.select('email')
  await fits()

  const before = await designer.rootChildren()
  const down = toolbar.getByRole('button', { name: 'Move down email' })
  for (let at = before.indexOf('email'); at < before.length - 1; at += 1) {
    // By key: a click gives a button no focus in WebKit.
    await down.press('Enter')
    await expect.poll(async () => (await designer.rootChildren()).indexOf('email')).toBe(at + 1)
    await fits()
  }
  await expect(down).toHaveAttribute('aria-disabled', 'true')
  await expect(down).toBeFocused()

  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  await designer.select('heading')
  await designer.select('email')
  await fits()
})

test('the toolbar is clickable, despite sitting on a frame that is not', async ({ designer }) => {
  await designer.node('email').click()
  const before = await designer.rootChildren()

  await designer.page.getByRole('button', { name: 'Duplicate email' }).click()

  const at = before.indexOf('email') + 1
  await expect
    .poll(() => designer.rootChildren())
    .toEqual([...before.slice(0, at), 'email2', ...before.slice(at)])
})

test('add a sibling makes a fresh component, not a copy', async ({ designer }) => {
  const before = await designer.rootChildren()
  await designer.node('email').click()
  await designer.page.getByRole('button', { name: 'Add a sibling after email' }).click()
  await expect.poll(() => designer.rootChildren()).toHaveLength(before.length + 1)

  const document = await designer.document()
  const children = document.root.children ?? []
  const added = children[children.findIndex((child) => child.key === 'email') + 1]

  expect(added?.type).toBe('TextField')
  expect(added?.key).not.toBe('email2')
  expect(added?.props['label']).toEqual({ kind: 'static', value: 'Label' })
})

test('the toolbar removes the selected component', async ({ designer }) => {
  await designer.node('website').click()

  // Scoped: the tree row has a Remove button with the same name.
  const toolbar = designer.page.locator('.fs-selection__toolbar')
  await toolbar.getByRole('button', { name: 'Remove website' }).click()

  await expect.poll(() => designer.rootChildren()).not.toContain('website')

  // The button goes with the component, and focus left on the page would end the shortcuts.
  await expect(designer.page.locator('.fs-shell')).toBeFocused()
  await designer.page.keyboard.press('Control+z')
  await expect.poll(() => designer.rootChildren()).toContain('website')
})

for (const kit of ['mui', 'html']) {
  test(`KIT-SWAP-08: a component the ${kit} kit cannot draw is selected and removed on the canvas`, async ({
    page,
  }) => {
    const document = formOf(
      { key: 'stars', type: 'StarRating', props: {} },
      { key: 'note', type: 'Text', props: { text: prop('Thank you') } },
    )
    await openForm(page, kit, document)
    const stars = page.locator('[data-fs-key="stars"]')
    await expect(stars).toContainText('No renderer for component type StarRating')

    await stars.click()
    await expect(page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue('stars')
    await page
      .locator('.fs-selection__toolbar')
      .getByRole('button', { name: 'Remove stars' })
      .click()

    await expect(stars).toHaveCount(0)
    await expect(page.locator('[data-fs-key="note"]')).toBeVisible()
  })
}

test('a modal of the host covers the selection toolbar', async ({ designer }) => {
  await designer.node('website').click()
  const remove = designer.page
    .locator('.fs-selection__toolbar')
    .getByRole('button', { name: 'Remove website' })
  const onTop = (): Promise<string> =>
    remove.evaluate((button) => {
      const { left, top, width, height } = button.getBoundingClientRect()
      const hit = document.elementFromPoint(left + width / 2, top + height / 2)
      return button.contains(hit) ? 'toolbar' : (hit?.id ?? 'nothing')
    })
  expect(await onTop()).toBe('toolbar')

  // Material UI's default for a modal, below the `z-index` of the frame the toolbar is in.
  await designer.page.evaluate(() => {
    const modal = document.createElement('div')
    modal.id = 'host-modal'
    modal.style.cssText = 'position: fixed; inset: 0; z-index: 1300'
    document.body.append(modal)
  })
  expect(await onTop()).toBe('host-modal')
})

test('WORK-SHELL-06: a modal of the host covers every overlay the designer draws on the canvas', async ({
  designer,
}) => {
  const { page } = designer
  const onTop = (selector: string): Promise<string> =>
    page.locator(selector).evaluate((overlay) => {
      const { left, top, width, height } = overlay.getBoundingClientRect()
      const hit = document.elementFromPoint(left + width / 2, top + height / 2)
      return overlay.contains(hit) ? 'overlay' : (hit?.id ?? 'nothing')
    })
  const setModal = (shown: boolean): Promise<void> =>
    page.evaluate((shown) => {
      document.getElementById('host-modal')?.remove()
      if (!shown) return
      const modal = document.createElement('div')
      modal.id = 'host-modal'
      // The lowest order that stacks above the designer, far below its overlays' own.
      modal.style.cssText = 'position: fixed; inset: 0; z-index: 1'
      document.body.append(modal)
    }, shown)
  const covered = async (selectors: string[]): Promise<void> => {
    // The overlays let the pointer through, so a hit test sees them only with this.
    const solid = await page.addStyleTag({
      content: selectors.join(', ') + ' { pointer-events: auto !important }',
    })
    for (const selector of selectors) expect(await onTop(selector), selector).toBe('overlay')
    await setModal(true)
    for (const selector of selectors) expect(await onTop(selector), selector).toBe('host-modal')
    await setModal(false)
    await solid.evaluate((style) => (style as HTMLStyleElement).remove())
  }

  await designer.node('website').click()
  await covered(['.fs-selection--active', '.fs-selection__toolbar'])

  const from = await stableBox(designer.node('website'))
  const to = await stableBox(designer.node('email'))
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + 4, { steps: 8 })
  await expect(page.locator('.fs-drop')).toBeVisible()
  await expect(page.locator('.fs-drag-label')).toBeVisible()
  await covered(['.fs-drop', '.fs-drag-label'])
  await page.mouse.up()
})

test('BUILD-DND-16: a palette drag released off the canvas adds nothing', async ({ designer }) => {
  /*
   * The half jsdom cannot check. `Canvas.test.tsx` drives this gesture and can only
   * assert that the label appeared and went away again: every rectangle there is zero,
   * so no point is inside anything and an unchanged document is also what a canvas with
   * its whole release path deleted would produce.
   *
   * Here the rectangles are real, so a release over the toolbar is genuinely outside
   * every drop zone, and an unchanged document means the drop was refused.
   */
  await designer.openTab('Components')
  const before = await designer.rootChildren()

  const item = designer.page.getByRole('button', { name: 'Checkbox', exact: true })

  /*
   * Released over the toolbar: it is not a drop zone, and unlike the left pane it is far enough
   * from the press for the drag to pass its threshold.
   */
  const start = await dragFrom(item)
  const away = await stableBox(designer.page.locator('.fs-toolbar'))

  await designer.page.mouse.move(start.x + 20, start.y + start.height / 2)
  await designer.page.mouse.down()
  await designer.page.mouse.move(start.x + 40, start.y + start.height / 2 + 20, { steps: 4 })
  await designer.page.mouse.move(away.x + away.width / 2, away.y + away.height / 2, { steps: 8 })

  await expect(designer.page.locator('.fs-drag-label')).toBeVisible()

  await designer.page.mouse.up()

  await expect(designer.page.locator('.fs-drag-label')).toHaveCount(0)
  await expect.poll(() => designer.rootChildren()).toEqual(before)
})
