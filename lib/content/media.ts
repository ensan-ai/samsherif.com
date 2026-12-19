import { problem } from './store'
import { reply, type Actor } from '../auth/gateway'
const limit = 2 * 1024 * 1024
// Restrict uploads to one lossy VP8 frame, without animation, EXIF or appended chunks.
function inspect(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  const u32 = (i: number) => view.getUint32(i, true)
  if (
    bytes.length < 32 ||
    u32(0) !== 0x46464952 ||
    u32(4) !== bytes.length - 8 ||
    u32(8) !== 0x50424557 ||
    u32(12) !== 0x20385056 ||
    20 + u32(16) + (u32(16) & 1) !== bytes.length ||
    bytes[20] & 1 ||
    bytes[23] !== 157 ||
    bytes[24] !== 1 ||
    bytes[25] !== 42 ||
    (u32(20) & 0xffffff) >>> 5 >= u32(16)
  )
    throw problem(415)
  const width = view.getUint16(26, true) & 16383,
    height = view.getUint16(28, true) & 16383
  if (!width || !height || width * height > 16000000) throw problem(422)
  return { width, height }
}
export async function upload(req: Request, db: D1Database, bucket: R2Bucket, user: Actor) {
  if (user.role === 'member' || req.method !== 'POST') throw problem(403)
  if (
    req.headers.get('content-type') !== 'image/webp' ||
    req.headers.get('x-media-rights') !== 'confirmed'
  )
    throw problem(415)
  const reader = req.body?.getReader()
  if (!reader) throw problem(422)
  const buffer = new Uint8Array(limit)
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (size + value.length > limit) {
      await reader.cancel()
      throw problem(413)
    }
    buffer.set(value, size)
    size += value.length
  }
  const bytes = buffer.slice(0, size)
  const { width, height } = inspect(bytes)
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
  const id = crypto.randomUUID(),
    key = 'covers/' + id
  await db
    .prepare(
      "INSERT INTO media(id,object_key,sha256,mime,bytes,width,height,rights_ref,status) VALUES(?,?,?,'image/webp',?,?,?,?,'staged')",
    )
    .bind(id, key, hash, size, width, height, user.id)
    .run()
  try {
    const stored = await bucket.put(key, bytes, {
      sha256: hash,
      httpMetadata: { contentType: 'image/webp' },
    })
    if (!stored || stored.size !== size) throw problem(503)
    await db.batch([
      db.prepare("UPDATE media SET status='ready' WHERE id=?").bind(id),
      db
        .prepare("INSERT INTO audit(id,actor_ref,action,target_ref,request_id) VALUES(?,?,'upload',?,?)")
        .bind(crypto.randomUUID(), user.id, id, crypto.randomUUID()),
    ])
  } catch {
    await db.prepare("UPDATE media SET status='failed' WHERE id=?").bind(id).run()
    throw problem(503)
  }
  return reply({ id, url: '/api/media?id=' + id }, 201)
}
export async function readMedia(db: D1Database, bucket: R2Bucket, id: string) {
  const row = await db
    .prepare(
      "SELECT object_key FROM media m JOIN assets a ON m.id=a.media_id JOIN published p ON p.id=a.content_id WHERE m.status='ready' AND m.id=?",
    )
    .bind(id)
    .first<{ object_key: string }>()
  if (!row) return new Response(null, { status: 404 })
  const file = await bucket.get(row.object_key)
  if (!file) return new Response(null, { status: 404 })
  return new Response(file.body as unknown as BodyInit, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
