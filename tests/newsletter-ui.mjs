import { chromium } from 'playwright-core'
import { database, migrate } from './d1.mjs'
import { privateRoute } from '../lib/private.ts'
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:' + process.env.PORT
await database(async (db) => {
  await migrate(db)
  const messages = []
  const env = {
    DB: db,
    TRANSACTIONAL_ENABLED: 'true',
    PUBLIC_ORIGIN: 'https://example.invalid',
    TRANSACTIONAL_MAIL: { send: async (m) => messages.push(m) },
  }
  const browser = await chromium.launch()
  try {
    for (const prefix of ['', '/ar']) {
      messages.length = 0
      const page = await browser.newPage({ viewport: { width: 360, height: 820 } })
      page.setDefaultTimeout(5000)
      await page.route('**/api/**', async (route) => {
        const req = route.request()
        if (!/\/api\/(newsletter|preferences)/.test(req.url())) return route.continue()
        const r = await privateRoute(
          new Request(req.url(), {
            method: req.method(),
            headers: req.headers(),
            body: req.postData() || undefined,
          }),
          env,
        )
        await route.fulfill({ status: r.status, contentType: 'application/json', body: await r.text() })
      })
      await page.goto(base + prefix + '/preferences')
      await page.locator('input[type=email]').fill((prefix ? 'ar' : 'en') + '@example.invalid')
      await page.selectOption('[name=news]', 'daily')
      const submit = () => page.locator('form button').click()
      await submit()
      await page.getByText(prefix ? 'راجع بريدك' : 'Check your inbox', { exact: true }).waitFor()
      assert.equal(messages.length, 1)
      const visit = async (i) => {
        const url = new URL(messages[i].text.split('\n')[1])
        await page.goto(base + url.pathname + url.hash)
        await page.waitForFunction(() => !location.hash)
      }
      await visit(0)
      assert.equal(
        await db.prepare("SELECT count(*) n FROM subscribers WHERE state='active'").first('n'),
        0,
      )
      await submit()
      await page.getByText(prefix ? 'تم التأكيد' : 'Confirmed', { exact: true }).waitFor()
      await visit(2)
      await page.selectOption('[name=news]', 'weekly')
      await submit()
      await page.getByText(prefix ? 'تم التأكيد' : 'Confirmed', { exact: true }).waitFor()
      await visit(1)
      await submit()
      await page.getByText(prefix ? 'تم الإلغاء' : 'Unsubscribed', { exact: true }).waitFor()
      assert.equal(
        await db.prepare("SELECT count(*) n FROM subscribers WHERE state='active'").first('n'),
        0,
      )
      await page.close()
    }
    console.log('PASS EN/AR guest browser request, POST-only confirmation, cadence and unsubscribe')
  } finally {
    await browser.close()
  }
})
