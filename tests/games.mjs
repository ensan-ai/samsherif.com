import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch()
const base =
  process.env.BASE_URL || 'http://127.0.0.1:' + (process.env.PORT || '8820')
try {
  for (const lang of ['/ar', '']) {
    const page = await browser.newPage({
      reducedMotion: lang ? 'reduce' : 'no-preference',
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const url = base + lang + '/games'
    page.setDefaultTimeout(4500)
    page.on('pageerror', (e) => console.error(e.message))
    await page.goto(url)
    await page.waitForSelector('.packs')
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => localStorage.setItem('sam.games.v1', JSON.stringify(['html', 'nope', 12])))
    await page.reload()
    await page.waitForFunction(() => document.querySelector('.rankStats strong')?.textContent === '300 XP')
    for (const width of [1440, 1152, 1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: width === 1440 ? 1200 : 1050 })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (!lang || ![1440, 390].includes(width)) continue
      await page.screenshot({ path: '.git/games' + width + '.png' })
    }
    await page.locator('.badges button').last().click()
    assert.match(await page.locator('.rankInfo').innerText(), /Obsidian/)
    for (const [i, id] of ['html', 'js', 'sql', 'python'].entries()) {
      if (!lang) await page.setViewportSize({ width: 1440, height: 900 })
      await page.locator('[data-pack=' + id + ']').click()
      await page.waitForSelector('.choices button')
      for (let n = 0; n < 3; n++) {
        const buttons = page.locator('.choices button')
        const correct = (6 - n - i) % 3
        await buttons.nth((correct + 1) % 3).click()
        assert.equal(await page.locator('.gameGo').count(), 0)
        await buttons.nth(correct).click()
        await page.locator('.gameGo').click()
      }
      await page.locator('.prize').evaluate((img) => img.decode())
      assert.match(
        await page.locator('.winCopy').innerText(),
        lang ? /آخر مرحلة خلصت/ : /final level complete/i,
      )
      assert.equal(await page.locator('.earned').count(), i + 1)
      await page.waitForFunction(
        (xp) => document.querySelector('.rankStats strong')?.textContent === xp,
        (i + 1) * 300 + ' XP',
      )
      if (i === 3) {
        await page
          .locator('.rise')
          .evaluate(async (el) => Promise.all(el.getAnimations().map((a) => a.finished)))
        await page
          .locator('.games dialog')
          .screenshot({ path: '.git/obsidian' + (lang ? 'ar' : 'en') + '.png' })
      }
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('.gameGo').click(),
      ])
      assert(!(await readFile(await file.path(), 'utf8')).includes('___'))
      await page.locator('.gameActions [data-challenge]').click()
      await page.waitForFunction(() => document.querySelector('.gameActions + small'))
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), url + '?pack=' + id)
      await page.keyboard.press('Escape')
    }
    await page.reload()
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.packs small').length === 4 &&
        [...document.querySelectorAll('.packs small')].every((n) => n.textContent.includes('✓')),
    )
    await page.goto(url + '?pack=sql')
    await page.waitForSelector('.games dialog[open][aria-label=SQL]')
    await page.waitForSelector('.choices button')
    for (const n of [1, 0, 2]) {
      await page.locator('.choices button').nth(n).click()
      await page.locator('.gameGo').click()
    }
    assert.equal(await page.locator('.rise').count(), 0)
    await page.waitForFunction(
      () => document.querySelector('.rankStats strong')?.textContent === '1200 XP',
    )
    console.log(url, 'passed')
  }
} finally {
  await browser.close()
}
