import { catalog } from './catalog'
const site = 'https://samsherif.com'
export async function publicRoute(db: D1Database, url: URL) {
  const path = url.pathname,
    ar = path.startsWith('/ar/')
  const json = (value: unknown, status = 200, headers = {}) =>
    Response.json(value, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
  const redirect = (to: string) => new Response(null, { status: 301, headers: { Location: to } })
  if (path === '/ar') return redirect('/ar/')
  const short = path.match(/^\/(ar\/)?r\/([a-z0-9-]+)$/)
  if (short) {
    const locale = short[1] ? 'ar' : 'en'
    const row = await db
      .prepare(
        "SELECT t.path FROM routes r JOIN content c ON c.id=r.content_id JOIN routes t ON t.content_id=c.id AND t.locale=? AND t.mode='canonical' WHERE r.path=? AND c.state='public'",
      )
      .bind(locale, (locale === 'ar' ? '/ar' : '') + '/reels/' + short[2])
      .first<string>('path')
    if (!row) return new Response(null, { status: 404 })
    const next = new URL(row, url.origin)
    for (const [key, value] of url.searchParams)
      if (['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].includes(key) && value.length < 80)
        next.searchParams.set(key, value)
    return redirect(next.pathname + next.search)
  }
  if (path === '/sitemap.xml') {
    const { results } = await db
      .prepare("SELECT path FROM routes JOIN published ON id=content_id WHERE mode='canonical'")
      .all()
    const paths = [
      '',
      'tools',
      'guides',
      'projects',
      'news',
      'about',
      'resources',
      'reels',
      'work-with-me',
      'games',
      'privacy',
      'academy',
      'community',
      'connect',
    ].flatMap((x) => ['/' + x, '/ar/' + x])
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        [...paths, ...results.map((r) => r.path)]
          .map((p) => '<url><loc>' + site + p + '</loc></url>')
          .join('') +
        '</urlset>',
      { headers: { 'Content-Type': 'application/xml' } },
    )
  }
  if (/^\/api\/(catalog$|content\/|search\/index$)/.test(path)) {
    const { epoch, localized } = await catalog(db)
    const params = url.searchParams,
      lang = params.get('locale') === 'ar' ? 'ar' : 'en'
    const list = localized(lang)
    if (path.startsWith('/api/content/')) {
      const item = list.find((x) => x.uid === path.split('/')[3] || x.id === path.split('/')[3])
      return item ? json(item) : json({ error: 'not_found' }, 404)
    }
    if (path === '/api/search/index')
      return json(
        {
          epoch,
          items: [
            ...list.map((x) => ({
              id: x.id,
              title: lang === 'ar' ? x.ar : x.title,
              summary: lang === 'ar' ? x.arDesc : x.desc,
              kind: x.kind,
            })),
            {
              id: 'games',
              title: lang === 'ar' ? 'ساحة التحدي' : 'The Playground',
              summary: lang === 'ar' ? 'أسئلة ذكاء اصطناعي وألعاب كود' : 'AI questions and code games',
              kind: 'games',
            },
            {
              id: 'academy',
              title: lang === 'ar' ? 'المعمل' : 'The Lab',
              summary: lang === 'ar' ? 'مسارات تعلم مخطط لها' : 'Planned learning paths',
              kind: 'academy',
            },
          ],
        },
        200,
        { ETag: '"' + lang + epoch + '"' },
      )
    const rows = list.filter(
      (x) =>
        (!params.has('kind') || x.type === params.get('kind')) &&
        (!params.has('goal') || x.goals.some((g) => g === params.get('goal'))),
    )
    const start = params.has('cursor') ? rows.findIndex((x) => x.uid === params.get('cursor')) + 1 : 0
    if (params.has('cursor') && !start) return json({ error: 'cursor' }, 422)
    const limit = Math.max(1, Math.min(50, Math.floor(Number(params.get('limit')) || 24)))
    const items = rows.slice(start, start + limit)
    return json({ epoch, items, next: start + limit < rows.length ? items.at(-1)?.uid : null })
  }
  if (
    !/^\/(ar\/)?(tools|reels|guides|resources|projects|news|pages|faqs|services)\/[a-z0-9-]+$/.test(path)
  )
    return
  const row = await db
    .prepare(
      "SELECT r.mode,c.state,t.path FROM routes r JOIN content c ON c.id=r.content_id LEFT JOIN routes t ON t.content_id=c.id AND t.locale=r.locale AND t.mode='canonical' WHERE r.path=?",
    )
    .bind(path)
    .first<{ mode: string; state: string; path: string }>()
  if (row?.state === 'retired')
    return new Response(ar ? 'هذا المحتوى لم يعد متاحًا' : 'This item has been retired', { status: 410 })
  if (row?.state !== 'public' || !row.path) return new Response(null, { status: 404 })
  if (row.mode === 'alias') return redirect(row.path)
}
