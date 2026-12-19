import { database, migrate } from './d1.mjs'
import { upload, readMedia } from '../lib/content/media.ts'
import { write } from '../lib/content/store.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
await database(async (db, _, bucket) => {
  await migrate(db)
  const actor = { role: 'owner', id: 'test' }
  const source = readFileSync('public/identity/about-sam.webp')
  const send = (bytes, b = bucket) =>
    upload(
      new Request('https://test.invalid', {
        method: 'POST',
        headers: { 'Content-Type': 'image/webp', 'X-Media-Rights': 'confirmed' },
        body: bytes,
      }),
      db,
      b,
      actor,
    )
  await assert.rejects(send('<svg/>'), { status: 415 })
  await assert.rejects(send(new Uint8Array(2097153)), { status: 413 })
  await assert.rejects(
    send(source, {
      put: async () => {
        throw Error()
      },
    }),
    { status: 503 },
  )
  const { id, url } = await (await send(source)).json()
  const get = () => readMedia(db, bucket, id)
  assert.equal((await get()).status, 404)
  const target = crypto.randomUUID()
  await write(
    db,
    actor,
    'save',
    target,
    0,
    { slug: 'cover', en: { title: 'Test', summary: 'Test' }, image: url },
    'tool',
  )
  await write(db, actor, 'publish', target, 1)
  assert.deepEqual(Buffer.from(await (await get()).arrayBuffer()), source)
  await write(db, actor, 'hide', target, 2)
  assert.equal((await get()).status, 404)
  console.log('PASS R2 staged private, released bytes, hidden, size, malformed and failed upload')
})
