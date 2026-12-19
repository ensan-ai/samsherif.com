import { database, migrate } from './d1.mjs'
import { ingest, download } from '../lib/integrations/imports.ts'
import assert from 'node:assert/strict'
await database(async (db) => {
  await migrate(db)
  const config = {
    IMPORT_ENABLED: 'true',
    TELEGRAM_USER: '1',
    TELEGRAM_CHAT: '2',
    TELEGRAM_SECRET: crypto.randomUUID(),
  }
  const req = (data) =>
    new Request('https://test.invalid', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-telegram-bot-api-secret-token': config.TELEGRAM_SECRET,
      },
      body: JSON.stringify(data),
    })
  const msg = (id, text = 'https://instagram.com/reel/A?igsh=1') =>
    req({
      message: {
        chat: { id: 2 },
        from: { id, is_bot: false },
        text,
        date: Math.floor(Date.now() / 1000),
      },
      update_id: 4,
    })
  await assert.rejects(ingest(db, msg(3), config), { status: 403 })
  const telegram = await (await ingest(db, msg(1), config)).json()
  const manual = async (code) =>
    (
      await ingest(
        db,
        req({ url: 'https://www.instagram.com/reel/' + code + '/', key: code }),
        config,
        'owner',
      )
    ).json()
  assert.deepEqual(await manual('A'), telegram)
  assert.notEqual((await manual('B')).id, telegram.id)
  assert.equal(await db.prepare('SELECT count(*) FROM published').first('count(*)'), 0)
  await assert.rejects(ingest(db, msg(1, 'https://instagram.com/reel/B/'), config), { status: 409 })
  const get = (r) => download('https://example.org', ['example.org'], async () => r, /^text\/html/)
  await assert.rejects(get(Response.redirect('https://localhost/')), { status: 422 })
  await assert.rejects(get(new Response('bad')), { status: 422 })
  await assert.rejects(
    get(new Response('x'.repeat(1048577), { headers: { 'content-type': 'text/html' } })),
    { status: 413 },
  )
  console.log('PASS draft dedup, scope, conflict, redirects, size, type')
})
