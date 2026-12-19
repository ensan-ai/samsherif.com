import { z } from 'zod'
import { problem } from './content/store'
import { body, reply, type Actor } from './auth/gateway'
export async function academy(req: Request, db: D1Database, actor?: Actor) {
  const path = new URL(req.url).pathname
  if (path === '/api/v1/academy/courses' && req.method === 'GET') {
    const rows = (
      await db
        .prepare(
          "SELECT c.id,p.title,p.summary FROM content c JOIN previews p ON p.content_id=c.id WHERE c.kind='course'",
        )
        .all()
    ).results
    return reply({
      items: rows,
      note: 'Public catalog stays honest: planned outlines only until approved lessons exist.',
    })
  }
  const course = path.match(/^\/api\/v1\/academy\/courses\/([a-f0-9-]{36})$/)
  if (course && req.method === 'GET') {
    const meta = await db
      .prepare('SELECT title,summary FROM previews WHERE content_id=?')
      .bind(course[1])
      .first()
    if (!meta) throw problem(404)
    const lessons = (
      await db
        .prepare('SELECT id,position,preview FROM lessons WHERE course_id=? ORDER BY position')
        .bind(course[1])
        .all()
    ).results
    return reply({ ...meta, lessons, fixture: true })
  }
  if (!actor) throw problem(401)
  const lesson = path.match(/^\/api\/v1\/academy\/lessons\/([a-f0-9-]{36})\/progress$/)
  if (lesson && req.method === 'PATCH') {
    const input = z
      .object({ offset: z.number().int().min(0).max(86400), completed: z.boolean() })
      .parse(await body(req))
    const allowed = await db
      .prepare(
        `SELECT l.id FROM lessons l
         JOIN content c ON c.id=l.course_id
         LEFT JOIN entitlements e ON e.content_id=c.id AND e.member_id=? AND e.revoked_at IS NULL
         WHERE l.id=? AND (l.preview=1 OR e.member_id IS NOT NULL)`,
      )
      .bind(actor.id, lesson[1])
      .first()
    if (!allowed) throw problem(403)
    await db
      .prepare(
        'INSERT INTO progress(member_id,lesson_id,offset_seconds,completed_at) VALUES(?,?,?,?) ON CONFLICT(member_id,lesson_id) DO UPDATE SET offset_seconds=excluded.offset_seconds, completed_at=coalesce(progress.completed_at, excluded.completed_at)',
      )
      .bind(actor.id, lesson[1], input.offset, input.completed ? Math.floor(Date.now() / 1000) : null)
      .run()
    return reply({ saved: true })
  }
  const play = path.match(/^\/api\/v1\/academy\/lessons\/([a-f0-9-]{36})\/playback-token$/)
  if (play && req.method === 'POST') {
    const allowed = await db
      .prepare(
        `SELECT l.object_key FROM lessons l
         LEFT JOIN entitlements e ON e.content_id=l.course_id AND e.member_id=? AND e.revoked_at IS NULL
         WHERE l.id=? AND (l.preview=1 OR e.member_id IS NOT NULL)`,
      )
      .bind(actor.id, play[1])
      .first<{ object_key: string }>()
    if (!allowed) throw problem(403)
    return reply({
      provider: 'local-fixture',
      expiresIn: 120,
      token: await crypto.subtle
        .digest('SHA-256', new TextEncoder().encode(actor.id + play[1] + allowed.object_key))
        .then((buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('')),
    })
  }
  throw problem(404)
}
