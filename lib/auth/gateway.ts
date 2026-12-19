import { problem } from '../content/store'
export type Actor = { id: string; role: 'member' | 'editor' | 'owner'; recent: boolean }
export const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private,no-store',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
    },
  })
export async function body(req: Request) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw problem(422)
  const reader = req.body?.getReader()
  if (!reader) return {}
  const chunks: Uint8Array[] = []
  let length = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if ((length += value.length) > 65536) {
      await reader.cancel()
      throw problem(413)
    }
    chunks.push(value)
  }
  try {
    return JSON.parse(await new Blob(chunks as BlobPart[]).text())
  } catch {
    throw problem(422)
  }
}
export async function protect(req: Request, db: D1Database) {
  if (req.method === 'GET') return
  if (
    req.headers.get('origin') !== new URL(req.url).origin ||
    req.headers.get('x-sam-action') !== 'edit'
  )
    throw problem(403)
  const bucket = Math.floor(Date.now() / 60000)
  const key = Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(bucket + ':' + (req.headers.get('cf-connecting-ip') || 'local')),
      ),
    ),
  ).join('-')
  const row = await db
    .prepare(
      'INSERT INTO limits VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits',
    )
    .bind(key, bucket)
    .first<{ hits: number }>()
  if (!row || row.hits > 60) throw problem(429)
}
export async function guarded(fn: () => Promise<Response>) {
  try {
    return await fn()
  } catch (e) {
    const error = e as { status?: number; name?: string }
    const status = error.name === 'ZodError' ? 422 : error.status || 503
    return reply({ error: 'request_' + status, requestId: crypto.randomUUID() }, status)
  }
}
