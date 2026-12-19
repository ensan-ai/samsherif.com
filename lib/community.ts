import { z } from 'zod'
import { body, reply, type Actor } from './auth/gateway'
import { problem } from './content/store'
export async function community(db: D1Database, req: Request, user?: Actor) {
  const url = new URL(req.url),
    path = url.pathname
  const q = (sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args)
  if (!user) {
    const target = url.searchParams.get('target')
    return reply(
      (
        await (target
          ? q(
              "SELECT s.id,s.body,m.alias,m.avatar_id FROM submissions s JOIN members m ON m.id=s.author_id JOIN published p ON p.id=s.target_id WHERE p.id=? AND m.status='active' AND s.state='accepted' ORDER BY s.reviewed_at DESC LIMIT 50",
              target,
            )
          : q(
              "SELECT s.id,s.body,m.alias,m.avatar_id FROM submissions s JOIN members m ON m.id=s.author_id JOIN published p ON p.id=s.target_id WHERE m.status='active' AND s.state='accepted' ORDER BY s.reviewed_at DESC LIMIT 50",
            )
        ).all()
      ).results,
    )
  }
  const data = await body(req)
  const match = path.match(/^\/api\/me\/reactions\/([a-f0-9-]{36})$/)
  if (match && req.method === 'DELETE') {
    await q('DELETE FROM reactions WHERE member_id=? AND content_id=?', user.id, match[1]).run()
    return reply({})
  }
  if (match && req.method === 'PUT') {
    const kind = z.enum(['like', 'useful', 'inspiring']).parse(data.kind)
    const result = await q(
      'INSERT INTO reactions(member_id,content_id,kind) SELECT ?,id,? FROM published WHERE id=? ON CONFLICT(member_id,content_id) DO UPDATE SET kind=excluded.kind,updated_at=unixepoch()',
      user.id,
      kind,
      match[1],
    ).run()
    if (!result.meta.changes) throw problem(404)
    return reply({ kind })
  }
  if (path === '/api/submissions' && req.method === 'POST') {
    const x = z
      .object({
        kind: z.enum(['tool', 'experience']),
        body: z.string().trim().min(3).max(1500),
        target: z.string().uuid(),
        url: z.string().url().startsWith('https://').max(1024).optional(),
      })
      .strict()
      .parse(data)
    const id = crypto.randomUUID()
    const result = await q(
      'INSERT INTO submissions(id,author_id,target_id,kind,body,url) SELECT ?,?,id,?,?,? FROM published WHERE id=?',
      id,
      user.id,
      x.kind,
      x.body,
      x.url ?? null,
      x.target,
    ).run()
    if (!result.meta.changes) throw problem(404)
    return reply({ id, state: 'pending' }, 201)
  }
  const report = path.match(/^\/api\/submissions\/([a-f0-9-]{36})\/reports$/)
  if (report && req.method === 'POST') {
    await q(
      "INSERT OR IGNORE INTO reports(submission_id,member_id,reason) SELECT id,?,? FROM submissions WHERE id=? AND state='accepted'",
      user.id,
      z.string().trim().min(1).max(300).parse(data.reason),
      report[1],
    ).run()
    return reply({})
  }
  if (user.role !== 'owner') throw problem(403)
  if (req.method === 'GET' && path === '/api/studio/submissions')
    return reply(
      (
        await db
          .prepare(
            'SELECT id,body,state,(SELECT count(*) FROM reports WHERE submission_id=s.id) reports FROM submissions s ORDER BY created_at DESC LIMIT 100',
          )
          .all()
      ).results,
    )
  const review = path.match(/^\/api\/studio\/submissions\/([a-f0-9-]{36})\/review$/)
  if (review && req.method === 'POST') {
    const state = z.enum(['accepted', 'rejected', 'hidden']).parse(data.state)
    await db.batch([
      q('UPDATE submissions SET state=?,reviewed_at=unixepoch() WHERE id=?', state, review[1]),
      q(
        'INSERT INTO audit(id,actor_ref,action,target_ref,request_id) SELECT ?,?,?,id,? FROM submissions WHERE id=?',
        crypto.randomUUID(),
        user.id,
        state,
        crypto.randomUUID(),
        review[1],
      ),
    ])
    return reply({ state })
  }
  throw problem(404)
}
