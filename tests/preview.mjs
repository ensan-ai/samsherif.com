import { fixtures } from './access.mjs'
import assert from 'node:assert/strict'
await fixtures(async ({ db, env, login, call }) => {
  const u = await login('member')
  const path = '/api/academy/lesson'
  env.BUCKET = { get: async (key) => ({ body: key, httpMetadata: { contentType: 'text/plain' } }) }
  await db.exec("INSERT INTO content(id,kind) VALUES('course','course')")
  await db.exec("INSERT INTO previews VALUES('course','Fixture',100,'AED','Example')")
  await db.exec(
    "INSERT INTO lessons VALUES('sample','course',1,'free',1),('lesson','course',2,'private',0)",
  )
  assert.equal((await call(u, path)).status, 404)
  env.ACADEMY_ENABLED = 'true'
  assert.equal((await call(null, path)).status, 401)
  assert.equal(await (await call(u, '/api/academy/sample')).text(), 'free')
  assert.equal((await call(u, path)).status, 403)
  await db.prepare("INSERT INTO entitlements VALUES(?,'course','fixture',0,NULL,NULL)").bind(u.id).run()
  assert.equal(await (await call(u, path)).text(), 'private')
  assert.equal((await call(u, path, 'PUT', { offset: 40, completed: false })).status, 200)
  assert.equal((await (await call(u, '/api/academy')).json())[1].offset_seconds, 40)
  await db.exec('UPDATE entitlements SET revoked_at=unixepoch()')
  assert.equal((await call(u, path)).status, 403)
  assert.equal((await call(u, path, 'PUT', { offset: 45, completed: true })).status, 403)
  env.STORE_ENABLED = 'true'
  await db.exec("INSERT INTO content(id,kind) VALUES('product','product')")
  await db.exec("INSERT INTO previews VALUES('product','Fixture',100,'AED','Example')")
  await db.exec(
    "INSERT INTO lessons VALUES('excerpt','product',1,'sample',1),('protected','product',2,'full',0)",
  )
  assert.equal(await (await call(u, '/api/store/excerpt')).text(), 'sample')
  assert.equal((await call(u, '/api/store/protected')).status, 403)
  assert.equal((await call(u, '/api/academy/excerpt')).status, 403)
  console.log('PASS flag, guest, sample, grant, progress, revocation')
})
