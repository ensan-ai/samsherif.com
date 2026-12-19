import { database, migrate } from './d1.mjs'
import { consent } from '../lib/integrations/consent.ts'
import assert from 'node:assert/strict'
await database(async (db) => {
  await migrate(db)
  const inbox = [],
    act = (action, input, now = 100) => consent(db, action, input, async (m) => inbox.push(m), now)
  const choices = {
    email: 'Guest+news@example.invalid',
    news: 'daily',
    offers: 'off',
    zone: 'Asia/Dubai',
    locale: 'ar',
  }
  await assert.rejects(consent(db, 'request', choices), { status: 503 })
  await act('request', choices)
  await assert.rejects(act('confirm', inbox[0], 86500), { status: 422 })
  await act('request', choices, 86501)
  await act('confirm', inbox[1], 86502)
  await assert.rejects(act('confirm', inbox[1], 86503), { status: 422 })
  await assert.rejects(act('manage', { ...choices, ...inbox[3] }, 87403), { status: 422 })
  await act('manage', { ...choices, ...inbox[3], news: 'weekly' }, 86504)
  const get = () => db.prepare("SELECT cadence FROM preferences WHERE topic='news'").first('cadence')
  assert.equal(await get(), 'weekly')
  await act('unsubscribe', inbox[2], 86505)
  await act('unsubscribe', inbox[2], 86506)
  assert.equal(await get(), 'off')
  assert.equal(await db.prepare('SELECT count(*) FROM subscribers').first('count(*)'), 1)
  assert(
    !JSON.stringify((await db.prepare('SELECT * FROM mail_tokens').all()).results).includes(
      inbox[0].token,
    ),
  )
  console.log('PASS no real mail, consent, expiry, resend, duplicate, cadence and unsubscribe')
})
