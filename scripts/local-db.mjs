import { Miniflare } from 'miniflare'
import { migrate } from '../tests/d1.mjs'
import { replay } from '../lib/content/legacy.ts'
import { seed } from '../app/data.ts'
const mf = new Miniflare({
  modules: true,
  script: 'export default {}',
  d1Databases: { DB: '00000000-0000-4000-8000-000000000000' },
  d1Persist: '.wrangler/state/v3/d1',
  compatibilityDate: '2026-04-01',
})
try {
  const db = await mf.getD1Database('DB')
  const tables = (
    await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()
  ).results.map((r) => r.name)
  if (tables.includes('records') && !tables.includes('applied')) {
    if (
      !tables.includes('readers') ||
      (await db.prepare('SELECT 1 FROM records UNION ALL SELECT 1 FROM readers LIMIT 1').first())
    )
      throw Error('Requires empty local baseline')
    await db.exec('CREATE TABLE applied(name TEXT PRIMARY KEY)')
    await db.exec("INSERT INTO applied VALUES('0000_flat_gorgon.sql')")
  }
  await migrate(db)
  await replay(db, seed.items)
  console.log(await db.prepare('SELECT count(*) AS published FROM published').first())
} finally {
  await mf.dispose()
}
