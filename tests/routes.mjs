import { database, migrate } from './d1.mjs'
import { write } from '../lib/content/store.ts'
import { publicRoute } from '../lib/content/routes.ts'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const base = 'http://127.0.0.1:' + process.env.PORT
await database(async (db) => {
  await migrate(db)
  const id = crypto.randomUUID()
  const commit = (action, n, slug) =>
    write(
      db,
      { role: 'owner', id: 'fixture' },
      action,
      id,
      n,
      { slug, en: { title: 'Fixture', summary: 'Test' } },
      'tool',
    )
  const get = (path) => publicRoute(db, new URL(path, base))
  await commit('save', 0, 'first')
  await commit('publish', 1)
  await commit('save', 2, 'next')
  await commit('publish', 3)
  const alias = await get('/tools/first')
  assert.equal(alias.status, 301)
  assert.equal(alias.headers.get('Location'), '/tools/next')
  await commit('hide', 4)
  assert.equal((await get('/tools/first')).status, 404)
  assert(!(await (await get('/sitemap.xml')).text()).includes('/tools/next'))
  await commit('retire', 5)
  assert.equal((await get('/tools/next')).status, 410)
})
const browser = await createRequire(import.meta.url)('playwright-core').chromium.launch()
try {
  const p = await browser.newPage({ javaScriptEnabled: false })
  p.setDefaultTimeout(3500)
  const sitemap = await (await fetch(base + '/sitemap.xml')).text()
  for (const [path, title] of [
    ['/tools/translate', 'Live translation'],
    ['/ar/tools/translate', 'سماعتك بترجم'],
  ]) {
    assert(sitemap.includes(path))
    assert.equal((await p.goto(base + path)).status(), 200)
    assert((await p.title()).includes(title))
    assert((await p.locator('main p').first().textContent()).length > 20)
    assert.equal(await p.locator('html').getAttribute('lang'), path.startsWith('/ar') ? 'ar' : 'en')
    assert.equal(await p.locator('link[hreflang]').count(), 2)
  }
  assert.equal((await p.goto(base + '/ar/')).status(), 200)
  const t = await browser.newPage({ viewport: { width: 390, height: 700 } })
  t.setDefaultTimeout(4000)
  await t.route('**/api/news', (route) => route.abort())
  await t.goto(base + '/tools?lang=ar&item=translate')
  await t.waitForSelector('dialog[open]')
  await t.keyboard.press('Escape')
  const last = t.locator('.card').last()
  await last.focus()
  const scroll = await t.evaluate(() => scrollY)
  await t.keyboard.press('Enter')
  await t.waitForSelector('dialog[open]')
  await t.goBack()
  await t.waitForSelector('dialog[open]', { state: 'hidden' })
  await t.waitForFunction(() => document.activeElement.classList.contains('card'))
  assert.equal(await t.evaluate(() => scrollY), scroll)
  console.log('PASS SSR, sitemap, legacy, alias, hide, retire, Back')
} finally {
  await browser.close()
}
