import { database, migrate } from './d1.mjs'
import { betterAuth } from 'better-auth'
import { models } from '../lib/auth/models.ts'
import { member, authorize } from '../lib/auth/provider.ts'
import { privateRoute } from '../lib/private.ts'
import { replay } from '../lib/content/legacy.ts'
import { seed } from '../app/data.ts'
import assert from 'node:assert/strict'
export async function fixtures(run) {
  await database(async (db) => {
    await migrate(db)
    await replay(db, seed.items)
    const origin = 'https://test.invalid'
    const env = {
      DB: db,
      AUTH_ENABLED: 'true',
      AUTH_ORIGIN: origin,
      AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
      GOOGLE_CLIENT_ID: 'fixture',
      GOOGLE_CLIENT_SECRET: 'fixture',
    }
    const auth = betterAuth({
      ...models,
      baseURL: origin,
      database: db,
      secret: env.AUTH_SECRET,
      telemetry: { enabled: false },
      emailAndPassword: { enabled: true },
    })
    async function login(name) {
      const res = await auth.api.signUpEmail({
        body: { email: name + '@example.invalid', password: crypto.randomUUID(), name },
        asResponse: true,
      })
      if (!res.ok) throw Error('fixture setup ' + res.status)
      const { user } = await res.json()
      await db.prepare('UPDATE auth_user SET emailVerified=1 WHERE id=?').bind(user.id).run()
      const actor = await member(db, user.id, true)
      if (name === 'owner' || name === 'editor')
        await db.prepare('INSERT INTO grants(member_id,role) VALUES(?,?)').bind(actor.id, name).run()
      return { cookie: res.headers.get('set-cookie').split(';')[0], id: user.id }
    }
    const request = (user, path = '/api/me', method = 'GET', input, headers = {}) =>
      new Request(origin + path, {
        method,
        headers: {
          cookie: user?.cookie || '',
          origin,
          'content-type': 'application/json',
          'x-sam-action': 'edit',
          ...headers,
        },
        body: JSON.stringify(input),
      })
    const call = (...args) => privateRoute(request(...args), env)
    await run({ db, login, call, env, request })
  })
}
if (process.argv[1].endsWith('/access.mjs'))
  await fixtures(async ({ db, login, call, env, request }) => {
    const a = await login('owner'),
      b = await login('member')
    const profile = async (u) => (await call(u)).json()
    assert.equal((await authorize(request(a), env)).role, 'owner')
    assert.equal((await profile(b)).role, 'member')
    assert.equal(
      (await call(null, '/api/me', 'GET', undefined, { 'x-chatgpt-user-id': a.id })).status,
      401,
    )
    assert.equal((await call(b, '/api/me/profile', 'PATCH', { role: 'owner' })).status, 422)
    assert.equal(
      (
        await call(
          b,
          '/api/me/profile',
          'PATCH',
          { alias: 'Private' },
          { origin: 'https://other.invalid' },
        )
      ).status,
      403,
    )
    const merge = (confirm) =>
      call(b, '/api/me/saves/merge', 'POST', { confirm, ids: ['translate', 'translate', 'missing'] })
    assert.equal((await merge(false)).status, 422)
    await merge(true)
    await merge(true)
    assert.deepEqual((await profile(b)).saves, ['translate'])
    assert.deepEqual((await profile(a)).saves, [])
    assert.equal((await call(b, '/api/me/export', 'POST', { confirm: true })).status, 200)
    assert.equal((await call(b, '/api/me/delete-request', 'POST', { confirm: true })).status, 202)
    assert.equal((await call(b)).status, 401)
    await db.prepare('DELETE FROM auth_session WHERE userId=?').bind(a.id).run()
    assert.equal((await call(a)).status, 401)
    console.log(
      'PASS signed sessions, roles, spoofing, CSRF, merge consent, isolation, export, deletion request, revocation',
    )
  })
