import { z } from 'zod'
import { body, reply, type Actor } from '../auth/gateway'
import { problem } from '../content/store'
export function period(when: Date, zone: string, cadence: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(when)
      .map((x) => [x.type, x.value]),
  )
  const day = parts.year + '-' + parts.month + '-' + parts.day
  if (+parts.hour < 9 || (cadence === 'weekly' && new Date(day).getUTCDay() !== 1)) return null
  return cadence + ':' + day
}
export async function campaigns(db: D1Database, req: Request, actor: Actor) {
  if (actor.role !== 'owner') throw problem(403)
  const path = new URL(req.url).pathname
  if (req.method === 'GET')
    return reply(
      (await db.prepare('SELECT * FROM campaigns ORDER BY period_key DESC LIMIT 50').all()).results,
    )
  if (req.method !== 'POST') throw problem(405)
  const input = await body(req)
  const match = path.match(/^\/api\/studio\/campaigns\/([a-f0-9-]{36})\/approve$/)
  if (match) {
    const { version } = z
      .object({ confirm: z.literal(true), version: z.number().int().positive() })
      .parse(input)
    const result = await db
      .prepare(
        "UPDATE campaigns SET state='approved',approved_at=unixepoch(),approved_by=? WHERE id=? AND state='draft' AND body_version=?",
      )
      .bind(actor.id, match[1], version)
      .run()
    if (!result.meta.changes) throw problem(409)
    return reply({ approved: true })
  }
  const x = z
    .object({
      topic: z.enum(['news', 'offers']),
      locale: z.enum(['en', 'ar']),
      cadence: z.enum(['daily', 'weekly']),
      date: z.string().date(),
      body: z.string().trim().min(1).max(8000),
    })
    .strict()
    .parse(input)
  const id = crypto.randomUUID()
  const result = await db
    .prepare(
      'INSERT OR IGNORE INTO campaigns(id,topic,locale,period_key,cadence,body) VALUES(?,?,?,?,?,?)',
    )
    .bind(id, x.topic, x.locale, x.cadence + ':' + x.date, x.cadence, x.body)
    .run()
  if (!result.meta.changes) throw problem(409)
  return reply({ id }, 201)
}
export async function dryRun(
  db: D1Database,
  id: string,
  when: Date,
  simulate: (key: string) => Promise<string>,
  after = '',
) {
  const rows = (
    await db
      .prepare(
        "SELECT s.id,s.zone,s.version,c.cadence,c.period_key FROM subscribers s JOIN campaigns c ON c.locale=s.locale JOIN preferences p ON p.subscriber_id=s.id AND p.topic=c.topic AND p.cadence=c.cadence WHERE c.id=? AND s.state='active' AND c.state='approved' AND s.id>? ORDER BY s.id LIMIT 50",
      )
      .bind(id, after)
      .all<{ id: string; zone: string; version: number; cadence: string; period_key: string }>()
  ).results
  for (const s of rows) {
    if (period(when, s.zone, s.cadence) !== s.period_key) continue
    const result = await db
      .prepare(
        "INSERT OR IGNORE INTO deliveries(campaign_id,subscriber_id,state,attempted_at,consent_version) SELECT c.id,s.id,'unknown',unixepoch(),s.version FROM subscribers s JOIN campaigns c ON c.locale=s.locale JOIN preferences p ON p.subscriber_id=s.id AND p.topic=c.topic AND p.cadence=c.cadence WHERE c.id=? AND s.id=? AND s.version=? AND s.state='active' AND c.state='approved'",
      )
      .bind(id, s.id, s.version)
      .run()
    if (!result.meta.changes) continue
    try {
      const receipt = await simulate(id + ':' + s.id)
      await db
        .prepare(
          "UPDATE deliveries SET state='simulated',provider_id=? WHERE campaign_id=? AND subscriber_id=?",
        )
        .bind(receipt, id, s.id)
        .run()
    } catch {
      /* Unknown outcome requires reconciliation. */
    }
  }
  return rows.length === 50 ? rows.at(-1)!.id : null
}
export async function suppress(db: D1Database, id: string, reason: 'bounce' | 'complaint') {
  await db.batch([
    db.prepare("UPDATE subscribers SET state='suppressed',version=version+1 WHERE id=?").bind(id),
    db
      .prepare(
        "INSERT INTO consent_log SELECT ?,id,'suppression',?,'v1',unixepoch() FROM subscribers WHERE id=?",
      )
      .bind(crypto.randomUUID(), reason, id),
  ])
}
