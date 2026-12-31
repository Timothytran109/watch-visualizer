import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const results = 'test-results'
await mkdir(results, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'msedge',
  headless: true,
  args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-webgl', '--enable-gpu'] : []
})

const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, hasTouch: true })
page.setDefaultTimeout(10_000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => {
  if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
})

const button = name => page.getByRole('button', { name, exact: true })
const click = name => button(name).click()
const slider = name => page.getByRole('slider', { name, exact: true })
const magnifier = page.getByRole('switch', { name: 'Date magnifier', exact: true })
const dialog = page.getByRole('dialog')

async function openSection(name) {
  const heading = page.locator('.sectionHead').filter({ hasText: name })
  if (await heading.getAttribute('aria-expanded') !== 'true') await heading.click()
}

async function select(name) {
  await click(name)
  assert.equal(await button(name).getAttribute('aria-pressed'), 'true', name)
}

async function setCase(size, shape) {
  await openSection('Case & bezel')
  await select(shape)
  await select(`${size} mm`)
  assert.match(await page.locator('.metadata').innerText(), new RegExp(`^${size} mm`))
}

async function view(name) {
  await click('Camera views')
  await page.locator('.camera').getByRole('button', { name: new RegExp(`^${name}`) }).click()
  assert.equal(await button('Camera views').locator('span').textContent(), name)
}

async function screenshot(name) {
  // Let the camera interpolate to the new pose before capturing the viewport.
  await page.waitForTimeout(1200)
  assert.equal(await page.locator('.problem').count(), 0)
  await page.screenshot({ path: `${results}/foundation-${name}.png` })
}

async function download(label, filename) {
  const [file] = await Promise.all([page.waitForEvent('download'), click(label)])
  const path = `${results}/foundation-${filename}`
  await file.saveAs(path)
  return readFile(path)
}

async function exportBuild(filename) {
  await click('Build summary')
  const bytes = await download('Export JSON', filename)
  await click('Close')
  return JSON.parse(bytes.toString())
}

async function importBuild(build) {
  await click('My builds')
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'foundation.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(build))
  })
  await dialog.waitFor({ state: 'hidden' })
}

try {
  await page.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await page.locator('canvas').waitFor()
  await page.evaluate(() => document.fonts.ready)

  await setCase(36, 'Cushion')
  await select('Smooth')
  await openSection('Dial')
  await select('Linen')
  await openSection('Hands')
  await select('Leaf')
  await openSection('Crystal')
  await magnifier.click()
  assert.equal(await magnifier.getAttribute('aria-checked'), 'true')
  await openSection('Movement')
  await slider('Date').waitFor()
  await select('Manual')
  assert.equal(await slider('Date').count(), 0)
  assert.equal(await slider('GMT offset').count(), 0)
  await openSection('Crystal')
  assert.equal(await magnifier.count(), 0)
  await view('Front')
  await screenshot('cushion-manual-front')
  await view('Back')
  await screenshot('cushion-manual-back')

  await openSection('Branding')
  const secondary = page.getByLabel('Secondary text')
  assert.equal(await secondary.inputValue(), 'HAND-WOUND')
  await secondary.fill('')
  assert.equal(await secondary.inputValue(), '')
  await view('Macro')
  await screenshot('manual-no-caption')
  await secondary.fill('ONE OF ONE')
  await setCase(39, 'Classic')
  await select('Fluted')
  await view('Perspective')
  await screenshot('classic-39')

  await setCase(40, 'Octagonal')
  await select('Dive')
  await openSection('Dial')
  await select('Guilloché')
  await select('Ice blue')
  await openSection('Hands')
  await select('Pencil')
  await openSection('Movement')
  await select('NH34')
  await slider('Date').waitFor()
  const offset = slider('GMT offset')
  assert.equal(await offset.inputValue(), '0')
  await offset.press('Home')
  assert.equal(await offset.inputValue(), '-12')
  await offset.press('End')
  assert.equal(await offset.inputValue(), '14')
  await offset.press('ArrowLeft')
  assert.equal(await offset.inputValue(), '13')
  await view('Front')
  await screenshot('octagonal-gmt-front')
  await view('Macro')
  await screenshot('octagonal-gmt-macro')
  for (const size of [36, 41]) {
    await setCase(size, 'Octagonal')
    await screenshot('gmt-lens-' + size)
  }
  await setCase(40, 'Octagonal')

  await click('Save build')
  await page.getByLabel('Build name').fill('Foundation GMT')
  await click('Save to my builds')
  const saved = await exportBuild('build.json')
  assert.equal(saved.version, 1)
  assert.equal(saved.name, 'Foundation GMT')
  assert.equal(saved.config.caseShape, 'Octagonal')
  assert.equal(saved.config.size, 40)
  assert.equal(saved.config.hands, 'Pencil')
  assert.equal(saved.config.finish, 'Guilloché')
  assert.equal(saved.config.movement, 'NH34')
  assert.equal(saved.config.gmtOffset, 13)
  assert.equal(saved.config.secondary, 'AUTOMATIC')
  assert.equal(saved.config.manualSecondary, 'ONE OF ONE')

  const png = await download('Export PNG', 'export.png')
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.equal(Math.max(png.readUInt32BE(16), png.readUInt32BE(20)), 3200)

  await page.reload()
  await click('My builds')
  await dialog.getByRole('button', { name: /^Foundation GMT/ }).click()
  assert.deepEqual(await exportBuild('loaded.json'), saved)

  await setCase(41, 'Cushion')
  await view('Side')
  await screenshot('cushion-41-side')
  await importBuild(saved)
  assert.deepEqual(await exportBuild('imported.json'), saved)
  await openSection('Movement')
  assert.equal(await button('NH34').getAttribute('aria-pressed'), 'true')
  assert.equal(await offset.inputValue(), '13')

  await page.setViewportSize({ width: 390, height: 844 })
  await view('Front')
  await offset.scrollIntoViewIfNeeded()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await screenshot('mobile')
  assert.deepEqual(errors, [])
  console.log('Foundation controls, save, JSON roundtrip, PNG export and mobile checks passed.')
} catch (error) {
  await page.screenshot({ path: `${results}/foundation-failure.png` }).catch(() => {})
  if (errors.length) console.error(errors)
  throw error
} finally {
  await browser.close()
}
