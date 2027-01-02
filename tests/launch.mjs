// Launch checks: autosave, share links, loading, failures and recovery.
// Needs the dev server, because the recovery check replaces a source module.
// Pass scenario names to run a part, for example: node tests/launch.mjs recovery
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { inflateRawSync } from 'node:zlib'
import { chromium } from 'playwright'

const results = 'test-results'
await mkdir(results, { recursive: true })
const base = process.env.URL || 'http://127.0.0.1:5173/'
const draftKey = 'vellune:draft:1'
const collectionKey = 'vellune:collection:1'
const studioModule = /\/src\/scene\/studio\.ts/
const inspectorModule = /\/src\/ui\/Inspector\.tsx/
const sharedNotice = 'Shared design opened. Undo returns to yours.'
const badNotice = 'This share link is not valid.'

const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'msedge',
  headless: true,
  args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-webgl', '--enable-gpu'] : []
})
const pixelPage = await browser.newPage()

// Each scenario gets its own storage. Only errors that match allow are expected.
async function visit(name, run, { allow = [], viewport = { width: 1440, height: 940 }, init, arg } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: true })
  const errors = []
  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    if (init) await context.addInitScript(init, arg)
    const page = await context.newPage()
    page.setDefaultTimeout(12_000)
    const uncaught = []
    page.on('pageerror', error => uncaught.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text().slice(0, 500))
    })
    try {
      await run(page)
      assert.deepEqual(errors.filter(text => !allow.some(pattern => pattern.test(text))), [], name + ' logged errors')
      assert.deepEqual(uncaught, [], name + ' had uncaught errors')
    } catch (error) {
      console.error(name, errors.slice(0, 3), uncaught.slice(0, 3))
      await page.screenshot({ path: `${results}/launch-${name}-failure.png` }).catch(() => {})
      throw error
    }
  } finally {
    await context.close()
  }
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const click = (page, name) => button(page, name).click()
const buildName = page => page.locator('.buildName span')
const stored = (page, key) => page.evaluate(key => localStorage.getItem(key), key)
const hash = page => page.evaluate(() => location.hash)

async function until(check, message, timeout = 12_000) {
  const end = Date.now() + timeout
  while (!await check()) {
    assert(Date.now() < end, 'Timed out: ' + message)
    await new Promise(resolve => setTimeout(resolve, 60))
  }
}
const named = (page, name) => until(async () => await buildName(page).count() === 1 && await buildName(page).textContent() === name, 'design ' + name)
const notice = (page, text) => page.locator('.notice').filter({ hasText: text }).waitFor()

async function openSection(page, name) {
  const heading = page.locator('.sectionHead').filter({ hasText: name })
  if (await heading.getAttribute('aria-expanded') !== 'true') await heading.click()
}
async function pickHand(page, name) {
  await openSection(page, 'Hands')
  await click(page, name)
  assert.equal(await button(page, name).getAttribute('aria-pressed'), 'true', name)
}
async function pickPreset(page, name) {
  await click(page, 'Choose preset')
  await page.locator('.presets').getByRole('button', { name: new RegExp('^' + name) }).click()
  await named(page, name)
}
async function pickView(page, name) {
  await click(page, 'Camera views')
  await page.locator('.camera').getByRole('button', { name: new RegExp('^' + name) }).click()
}
async function exportBuild(page) {
  await click(page, 'Build summary')
  const [file] = await Promise.all([page.waitForEvent('download'), click(page, 'Export JSON')])
  const build = JSON.parse(await readFile(await file.path(), 'utf8'))
  await click(page, 'Close')
  return build
}
async function importBuild(page, build) {
  await click(page, 'My builds')
  await page.locator('dialog input[type=file]').setInputFiles({
    name: 'launch.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(build))
  })
  await page.locator('dialog').waitFor({ state: 'hidden' })
}
const smallImage = page => page.evaluate(() => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#014c57'
  ctx.fillRect(8, 8, 48, 48)
  return canvas.toDataURL('image/png')
})
async function shareLink(page) {
  await click(page, 'Share')
  const dialog = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Share design', exact: true }) })
  const box = dialog.getByRole('textbox', { name: 'Share link', exact: true })
  await until(async () => (await box.inputValue()).includes('#d='), 'share link')
  const link = await box.inputValue()
  await dialog.getByRole('button', { name: 'Copy link', exact: true }).click()
  await until(async () => await page.evaluate(() => navigator.clipboard.readText()) === link, 'copied link')
  await click(page, 'Close')
  return link
}
// A full load. Going straight to another hash would only fire hashchange.
async function openLink(page, link) {
  await page.goto('about:blank')
  await page.goto(link)
}

