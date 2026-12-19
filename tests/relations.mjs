import assert from 'node:assert/strict'
import { database, migrate } from './d1.mjs'
import { catalog } from '../lib/content/catalog.ts'
import { write } from '../lib/content/store.ts'
await database(async (db) => {
  await migrate(db)
  const actor = { role: 'owner', id: 'test' }
  const save = (...args) => write(db, actor, ...args)
  const copy = { title: 'Claude', summary: 'Test' }
  async function add(kind, slug, extras = {}) {
    const id = crypto.randomUUID()
    await save('save', id, 0, { slug, en: copy, ar: copy, ...extras }, kind)
    await save('publish', id, 1)
    return id
  }
  const a = await add('tool', 'claude'),
    b = await add('tool', 'compare')
  const get = async (id = a) => (await catalog(db)).localized('ar').find((x) => x.id === id)
  for (let i = 0; i < 15; i++)
    await add('reel', 'r' + i, {
      tools: i ? [a] : [a, b],
      image: i === 4 ? '/f1.webp' : undefined,
      slide: i < 5 ? i + 1 : 0,
    })
  assert.equal((await get()).count, 15)
  assert.equal((await get(b)).count, 1)
  assert.equal((await get()).image, '/f1.webp')
  assert.equal((await get()).url, undefined)
  const extra = await add('reel', 'sixteen', { tools: [a] })
  assert.equal((await get()).count, 16)
  await save('hide', extra, 2)
  assert.equal((await get()).count, 15)
  const path = (await get()).path
  await save('save', a, 2, {
    slug: 'claude',
    en: copy,
    ar: copy,
    image: '/f2.webp',
    url: 'https://example.org/',
  })
  assert.equal((await get()).image, '/f1.webp')
  await save('publish', a, 3)
  assert.equal((await get()).image, '/f2.webp')
  assert.equal((await get()).path, path)
  const slots = (await catalog(db)).localized('en').filter((x) => x.slide)
  assert.equal(slots.length, 5)
  assert(slots.every((x) => x.related[0].url === 'https://example.org/'))
  await assert.rejects(add('reel', 'invalid', { tools: [extra] }), { status: 409 })
  console.log('PASS 15/16/15, comparison, covers, absent URL, five slots, draft, invalid edge')
})
