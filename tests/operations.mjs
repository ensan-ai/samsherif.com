import { database, migrate } from './d1.mjs'
import { drain, health } from '../lib/operations.ts'
import { replay } from '../lib/content/legacy.ts'
import { seed } from '../app/data.ts'
import assert from 'node:assert/strict'
await database(async (db) => {
  await migrate(db)
  await replay(db, seed.items)
  await assert.rejects(health(db, { role: 'editor' }), { status: 403 })
  const read = async () => (await (await health(db, { role: 'owner' })).json()).counts
  const now = Math.floor(Date.now() / 1000) + 5
  assert.equal((await read()).pending, 12)
  const jobs = await Promise.all([drain(db, now), drain(db, now)])
  assert.equal(jobs[0] + jobs[1], 12)
  await db.exec(
    "INSERT INTO jobs(id,dedup_key,kind,target_ref) VALUES('invalid','invalid','catalog','absent')",
  )
  for (const delay of [0, 60, 360, 2160]) assert.equal(await drain(db, now + delay), 1)
  assert.equal((await read()).review, 1)
  assert.equal(await drain(db, now + 3000), 0)
  console.log('PASS owner health, concurrent leases, bounded retry and review')
})