// The drawing buffer is cleared after each frame, so read the composited canvas.
// The sample is the middle of the stage, which the title and dock do not cover.
async function pixels(page) {
  const box = await page.locator('.stage canvas').boundingBox()
  const shot = await page.screenshot({ clip: {
    x: box.x + box.width * .3, y: box.y + box.height * .25, width: box.width * .4, height: box.height * .5
  } })
  return pixelPage.evaluate(async source => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + source
    await image.decode()
    const read = (width, height) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0, width, height)
      const { data } = ctx.getImageData(0, 0, width, height)
      return Array.from({ length: width * height }, (_, i) => data[i * 4] * .3 + data[i * 4 + 1] * .6 + data[i * 4 + 2] * .1)
    }
    const gray = read(image.width, image.height)
    const edges = gray.filter((value, i) => i % image.width && Math.abs(value - gray[i - 1]) > 20).length
    return { detail: edges / gray.length, thumbnail: read(40, 40) }
  }, shot.toString('base64'))
}
const difference = (a, b) => a.thumbnail.reduce((sum, value, i) => sum + Math.abs(value - b.thumbnail[i]), 0) / a.thumbnail.length
// An empty stage is a smooth gradient with no sharp edges.
const drawn = page => until(async () => await page.locator('.stage canvas').count() === 1 &&
  await page.locator('.stageLoading').count() === 0 && await page.locator('.problem').count() === 0 &&
  (await pixels(page)).detail > .03, 'drawn watch', 20_000)

const blockedStudio = [/^Failed to load resource: net::ERR_FAILED$/, /Failed to fetch dynamically imported module: \S+\/src\/scene\/studio\.ts/]
// A transparent image of one pixel.
const dot = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
const renderFailure = /launch test render failure/
const breakApp = page => page.route(inspectorModule, route => route.fulfill({
  contentType: 'text/javascript',
  body: 'export function Inspector(){throw new Error("launch test render failure")}'
}))
const withoutImage = ({ artwork, artScale, artRotation, ...config }) => config
let link, sharedBuild
// Builds the link once. Several scenarios open it in contexts of their own.
async function prepareLink() {
  if (link) return
  await visit('share', async page => {
    await page.goto(base)
    await pickPreset(page, 'Emerald Open Heart')
    await pickHand(page, 'Leaf')
    const source = await exportBuild(page)
    source.name = 'Shared emerald'
    source.parts[0] = { ...source.parts[0], price: '987.65', url: 'https://example.com/private-part' }
    source.nh38DialDiameterMm = 28.47
    Object.assign(source.config, { artwork: await smallImage(page), artScale: .9, artRotation: 12 })
    await importBuild(page, source)
    await named(page, source.name)
    sharedBuild = await exportBuild(page)
    assert.equal(sharedBuild.nh38DialDiameterMm, 28.47)
    link = await shareLink(page)
  })
  const [address, code] = link.split('#d=')
  assert.equal(address, base)
  const text = inflateRawSync(Buffer.from(code, 'base64url')).toString()
  const payload = JSON.parse(text)
  assert.deepEqual(Object.keys(payload).sort(), ['config', 'name', 'v'])
  assert.equal(payload.v, 1)
  assert.equal(payload.name, 'Shared emerald')
  assert.deepEqual(payload.config, withoutImage(sharedBuild.config))
  for (const secret of ['987.65', 'example.com', 'nh38DialDiameterMm', '28.47', 'data:image', 'artwork', 'artScale', 'artRotation'])
    assert(!text.includes(secret), 'Link contains ' + secret)
}

