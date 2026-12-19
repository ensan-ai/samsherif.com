import { authorize } from './auth/provider'
import { guarded, protect } from './auth/gateway'
import { games, seedBank } from './games/engine'
import { agent } from './agent'
import { academy } from './academy'
import { record, readiness } from './metrics'
import { problem } from './content/store'
type Env = Cloudflare.Env & {
  GAMES_RANKED?: string
  LEADERBOARD?: string
  AGENT_API?: string
  AUTH_ENABLED?: string
  AUTH_ORIGIN?: string
  AUTH_SECRET?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  STAGING_LOCK?: string
}
const localOn = (env: Env, key: 'GAMES_RANKED' | 'LEADERBOARD' | 'AGENT_API') =>
  env[key] === 'true' || (!env.STAGING_LOCK && env[key] !== 'false')
export function v1Route(req: Request, env: Env) {
  const path = new URL(req.url).pathname
  if (!path.startsWith('/api/v1/')) return
  return guarded(async () => {
    const db = env.DB!
    if (path.startsWith('/api/v1/agent/')) return agent(req, db, localOn(env, 'AGENT_API'))
    if (req.method !== 'GET' && req.method !== 'HEAD') await protect(req, db)
    const actor = await authorize(req, env).catch(() => undefined)
    if (path.startsWith('/api/v1/games/') || path === '/api/v1/me/game-rank') {
      if (localOn(env, 'GAMES_RANKED') || localOn(env, 'LEADERBOARD')) {
        const count = await db.prepare('SELECT count(*) n FROM game_questions').first<number>('n')
        if (!count) await seedBank(db)
      }
      const flags = {
        GAMES_RANKED: localOn(env, 'GAMES_RANKED') ? 'true' : 'false',
        LEADERBOARD: localOn(env, 'LEADERBOARD') ? 'true' : 'false',
      }
      const response = await games(req, db, flags, actor)
      if (response) return response
    }
    if (path.startsWith('/api/v1/academy/')) return academy(req, db, actor)
    if (path === '/api/v1/metrics' && req.method === 'POST') {
      const input = (await req.json().catch(() => ({}))) as { name?: string; dim?: string }
      await record(db, String(input.name || ''), String(input.dim || ''))
      return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
    }
    if (path === '/api/v1/studio/readiness' && req.method === 'GET') {
      if (actor?.role !== 'owner') throw problem(403)
      return Response.json(await readiness(db), { headers: { 'Cache-Control': 'private,no-store' } })
    }
    throw problem(404)
  })
}
