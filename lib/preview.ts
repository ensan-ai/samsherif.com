import { z } from 'zod'
import { problem } from './content/store'
import { body, reply, type Actor } from './auth/gateway'
export async function preview(
  req: Request,
  env: Cloudflare.Env & { ACADEMY_ENABLED?: string; STORE_ENABLED?: string },
  user: Actor,
) {
  const db = env.DB!
  const [, area, id] = new URL(req.url).pathname.split('/').slice(1)
  if (
    !['academy', 'store'].includes(area) ||
    (area === 'academy' ? env.ACADEMY_ENABLED : env.STORE_ENABLED) !== 'true'
  )
    throw problem(404)
  const kind = area === 'academy' ? 'course' : 'product'
  const from =
    " FROM lessons l JOIN previews p ON l.course_id=p.content_id JOIN content c ON c.id=p.content_id LEFT JOIN progress g ON g.lesson_id=l.id AND g.member_id=? LEFT JOIN entitlements e ON e.content_id=c.id AND e.member_id=? AND e.starts_at<=unixepoch() AND (e.ends_at IS NULL OR e.ends_at>unixepoch()) AND e.revoked_at IS NULL WHERE c.kind=? AND c.state='draft' AND (l.preview=1 OR e.member_id IS NOT NULL)"
  const args = [user.id, user.id, kind]
  if (!id && req.method === 'GET')
    return reply(
      (
        await db
          .prepare(
            'SELECT l.id,l.position,p.title,p.price_minor,p.currency,p.summary,l.preview,g.offset_seconds' +
              from +
              ' ORDER BY p.content_id,l.position',
          )
          .bind(...args)
          .all()
      ).results,
    )
  if (req.method === 'PUT') {
    const value = z
      .object({ offset: z.number().int().min(0).max(86400), completed: z.boolean() })
      .parse(await body(req))
    const result = await db
      .prepare('INSERT OR REPLACE INTO progress SELECT ?,l.id,?,?' + from + ' AND l.id=?')
      .bind(user.id, value.offset, value.completed ? Math.floor(Date.now() / 1000) : null, ...args, id)
      .run()
    if (!result.meta.changes) throw problem(403)
    return reply({ saved: true })
  }
  const row = await db
    .prepare('SELECT l.object_key' + from + ' AND l.id=?')
    .bind(...args, id)
    .first<{ object_key: string }>()
  if (!row || req.method !== 'GET') throw problem(403)
  const file = await env.BUCKET!.get(row.object_key, { range: req.headers })
  if (!file) throw problem(404)
  const headers = new Headers({
    'Cache-Control': 'private,no-store',
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
  })
  const mime = file.httpMetadata?.contentType || ''
  headers.set(
    'Content-Type',
    ['video/mp4', 'text/plain'].includes(mime) ? mime : 'application/octet-stream',
  )
  const range = file.range as { offset?: number; length?: number } | undefined
  if (range?.offset !== undefined && range.length) {
    headers.set(
      'Content-Range',
      'bytes ' + range.offset + '-' + (range.offset + range.length - 1) + '/' + file.size,
    )
    return new Response(file.body as unknown as BodyInit, { headers, status: 206 })
  }
  return new Response(file.body as unknown as BodyInit, { headers })
}
