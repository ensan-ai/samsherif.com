import { fixtures } from './access.mjs'
import assert from 'node:assert/strict'
import { defaults } from '../lib/content/studio.ts'
await fixtures(async ({ login, call, db }) => {
  const a = await login('owner'),
    b = await login('editor'),
    c = await login('member')
  const base = '/api/studio/content'
  const change = (u, path, method, input, n) => call(u, path, method, input, { 'If-Match': String(n) })
  assert.equal((await call(c, base)).status, 403)
  const data = {
    slug: 'faq',
    en: { title: 'question', summary: 'answer' },
    ar: { title: 'سؤال', summary: 'إجابة' },
    slide: 1,
    url: 'https://example.org/',
  }
  const { id } = await (await call(b, base, 'POST', { kind: 'faq', data })).json()
  assert(id)
  const path = base + '/' + id
  assert.equal((await change(b, path + '/publish', 'POST', {}, 1)).status, 403)
  assert.equal((await change(a, path + '/publish', 'POST', {}, 1)).status, 200)
  assert.equal((await change(b, path, 'PATCH', { data }, 1)).status, 409)
  assert.equal((await change(a, path + '/hide', 'POST', {}, 2)).status, 200)
  assert.equal((await change(a, path + '/restore', 'POST', { seq: 1 }, 3)).status, 200)
  assert.equal((await change(a, path, 'PATCH', { data: { ...data, image: 'bad.svg' } }, 4)).status, 422)
  const layout = (n, publish) =>
    change(
      a,
      '/api/studio/layout/site',
      'PUT',
      {
        data: {
          ...defaults,
          accent: '#ff9234',
          rows: ['projects'],
          band: { ...defaults.band, visible: false },
        },
        publish,
      },
      n,
    )
  assert.equal((await layout(0, false)).status, 200)
  assert.equal((await layout(0, true)).status, 409)
  assert.equal((await layout(1, true)).status, 200)
  assert.equal(
    await db.prepare('SELECT count(*) n FROM audit WHERE target_ref=?').bind(id).first('n'),
    4,
  )
  assert(!(await (await call(b, base)).text()).includes('@example.invalid'))
  console.log('PASS editor/owner/member, stale, invalid media, FAQ, hide, restore, layout, audit')
})
