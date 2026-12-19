import { z } from 'zod'
import { problem } from '../content/store'
import { body, reply, type Actor } from './gateway'
export async function account(db: D1Database, req: Request, user: Actor) {
  const path = new URL(req.url).pathname
  const q = (sql: string, ...args: unknown[]) => db.prepare(sql).bind(user.id, ...args)
  const profile = () => q('SELECT alias,avatar_id,locale FROM members WHERE id=?').first()
  const saves = async () =>
    (
      await q(
        'SELECT coalesce(m.legacy_id,p.id) id FROM saves s JOIN published p ON p.id=s.content_id LEFT JOIN legacy_map m ON p.id=m.target_id WHERE s.member_id=?',
      ).all()
    ).results.map((x) => x.id)
  if (req.method === 'GET' && path === '/api/me')
    return reply({ ...(await profile()), role: user.role, saves: await saves() })
  const input = await body(req)
  if (req.method === 'PATCH' && path === '/api/me/profile') {
    const data = z
      .object({
        alias: z
          .string()
          .trim()
          .regex(/^[\p{L}\p{M}\p{N} _.-]{2,40}$/u),
        avatar_id: z.string().max(40),
        locale: z.enum(['ar', 'en']),
      })
      .partial()
      .strict()
      .parse(input)
    const update = await db
      .prepare(
        'UPDATE members SET alias=coalesce(?,alias),avatar_id=coalesce(?,avatar_id),locale=coalesce(?,locale) WHERE id=? AND (? IS NULL OR EXISTS(SELECT 1 FROM avatar_catalog WHERE id=? AND active=1))',
      )
      .bind(
        data.alias ?? null,
        data.avatar_id ?? null,
        data.locale ?? null,
        user.id,
        data.avatar_id ?? null,
        data.avatar_id ?? null,
      )
      .run()
    if (!update.meta.changes) throw problem(422)
    return reply(await profile())
  }
  const save = path.match(/^\/api\/me\/saves\/([a-z0-9-]{1,80})$/)
  if (save) {
    const merge = save[1] === 'merge' && req.method === 'POST'
    if (!merge && !['PUT', 'DELETE'].includes(req.method)) throw problem(422)
    const ids = merge
      ? z.object({ confirm: z.literal(true), ids: z.array(z.string().max(80)).max(100) }).parse(input)
          .ids
      : [save[1]]
    const target =
      'SELECT p.id FROM published p LEFT JOIN legacy_map m ON p.id=m.target_id WHERE coalesce(m.legacy_id,p.id)=?'
    if (ids.length)
      await db.batch(
        ids.map((id) =>
          q(
            req.method === 'DELETE'
              ? 'DELETE FROM saves WHERE member_id=? AND content_id IN (' + target + ')'
              : 'INSERT OR IGNORE INTO saves(member_id,content_id) SELECT ?,id FROM (' + target + ')',
            id,
          ),
        ),
      )
    return reply({ saves: await saves() })
  }
  if (req.method === 'POST' && input?.confirm === true && user.recent) {
    if (path === '/api/me/export')
      return reply({
        profile: await profile(),
        saves: await saves(),
        reactions: (await q('SELECT content_id,kind FROM reactions WHERE member_id=?').all()).results,
        submissions: (await q('SELECT body,url,state FROM submissions WHERE author_id=?').all()).results,
        game: await q('SELECT xp,mastered,tier FROM rank_projection WHERE member_id=?').first(),
        progress: (await q('SELECT lesson_id,offset_seconds,completed_at FROM progress WHERE member_id=?').all())
          .results,
      })
    if (path === '/api/me/delete-request' && user.role === 'member') {
      await db.batch([
        q("UPDATE members SET status='deletion_requested' WHERE id=?"),
        q('DELETE FROM auth_session WHERE userId=?'),
      ])
      return reply({ pending: true }, 202)
    }
  }
  throw problem(403)
}
