const allowed = new Set(['reel_open', 'resource_copy', 'game_start', 'save', 'course_open'])
export async function record(db: D1Database, name: string, dim = '') {
  if (!allowed.has(name) || dim.length > 40) return
  const day = new Date().toISOString().slice(0, 10)
  await db
    .prepare(
      'INSERT INTO metric_daily(day,name,dim,value) VALUES(?,?,?,1) ON CONFLICT(day,name,dim) DO UPDATE SET value=value+1',
    )
    .bind(day, name, dim)
    .run()
}
export async function readiness(db: D1Database) {
  const rows = (await db.prepare('SELECT day,name,dim,value FROM metric_daily ORDER BY day DESC LIMIT 40').all())
    .results
  return { events: rows }
}
