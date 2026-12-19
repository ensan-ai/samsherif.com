import { z } from 'zod'
import { body, reply, type Actor } from '../auth/gateway'
import { write, problem } from './store'
import { brands, defaultBand } from '../../app/brands'
const layout = z
  .object({
    auto: z.boolean(),
    accent: z.string().regex(/^#[a-fA-F0-9]{6}$/),
    rows: z
      .array(z.enum(['tools', 'guides', 'projects', 'resources', 'reels']))
      .max(5)
      .refine((x) => new Set(x).size === x.length),
    band: z
      .object({
        visible: z.boolean(),
        speed: z.number().min(15).max(100),
        hidden: z.array(z.string().refine((k) => Object.hasOwn(brands, k))).max(39),
      })
      .strict(),
    seconds: z.number().min(4).max(60),
  })
  .strict()
export const defaults = {
  auto: true,
  accent: '#ff924e',
  rows: ['reels', 'tools', 'guides', 'resources', 'projects'],
  band: defaultBand,
  seconds: 7.5,
}
export async function studio(db: D1Database, req: Request, actor: Actor) {
  if (actor.role === 'member') throw problem(403)
  const owner = actor.role === 'owner',
    path = new URL(req.url).pathname
  const q = (sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args)
  if (path === '/api/studio/content' && req.method === 'GET') {
    const rows = await db
      .prepare(
        'SELECT c.id,c.kind,c.state,c.version,r.payload_json,l.seq live FROM content c JOIN revisions r ON c.id=r.content_id AND c.version=r.seq LEFT JOIN releases l ON c.id=l.content_id ORDER BY c.updated_at DESC,c.id',
      )
      .all()
    const settings = await db
      .prepare("SELECT seq,draft_json FROM settings_history WHERE key='site' ORDER BY seq DESC LIMIT 1")
      .first()
    return reply({
      owner,
      items: rows.results,
      settings: settings || { seq: 0, draft_json: JSON.stringify(defaults) },
    })
  }
  if (path === '/api/studio/media') throw problem(415)
  const input = await body(req)
  if (path === '/api/studio/content' && req.method === 'POST') {
    const kind = z
      .enum(['tool', 'reel', 'guide', 'resource', 'project', 'news', 'faq', 'page', 'service'])
      .parse(input.kind)
    return reply(await write(db, actor, 'save', crypto.randomUUID(), 0, input.data, kind), 201)
  }
  const match = req.headers.get('If-Match')
  if (!match || !/^\d{1,9}$/.test(match)) throw problem(409)
  const base = Number(match)
  if (path === '/api/studio/layout/site' && req.method === 'PUT') {
    if (!owner) throw problem(403)
    const next = base + 1
    const data = layout.parse(input.data)
    const batch = [
      q(
        "INSERT INTO settings_history(key,seq,draft_json,actor_ref) VALUES('site',?,?,?)",
        next,
        JSON.stringify(data),
        actor.id,
      ),
    ]
    if (input.publish === true)
      batch.push(
        q("INSERT OR REPLACE INTO settings_live VALUES('site',?)", next),
        db.prepare('UPDATE catalog SET epoch=epoch+1,changed_at=unixepoch()'),
      )
    batch.push(
      q(
        "INSERT INTO audit(id,actor_ref,action,target_ref,seq,request_id) VALUES(?,?,?,'site',?,?)",
        crypto.randomUUID(),
        actor.id,
        input.publish === true ? 'layout_publish' : 'layout_save',
        next,
        crypto.randomUUID(),
      ),
    )
    try {
      await db.batch(batch)
    } catch (e) {
      if (String(e).includes('stale_settings')) throw problem(409)
      throw e
    }
    return reply({ version: next })
  }
  const m = path.match(/^\/api\/studio\/content\/([a-f0-9-]{36})(?:\/(publish|hide|restore))?$/)
  if (!m || req.method !== (m[2] ? 'POST' : 'PATCH')) throw problem(404)
  const action = (m[2] || 'save') as 'save' | 'hide' | 'restore' | 'publish'
  return reply(
    await write(
      db,
      actor,
      action,
      m[1],
      base,
      action === 'restore' ? z.number().int().positive().parse(input.seq) : input.data,
    ),
  )
}