const scenarios = {
  async autosave() {
    await visit('autosave', async page => {
      await page.goto(base)
      await click(page, 'Save build')
      await page.getByLabel('Build name').fill('Kept build')
      await click(page, 'Save to my builds')
      const collection = await stored(page, collectionKey)
      assert.equal(JSON.parse(collection)[0].name, 'Kept build')

      await pickPreset(page, 'Atlantic Sport')
      await openSection(page, 'Dial')
      const image = await smallImage(page)
      await page.locator('.options input[type=file]').setInputFiles({
        name: 'dial.png', mimeType: 'image/png', buffer: Buffer.from(image.split(',')[1], 'base64')
      })
      await button(page, 'Remove image').waitFor()
      await click(page, 'Build summary')
      await click(page, 'Parts list & costs')
      await page.getByLabel('Case price').fill('123.45')
      await page.getByLabel('Case link').fill('https://example.com/case')
      await click(page, 'Apply to build')
      await click(page, 'Close')
      await until(async () => (await stored(page, draftKey))?.includes('123.45'), 'debounced autosave')
      // Reload at once, so only the pagehide flush can keep this last change.
      await pickHand(page, 'Leaf')
      await page.reload()

      await named(page, 'Atlantic Sport')
      const restored = await exportBuild(page)
      assert.equal(restored.config.hands, 'Leaf')
      assert.equal(restored.config.movement, 'NH36')
      assert.match(restored.config.artwork, /^data:image\/png;base64,/)
      assert.equal(restored.config.artScale, 1)
      assert.equal(restored.parts[0].price, '123.45')
      assert.equal(restored.parts[0].url, 'https://example.com/case')
      assert.equal(await stored(page, collectionKey), collection)
      await drawn(page)
    })
  },

  async damaged() {
    const invalid = JSON.stringify({ version: 1, name: 'Broken', config: { size: 999 }, parts: [] })
    for (const draft of ['{"version":1,"name":', invalid])
      await visit('damaged', async page => {
        await page.goto(base)
        await named(page, 'Champagne Classic')
        await drawn(page)
        assert.equal((await exportBuild(page)).config.size, 36)
      }, { init: ([key, value]) => localStorage.setItem(key, value), arg: [draftKey, draft] })
  },

  async share() {
    await prepareLink()
    await visit('share-open', async page => {
      await page.goto(link)
      await notice(page, sharedNotice)
      await named(page, 'Shared emerald')
      assert.equal(await hash(page), '')
      const opened = await exportBuild(page)
      assert.deepEqual(opened.config, withoutImage(sharedBuild.config))
      assert(opened.parts.every(part => !part.price && !part.url))
      assert.equal(opened.nh38DialDiameterMm, undefined)
      await drawn(page)
      await click(page, 'Undo')
      await named(page, 'Champagne Classic')
      await page.waitForTimeout(700)
      await click(page, 'Redo')
      await named(page, 'Shared emerald')
      await page.reload()
      await named(page, 'Shared emerald')
    })
  },

  async ownDraft() {
    await prepareLink()
    await visit('own-draft', async page => {
      await page.goto(base)
      await pickPreset(page, 'Midnight Gold')
      await pickHand(page, 'Pencil')
      const own = await exportBuild(page)

      await openLink(page, link)
      await named(page, 'Shared emerald')
      await page.reload()
      await named(page, 'Midnight Gold')
      assert.deepEqual(await exportBuild(page), own)

      await openLink(page, link)
      await named(page, 'Shared emerald')
      await click(page, 'Undo')
      await named(page, 'Midnight Gold')
      assert.deepEqual(await exportBuild(page), own)

      // An edit makes the shared design the visitor's own.
      await openLink(page, link)
      await named(page, 'Shared emerald')
      await pickHand(page, 'Syringe')
      await page.reload()
      await named(page, 'Shared emerald')
      assert.equal((await exportBuild(page)).config.hands, 'Syringe')
    })
  },

  // An opened design that was not edited never replaces earlier work.
  async drafts() {
    await prepareLink()
    await visit('drafts', async page => {
      const draft = async () => JSON.parse(await stored(page, draftKey))
      const settled = () => page.waitForTimeout(700)
      const open = async () => {
        await page.evaluate(value => { location.hash = value }, new URL(link).hash)
        await named(page, 'Shared emerald')
      }
      await page.goto(base)
      await pickPreset(page, 'Midnight Gold')
      await settled()

      // The edit is newer than the last save when the link opens.
      await page.evaluate(hash => {
        document.querySelector('[aria-label="Randomize design"]').click()
        setTimeout(() => { location.hash = hash }, 30)
      }, new URL(link).hash)
      await named(page, 'Shared emerald')
      await settled()
      assert.equal((await draft()).name, 'Custom design', 'The last edit before the link was lost')

      // Undo from a second link shows the first one, and the draft stays.
      await open()
      await page.waitForTimeout(300)
      await click(page, 'Undo')
      await settled()
      assert.equal((await draft()).name, 'Custom design')

      // An image that is ready after the link opens is dropped.
      await click(page, 'Undo')
      await named(page, 'Custom design')
      await page.evaluate(() => {
        const original = window.createImageBitmap
        window.createImageBitmap = async file => {
          await new Promise(done => setTimeout(done, 500))
          window.imagePrepared = true
          return original(file)
        }
      })
      await page.locator('.options input[type=file]').setInputFiles({ name: 'dial.png', mimeType: 'image/png', buffer: Buffer.from(dot, 'base64') })
      await open()
      await page.waitForFunction(() => window.imagePrepared)
      await settled()
      assert.equal((await draft()).name, 'Custom design', 'A late image replaced the draft')
      assert.equal((await exportBuild(page)).config.artwork, undefined)

      // Undo of an edit to an opened design also undoes it in the draft.
      await pickHand(page, 'Syringe')
      await settled()
      assert.equal((await draft()).config.hands, 'Syringe')
      await click(page, 'Undo')
      await settled()
      assert.equal((await draft()).name, 'Shared emerald')
      assert.notEqual((await draft()).config.hands, 'Syringe')

      // Two quick undo steps past an opened design do not bring the edit back.
      await open()
      await page.waitForTimeout(300)
      await pickHand(page, 'Syringe')
      await settled()
      await page.evaluate(async () => {
        for (let i = 0; i < 2; i++) {
          document.querySelector('[aria-label="Undo"]').click()
          await new Promise(done => setTimeout(done, 50))
        }
      })
      await settled()
      assert.notEqual((await draft()).config.hands, 'Syringe')

      // Another tab saved a draft after this one.
      await pickHand(page, 'Syringe')
      await settled()
      const other = await page.context().newPage()
      await other.goto(base)
      await pickPreset(other, 'Teal Reserve')
      await other.waitForTimeout(700)
      await click(page, 'Undo')
      await settled()
      assert.equal((await draft()).name, 'Teal Reserve')
      await click(page, 'Redo')
      await settled()
      assert.equal((await draft()).config.hands, 'Syringe')
      await other.close()
    })
  },

  async access() {
    await visit('access', async page => {
      await page.route(studioModule, route => route.abort())
      await page.goto(base)
      await page.locator('.problem').waitFor()
      for (const [width, height] of [[568, 320], [667, 375]]) {
        await page.setViewportSize({ width, height })
        assert(await page.evaluate(() => {
          const stage = document.querySelector('.stage').getBoundingClientRect()
          return [...document.querySelectorAll('.problem > *')].every(node => {
            const box = node.getBoundingClientRect()
            const top = document.elementFromPoint(box.x + box.width / 2, box.bottom - 2)
            return box.top >= stage.top && box.bottom <= stage.bottom && top?.closest('.problem')
          })
        }), 'The problem message is covered at ' + width)
        await page.screenshot({ path: `${results}/launch-problem-${width}.png` })
      }
      for (const close of [() => page.keyboard.press('Escape'), () => click(page, 'Close')]) {
        await button(page, 'Share').focus()
        await page.keyboard.press('Enter')
        await page.getByRole('dialog', { name: 'Share design', exact: true }).waitFor()
        await close()
        await page.getByRole('dialog').waitFor({ state: 'detached' })
        assert(await button(page, 'Share').evaluate(node => node === document.activeElement), 'Share lost focus')
      }
    }, { allow: blockedStudio })
  },

  async links() {
    await prepareLink()
    await visit('links', async page => {
      await page.goto(base)
      await pickPreset(page, 'Heritage Cream')
      const own = await exportBuild(page)
      await openLink(page, base + '#d=not-a-design')
      await notice(page, badNotice)
      await named(page, 'Heritage Cream')
      assert.deepEqual(await exportBuild(page), own)

      const paste = value => page.evaluate(value => { location.hash = value }, value)
      await paste(new URL(link).hash)
      await notice(page, sharedNotice)
      await named(page, 'Shared emerald')
      assert.equal(await hash(page), '')
      await click(page, 'Undo')
      await named(page, 'Heritage Cream')
      await paste(new URL(link).hash.slice(0, -20))
      await notice(page, badNotice)
      assert.deepEqual(await exportBuild(page), own)
    })
  },

  async contextLoss() {
    await visit('context-loss', async page => {
      await page.goto(base)
      await pickPreset(page, 'Glacier Blue')
      await click(page, 'Display time')
      await click(page, 'Photography · 10:10')
      await pickView(page, 'Front')
      await drawn(page)
      await page.mouse.move(480, 500)
      await page.mouse.down()
      await page.mouse.move(600, 540, { steps: 4 })
      await page.mouse.up()
      await click(page, 'Zoom in')
      await click(page, 'Zoom in')
      const zoom = await button(page, 'Reset camera').textContent()
      await page.waitForTimeout(1800)
      const before = await pixels(page)
      const lose = () => page.locator('.stage canvas').evaluate(canvas => {
        canvas.dataset.lost = 'true'
        canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
      })
      const fresh = page.locator('.stage canvas:not([data-lost])')
      const same = async () => {
        assert.equal(await buildName(page).textContent(), 'Glacier Blue')
        assert.equal(await button(page, 'Camera views').locator('span').textContent(), 'Front')
        assert.equal(await button(page, 'Reset camera').textContent(), zoom)
        await until(async () => difference(before, await pixels(page)) < 3, 'same picture after recovery')
      }

      await lose()
      await fresh.waitFor()
      await drawn(page)
      await same()

      await lose()
      await page.locator('.problem').waitFor()
      assert((await page.locator('.problem').innerText()).replace('Try again', '').trim())
      await click(page, 'Try again')
      await fresh.waitFor()
      await drawn(page)
      await same()
    })
  },

  async loading() {
    await visit('loading', async page => {
      const three = []
      page.on('request', request => { if (/\/three[^/]*\.js/.test(request.url())) three.push(request.url()) })
      let release
      const held = new Promise(resolve => { release = resolve })
      await page.route(studioModule, async route => { await held; await route.continue() })
      await page.goto(base)
      const loading = page.locator('.stageLoading[role=status]')
      await loading.waitFor()
      assert.match(await loading.innerText(), /Preparing your watch/)
      await pickHand(page, 'Leaf')
      assert.deepEqual(three, [], 'Controls loaded Three.js')
      release()
      await loading.waitFor({ state: 'detached' })
      await drawn(page)
      assert(three.length, 'Three.js request not seen')
    })
  },

  async blocked() {
    await visit('blocked', async page => {
      await page.route(studioModule, route => route.abort())
      await page.goto(base)
      await page.locator('.problem').waitFor()
      assert((await page.locator('.problem').innerText()).replace('Try again', '').trim())
      assert.equal(await page.locator('.stageLoading').count(), 0)
      await pickPreset(page, 'Copper Atelier')
      await pickHand(page, 'Leaf')
      await page.unroute(studioModule)
      // The browser can cache the failed import, so the button may reload the page.
      await click(page, 'Try again')
      await drawn(page)
      await named(page, 'Copper Atelier')
      assert.equal((await exportBuild(page)).config.hands, 'Leaf')
    }, { allow: blockedStudio })
  },

  async mobile() {
    await visit('mobile', async page => {
      await page.goto(base)
      await drawn(page)
      const inside = async locator => {
        for (const box of await locator.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON())))
          assert(box.width > 0 && box.left >= 0 && box.right <= 390, 'Outside the screen: ' + JSON.stringify(box))
      }
      // main hides overflow, so scrollWidth alone would miss a clipped header.
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
      await inside(page.locator('header .brand, header button'))
      const brand = await page.locator('header .brand').boundingBox()
      const tools = await page.locator('header .headTools').boundingBox()
      assert(brand.x + brand.width <= tools.x, 'Header tools cover the brand')
      await page.screenshot({ path: `${results}/launch-mobile.png` })
      await shareLink(page)
      await click(page, 'Share')
      await inside(page.locator('dialog, dialog button, dialog input, dialog textarea'))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
      await page.screenshot({ path: `${results}/launch-mobile-share.png` })
    }, { viewport: { width: 390, height: 844 } })
  },

  async recovery() {
    const heading = page => page.getByRole('alert').getByRole('heading', { name: 'Something went wrong', exact: true })
    const draft = JSON.stringify({ version: 1, name: 'Rescued' })
    const saved = '[]'

    await visit('recovery-empty', async page => {
      await breakApp(page)
      await page.goto(base)
      await heading(page).waitFor()
      assert.equal(await button(page, 'Download my design').count(), 0)
      assert.equal(await button(page, 'Reload').count(), 1)
      assert.equal(await button(page, 'Start fresh').count(), 1)
    }, { allow: [renderFailure] })

    await visit('recovery', async page => {
      await breakApp(page)
      await page.goto(base)
      await heading(page).waitFor()
      // Written here, because the app that normally writes them is broken.
      await page.evaluate(([draftKey, draft, collectionKey, saved]) => {
        localStorage.setItem(draftKey, draft)
        localStorage.setItem(collectionKey, saved)
      }, [draftKey, draft, collectionKey, saved])

      await Promise.all([page.waitForEvent('load'), click(page, 'Reload')])
      await heading(page).waitFor()
      assert(await heading(page).evaluate(node => node === document.activeElement), 'Heading has no focus')
      assert.match(await page.getByRole('alert').innerText(), /saved builds are safe in this browser/)
      await page.screenshot({ path: `${results}/launch-recovery.png` })
      await page.setViewportSize({ width: 390, height: 844 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
      await page.screenshot({ path: `${results}/launch-recovery-mobile.png` })

      const [file] = await Promise.all([page.waitForEvent('download'), click(page, 'Download my design')])
      assert.equal(file.suggestedFilename(), 'vellune-design.json')
      assert.equal(await readFile(await file.path(), 'utf8'), draft)

      await page.evaluate(() => history.replaceState(null, '', '#d=broken'))
      await Promise.all([page.waitForEvent('load'), click(page, 'Start fresh')])
      await heading(page).waitFor()
      assert.equal(await hash(page), '')
      assert.equal(await stored(page, draftKey), null)
      assert.equal(await stored(page, collectionKey), saved)

      // A draft that cannot be removed must not stop the reload.
      await page.evaluate(() => { Storage.prototype.removeItem = () => { throw new DOMException('Denied', 'SecurityError') } })
      await Promise.all([page.waitForEvent('load'), click(page, 'Start fresh')])
      await heading(page).waitFor()

      await page.unroute(inspectorModule)
      await click(page, 'Reload')
      await named(page, 'Champagne Classic')
      await drawn(page)
    }, { allow: [renderFailure] })
  },

  // The file from the recovery screen is only useful if the app can read it.
  async rescue() {
    await visit('rescue', async page => {
      await page.goto(base)
      await pickPreset(page, 'Teal Reserve')
      await pickHand(page, 'Leaf')
      const own = await exportBuild(page)
      await breakApp(page)
      await page.reload()
      const [file] = await Promise.all([page.waitForEvent('download'), click(page, 'Download my design')])
      const design = JSON.parse(await readFile(await file.path(), 'utf8'))
      await page.unroute(inspectorModule)
      await click(page, 'Start fresh')
      await named(page, 'Champagne Classic')
      await importBuild(page, design)
      await named(page, 'Teal Reserve')
      assert.deepEqual(await exportBuild(page), own)
    }, { allow: [renderFailure] })
  },

  async fullStorage() {
    await visit('full-storage', async page => {
      await page.goto(base)
      await pickPreset(page, 'Sterling Silver')
      await until(() => page.evaluate(() => window.autosaveNotices === 1), 'autosave notice')
      await pickHand(page, 'Leaf')
      await page.waitForTimeout(1500)
      assert.equal(await page.evaluate(() => window.autosaveNotices), 1, 'The notice appeared again')
      await drawn(page)
      assert.equal((await exportBuild(page)).config.hands, 'Leaf')
    }, {
      init: () => {
        Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
        window.autosaveNotices = 0
        let shown = false
        new MutationObserver(() => {
          const now = /autosave/i.test(document.querySelector('.notice')?.textContent ?? '')
          if (now && !shown) window.autosaveNotices++
          shown = now
        }).observe(document, { childList: true, subtree: true, characterData: true })
      }
    })
  }
}

try {
  const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(scenarios)
  for (const name of names) {
    assert(scenarios[name], 'Unknown scenario: ' + name)
    const start = Date.now()
    await scenarios[name]()
    console.log(`${name} passed in ${((Date.now() - start) / 1000).toFixed(1)} s`)
  }
  console.log(process.argv.length > 2 ? 'Selected launch checks passed' : 'Autosave, sharing, loading, recovery and mobile launch checks passed')
} finally {
  await browser.close()
}
