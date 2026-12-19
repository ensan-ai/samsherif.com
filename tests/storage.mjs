import { database, migrate } from './d1.mjs'
import assert from 'node:assert/strict'
import { seed } from '../app/data.ts'
import { write } from '../lib/content/store.ts'
import { replay } from '../lib/content/legacy.ts'
await database(async (db, restore) => {
  await migrate(restore)
  await migrate(restore)
  await migrate(db, 1)
  await db.prepare("INSERT INTO records VALUES('site',?,1)").bind(JSON.stringify(seed)).run()
  await db.exec("INSERT INTO readers VALUES('fixture','fixture@example.invalid','en',1000000000000)")
  await migrate(db)
  await migrate(db)
  const items = JSON.parse(
    await db.prepare("SELECT body FROM records WHERE id='site'").first('body'),
  ).items
  items.push({ ...items[0], id: 'secret', draft: true })
  await replay(db, items)
  await replay(db, items)
  await assert.rejects(replay(db, [{ ...items[0], title: 'conflict' }]), { status: 409 })
  const rows = async (d, table) => (await d.prepare('SELECT * FROM ' + table).all()).results
  const before = await rows(db, 'published')
  assert.equal(before.length, 12)
  const { id, payload_json } = before[0]
  const owner = { role: 'owner', id: 'test' }
  const edit = () => write(db, owner, 'save', id, 2, { ...JSON.parse(payload_json), slug: 'changed' })
  const results = await Promise.allSettled([edit(), edit()])
  assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal(results.find((x) => x.reason).reason.status, 409)
  await db
    .prepare("CREATE TRIGGER fault BEFORE INSERT ON audit BEGIN SELECT RAISE(ABORT,'injected'); END")
    .run()
  await assert.rejects(write(db, owner, 'publish', id, 3), /injected/)
  assert.deepEqual(await rows(db, 'published'), before)
  assert.equal((await rows(db, 'catalog'))[0].epoch, 12)
  assert.equal((await rows(db, 'jobs')).length, 12)
  assert.deepEqual(await rows(db, 'pragma_foreign_key_check'), [])
  // Restore into a second empty binding. Replay revisions in order to exercise guards.
  for (const t of [
    'records',
    'readers',
    'content',
    'revisions',
    'releases',
    'legacy_map',
    'audit',
    'jobs',
    'catalog',
  ]) {
    const data = await rows(db, t)
    for (const row of data) {
      const vals = { ...row }
      if (t === 'content') vals.version = 0
      await restore
        .prepare('INSERT OR REPLACE INTO ' + t + ' VALUES(' + Object.keys(vals).map(() => '?') + ')')
        .bind(...Object.values(vals))
        .run()
    }
  }
  assert.deepEqual(await rows(restore, 'published'), before)
  assert.deepEqual(await rows(restore, 'pragma_foreign_key_check'), [])
  console.log('PASS replay, conflict, rollback, restore')
})
