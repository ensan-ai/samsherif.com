import { write, problem } from './store'
const kinds: Record<string, string> = {
  about: 'page',
  tools: 'tool',
  guides: 'guide',
  projects: 'project',
  news: 'news',
}
export async function replay(db: D1Database, items: typeof import('../../app/data').seed.items) {
  const actor = { id: 'fixture', role: 'owner' }
  for (const x of items) {
    const hash = Buffer.from(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(x))),
    ).toString('hex')
    const prior = await db
      .prepare("SELECT target_id,source_hash FROM legacy_map WHERE source='site' AND legacy_id=?")
      .bind(x.id)
      .first<{ target_id: string; source_hash: string }>()
    if (prior && prior.source_hash !== hash) throw problem(409)
    const id = prior?.target_id || crypto.randomUUID()
    if (!prior)
      await write(
        db,
        actor,
        'save',
        id,
        0,
        {
          slug: x.id,
          en: { title: x.title, summary: x.desc },
          ar: x.ar ? { title: x.ar, summary: x.arDesc } : undefined,
          image: x.image || undefined,
          url: x.url || undefined,
          reel: x.reel || undefined,
          slide: x.slide,
          prompt: x.prompt,
        },
        kinds[x.kind],
        hash,
      )
    if (
      !x.draft &&
      (await db.prepare('SELECT version FROM content WHERE id=?').bind(id).first('version')) === 1
    )
      await write(db, actor, 'publish', id, 1)
  }
}
