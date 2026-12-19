import assert from 'node:assert/strict'
import { database, migrate } from './d1.mjs'
import { pull, archive } from '../lib/integrations/news.ts'
import { catalog } from '../lib/content/catalog.ts'
import { write } from '../lib/content/store.ts'
await database(async (db) => {
  await migrate(db)
  const run = (xml) =>
    pull(
      db,
      'https://example.org/feed',
      ['example.org'],
      async () => new Response(xml, { headers: { 'content-type': 'application/xml' } }),
    )
  const item = (i) =>
    '<item><title>Same headline</title><link>https://example.org/' +
    i +
    '</link><pubDate>2026-01-01</pubDate></item>'
  await run('<rss><channel>' + item(1) + item(1) + item(2) + '</channel></rss>')
  await assert.rejects(run('<!DOCTYPE rss><rss/>'), { status: 422 })
  const rows = (await db.prepare('SELECT * FROM revisions').all()).results
  assert.equal(rows.length, 2)
  const read = async (now) => archive((await catalog(db)).localized('en'), false, now)
  assert.equal((await read()).length, 0)
  const { content_id: id, payload_json } = rows[0],
    owner = { id: 'test', role: 'owner' }
  await write(db, owner, 'save', id, 1, { ...JSON.parse(payload_json), breakingUntil: 500 })
  await write(db, owner, 'publish', id, 2)
  assert.equal((await read(499))[0].breaking, true)
  await assert.rejects(
    pull(db, 'https://example.org', ['example.org'], async () => {
      throw Error('timeout')
    }),
  )
  assert.equal((await read(500))[0].breaking, false)
  assert.equal((await read(501))[0].date, '2026-01-01')
  console.log('PASS duplicate, headline review, DTD, date, TTL, timeout')
})
