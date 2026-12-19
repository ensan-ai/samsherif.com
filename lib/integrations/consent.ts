import { z } from 'zod'
import { digest } from './imports'
import { problem } from '../content/store'
const cadence = z.enum(['daily', 'weekly', 'off'])
const choices = z.object({
  news: cadence,
  offers: cadence,
  locale: z.enum(['en', 'ar']),
  zone: z
    .string()
    .max(64)
    .refine((x) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: x })
        return true
      } catch {
        return false
      }
    }),
})
const address = z.string().trim().email().max(254)
type Message = { email: string; purpose: string; token: string }
export type Inbox = (message: Message) => Promise<void>
export async function consent(
  db: D1Database,
  action: string,
  input: Record<string, unknown>,
  inbox?: Inbox,
  now = Math.floor(Date.now() / 1000),
) {
  const q = (sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args)
  async function issue(
    id: string,
    version: number,
    email: string,
    purpose: string,
    seconds: number,
    selection = {},
  ) {
    if (!inbox) throw problem(503)
    const token = crypto.randomUUID() + crypto.randomUUID()
    await q(
      'INSERT INTO mail_tokens VALUES(?,?,?,?,NULL,?,?)',
      await digest(token),
      id,
      purpose,
      now + seconds,
      version,
      JSON.stringify(selection),
    ).run()
    await inbox({ email, purpose, token })
  }
  if (action === 'request') {
    if (!inbox) throw problem(503)
    const email = address.parse(input.email),
      key = email.toLowerCase(),
      prefs = choices.parse(input)
    if (prefs.news === 'off' && prefs.offers === 'off') throw problem(422)
    await q(
      'INSERT OR IGNORE INTO subscribers(id,email_key,delivery_email,locale,zone) VALUES(?,?,?,?,?)',
      crypto.randomUUID(),
      key,
      email,
      prefs.locale,
      prefs.zone,
    ).run()
    const s = await q('SELECT * FROM subscribers WHERE email_key=?', key).first<{
      id: string
      state: string
      version: number
      delivery_email: string
      consumed_at: number
      expires_at: number
      subscriber_id: string
      selection: string
    }>()
    if (!s) throw problem(503)
    if (s.state === 'active') await issue(s.id, s.version, s.delivery_email, 'manage', 900)
    else if (s.state !== 'suppressed')
      await issue(s.id, s.version, s.delivery_email, 'confirm', 86400, prefs)
    return { pending: true }
  }
  const hash = await digest(z.string().min(32).max(150).parse(input.token))
  const token = await q(
    'SELECT m.*,s.delivery_email,s.state FROM mail_tokens m JOIN subscribers s ON s.id=m.subscriber_id WHERE digest=? AND purpose=?',
    hash,
    action,
  ).first<{
    id: string
    state: string
    version: number
    delivery_email: string
    consumed_at: number
    expires_at: number
    subscriber_id: string
    selection: string
  }>()
  if (!token) throw problem(422)
  if (action === 'unsubscribe' && token.consumed_at) return { stopped: true }
  if (token.consumed_at || now >= token.expires_at) throw problem(422)
  const id = token.subscriber_id,
    stop = action === 'unsubscribe'
  const batch = [q('UPDATE mail_tokens SET consumed_at=? WHERE digest=?', now, hash)]
  if (stop) {
    batch.push(
      q("UPDATE subscribers SET state='stopped',stopped_at=?,version=version+1 WHERE id=?", now, id),
      q("UPDATE preferences SET cadence='off',updated_at=? WHERE subscriber_id=?", now, id),
    )
  } else {
    if (!inbox) throw problem(503)
    const prefs = choices.parse(action === 'confirm' ? JSON.parse(token.selection) : input)
    batch.push(
      q(
        "UPDATE subscribers SET state='active',verified_at=coalesce(verified_at,?),stopped_at=NULL,version=version+1,locale=?,zone=? WHERE id=?",
        now,
        prefs.locale,
        prefs.zone,
        id,
      ),
    )
    for (const topic of ['news', 'offers'] as const) {
      batch.push(
        q(
          'INSERT OR REPLACE INTO preferences(subscriber_id,topic,cadence,updated_at) VALUES(?,?,?,?)',
          id,
          topic,
          prefs[topic],
          now,
        ),
        q(
          "INSERT INTO consent_log VALUES(?,?,?,?,'v1',?)",
          crypto.randomUUID(),
          id,
          topic,
          prefs[topic],
          now,
        ),
      )
    }
  }
  batch.push(
    q(
      "INSERT INTO consent_log VALUES(?,?,'subscription',?,'v1',?)",
      crypto.randomUUID(),
      id,
      action,
      now,
    ),
  )
  try {
    await db.batch(batch)
  } catch (e) {
    if (String(e).includes('invalid_token')) throw problem(422)
    throw e
  }
  if (!stop) {
    await issue(id, token.version + 1, token.delivery_email, 'unsubscribe', 31536000)
    await issue(id, token.version + 1, token.delivery_email, 'manage', 900)
  }
  return { stopped: stop }
}
