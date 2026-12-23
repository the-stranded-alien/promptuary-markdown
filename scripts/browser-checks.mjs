// Accessibility (axe) in every theme, the main dialogs, phone width, offline, and exports that
// ask no other server for anything. PART picks one group. `npm run test:browser` serves the build and runs every group.
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import JSZip from 'jszip'

const PART = process.env.PART || 'themes'
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4178'
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const OUT = process.env.OUT || ''
if (OUT) mkdirSync(OUT, { recursive: true })
const failures = []
const fail = (where, what) => { failures.push(`${where}: ${what}`); console.log(`✘ ${where}: ${what}`) }

const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }) })

// Until nothing is moving any more, however slow the machine is. (An endless animation doesn't count.)
const settled = async page => {
  await page.waitForTimeout(150)
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity), null, { timeout: 15000 })
}
const axe = async (page, where) => {
  await settled(page)
  if (!await page.evaluate(() => Boolean(window.axe))) await page.evaluate(AXE)
  const found = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations.map(v => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map(n => `${n.target.join(' ')} ${n.any[0]?.data?.contrastRatio ?? ''}`).join(', ')}`)))
  for (const violation of found) fail(where, violation)
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) fail(where, 'the page scrolls sideways')
  if (OUT) await page.screenshot({ path: `${OUT}/${where.replace(/\W+/g, '-')}.png` })
}
const open = async ({ theme = 'light', contrast = false, width = 1280, storage = {}, ...options } = {}) => {
  const context = await browser.newContext({ viewport: { width, height: 860 }, reducedMotion: 'reduce', serviceWorkers: 'block', ...options })
  await context.addInitScript(values => { if (!localStorage.getItem('markdown-theme')) for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value) }, {
    'markdown-theme': theme, 'markdown-high-contrast': String(contrast), 'markdown-tour-done': '1',
    'markdown-app-settings': JSON.stringify({ extraThemes: true, showTips: false }), ...storage,
  })
  const page = await context.newPage()
  const where = `${theme}${contrast ? ' high contrast' : ''} ${width}`
  page.on('pageerror', error => fail(where, String(error)))
  page.on('console', message => { if (message.type() === 'error') fail(where, message.text()) })
  await page.goto(BASE)
  await page.getByRole('button', { name: width <= 760 ? 'More' : 'Settings', exact: true }).waitFor()
  return { context, page, where }
}
const each = async (items, lanes, work) => {
  const queue = [...items]
  await Promise.all(Array.from({ length: lanes }, async () => { for (let item = queue.shift(); item; item = queue.shift()) await work(item) }))
}

const parts = {
  async themes() {
    const { THEMES } = await import('../src/themes.js')
    const cases = THEMES.flatMap(({ id }) => [{ theme: id }, { theme: id, contrast: true }])
    cases.push({ theme: 'light', width: 390 }, { theme: 'dark', width: 390 }, { theme: 'dark', width: 390, contrast: true })
    await each(cases, 3, async options => {
      const { context, page, where } = await open(options)
      // A phone has no Editor / Preview / Split switch; the view is chosen before it opens
      if (options.width !== 390) await page.getByRole('button', { name: 'Preview', exact: true }).first().click()
      await page.locator(options.width === 390 ? '.app-shell' : '.book-page').first().waitFor()
      await axe(page, where)
      await context.close()
    })
  },
  async dialogs() {
    await each([{ theme: 'light' }, { theme: 'dark' }, { theme: 'light', contrast: true }, { theme: 'light', width: 390 }], 2, async options => {
      const { context, page, where } = await open(options)
      if (await page.title() !== 'Markdown') fail(where, `the tab says “${await page.title()}”`)
      const narrow = options.width === 390
      const fromMenu = async name => { await page.getByRole('button', { name: 'More', exact: true }).click(); await page.getByRole('menuitem', { name, exact: true }).click() }
      if (narrow) await fromMenu('Settings')
      else await page.getByRole('button', { name: 'Settings', exact: true }).click()
      const settings = page.getByRole('dialog', { name: 'Settings' })
      for (const name of ['Workspace', 'Appearance', 'Features', 'Storage', 'App', 'Versions', 'About']) {
        await settings.getByRole('button', { name, exact: true }).click()
        await axe(page, `${where} Settings ${name}`)
      }
      await page.keyboard.press('Escape')
      await settings.waitFor({ state: 'detached' })
      if (narrow) await fromMenu('Help')
      else await page.getByRole('button', { name: /^Help/ }).click()
      await page.getByRole('dialog').waitFor()
      await axe(page, `${where} Help`)
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await page.keyboard.press('ControlOrMeta+k')
      await page.getByPlaceholder('Jump to file, heading, template, or command…').waitFor()
      await axe(page, `${where} palette`)
      await context.close()
    })
    // Every button of the header is on the screen, at every width
    const { context, page } = await open()
    for (const width of [320, 360, 390, 480, 640, 700, 760, 768, 834, 1024, 1280]) {
      await page.setViewportSize({ width, height: 860 })
      await settled(page)
      const outside = await page.evaluate(() => [...document.querySelectorAll('header.surface-header button')].filter(button => { const box = button.getBoundingClientRect(); return box.width && (box.left < 0 || box.right > innerWidth + 0.5) }).map(button => button.getAttribute('aria-label') || button.textContent.trim()))
      if (outside.length) fail(`header ${width}`, `off the screen: ${outside.join(', ')}`)
    }
    await context.close()
  },
  async exports() {
    const { context, page } = await open({ acceptDownloads: true })
    const command = async (search, name) => {
      await page.keyboard.press('ControlOrMeta+k')
      await page.getByPlaceholder('Jump to file, heading, template, or command…').fill(search)
      await page.getByRole('option', { name }).first().click()
    }
    await page.locator('textarea.editor-textarea').fill('---\nstyle: classic\n---\n# Maths\n\nInline $x^2$ and\n\n$$\\int_0^1 x\\,dx$$\n')
    const other = text => [...text.matchAll(/<(?:link|script|img)[^>]+(?:href|src)="(https?:[^"]+)"|url\((https?:[^)]+)\)|@import[^;]+https?:[^;]+/g)].map(match => match[0])

    await command('website', /Publish/i)
    const siteReady = page.waitForEvent('download')
    await page.getByRole('dialog').getByRole('button', { name: /(Create|Make|Publish|Download)/ }).last().click()
    const zip = await JSZip.loadAsync(readFileSync(await (await siteReady).path()))
    const names = Object.keys(zip.files)
    for (const name of names.filter(item => /\.(html|css|js)$/.test(item))) for (const link of other(await zip.file(name).async('string'))) fail('website', `${name} asks another server: ${link}`)
    if (!names.some(name => /fonts\/KaTeX_Main-Regular\.woff2$/.test(name))) fail('website', 'the maths fonts are missing')
    if (!names.some(name => /fonts\/lora-\d+\.woff2$/.test(name))) fail('website', 'the document style’s font is missing')
    // Open the website itself and see that its fonts load
    const site = await browser.newContext()
    const sitePage = await site.newPage()
    await sitePage.route('**/*', async route => {
      const { hostname, pathname } = new URL(route.request().url())
      const file = zip.file(decodeURIComponent(pathname.slice(1)))
      if (hostname !== 'site.test') fail('website', `asks ${hostname}`)
      if (!file) return route.fulfill({ status: 404, body: '' })
      const type = { html: 'text/html', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2' }[pathname.split('.').pop()] ?? 'application/octet-stream'
      return route.fulfill({ body: await file.async('nodebuffer'), contentType: type })
    })
    const fontsIn = target => target.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family.replace(/"/g, '')) })
    await sitePage.goto(`http://site.test/${names.find(name => /\.html$/.test(name) && name !== 'index.html') ?? 'index.html'}`)
    const siteFonts = await fontsIn(sitePage)
    for (const family of ['KaTeX_Main', 'Lora']) if (!siteFonts.includes(family)) fail('website', `${family} did not load (${siteFonts})`)
    await site.close()

    await page.getByRole('button', { name: 'Preview', exact: true }).first().click()
    await page.locator('.book-page .katex').first().waitFor()
    const htmlReady = page.waitForEvent('download')
    await command('HTML', /HTML/)
    const html = readFileSync(await (await htmlReady).path(), 'utf8')
    for (const link of other(html)) fail('HTML file', `asks another server: ${link}`)
    const plain = await browser.newContext({ offline: true })
    const htmlPage = await plain.newPage()
    await htmlPage.setContent(html)
    const htmlFonts = await fontsIn(htmlPage)
    for (const family of ['KaTeX_Main', 'Lora']) if (!htmlFonts.includes(family)) fail('HTML file', `${family} did not load (${htmlFonts})`)
    await plain.close()
    await context.close()

    // Offline: after one visit the app opens without a connection
    const { context: away, page: awayPage } = await open({ serviceWorkers: 'allow' })
    await awayPage.evaluate(() => navigator.serviceWorker.ready)
    await awayPage.waitForFunction(() => navigator.serviceWorker.controller)
    await away.setOffline(true)
    await awayPage.reload()
    await awayPage.getByRole('button', { name: 'Settings', exact: true }).waitFor()
    // A missing file while offline is not an update
    await awayPage.evaluate(() => window.dispatchEvent(Object.assign(new Event('vite:preloadError', { cancelable: true }), { payload: new Error('Failed to fetch dynamically imported module: x') })))
    await awayPage.waitForTimeout(500)
    if (await awayPage.getByText('has been updated').count()) fail('offline', 'says the app was updated')
    await away.close()
  },
}

try {
  await parts[PART]()
  console.log(failures.length ? `${failures.length} to fix` : `${PART}: no problems`)
} catch (error) {
  fail(PART, error.message)
} finally {
  await browser.close()
}
process.exitCode = failures.length ? 1 : 0
