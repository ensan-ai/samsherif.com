import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const base = 'http://127.0.0.1:' + (process.env.PORT || 8791)
const stage = process.argv[2] || 'B01'
const dir = '.wrangler/screens/' + stage
await mkdir(dir, { recursive: true })
const r = await fetch(base + '/api/state')
assert.equal(r.status, 200)
const { data, owner } = await r.json()
assert.equal(owner, false)
assert.ok(data.items.length >= 12)
assert.ok(['lead', 'claude', 'translate', 'sam'].every((id) => data.items.some((x) => x.id === id)))
assert.equal((await fetch(base + '/api/state', { method: 'POST' })).status, 403)
console.log(data.items.map((x) => x.id))
const browser = await chromium.launch()
try {
  for (const lang of ['en', 'ar']) {
    const p = await browser.newPage({ reducedMotion: 'reduce' })
    p.setDefaultTimeout(6000)
    await p.route('**/*', (route) =>
      route.request().url().startsWith(base) && !route.request().url().includes('/api/news')
        ? route.continue()
        : route.abort(),
    )
    for (const path of stage === 'E01' ? ['/'] : ['/', '/about', '/projects']) {
      await p.goto(base + path + '?lang=' + lang)
      await p.waitForSelector('html[dir=' + (lang === 'ar' ? 'rtl' : 'ltr') + ']')
      await p.keyboard.press('Tab')
      assert(await p.locator('.brand').evaluate((el) => el === document.activeElement))
      for (const width of [360, 390, 768, 1024, 1440]) {
        await p.setViewportSize({ width, height: 840 })
        await p.evaluate(() => document.fonts.ready)
        if (path === '/')
          assert(await p.locator('video').evaluate((el) => el.paused && el.src.endsWith('/orbit.mp4')))
        if (stage !== 'E01') {
          await p.locator('.brand img').evaluate((el) => el.decode())
          if (path !== '/')
            await p
              .locator('main img')
              .first()
              .evaluate(async (el) => {
                el.loading = 'eager'
                await el.decode()
                if (!el.alt) throw Error('missing alt')
              })
        }
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          lang + path + width,
        )
        await p.screenshot({ path: dir + '/' + lang + path.slice(1) + width + '.jpg', quality: 78 })
      }
    }
    await p.close()
  }
} finally {
  await browser.close()
}
