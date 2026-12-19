import { fixtures } from './access.mjs'
import { member } from '../lib/auth/provider.ts'
import assert from 'node:assert/strict'
await fixtures(async ({ db, login, call }) => {
  const owner = await login('owner'),
    u = await login('member')
  const profile = async () => (await call(u)).json()
  const before = await profile()
  await member(db, u.id, false)
  assert.deepEqual(await profile(), before)
  assert.equal((await call(u, '/api/me/profile', 'PATCH', { avatar_id: 'invalid' })).status, 422)
  const avatar_id = before.avatar_id === 'avatar-01' ? 'avatar-02' : 'avatar-01'
  await call(u, '/api/me/profile', 'PATCH', { alias: 'Example', avatar_id })
  await member(db, u.id, false)
  assert.equal((await profile()).avatar_id, avatar_id)
  const target = await db.prepare('SELECT id FROM published LIMIT 1').first('id')
  const route = '/api/me/reactions/' + target
  assert.equal((await call(null, route, 'PUT', { kind: 'like' })).status, 401)
  for (const kind of ['like', 'useful'])
    assert.equal((await call(u, route, 'PUT', { kind })).status, 200)
  assert.deepEqual((await db.prepare('SELECT kind FROM reactions').all()).results, [{ kind: 'useful' }])
  const { id } = await (
    await call(u, '/api/submissions', 'POST', { kind: 'experience', body: 'Example text', target })
  ).json()
  const list = async () => (await call(null, '/api/submissions?target=' + target)).json()
  assert.deepEqual(await list(), [])
  const review = '/api/studio/submissions/' + id + '/review'
  assert.equal((await call(u, review, 'POST', { state: 'accepted' })).status, 403)
  for (const state of ['rejected', 'accepted', 'hidden']) {
    assert.equal((await call(owner, review, 'POST', { state })).status, 200)
    if (state === 'accepted') {
      assert.equal((await list())[0].alias, 'Example')
      await call(u, '/api/submissions/' + id + '/reports', 'POST', { reason: 'test' })
      assert.equal(await db.prepare('SELECT count(*) FROM reports').first('count(*)'), 1)
    } else assert.deepEqual(await list(), [])
  }
  console.log('PASS avatars, guest, reactions, review, reports, hide')
})
