/*
 * Records the README's animations and pictures from a served playground. Needs `ffmpeg` on the PATH.
 *
 *   node scripts/serve-playground.mjs --port 5306 --out-dir node_modules/.e2e/5306
 *   node scripts/record-readme.mjs http://127.0.0.1:5306 docs/assets [name ...]
 *
 * It takes one screenshot per frame and plays them at a fixed rate, so a slow machine records the
 * same animation. Beside each GIF goes the still that the README shows a person who prefers reduced
 * motion.
 */

import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { chromium } from '@playwright/test'

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('@playwright/test').Locator} Locator */
/** @typedef {{ x: number, y: number }} Point */

// A GIF counts time in hundredths of a second, so this divides 100.
const FPS = 20

const [url, outDir, ...only] = process.argv.slice(2)
if (url === undefined || outDir === undefined) {
  throw new Error('Usage: record-readme.mjs <playground url> <output folder> [name ...]')
}

const field = (/** @type {string} */ key, /** @type {string} */ label) => ({
  key,
  type: 'TextField',
  props: { label: { kind: 'static', value: label } },
  schema: { type: 'string', validations: [{ key: 'required' }] },
})

const CHARACTER = {
  version: '1',
  id: 'sample',
  name: 'New adventurer',
  root: {
    key: 'root',
    type: 'Screen',
    props: { maxWidth: { kind: 'static', value: 560 } },
    children: [
      {
        key: 'heading',
        type: 'Heading',
        props: {
          text: { kind: 'static', value: 'New adventurer' },
          level: { kind: 'static', value: 'h1' },
        },
        css: { any: 'font-size: 26px; line-height: 1.3; font-weight: 500;' },
      },
      field('name', 'Character name'),
      {
        key: 'submit',
        type: 'Button',
        props: { text: { kind: 'static', value: 'Save' } },
        events: { onClick: [{ type: 'builtin', name: 'emit', params: { event: 'submit' } }] },
      },
    ],
  },
  actions: {},
  languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
  defaultLanguage: 'en-US',
  translations: {},
  settings: {},
}

/** Draws the pointer, which a screenshot leaves out. A popover, so that it is above a dialog. */
const drawPointer = (/** @type {Point & { down: boolean, touch: boolean }} */ at) => {
  let pointer = document.getElementById('readme-pointer')
  if (!pointer) {
    pointer = document.createElement('div')
    pointer.id = 'readme-pointer'
    pointer.popover = 'manual'
    pointer.innerHTML = at.touch
      ? '<svg width="44" height="44"><circle cx="22" cy="22" r="16" fill="#1f2328" fill-opacity=".28" stroke="#fff" stroke-width="2"/></svg>'
      : '<svg width="28" height="30"><path d="M3 2v21l5.5-5 3.6 8.3 3.9-1.7-3.6-8.1H20z" fill="#1f2328" stroke="#fff" stroke-width="1.6"/></svg>'
    document.body.append(pointer)
  }
  const [dx, dy] = at.touch ? [22, 22] : [3, 2]
  pointer.style.cssText =
    'all: initial; position: fixed; pointer-events: none; ' +
    `left: ${at.x - dx}px; top: ${at.y - dy}px; ` +
    `transform-origin: ${dx}px ${dy}px; transform: scale(${at.down ? 0.8 : 1})`
  if (pointer.matches(':popover-open')) pointer.hidePopover()
  pointer.showPopover()
}

class Take {
  frames = 0
  /** @type {Map<string, string[]>} */
  stills = new Map()
  down = false

  /**
   * @param {Page} page
   * @param {string} folder
   * @param {{ clip: { x: number, y: number, width: number, height: number }, start: Point, touch?: boolean }} options
   */
  constructor(page, folder, { clip, start, touch = false }) {
    this.page = page
    this.folder = folder
    this.clip = clip
    this.at = start
    this.touch = touch
  }

  async frame() {
    await this.page.evaluate(drawPointer, { ...this.at, down: this.down, touch: this.touch })
    const path = join(this.folder, `${String(this.frames++).padStart(4, '0')}.png`)
    await this.page.screenshot({ path, clip: this.clip })
  }

  /**
   * Keeps the page as it is now, without the pointer, for the picture of that name. More than one
   * under a name go side by side.
   */
  async still(/** @type {string} */ name, clip = this.clip) {
    await this.page.evaluate(() => document.getElementById('readme-pointer')?.remove())
    const kept = this.stills.get(name) ?? []
    const path = join(this.folder, `${name}-${kept.length}.png`)
    await this.page.screenshot({ path, clip })
    this.stills.set(name, [...kept, path])
  }

  async hold(/** @type {number} */ seconds) {
    for (let left = Math.round(seconds * FPS); left > 0; left--) await this.frame()
  }

