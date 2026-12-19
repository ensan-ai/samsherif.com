import { mailAdapter } from './integrations/transactional'
import { health } from './operations'
import { upload } from './content/media'
import { preview } from './preview'
import { campaigns } from './integrations/campaigns'
import { consent } from './integrations/consent'
import { ingest } from './integrations/imports'
import { community } from './community'
import { studio } from './content/studio'
import { authorize, provider, type Config } from './auth/provider'
import { body, guarded, protect, reply } from './auth/gateway'
import { account } from './auth/account'
import avatars from '../public/avatars/catalog.json'
export function privateRoute(req: Request, env: Config) {
  const path = new URL(req.url).pathname
  if (
    !/^\/api\/(auth|me|avatars|studio|submissions|imports|events|newsletter|preferences|academy|store)(\/|$)/.test(
      path,
    )
  )
    return
  return guarded(async () => {
    const db = env.DB!
    if (path === '/api/events/telegram') return ingest(db, req, env as Parameters<typeof ingest>[2])
    if (path === '/api/avatars') {
      const ids = (await db.prepare('SELECT id FROM avatar_catalog WHERE active=1').all()).results.map(
        (x) => x.id,
      )
      return reply(avatars.avatars.filter((a) => ids.includes(a.id)))
    }
    if (path.startsWith('/api/auth/')) {
      const auth = provider(env)
      if (!auth) return reply({ error: 'disabled' }, 503)
      if (
        ![
          '/api/auth/sign-in/social',
          '/api/auth/callback/google',
          '/api/auth/sign-out',
          '/api/auth/get-session',
        ].includes(path)
      )
        return reply({}, 404)
      return auth.handler(req)
    }
    if (path === '/api/submissions' && req.method === 'GET') return community(db, req)
    const config = env as Parameters<typeof mailAdapter>[0]
    if (path === '/api/newsletter' && req.method === 'GET')
      return reply({ enabled: Boolean(mailAdapter(config, 'en')) })
    await protect(req, db)
    const action: Record<string, string> = {
      '/api/newsletter': 'request',
      '/api/newsletter/confirm': 'confirm',
      '/api/newsletter/unsubscribe': 'unsubscribe',
      '/api/preferences': 'manage',
    }
    if (action[path] && req.method === 'POST') {
      const fields = await body(req)
      return reply(await consent(db, action[path], fields, mailAdapter(config, fields.locale)))
    }
    const actor = await authorize(req, env)
    if (path === '/api/studio/health' && req.method === 'GET') return health(db, actor)
    if (path === '/api/studio/media') return upload(req, db, env.BUCKET!, actor)
    if (path.startsWith('/api/academy') || path.startsWith('/api/store')) return preview(req, env, actor)
    if (path.startsWith('/api/studio/campaigns')) return campaigns(db, req, actor)
    if (path === '/api/imports' && actor.role !== 'member')
      return ingest(db, req, env as Parameters<typeof ingest>[2], actor.id)
    if (path.includes('/submissions') || path.includes('/reactions/')) return community(db, req, actor)
    if (path.startsWith('/api/studio/')) return studio(db, req, actor)
    return account(db, req, actor)
  })
}
