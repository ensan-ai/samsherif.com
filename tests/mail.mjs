import { database, migrate } from './d1.mjs'
import { dryRun, period, suppress, campaigns } from '../lib/integrations/campaigns.ts'
import { consent } from '../lib/integrations/consent.ts'
import assert from 'node:assert/strict'
const zone = 'America/New_York'
assert.equal(period(new Date('2026-03-08T12:59Z'), zone, 'daily'), null)
assert.equal(period(new Date('2026-03-08T13:00Z'), zone, 'daily'), 'daily:2026-03-08')
assert.equal(period(new Date('2026-11-02T14:00Z'), zone, 'weekly'), 'weekly:2026-11-02')
assert.equal(period(new Date('2026-11-02T13:59Z'), zone, 'weekly'), null)
await database(async (db) => {
  await migrate(db)
  for (let i = 0; i < 6; i++) {
    const box = [],
      run = (action, input) => consent(db, action, input, async (m) => box.push(m))
    await run('request', {
      email: i + '@example.invalid',
      news: i === 2 ? 'off' : 'daily',
      offers: i === 2 ? 'daily' : 'off',
      zone,
      locale: i === 1 ? 'ar' : 'en',
    })
    await run('confirm', box[0])
    if (i === 3) await run('unsubscribe', box[1])
    if (i >= 4)
      await suppress(
        db,
        await db.prepare('SELECT id FROM subscribers WHERE email_key=?').bind(box[0].email).first('id'),
        i === 4 ? 'bounce' : 'complaint',
      )
  }
  const request = (suffix, data) =>
    campaigns(
      db,
      new Request('https://test.invalid/api/studio/campaigns' + suffix, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      }),
      { role: 'owner', id: 'fixture' },
    )
  const { id } = await (
    await request('', {
      topic: 'news',
      locale: 'en',
      cadence: 'daily',
      date: '2026-03-08',
      body: 'Example',
    })
  ).json()
  await request('/' + id + '/approve', { confirm: true, version: 1 })
  let count = 0
  const run = () =>
    dryRun(db, id, new Date('2026-03-08T13:00Z'), async () => {
      count++
      throw Error('timeout')
    })
  await Promise.all([run(), run()])
  await run()
  assert.equal(count, 1)
  assert.equal(await db.prepare('SELECT state FROM deliveries').first('state'), 'unknown')
  console.log('PASS DST, locale, topic, cancellation, suppression, duplicate and ambiguous result')
})
