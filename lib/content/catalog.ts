import type { snapshot } from './store'
import type { z } from 'zod'
type Row = {
  id: string
  kind: string
  payload_json: string
  legacy_id: string | null
  first_published_at: number
}
export async function catalog(db: D1Database) {
  const [version, rows] = await db.batch([
    db.prepare('SELECT epoch FROM catalog'),
    db.prepare(
      "SELECT p.*,m.legacy_id FROM published p LEFT JOIN legacy_map m ON p.id=m.target_id AND m.source='site' ORDER BY p.first_published_at DESC,p.id",
    ),
  ])
  const items = (rows.results as Row[]).map((r) => {
    const x = JSON.parse(r.payload_json) as z.infer<typeof snapshot>
    return {
      ...x,
      id: r.legacy_id || r.id,
      uid: r.id,
      type: r.kind,
      kind: r.kind === 'page' ? 'about' : r.kind === 'news' ? 'news' : r.kind + 's',
      title: x.en?.title,
      desc: x.en?.summary,
      ar: x.ar?.title,
      arDesc: x.ar?.summary,
      path: '/' + (r.kind === 'news' ? 'news' : r.kind + 's') + '/' + x.slug,
      published: r.first_published_at,
    }
  })
  const byId = new Map(items.map((x) => [x.uid, x]))
  // Preserve publication order while traversing only actual associations.
  const reverse = new Map<string, typeof items>()
  for (const item of items)
    for (const tool of item.tools) {
      if (!reverse.has(tool)) reverse.set(tool, [])
      reverse.get(tool)!.push(item)
    }
  function localized(locale: 'en' | 'ar') {
    return items
      .filter((x) => (locale === 'ar' ? x.ar : x.en))
      .map((x) => {
        const eligible = (reverse.get(x.uid) || []).filter((y) => (locale === 'ar' ? y.ar : y.en))
        const related = (x.type === 'tool' ? eligible : x.tools.map((id) => byId.get(id))).flatMap(
          (y) =>
            y && (locale === 'ar' ? y.ar : y.en)
              ? [
                  {
                    id: y.id,
                    path: (locale === 'ar' ? '/ar' : '') + y.path,
                    title: locale === 'ar' ? y.ar : y.title,
                    url: y.url,
                  },
                ]
              : [],
        )
        const safe = { ...x, tools: undefined }
        return {
          ...safe,
          image: x.image || eligible.find((y) => y.image)?.image,
          count: eligible.length,
          related,
        }
      })
  }
  return { epoch: Number((version.results[0] as { epoch: number }).epoch), localized }
}
