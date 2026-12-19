import { z } from 'zod'
const localized = z
  .object({ title: z.string().trim().min(1).max(180), summary: z.string().max(10000) })
  .strict()
export const snapshot = z
  .object({
    sourceDate: z.number().int().positive().optional(),
    breakingUntil: z.number().int().positive().optional(),
    slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
    en: localized.optional(),
    ar: localized.optional(),
    url: z.string().url().max(2048).startsWith('https://').optional(),
    reel: z
      .string()
      .url()
      .regex(/^https:\/\/(www\.)?instagram\.com\//)
      .optional(),
    image: z
      .string()
      .regex(/^\/(?:(?:f[1-4]|translate|orbit)\.webp|api\/media\?id=[a-f0-9-]{36})$/)
      .optional(),
    prompt: z.string().max(10000).optional(),
    steps: z.array(z.string().trim().min(1).max(400)).max(12).optional(),
    resources: z
      .array(
        z
          .object({
            label: z.string().trim().min(1).max(80),
            url: z.string().url().max(2048).startsWith('https://'),
            disclosure: z.string().max(160).optional(),
          })
          .strict(),
      )
      .max(8)
      .optional(),
    rights: z.string().max(200).optional(),
    keywords: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
    slide: z.number().int().min(0).max(999).default(0),
    tools: z.array(z.string().uuid()).max(12).default([]),
    goals: z
      .array(
        z.enum(['video', 'design', 'data', 'apps', 'automation', 'business', 'learning', 'research']),
      )
      .max(8)
      .default([]),
  })
  .strict()
  .refine((x) => x.en || x.ar)
type Action = 'save' | 'publish' | 'restore' | 'hide' | 'retire'
export function problem(status: number) {
  return Object.assign(new Error('Request rejected'), { status })
}
export async function write(
  db: D1Database,
  actor: { id: string; role: string },
  action: Action,
  id: string,
  base: number,
  input?: unknown,
  kind?: string,
  legacy?: string,
  source?: { hash: string; key: string },
) {
  if (actor.role !== 'owner' && !(actor.role === 'editor' && action === 'save')) throw problem(403)
  if (!Number.isSafeInteger(base) || base < 0 || (!base && (!kind || action !== 'save')))
    throw problem(422)
  const q = (sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args)
  const seq = base + 1
  const raw =
    action === 'save'
      ? input
      : await q(
          'SELECT payload_json FROM revisions WHERE content_id=? AND seq=?',
          id,
          action === 'restore' ? input : base,
        ).first<string>('payload_json')
  if (!raw) throw problem(409)
  const data = snapshot.parse(action === 'save' ? raw : JSON.parse(String(raw)))
  const batch: D1PreparedStatement[] = []
  if (!base) batch.push(q('INSERT INTO content(id,kind) VALUES(?,?)', id, kind))
  batch.push(
    q(
      'INSERT INTO revisions(content_id,seq,base_version,payload_json,actor_ref) VALUES(?,?,?,?,?)',
      id,
      seq,
      base,
      JSON.stringify(data),
      actor.id,
    ),
  )
  if (source)
    batch.push(
      q('INSERT INTO imports VALUES(?,?)', source.hash, id),
      q(
        'INSERT INTO receipts(channel,event_key,request_hash,result_ref) VALUES(?,?,?,?)',
        actor.id,
        source.key,
        source.hash,
        id,
      ),
    )
  if (legacy) batch.push(q("INSERT INTO legacy_map VALUES('site',?,?,?)", data.slug, id, legacy))
  if (action === 'publish') {
    batch.push(q('DELETE FROM assets WHERE content_id=?', id))
    if (data.image?.startsWith('/api/media?id='))
      batch.push(q('INSERT INTO assets VALUES(?,?)', id, data.image.slice(14)))
    batch.push(
      q(
        'INSERT INTO releases(content_id,seq,owner_ref) VALUES(?,?,?) ON CONFLICT(content_id) DO UPDATE SET seq=excluded.seq,owner_ref=excluded.owner_ref,published_at=unixepoch()',
        id,
        seq,
        actor.id,
      ),
      q(
        "UPDATE content SET state='public',first_published_at=coalesce(first_published_at,unixepoch()) WHERE id=?",
        id,
      ),
    )
  }
  if (action === 'publish') {
    const type = await q('SELECT kind FROM content WHERE id=?', id).first<string>('kind')
    if (!type || ['course', 'product'].includes(type)) throw problem(422)
    const prefix = type === 'news' ? 'news' : type + 's'
    batch.push(
      q('DELETE FROM edges WHERE src_id=?', id),
      q("UPDATE routes SET mode='alias' WHERE content_id=?", id),
    )
    data.tools.forEach((target, i) =>
      batch.push(q("INSERT INTO edges VALUES(?,?,'reel_tool',?)", id, target, i)),
    )
    for (const locale of ['en', 'ar'] as const)
      if (data[locale]) {
        const path = (locale === 'ar' ? '/ar' : '') + '/' + prefix + '/' + data.slug
        batch.push(
          q(
            "INSERT INTO routes VALUES(?,?,?,'canonical') ON CONFLICT(path) DO UPDATE SET mode='canonical'",
            path,
            id,
            locale,
          ),
        )
      }
  }
  if (action === 'retire') batch.push(q("UPDATE routes SET mode='gone' WHERE content_id=?", id))
  if (action === 'hide' || action === 'retire')
    batch.push(q('UPDATE content SET state=? WHERE id=?', action === 'hide' ? 'hidden' : 'retired', id))
  if (action !== 'save')
    batch.push(
      db.prepare('UPDATE catalog SET epoch=epoch+1,changed_at=unixepoch()'),
      q(
        "INSERT INTO jobs(id,dedup_key,kind,target_ref) VALUES(?,?,'catalog',?)",
        crypto.randomUUID(),
        id + ':' + seq,
        id,
      ),
    )
  batch.push(
    q(
      'INSERT INTO audit(id,actor_ref,action,target_ref,seq,request_id) VALUES(?,?,?,?,?,?)',
      crypto.randomUUID(),
      actor.id,
      action,
      id,
      seq,
      crypto.randomUUID(),
    ),
  )
  try {
    await db.batch(batch)
  } catch (e) {
    if (/stale_revision|reserved_path|invalid_asset|invalid_edge|UNIQUE constraint/.test(String(e)))
      throw problem(409)
    throw e
  }
  return { id, version: seq }
}
