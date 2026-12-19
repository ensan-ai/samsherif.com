import { chromium } from 'playwright-core'
import { fixtures } from './access.mjs'
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:' + process.env.PORT
await fixtures(async ({ login, call }) => {
  const owner = await login('owner')
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(6000)
    await page.route('**/api/**', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (!url.pathname.match(/^\/api\/(studio|me|avatars)/)) return route.continue()
      const headers = req.headers()
      const response = await call(
        owner,
        url.pathname + url.search,
        req.method(),
        req.postData() ? req.postDataJSON() : undefined,
        headers['if-match'] ? { 'If-Match': headers['if-match'] } : {},
      )
      await route.fulfill({
        status: response.status,
        contentType: 'application/json',
        body: await response.text(),
      })
    })
    await page.goto(base + '/ar/account')
    await page.locator('main summary').first().click()
    const choice = page.locator('main .avatars [aria-pressed=false]').first()
    const src = await choice.locator('img').getAttribute('src')
    await choice.click()
    await page.waitForSelector('main .avatars [aria-pressed=true] img[src="' + src + '"]')
    await page.reload()
    await page.waitForSelector('main img[width="48"][src="' + src + '"]')
    await page.screenshot({ path: '.wrangler/screens/account.jpg' })
    await page.goto(base + '/studio')
    await page.getByLabel('slug', { exact: true }).fill('review')
    for (const lang of ['en', 'ar']) {
      await page.getByLabel(lang + ' title').fill('Test')
      await page.getByLabel(lang + ' summary').fill('Test summary')
    }
    await page.getByText('Save draft', { exact: true }).click()
    await page.getByText('Recorded version 1').waitFor()
    await page.getByText('publish', { exact: true }).click()
    await page.getByText('Recorded version 2').waitFor()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: '.wrangler/screens/studio.jpg' })
    console.log('PASS signed mobile profile reload and Studio publish')
  } finally {
    await browser.close()
  }
})
