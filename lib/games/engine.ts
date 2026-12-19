import { z } from 'zod'
import { problem } from '../content/store'
import { body, reply, type Actor } from '../auth/gateway'
import { loadBank, publicQuestion, tierFor, type Question } from './bank'
type Flags = { GAMES_RANKED?: string; LEADERBOARD?: string }
const hash = async (value: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
const shuffle = <T,>(items: T[]) => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
export async function seedBank(db: D1Database) {
  const items = loadBank()
  await db.batch(
    items.map((item) =>
      db
        .prepare(
          'INSERT INTO game_questions(id,version,track,stage,mode,difficulty,status,payload_json,solution_json,provenance,reviewed_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',
        )
        .bind(
          item.id,
          item.version,
          item.track,
          item.stage,
          item.mode,
          item.difficulty,
          item.status,
          JSON.stringify({ en: item.en, ar: item.ar }),
          JSON.stringify({ answer: item.answer, explainEn: item.explainEn, explainAr: item.explainAr }),
          item.provenance,
          item.reviewedAt,
        ),
    ),
  )
  return items.length
}
async function published(db: D1Database) {
  const rows = (
    await db
      .prepare(
        "SELECT id,version,stage,mode,payload_json,solution_json FROM game_questions WHERE status='published' AND track='general' ORDER BY id",
      )
      .all<{
        id: string
        version: number
        stage: Question['stage']
        mode: Question['mode']
        payload_json: string
        solution_json: string
      }>()
  ).results
  return rows
}
function flagsOn(env: Flags, key: keyof Flags) {
  return env[key] === 'true'
}
export async function games(req: Request, db: D1Database, env: Flags, actor?: Actor) {
  const url = new URL(req.url)
  const path = url.pathname
  const locale = url.searchParams.get('locale') === 'ar' ? 'ar' : 'en'
  if (path === '/api/v1/games/bank' && req.method === 'GET') {
    const rows = await published(db)
    return reply({
      count: rows.length,
      stages: {
        rookie: rows.filter((x) => x.stage === 'rookie').length,
        bronze: rows.filter((x) => x.stage === 'bronze').length,
        silver: rows.filter((x) => x.stage === 'silver').length,
        gold: rows.filter((x) => x.stage === 'gold').length,
      },
    })
  }
  if (path === '/api/v1/games/daily' && req.method === 'GET') {
    const rows = await published(db)
    if (!rows.length) return reply({ available: false })
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date())
    const pick = rows[Math.abs([...day].reduce((n, ch) => n + ch.charCodeAt(0), 0)) % rows.length]
    const payload = JSON.parse(pick.payload_json)
    return reply({
      available: true,
      day,
      question: publicQuestion(
        {
          id: pick.id,
          version: pick.version,
          track: 'general',
          stage: pick.stage,
          mode: pick.mode,
          difficulty: 1,
          status: 'published',
          en: payload.en,
          ar: payload.ar,
          answer: 'a',
          explainEn: 'hidden',
          explainAr: 'مخفي هنا',
          provenance: 'server',
          reviewedAt: 1,
        },
        locale,
      ),
    })
  }
  if (path === '/api/v1/games/leaderboard' && req.method === 'GET') {
    if (!flagsOn(env, 'LEADERBOARD')) return reply({ enabled: false, items: [], you: null })
    const cursor = url.searchParams.get('cursor')
    const limit = 25
    const rows = (
      await db
        .prepare(
          `SELECT m.alias,m.avatar_id,r.xp,r.tier,r.mastered,r.achieved_at,r.member_id
           FROM rank_projection r JOIN members m ON m.id=r.member_id
           WHERE m.status='active' AND m.leaderboard_opt_in=1
           ORDER BY r.xp DESC, r.achieved_at ASC, r.member_id ASC`,
        )
        .all<{
          alias: string
          avatar_id: string
          xp: number
          tier: string
          mastered: number
          achieved_at: number
          member_id: string
        }>()
    ).results
    const start = cursor ? rows.findIndex((x) => x.member_id === cursor) + 1 : 0
    if (cursor && !start) throw problem(422)
    const page = rows.slice(start, start + limit).map((row, i) => ({
      position: start + i + 1,
      alias: row.alias,
      avatar: row.avatar_id,
      xp: row.xp,
      tier: row.tier,
      mastered: row.mastered,
    }))
    let you = null
    if (actor) {
      const mine = await db
        .prepare(
          'SELECT r.xp,r.tier,r.mastered,m.leaderboard_opt_in FROM rank_projection r JOIN members m ON m.id=r.member_id WHERE r.member_id=?',
        )
        .bind(actor.id)
        .first<{ xp: number; tier: string; mastered: number; leaderboard_opt_in: number }>()
      if (mine) {
        const listed = rows.findIndex((x) => x.member_id === actor.id)
        you = {
          xp: mine.xp,
          tier: mine.tier,
          mastered: mine.mastered,
          listed: mine.leaderboard_opt_in === 1,
          position: listed >= 0 ? listed + 1 : null,
        }
      }
    }
    return reply({
      enabled: true,
      items: page,
      next: start + limit < rows.length ? rows[start + limit - 1]?.member_id : null,
      you,
    })
  }
  if (path === '/api/v1/games/sessions' && req.method === 'POST') {
    const input = z
      .object({
        size: z.number().int().min(5).max(10).default(5),
        locale: z.enum(['en', 'ar']).default('en'),
        stage: z.enum(['rookie', 'bronze', 'silver', 'gold']).optional(),
      })
      .parse(await body(req))
    const rows = (await published(db)).filter((x) => !input.stage || x.stage === input.stage)
    if (rows.length < input.size) throw problem(409)
    const picked = shuffle(rows).slice(0, input.size)
    const id = crypto.randomUUID()
    const guest = actor ? null : await hash(id + ':guest')
    await db
      .prepare(
        'INSERT INTO game_sessions(id,member_id,guest_hash,track,question_ids,cursor,created_at,expires_at,state) VALUES(?,?,?,?,?,0,unixepoch(),unixepoch()+7200,?)',
      )
      .bind(id, actor?.id ?? null, guest, 'general', JSON.stringify(picked.map((x) => x.id)), 'open')
      .run()
    const first = picked[0]
    const payload = JSON.parse(first.payload_json)
    return reply({
      id,
      guest: guest ? id : null,
      remaining: picked.length,
      question: publicQuestion(
        {
          id: first.id,
          version: first.version,
          track: 'general',
          stage: first.stage,
          mode: first.mode,
          difficulty: 1,
          status: 'published',
          en: payload.en,
          ar: payload.ar,
          answer: 'a',
          explainEn: 'hidden',
          explainAr: 'مخفي هنا',
          provenance: 'server',
          reviewedAt: 1,
        },
        input.locale,
      ),
    })
  }
  const sessionMatch = path.match(/^\/api\/v1\/games\/sessions\/([a-f0-9-]{36})$/)
  if (sessionMatch && req.method === 'GET') {
    const session = await db
      .prepare('SELECT * FROM game_sessions WHERE id=?')
      .bind(sessionMatch[1])
      .first<{
        id: string
        member_id: string | null
        question_ids: string
        cursor: number
        expires_at: number
        state: string
      }>()
    if (!session || session.expires_at < Math.floor(Date.now() / 1000)) throw problem(404)
    if (session.member_id && session.member_id !== actor?.id) throw problem(403)
    const ids = JSON.parse(session.question_ids) as string[]
    const current = ids[session.cursor]
    if (!current) return reply({ id: session.id, done: true })
    const row = await db
      .prepare('SELECT id,version,stage,mode,payload_json FROM game_questions WHERE id=?')
      .bind(current)
      .first<{ id: string; version: number; stage: Question['stage']; mode: Question['mode']; payload_json: string }>()
    if (!row) throw problem(404)
    const payload = JSON.parse(row.payload_json)
    return reply({
      id: session.id,
      done: false,
      remaining: ids.length - session.cursor,
      question: publicQuestion(
        {
          id: row.id,
          version: row.version,
          track: 'general',
          stage: row.stage,
          mode: row.mode,
          difficulty: 1,
          status: 'published',
          en: payload.en,
          ar: payload.ar,
          answer: 'a',
          explainEn: 'hidden',
          explainAr: 'مخفي هنا',
          provenance: 'server',
          reviewedAt: 1,
        },
        locale,
      ),
    })
  }
  const answerMatch = path.match(/^\/api\/v1\/games\/sessions\/([a-f0-9-]{36})\/answers$/)
  if (answerMatch && req.method === 'POST') {
    const input = z
      .object({
        questionId: z.string(),
        optionId: z.enum(['a', 'b', 'c', 'd']),
        locale: z.enum(['en', 'ar']).default('en'),
        idempotencyKey: z.string().min(8).max(80),
      })
      .parse(await body(req))
    const actorKey = actor?.id || 'guest:' + answerMatch[1]
    const bodyHash = await hash(JSON.stringify(input))
    const prior = await db
      .prepare('SELECT body_hash,response_json FROM game_idempotency WHERE actor_key=? AND idem_key=?')
      .bind(actorKey, input.idempotencyKey)
      .first<{ body_hash: string; response_json: string }>()
    if (prior) {
      if (prior.body_hash !== bodyHash) throw problem(409)
      return reply(JSON.parse(prior.response_json))
    }
    const session = await db
      .prepare('SELECT * FROM game_sessions WHERE id=?')
      .bind(answerMatch[1])
      .first<{
        id: string
        member_id: string | null
        question_ids: string
        cursor: number
        expires_at: number
        state: string
      }>()
    if (!session || session.state !== 'open' || session.expires_at < Math.floor(Date.now() / 1000))
      throw problem(409)
    if (session.member_id && session.member_id !== actor?.id) throw problem(403)
    const ids = JSON.parse(session.question_ids) as string[]
    if (ids[session.cursor] !== input.questionId) throw problem(409)
    const row = await db
      .prepare("SELECT solution_json,status FROM game_questions WHERE id=?")
      .bind(input.questionId)
      .first<{ solution_json: string; status: string }>()
    if (!row || row.status !== 'published') throw problem(409)
    const solution = JSON.parse(row.solution_json) as {
      answer: string
      explainEn: string
      explainAr: string
    }
    const correct = solution.answer === input.optionId
    const nextCursor = session.cursor + 1
    const done = nextCursor >= ids.length
    let awarded = 0
    const statements = [
      db
        .prepare(
          'INSERT INTO game_attempts(id,session_id,question_id,option_id,correct,created_at) VALUES(?,?,?,?,?,unixepoch())',
        )
        .bind(crypto.randomUUID(), session.id, input.questionId, input.optionId, correct ? 1 : 0),
      db
        .prepare('UPDATE game_sessions SET cursor=?, state=? WHERE id=? AND cursor=?')
        .bind(nextCursor, done ? 'done' : 'open', session.id, session.cursor),
    ]
    if (correct && actor && flagsOn(env, 'GAMES_RANKED')) {
      statements.push(
        db
          .prepare(
            'INSERT INTO reward_ledger(member_id,question_id,xp,awarded_at) VALUES(?,?,10,unixepoch()) ON CONFLICT(member_id,question_id) DO NOTHING',
          )
          .bind(actor.id, input.questionId),
      )
    }
    const results = await db.batch(statements)
    if (correct && actor && flagsOn(env, 'GAMES_RANKED') && results[2]?.meta.changes) {
      awarded = 10
      const stats = await db
        .prepare('SELECT count(*) n, coalesce(sum(xp),0) xp, max(awarded_at) at FROM reward_ledger WHERE member_id=?')
        .bind(actor.id)
        .first<{ n: number; xp: number; at: number }>()
      await db
        .prepare(
          'INSERT INTO rank_projection(member_id,xp,mastered,tier,achieved_at) VALUES(?,?,?,?,?) ON CONFLICT(member_id) DO UPDATE SET xp=excluded.xp, mastered=excluded.mastered, tier=excluded.tier, achieved_at=excluded.achieved_at',
        )
        .bind(actor.id, stats!.xp, stats!.n, tierFor(stats!.n), stats!.at)
        .run()
    }
    const response = {
      correct,
      awarded,
      explanation: input.locale === 'ar' ? solution.explainAr : solution.explainEn,
      done,
    }
    await db
      .prepare(
        'INSERT INTO game_idempotency(actor_key,idem_key,body_hash,response_json,created_at) VALUES(?,?,?,?,unixepoch())',
      )
      .bind(actorKey, input.idempotencyKey, bodyHash, JSON.stringify(response))
      .run()
    return reply(response)
  }
  if (path === '/api/v1/me/game-rank' && req.method === 'GET') {
    if (!actor) throw problem(401)
    const mine = await db
      .prepare('SELECT xp,mastered,tier FROM rank_projection WHERE member_id=?')
      .bind(actor.id)
      .first()
    return reply(mine || { xp: 0, mastered: 0, tier: 'rookie' })
  }
  return
}
