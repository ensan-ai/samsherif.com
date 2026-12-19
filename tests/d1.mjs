import { Miniflare } from 'miniflare'
import { readFileSync, readdirSync } from 'node:fs'
export async function database(run) {
  const mf = new Miniflare({
    modules: true,
    script: 'export default {}',
    r2Buckets: ['BUCKET'],
    d1Databases: ['DB', 'RESTORE'],
    compatibilityDate: '2026-04-01',
  })
  try {
    await run(
      await mf.getD1Database('DB'),
      await mf.getD1Database('RESTORE'),
      await mf.getR2Bucket('BUCKET'),
    )
  } finally {
    await mf.dispose()
  }
}
export async function migrate(db, limit = 999) {
  await db.exec('CREATE TABLE IF NOT EXISTS applied(name TEXT PRIMARY KEY)')
  for (const name of readdirSync('drizzle')
    .filter((x) => x.endsWith('.sql'))
    .sort()
    .slice(0, limit)) {
    if (await db.prepare('SELECT name FROM applied WHERE name=?').bind(name).first()) continue
    const steps = readFileSync('drizzle/' + name, 'utf8')
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean)
    await db.batch([
      ...steps.map((s) => db.prepare(s)),
      db.prepare('INSERT INTO applied VALUES(?)').bind(name),
    ])
  }
}
