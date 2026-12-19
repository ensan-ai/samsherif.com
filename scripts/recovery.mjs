// Disposable synthetic drill. Never accepts live paths, credentials or database IDs.
import { Miniflare } from 'miniflare'
import { readFileSync, readdirSync, mkdirSync, cpSync, writeFileSync, mkdtempSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { migrate } from '../tests/d1.mjs'
import { seed } from '../app/data.ts'
import { replay } from '../lib/content/legacy.ts'
import { catalog } from '../lib/content/catalog.ts'
import { write } from '../lib/content/store.ts'
import { upload, readMedia } from '../lib/content/media.ts'
import { consent } from '../lib/integrations/consent.ts'
import { publicRoute } from '../lib/content/routes.ts'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const manifest = (root) =>
  Object.fromEntries(
    readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name).slice(root.length + 1))
      .sort()
      .map((f) => [f, sha(readFileSync(join(root, f)))]),
  )
mkdirSync('.wrangler', { recursive: true })
const root = mkdtempSync('.wrangler/rehearsal-')
const source = join(root, 'fixture'),
  backup = join(root, 'backup'),
  restore = join(root, 'restore')
const owner = { role: 'owner', id: 'fixture' }
const bytes = readFileSync('public/identity/behind-work.webp')
async function isolated(folder, run) {
  const mf = new Miniflare({
    modules: true,
    script: 'export default {}',
    compatibilityDate: '2026-04-01',
    d1Databases: { DB: '00000000-0000-4000-8000-000000000000' },
    d1Persist: join(folder, 'v3/d1'),
    r2Buckets: ['BUCKET'],
    r2Persist: join(folder, 'v3/r2'),
  })
  try {
    return await run(await mf.getD1Database('DB'), await mf.getR2Bucket('BUCKET'))
  } finally {
    await mf.dispose()
  }
}
async function check(db, bucket) {
  const rows = (await db.prepare('SELECT * FROM published ORDER BY id').all()).results
  const media = await db.prepare('SELECT id FROM media').first('id')
  const image = await readMedia(db, bucket, media)
  assert.equal(image.status, 200)
  assert.equal(sha(Buffer.from(await image.arrayBuffer())), sha(bytes))
  assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results, [])
  assert.equal(await db.prepare('SELECT count(*) n FROM deliveries').first('n'), 0)
  await assert.rejects(consent(db, 'request', {}), { status: 503 })
  const { epoch, localized } = await catalog(db)
  const sitemap = await publicRoute(db, new URL('https://example.invalid/sitemap.xml'))
  assert((await sitemap.text()).includes('/ar/tools/translate'))
  assert.equal(localized('en').length, 12)
  return { epoch, records: rows.length, hash: sha(JSON.stringify(rows)), image: sha(bytes) }
}
const before = await isolated(source, async (db, bucket) => {
  await migrate(db)
  await replay(db, seed.items)
  const req = new Request('https://fixture.invalid', {
    method: 'POST',
    headers: { 'content-type': 'image/webp', 'x-media-rights': 'confirmed' },
    body: bytes,
  })
  const { url } = await (await upload(req, db, bucket, owner)).json()
  const { id, payload_json } = await db
    .prepare("SELECT * FROM published WHERE kind='project' LIMIT 1")
    .first()
  await write(db, owner, 'save', id, 2, { ...JSON.parse(payload_json), image: url })
  await write(db, owner, 'publish', id, 3)
  return check(db, bucket)
})
function copy(from, to) {
  const hashes = manifest(from)
  cpSync(from, to, { recursive: true, errorOnExist: true, force: false })
  assert.deepEqual(manifest(to), hashes)
  return hashes
}
const files = copy(source, backup)
writeFileSync(join(root, 'checksums.json'), JSON.stringify(files))
await isolated(source, async (db) => {
  const id = await db.prepare('SELECT id FROM published WHERE seq=4').first('id')
  await write(db, owner, 'hide', id, 4)
  assert.equal((await catalog(db)).localized('en').length, 11)
})
assert.deepEqual(copy(backup, restore), files)
const after = await isolated(restore, check)
assert.deepEqual(before, after)
assert.deepEqual(manifest(backup), files)
console.log('PASS isolated recovery, 12/11/12, mail off, D1/R2 files:', Object.keys(files).length, after)
