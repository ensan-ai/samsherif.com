import { z } from 'zod'
import { write, problem } from '../content/store'
import { body, reply } from '../auth/gateway'
export function safeLink(raw: string, hosts: string[]) {
  const url = new URL(z.string().url().max(2048).parse(raw))
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    !hosts.includes(url.hostname) ||
    !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(url.hostname) ||
    /\.(local|internal|localhost)$/.test(url.hostname)
  )
    throw problem(422)
  url.hash = ''
  for (const key of [...url.searchParams.keys()])
    if (/^(utm_|igsh|fbclid)/i.test(key)) url.searchParams.delete(key)
  return url
}
export async function download(raw: string, hosts: string[], transport: typeof fetch, format: RegExp) {
  const signal = AbortSignal.timeout(5000)
  let url = safeLink(raw, hosts)
  for (let i = 0; i < 3; i++) {
    const r = await transport(url, { signal, redirect: 'manual', credentials: 'omit' })
    if (r.status >= 300 && r.status < 400) {
      const next = r.headers.get('location')
      if (!next) throw problem(422)
      url = safeLink(new URL(next, url).href, hosts)
      continue
    }
    if (!r.ok || !r.body || !format.test(r.headers.get('content-type') || '')) throw problem(422)
    const reader = r.body.getReader(),
      decoder = new TextDecoder()
    let bytes = 0,
      text = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) return text + decoder.decode()
      if ((bytes += value.length) > 1048576) {
        await reader.cancel()
        throw problem(413)
      }
      text += decoder.decode(value, { stream: true })
    }
  }
  throw problem(422)
}
export async function digest(s: string) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))),
    (x) => x.toString(16).padStart(2, '0'),
  ).join('')
}
export async function importDraft(
  db: D1Database,
  actor: string,
  raw: string,
  key: string,
  hosts: string[],
  news?: { title: string; date: number },
) {
  const url = safeLink(raw, hosts)
  const reel = /^(www\.)?instagram\.com$/.test(url.hostname) && /^\/reel\/[\w-]+\/?$/.test(url.pathname)
  if (reel) {
    url.hostname = 'www.instagram.com'
    url.search = ''
    url.pathname = url.pathname.replace(/\/?$/, '/')
  }
  const hash = await digest(url.href)
  const receipt = await db
    .prepare('SELECT * FROM receipts WHERE channel=? AND event_key=?')
    .bind(actor, key)
    .first()
  if (receipt && receipt.request_hash !== hash) throw problem(409)
  const existing = () =>
    db
      .prepare('SELECT content_id FROM imports WHERE source_key=?')
      .bind(hash)
      .first<string>('content_id')
  let id = await existing()
  if (!id) {
    id = crypto.randomUUID()
    const data = {
      slug: 'review-' + id,
      en: { title: news?.title || url.hostname, summary: '' },
      ...(reel ? { reel: url.href } : { url: url.href }),
      ...(news ? { sourceDate: news.date } : {}),
    }
    try {
      await write(
        db,
        { id: actor, role: 'editor' },
        'save',
        id,
        0,
        data,
        news ? 'news' : reel ? 'reel' : 'tool',
        undefined,
        { hash, key },
      )
    } catch (e) {
      id = await existing()
      if (!id) throw e
    }
  }
  await db
    .prepare('INSERT OR IGNORE INTO receipts(channel,event_key,request_hash,result_ref) VALUES(?,?,?,?)')
    .bind(actor, key, hash, id)
    .run()
  if (
    (await db
      .prepare('SELECT request_hash FROM receipts WHERE channel=? AND event_key=?')
      .bind(actor, key)
      .first('request_hash')) !== hash
  )
    throw problem(409)
  return { id, review: true }
}
type Settings = Partial<
  Record<
    'IMPORT_ENABLED' | 'IMPORT_HOSTS' | 'TELEGRAM_SECRET' | 'TELEGRAM_CHAT' | 'TELEGRAM_USER',
    string
  >
>
export async function ingest(db: D1Database, req: Request, config: Settings, editor?: string) {
  if (req.method !== 'POST') throw problem(405)
  const hosts = ['instagram.com', 'www.instagram.com', ...(config.IMPORT_HOSTS || '').split(',')]
  if (editor) {
    const data = await body(req)
    return reply(
      await importDraft(
        db,
        'studio:' + editor,
        data.url,
        z.string().min(1).max(100).parse(data.key),
        hosts,
      ),
    )
  }
  if (
    config.IMPORT_ENABLED !== 'true' ||
    !config.TELEGRAM_SECRET ||
    !config.TELEGRAM_USER ||
    !config.TELEGRAM_CHAT
  )
    throw problem(503)
  if (req.headers.get('x-telegram-bot-api-secret-token') !== config.TELEGRAM_SECRET) throw problem(403)
  const { message: m, update_id: key } = await body(req)
  if (
    !m ||
    String(m.chat?.id) !== config.TELEGRAM_CHAT ||
    String(m.from?.id) !== config.TELEGRAM_USER ||
    m.from?.is_bot !== false ||
    !Number.isSafeInteger(key) ||
    !Number.isSafeInteger(m.date) ||
    Math.abs(Date.now() / 1000 - m.date) > 300
  )
    throw problem(403)
  return reply(await importDraft(db, 'telegram', m.text, String(key), hosts))
}
