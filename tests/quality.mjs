import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:' + process.env.PORT
const browser = await chromium.launch()
const results = []
try {
  for (const prefix of ['', '/ar']) {
    const metrics = []
    for (let i = 0; i < 3; i++) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      })
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 75,
        downloadThroughput: 1200000,
        uploadThroughput: 500000,
      })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      await page.addInitScript(() => {
        window.metrics = { lcp: 0, cls: 0 }
        new PerformanceObserver((l) => {
          window.metrics.lcp = l.getEntries().at(-1).startTime
        }).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) if (!e.hadRecentInput) window.metrics.cls += e.value
        }).observe({ type: 'layout-shift', buffered: true })
      })
      await page.goto(base + prefix + '/')
      await page.waitForTimeout(2600)
      metrics.push(await page.evaluate(() => window.metrics))
      await page.close()
    }
    console.log(prefix, metrics)
    const median = (k) => metrics.map((x) => x[k]).sort((a, b) => a - b)[1]
    results.push({ prefix, lcp: median('lcp'), cls: median('cls'), metrics })
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  for (const locale of ['', '/ar'])
    for (const route of [
      '/',
      '/tools/translate',
      '/work-with-me',
      '/about',
      '/preferences',
      '/account',
    ]) {
      await page.goto(base + locale + route)
      await page.waitForSelector('html[dir]')
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
      const issue = await page.evaluate(async () =>
        (await window.axe.run(document)).violations.map((v) => [
          v.id,
          v.impact,
          v.nodes.slice(0, 2).map((n) => n.target),
        ]),
      )
      console.log(locale + route, JSON.stringify(issue))
      results.push({ path: locale + route, issue })
    }
  writeFileSync('.wrangler/quality.json', JSON.stringify(results, null, 2))
  assert(
    results.every((x) =>
      x.issue ? !x.issue.some((v) => v[1] === 'critical') : x.lcp > 0 && x.lcp <= 2500 && x.cls <= 0.1,
    ),
  )
} finally {
  await browser.close()
}