  /** Moves at a hand's pace: longer for further, slower at both ends. */
  async moveTo(/** @type {Locator | Point} */ target, spot = { x: 0.5, y: 0.5 }) {
    let to = target
    if ('boundingBox' in to) {
      const box = await to.boundingBox()
      if (!box) throw new Error(`Nothing to point at: ${String(target)}`)
      to = { x: box.x + box.width * spot.x, y: box.y + box.height * spot.y }
    }
    const from = this.at
    const seconds = 0.3 + Math.hypot(to.x - from.x, to.y - from.y) / 1100
    const steps = Math.round(seconds * FPS)
    for (let step = 1; step <= steps; step++) {
      const eased = (1 - Math.cos((Math.PI * step) / steps)) / 2
      this.at = { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased }
      await this.page.mouse.move(this.at.x, this.at.y)
      await this.frame()
    }
  }

  async press(/** @type {boolean} */ down) {
    this.down = down
    await (down ? this.page.mouse.down() : this.page.mouse.up())
    await this.frame()
  }

  async click(/** @type {Locator} */ target, spot = { x: 0.5, y: 0.5 }) {
    await this.moveTo(target, spot)
    await this.press(true)
    await this.press(false)
  }

  async type(/** @type {string} */ text) {
    for (const letter of text) {
      await this.page.keyboard.type(letter)
      await this.hold(0.1)
    }
  }

  /** The browser's own list of a `<select>` is not part of the page, so it is never in a frame. */
  async choose(/** @type {Locator} */ select, /** @type {string} */ label) {
    await this.moveTo(select)
    await select.focus()
    await this.hold(0.2)
    await select.selectOption({ label })
    await this.hold(0.2)
  }

  /** Flicks the page up: the finger stays on the point it touched. */
  async swipe(/** @type {number} */ distance) {
    const from = this.at
    const steps = Math.round(0.6 * FPS)
    this.down = true
    let done = 0
    for (let step = 1; step <= steps; step++) {
      const next = (distance * (1 - Math.cos((Math.PI * step) / steps))) / 2
      await this.page.mouse.wheel(0, next - done)
      done = next
      this.at = { x: from.x, y: from.y - done }
      await this.frame()
    }
    this.down = false
    await this.hold(0.2)
  }
}

/**
 * @typedef {object} Scene
 * @property {{ width: number, height: number }} viewport
 * @property {boolean} [header] Shows the playground's own header, which is above the designer.
 * @property {number} scale
 * @property {string} path
 * @property {object} [saved] A document to open instead of the playground's own.
 * @property {boolean} [touch]
 * @property {Point} start
 * @property {(page: Page) => Promise<void>} prepare What happens before the first frame.
 * @property {(take: Take, page: Page) => Promise<void>} play
 */

const button = (/** @type {Page} */ page, /** @type {string} */ name) =>
  page.getByRole('button', { name, exact: true })
const answer = (/** @type {Page} */ page, /** @type {string} */ name) =>
  page.locator('.fs-canvas__surface').getByLabel(name)

