import { useEffect, useState } from 'react'
import type { createSearch } from '../lib/search'
type Search = ReturnType<typeof createSearch>
export default function Ask({ ar }: { ar: boolean }) {
  const [query, set] = useState(''),
    [error, fail] = useState(false)
  const [index, load] = useState<{
    search: Search
    items: { id: string; title: string; kind: string }[]
  }>()
  useEffect(() => {
    let serial = 0
    async function refresh() {
      const id = ++serial
      load(undefined)
      fail(false)
      if (document.hidden) return
      try {
        const [r, { createSearch }] = await Promise.all([
          fetch('/api/search/index?locale=' + (ar ? 'ar' : 'en'), { cache: 'no-store' }),
          import('../lib/search'),
        ])
        if (!r.ok) throw Error()
        const { items } = (await r.json()) as { items: Parameters<typeof createSearch>[0] }
        if (id === serial) load({ items, search: createSearch(items) })
      } catch {
        if (id === serial) fail(true)
      }
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 60000)
    return () => {
      serial++
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [ar])
  const hits = index?.search(query).slice(0, 12) || []
  const consultation = /استشار|حجز|احجز|consult|booking|book a call/i.test(query)
  return (
    <>
      <h2 className="ask-title">
        <img src="/identity/podcast.webp" width="64" height="80" alt="" />
        {ar ? 'اسأل سام' : 'Ask Sam'}
      </h2>
      <input
        autoFocus
        aria-label={ar ? 'اسأل سام' : 'Ask Sam'}
        value={query}
        maxLength={140}
        onChange={(e) => set(e.target.value)}
        placeholder={ar ? 'فين بتاع السماعات؟' : 'Try headphones or a tool name'}
      />
      <div role="status">
        {error
          ? ar
            ? 'تعذّر تحديث البحث'
            : 'Search unavailable'
          : !index
            ? '…'
            : query && !consultation
              ? hits.length
                ? ar
                  ? 'اقتراحات'
                  : 'Suggestions'
                : ar
                  ? 'لا توجد نتائج'
                  : 'No results'
              : ''}
      </div>
      {consultation && (
        <a href={(ar ? '/ar' : '') + '/work-with-me'}>{ar ? 'احجز مكالمة' : 'Book a call'}</a>
      )}
      <div className="results">
        {hits.map((id) => (
          <a key={id} href={(ar ? '/ar' : '') + '/?item=' + encodeURIComponent(id)}>
            {index?.items.find((x) => x.id === id)?.title}
          </a>
        ))}
      </div>
    </>
  )
}
