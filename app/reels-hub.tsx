'use client'
import { useMemo, useState } from 'react'
import ReelCover from './reel-cover'
type ReelItem = {
  id: string
  path: string
  title?: string
  ar?: string
  desc?: string
  arDesc?: string
  image?: string
  kind: string
  prompt?: string
}
const TOPICS = [
  { key: 'translate', en: 'Translation', ar: 'ترجمة', match: ['translat', 'ترجم'] },
  { key: 'meetings', en: 'Meetings', ar: 'اجتماعات', match: ['meeting', 'اجتماع'] },
  { key: 'prompts', en: 'Prompts', ar: 'برومبتات', match: ['prompt', 'برومبت'] },
  { key: 'clients', en: 'Clients & sales', ar: 'عملاء ومبيعات', match: ['lead', 'client', 'عميل'] },
]
const haystack = (r: ReelItem) => [r.title, r.ar, r.desc, r.arDesc, r.path].join(' ').toLowerCase()
export default function ReelsHub({
  ar,
  items,
  base,
  tools,
}: {
  ar: boolean
  items: ReelItem[]
  base: string
  tools: ReelItem[]
}) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const title = (x: ReelItem) => (ar && x.ar ? x.ar : x.title) || x.id
  const desc = (x: ReelItem) => (ar && x.arDesc ? x.arDesc : x.desc) || ''
  const reels = useMemo(() => items.filter((x) => x.kind === 'reels' || x.prompt), [items])
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState('')
  const [kind, setKind] = useState<'all' | 'reels' | 'guides'>('all')
  const topics = useMemo(
    () => TOPICS.filter((tp) => reels.some((r) => tp.match.some((m) => haystack(r).includes(m)))),
    [reels],
  )
  const filtered = reels.filter((r) => {
    const hay = haystack(r)
    if (kind === 'reels' && r.kind !== 'reels') return false
    if (kind === 'guides' && r.kind === 'reels') return false
    const tp = TOPICS.find((x) => x.key === topic)
    if (tp && !tp.match.some((m) => hay.includes(m))) return false
    if (q && !hay.includes(q.trim().toLowerCase())) return false
    return true
  })
  const featured = filtered[0]
  const rest = filtered.slice(1)
  const kindLabel = (x: ReelItem) => (x.kind === 'reels' ? t('Reel', 'ريل') : t('Guide', 'دليل'))
  const clear = () => {
    setQ('')
    setTopic('')
    setKind('all')
  }
  return (
    <div className="sam-page reels-hub">
      <div className="reels-head">
        <div>
          <h1 className="sam-title">{t('Everything from the reel, ready to use', 'كل اللي في الريل، جاهز تستخدمه')}</h1>
          <p className="sam-lede">
            {t(
              'Copy the prompt, open the tool, follow the steps. No sign-in needed.',
              'انسخ البرومبت، افتح الأداة، وامشِ على الخطوات. من غير ما تسجّل.',
            )}
          </p>
        </div>
      </div>
      <div className="reels-controls">
        <label className="reels-search">
          <svg viewBox="0 0 24 24" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Search reels, prompts and tools', 'ابحث في الريلز والبرومبتات والأدوات')}
            aria-label={t('Search reels', 'بحث الريلز')}
          />
        </label>
        <div
          className="reels-seg"
          role="group"
          aria-label={t('Type', 'النوع')}
          style={{ ['--i' as string]: ['all', 'reels', 'guides'].indexOf(kind) }}
        >
          <span className="reels-seg-pill" aria-hidden />
          {(
            [
              ['all', t('All', 'الكل')],
              ['reels', t('Reels', 'ريلز')],
              ['guides', t('Guides', 'أدلة')],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {label}
            </button>
          ))}
        </div>
        <div className="reels-topics" role="group" aria-label={t('Topics', 'المواضيع')}>
          {topics.map((tp) => (
            <button
              key={tp.key}
              type="button"
              className="sam-chip"
              aria-pressed={topic === tp.key}
              onClick={() => setTopic(topic === tp.key ? '' : tp.key)}
            >
              {ar ? tp.ar : tp.en}
            </button>
          ))}
        </div>
      </div>
      <p className="reels-count" role="status">
        {filtered.length === reels.length
          ? t(`${reels.length} published`, `${reels.length} منشورين`)
          : t(`${filtered.length} of ${reels.length}`, `${filtered.length} من ${reels.length}`)}
      </p>
      {featured ? (
        <a className="reels-feature" href={base + featured.path}>
          <div className="reels-feature-cover">
            <ReelCover path={featured.path} id={featured.id} ar={ar} compact />
          </div>
          <div className="reels-copy">
            <span className="reels-start">{t('Start here', 'ابدأ من هنا')}</span>
            <h2>{title(featured)}</h2>
            <p className="sam-lede">{desc(featured)}</p>
            <span className="reels-feature-cta">
              {featured.prompt ? t('Open the prompt and steps', 'افتح البرومبت والخطوات') : t('Open', 'افتح')}
            </span>
          </div>
        </a>
      ) : (
        <div className="reels-empty">
          <img src="/avatars/avatar-04.webp" alt="" width={120} height={120} />
          <div className="reels-bubble">
            <strong>{q ? t(`Nothing about “${q}” yet`, `لسه مفيش حاجة عن “${q}”`) : t('Nothing in this filter yet', 'لسه مفيش حاجة في الفلتر ده')}</strong>
            <p>{t('Try a shorter word, or see everything we published.', 'جرّب كلمة أقصر، أو شوف كل اللي نزل.')}</p>
            <button type="button" className="sam-press" onClick={clear}>
              {t('Show everything', 'وريني كل حاجة')}
            </button>
          </div>
        </div>
      )}
      {rest.length > 0 && (
        <section className="reels-grid" aria-label={t('More from the reels', 'المزيد من الريلز')}>
          {rest.map((x) => (
            <a key={x.id} className="reel-card" href={base + x.path}>
              <div className="poster">
                <ReelCover path={x.path} id={x.id} ar={ar} compact />
                {x.prompt && <span className="reel-badge">{t('Prompt inside', 'فيه برومبت')}</span>}
              </div>
              <div className="reel-card-body">
                <small>{kindLabel(x)}</small>
                <strong>{title(x)}</strong>
                <span>{desc(x)}</span>
              </div>
            </a>
          ))}
        </section>
      )}
      {tools.length > 0 && (
        <section className="reels-tools">
          <h3>{t('Tools used in these reels', 'أدوات استخدمناها في الريلز')}</h3>
          <div className="reels-tool-row">
            {tools.slice(0, 8).map((x) => (
              <a key={x.id} href={base + x.path}>
                <span className="tool-dot" aria-hidden>
                  {title(x).slice(0, 1)}
                </span>
                {title(x)}
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