/** @type {Record<string, Scene>} */
const SCENES = {
  'demo-designer': {
    viewport: { width: 1080, height: 700 },
    scale: 1.55,
    path: '/',
    saved: CHARACTER,
    start: { x: 420, y: 560 },
    prepare: async (page) => {
      await button(page, 'Date picker').scrollIntoViewIfNeeded()
    },
    play: async (take, page) => {
      await take.hold(0.8)
      await take.moveTo(button(page, 'Number field'), { x: 0.4, y: 0.5 })
      await take.press(true)
      await take.moveTo(page.locator('[data-fs-key="name"]'), { x: 0.45, y: 0.92 })
      await take.hold(0.3)
      await take.press(false)
      await take.hold(0.4)

      const inspector = page.getByRole('tabpanel', { name: 'Properties' })
      const label = inspector.getByRole('textbox', { name: /^Label( \(modified\))?$/ })
      await take.click(label)
      await label.selectText()
      await take.type('Level')
      await take.hold(0.3)

      await take.click(page.getByRole('tab', { name: 'Rules' }))
      await take.choose(page.getByLabel('Add a rule'), 'Maximum')
      const limit = page.locator('.fs-rule').getByRole('spinbutton').first()
      await take.click(limit)
      await limit.selectText()
      await take.type('20')
      await take.hold(0.5)
      await take.still('designer')

      await take.click(button(page, 'Preview'))
      await take.hold(0.2)
      await take.click(answer(page, 'Character name'))
      await take.type('Willow')
      const level = answer(page, 'Level')
      await take.click(level)
      await take.type('25')
      await take.click(button(page, 'Save'))
      await take.hold(1.2)
      await take.still('demo-designer-still')
      await take.click(level, { x: 0.6, y: 0.5 })
      await level.selectText()
      await take.type('5')
      await take.hold(0.3)
      await take.click(button(page, 'Save'))
      await take.hold(2)
    },
  },

  'demo-kits': {
    viewport: { width: 980, height: 720 },
    header: true,
    scale: 1.7,
    path: '/?example=contact-request',
    start: { x: 700, y: 560 },
    prepare: async (page) => {
      await button(page, 'Preview').click()
      await answer(page, 'First name').fill('Sam')
      await answer(page, 'Last name').fill('Rivera')
      await answer(page, 'Email').fill('sam@')
      await button(page, 'Validate').click()
    },
    play: async (take, page) => {
      const kit = page.getByLabel('Kit', { exact: true })
      const form = await page.locator('[data-fs-key="root"]').boundingBox()
      if (!form) throw new Error('The form was never drawn.')
      // Down to the space under Website, which both kits draw at about the same height.
      const around = { x: form.x - 12, y: form.y - 12, width: form.width + 24, height: 344 }
      await take.hold(1)
      await take.still('demo-kits-still', around)
      await take.choose(kit, 'Plain HTML')
      await take.hold(0.3)
      await take.moveTo({ x: 700, y: 480 })
      await take.hold(1.4)
      await take.still('demo-kits-still', around)
      await take.choose(kit, 'Material UI')
      await take.hold(0.3)
      await take.moveTo({ x: 700, y: 560 })
      await take.hold(0.8)
    },
  },

  'demo-phone': {
    viewport: { width: 375, height: 800 },
    scale: 1.6,
    path: '/?example=event-registration',
    touch: true,
    start: { x: 300, y: 640 },
    prepare: async (page) => {
      await button(page, 'Preview').click()
    },
    play: async (take, page) => {
      await take.hold(0.8)
      await take.swipe(360)
      await take.moveTo({ x: 300, y: 640 })
      await take.swipe(340)
      await take.click(answer(page, 'How will you attend?'))
      await take.hold(0.5)
      await take.click(page.getByRole('option', { name: 'In person' }))
      await take.hold(0.5)
      await take.moveTo({ x: 300, y: 660 })
      await take.still('demo-phone-still')
      await take.swipe(330)
      await take.hold(0.3)
      await take.click(button(page, 'Add Guest'))
      await take.moveTo({ x: 300, y: 660 })
      await take.swipe(260)
      await take.hold(1.6)
    },
  },

  'character-sheet': {
    viewport: { width: 1280, height: 860 },
    scale: 1.3,
    path: '/?example=fantasy-character-sheet',
    start: { x: 0, y: 0 },
    prepare: async (page) => {
      await page.getByLabel('Kit', { exact: true }).selectOption({ label: 'Plain HTML' })
      await button(page, 'Preview').click()
    },
    play: async (take) => {
      await take.still('character-sheet')
    },
  },
}

const unknown = only.filter((name) => !(name in SCENES))
if (unknown.length > 0) {
  throw new Error(`No scene ${unknown.join(', ')}. There are ${Object.keys(SCENES).join(', ')}.`)
}

const browser = await chromium.launch()
try {
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only.length > 0 && !only.includes(name)) continue
    const context = await browser.newContext({
      viewport: scene.viewport,
      deviceScaleFactor: scene.scale,
      colorScheme: 'light',
      isMobile: scene.touch === true,
      hasTouch: scene.touch === true,
    })
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    if (scene.saved) {
      await page.addInitScript((text) => {
        localStorage.setItem('willowforms.playground.document', text)
      }, JSON.stringify(scene.saved))
    }
    await page.goto(new URL(scene.path, url).href)
    await page.locator('.fs-shell').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await scene.prepare(page)

    const folder = mkdtempSync(join(tmpdir(), 'readme-frames-'))
    try {
      const { width, height } = scene.viewport
      const shell = await page.locator('.fs-shell').boundingBox()
      const top = scene.header ? 0 : Math.ceil(shell?.y ?? 0)
      const clip = { x: 0, y: top, width, height: height - top }
      const take = new Take(page, folder, { ...scene, clip })
      await scene.play(take, page)
      for (const [still, parts] of take.stills) {
        const target = join(outDir, still + '.png')
        execFileSync('ffmpeg', [
          ...['-v', 'error', '-y', ...parts.flatMap((path) => ['-i', path])],
          ...(parts.length > 1 ? ['-filter_complex', `hstack=inputs=${parts.length}`] : []),
          ...['-frames:v', '1', target],
        ])
        console.log(target)
      }
      if (take.frames > 0) {
        const palette =
          'split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];' +
          '[b][p]paletteuse=dither=none:diff_mode=rectangle'
        const target = join(outDir, name + '.gif')
        execFileSync('ffmpeg', [
          ...['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(folder, '%04d.png')],
          ...['-filter_complex', palette, '-loop', '0', target],
        ])
        console.log(`${target}: ${(take.frames / FPS).toFixed(1)} s`)
      }
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
    await context.close()
  }
} finally {
  await browser.close()
}
