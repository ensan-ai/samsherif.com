import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const browser = await createRequire(import.meta.url)('playwright-core').chromium.launch()
try {
  const p = await browser.newPage()
  p.setDefaultTimeout(5000)
  let requests = []
  await p.route('**/api/news', (r) => r.abort())
  p.on('request', (r) => requests.push(decodeURI(r.url()) + (r.postData() || '')))
  await p.goto('http://127.0.0.1:' + process.env.PORT + '/ar/')
  await p.locator('[aria-label=Search]').click()
  const q = 'فين بتاع السماعات'
  await p.locator('dialog input').fill(q)
  await p.waitForSelector('.results a[href*="translate"]')
  assert(!requests.join('').includes(q))
  console.log('PASS local question')
} finally {
  await browser.close()
}
