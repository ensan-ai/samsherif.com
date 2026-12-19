import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const browser = await createRequire(import.meta.url)('playwright-core').chromium.launch()
try {
  for (const prefix of ['', '/ar']) {
    const p = await browser.newPage({ viewport: { width: 360, height: 820 }, hasTouch: true })
    p.setDefaultTimeout(4000)
    await p.route('**/api/news', (r) => r.abort())
    await p.goto('http://127.0.0.1:' + process.env.PORT + prefix + '/')
    await p.waitForSelector('html[dir]')
    await p.locator('.pause').tap()
    await p.waitForFunction(() => document.querySelector('video').paused)
    assert.equal(await p.locator('.bandGroup').first().locator('img').count(), 39)
    const stage = p.locator('.feature')
    const current = await p.locator('.film h2').textContent()
    await stage.dispatchEvent('touchstart', { touches: [{ clientX: 250, clientY: 80, identifier: 1 }] })
    await stage.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 90, clientY: 80, identifier: 1 }],
    })
    await p.waitForFunction((old) => document.querySelector('.film h2').textContent !== old, current)
    await p.locator('.goals button').first().tap()
    await p.locator('.goals [role=status] button').tap()
    await p.locator('.goals button').nth(4).tap()
    await p.waitForSelector('.goals .card')
    await p.goto('http://127.0.0.1:' + process.env.PORT + prefix + '/about')
    await p.locator('.bio a.primary').tap()
    await p.waitForSelector('main a[href^="mailto:"]')
  }
  console.log('PASS touch, pause, logo assets, goals and booking fallback')
} finally {
  await browser.close()
}
