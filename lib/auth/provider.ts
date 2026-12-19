import { betterAuth } from 'better-auth'
import { models } from './models'
import type { Actor } from './gateway'
import { problem } from '../content/store'
export type Config = Cloudflare.Env &
  Partial<
    Record<
      'AUTH_ENABLED' | 'AUTH_ORIGIN' | 'AUTH_SECRET' | 'GOOGLE_CLIENT_ID' | 'GOOGLE_CLIENT_SECRET',
      string
    >
  >
export function provider(env: Config) {
  if (
    env.AUTH_ENABLED !== 'true' ||
    !env.AUTH_ORIGIN?.startsWith('https://') ||
    !env.AUTH_SECRET ||
    env.AUTH_SECRET.length < 32 ||
    !env.GOOGLE_CLIENT_ID ||
    !env.GOOGLE_CLIENT_SECRET
  )
    return null
  return betterAuth({
    ...models,
    database: env.DB!,
    baseURL: env.AUTH_ORIGIN,
    secret: env.AUTH_SECRET,
    telemetry: { enabled: false },
    advanced: { useSecureCookies: true },
    trustedOrigins: [env.AUTH_ORIGIN],
    socialProviders: {
      google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
    },
  })
}
export async function member(db: D1Database, userId: string, recent: boolean): Promise<Actor> {
  await db
    .prepare(
      'INSERT INTO members(id,avatar_id) SELECT ?,id FROM avatar_catalog WHERE active=1 ORDER BY random() LIMIT 1 ON CONFLICT(id) DO NOTHING',
    )
    .bind(userId)
    .run()
  const row = await db
    .prepare(
      "SELECT coalesce(MAX(g.role),'member') role FROM members m LEFT JOIN grants g ON m.id=g.member_id AND g.revoked_at IS NULL WHERE m.status='active' AND m.id=? GROUP BY m.id",
    )
    .bind(userId)
    .first<{ role: Actor['role'] }>()
  if (!row) throw problem(403)
  return { id: userId, role: row.role, recent }
}
export async function authorize(req: Request, env: Config) {
  const auth = provider(env)
  if (!auth) throw problem(401)
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session?.user.emailVerified || session.session.expiresAt.getTime() <= Date.now())
    throw problem(401)
  return member(env.DB!, session.user.id, Date.now() - session.session.createdAt.getTime() < 900000)
}
