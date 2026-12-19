import { z } from 'zod'
import { problem, snapshot } from './content/store'
import { body, reply } from './auth/gateway'
const hash = async (value: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
const draftInput = z
  .object({
    kind: z.enum(['reel', 'tool', 'guide', 'news', 'resource']),
    source: z
      .object({
        platform: z.string().max(40).optional(),
        url: z.string().url().startsWith('https://').max(2048).optional(),
        externalId: z.string().max(120).optional(),
      })
      .strict()
      .optional(),
    localeContent: z
      .object({
        en: z.object({ title: z.string().min(1).max(180), summary: z.string().max(10000) }).optional(),
        ar: z.object({ title: z.string().min(1).max(180), summary: z.string().max(10000) }).optional(),
      })
      .strict(),
    slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
    relatedToolIds: z.array(z.string().uuid()).max(12).default([]),
    prompt: z.string().max(10000).optional(),
    rights: z.string().max(200).optional(),
    idempotencyKey: z.string().min(8).max(80),
  })
  .strict()
async function token(db: D1Database, req: Request) {
  const header = req.headers.get('authorization') || ''
  const raw = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!raw) throw problem(401)
  const digest = await hash(raw)
  const row = await db
    .prepare(
      'SELECT id,scopes,expires_at,revoked_at FROM agent_tokens WHERE hash=? AND revoked_at IS NULL',
    )
    .bind(digest)
    .first<{ id: string; scopes: string; expires_at: number | null; revoked_at: number | null }>()
  if (!row || (row.expires_at && row.expires_at < Math.floor(Date.now() / 1000))) throw problem(401)
  return row
}
export async function issueToken(db: D1Database, scopes: string[]) {
  const raw = crypto.randomUUID() + crypto.randomUUID()
  const id = crypto.randomUUID()
  await db
    .prepare('INSERT INTO agent_tokens(id,hash,scopes,expires_at,created_at) VALUES(?,?,?,?,unixepoch())')
    .bind(id, await hash(raw), scopes.join(' '), Math.floor(Date.now() / 1000) + 86400 * 30)
    .run()
  return { id, token: raw }
}
export async function agent(req: Request, db: D1Database, enabled: boolean) {
  if (!enabled) throw problem(404)
  const path = new URL(req.url).pathname
  const actor = await token(db, req)
  if (path === '/api/v1/agent/drafts' && req.method === 'POST') {
    if (!actor.scopes.split(' ').includes('drafts:write')) throw problem(403)
    const input = draftInput.parse(await body(req))
    const payloadHash = await hash(JSON.stringify(input))
    const prior = await db
      .prepare('SELECT payload_hash,result_json FROM agent_jobs WHERE token_id=? AND idempotency_key=?')
      .bind(actor.id, input.idempotencyKey)
      .first<{ payload_hash: string; result_json: string }>()
    if (prior) {
      if (prior.payload_hash !== payloadHash) throw problem(409)
      return reply(JSON.parse(prior.result_json))
    }
    const data = snapshot.parse({
      slug: input.slug,
      en: input.localeContent.en,
      ar: input.localeContent.ar,
      prompt: input.prompt,
      tools: input.relatedToolIds,
      url: input.source?.url,
    })
    const id = crypto.randomUUID()
    const job = crypto.randomUUID()
    await db.batch([
      db.prepare("INSERT INTO content(id,kind,state) VALUES(?,?,'draft')").bind(id, input.kind),
      db
        .prepare(
          'INSERT INTO revisions(content_id,seq,base_version,schema_version,payload_json,actor_ref) VALUES(?,1,0,1,?,?)',
        )
        .bind(id, JSON.stringify(data), 'agent:' + actor.id),
    ])
    const result = {
      jobId: job,
      draftId: id,
      status: 'draft',
      preview: '/studio?draft=' + id,
      public: false,
    }
    await db
      .prepare(
        'INSERT INTO agent_jobs(id,token_id,idempotency_key,payload_hash,kind,state,draft_id,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,unixepoch())',
      )
      .bind(job, actor.id, input.idempotencyKey, payloadHash, input.kind, 'draft', id, JSON.stringify(result))
      .run()
    return reply(result, 201)
  }
  const draftMatch = path.match(/^\/api\/v1\/agent\/drafts\/([a-f0-9-]{36})(?:\/(preview|submit-review))?$/)
  if (draftMatch) {
    const job = await db
      .prepare('SELECT id,draft_id,state FROM agent_jobs WHERE draft_id=? AND token_id=?')
      .bind(draftMatch[1], actor.id)
      .first<{ id: string; draft_id: string; state: string }>()
    if (!job) throw problem(404)
    const revision = await db
      .prepare('SELECT seq,payload_json FROM revisions WHERE content_id=? ORDER BY seq DESC LIMIT 1')
      .bind(job.draft_id)
      .first<{ seq: number; payload_json: string }>()
    if (draftMatch[2] === 'preview' && req.method === 'GET')
      return reply({ draftId: job.draft_id, public: false, payload: JSON.parse(revision!.payload_json) })
    if (draftMatch[2] === 'submit-review' && req.method === 'POST') {
      await db.prepare("UPDATE agent_jobs SET state='review' WHERE id=?").bind(job.id).run()
      return reply({ draftId: job.draft_id, status: 'review', public: false })
    }
    if (!draftMatch[2] && req.method === 'PATCH') {
      if (!actor.scopes.split(' ').includes('drafts:write')) throw problem(403)
      const input = draftInput.partial().extend({ expectedVersion: z.number().int().positive() }).parse(await body(req))
      if (input.expectedVersion !== revision!.seq) throw problem(409)
      const current = JSON.parse(revision!.payload_json)
      const next = snapshot.parse({
        ...current,
        slug: input.slug || current.slug,
        en: input.localeContent?.en || current.en,
        ar: input.localeContent?.ar || current.ar,
        prompt: input.prompt ?? current.prompt,
      })
      await db
        .prepare(
          'INSERT INTO revisions(content_id,seq,base_version,schema_version,payload_json,actor_ref) VALUES(?,?,?,1,?,?)',
        )
        .bind(job.draft_id, revision!.seq + 1, revision!.seq, JSON.stringify(next), 'agent:' + actor.id)
        .run()
      return reply({ draftId: job.draft_id, version: revision!.seq + 1, status: 'draft', public: false })
    }
  }
  const jobMatch = path.match(/^\/api\/v1\/agent\/jobs\/([a-f0-9-]{36})$/)
  if (jobMatch && req.method === 'GET') {
    const row = await db
      .prepare('SELECT result_json FROM agent_jobs WHERE id=? AND token_id=?')
      .bind(jobMatch[1], actor.id)
      .first<string>('result_json')
    return row ? reply(JSON.parse(row)) : reply({ error: 'not_found' }, 404)
  }
  throw problem(404)
}
