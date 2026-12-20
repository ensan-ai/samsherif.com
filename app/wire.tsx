'use client'
import { useEffect, useMemo, useState } from 'react'
export type WireStory = {
  title?: string
  url?: string
  source: string
  date: string
  breaking?: boolean
}
type Story = WireStory & { title: string; url: string; fixture?: boolean }
const FIXTURES: Story[] = [
  { title: 'Layout preview · How editorial grids breathe on mobile', url: '#layout-fixture-1', source: 'SAM Wire · fixture', date: 'Preview', fixture: true },
  { title: 'Layout preview · Lead story art and source line', url: '#layout-fixture-2', source: 'SAM Wire · fixture', date: 'Preview', fixture: true },
  { title: 'Layout preview · Category chips without fake breaking news', url: '#layout-fixture-3', source: 'SAM Wire · fixture', date: 'Preview', fixture: true },
  { title: 'Layout preview · Read-later keeps stories on this device', url: '#layout-fixture-4', source: 'SAM Wire · fixture', date: 'Preview', fixture: true },
]
const CATS = [
  { key: 'all', en: 'All', ar: 'الكل', match: [] as string[] },
  { key: 'ai', en: 'AI', ar: 'ذكاء اصطناعي', match: [' ai', 'ai ', 'gpt', 'claude', 'gemini', 'model', 'ذكاء'] },
  { key: 'tools', en: 'Tools', ar: 'أدوات', match: ['tool', 'app', 'launch', 'أداة', 'تطبيق'] },
  { key: 'business', en: 'Business', ar: 'أعمال', match: ['business', 'funding', 'market', 'شركة', 'سوق'] },
]
const LATER = 'sam.wire.later.v1'
function hash(s: string) {
  let n = 7
  for (const ch of s) n = (n * 31 + ch.charCodeAt(0)) >>> 0
  return n
}
function readLater(): Story[] {
  try {
    const v = JSON.parse(localStorage.getItem(LATER) || '[]')
    return Array.isArray(v) ? v.filter((x) => x && typeof x.url === 'string' && /^https?:/.test(x.url)) : []
  } catch {
    return []
  }
}
/** Generated editorial art keyed to the source, never a stock or personal photo. */
function StoryArt({ story, lead }: { story: Story; lead?: boolean }) {
  const h = hash(story.source + story.title)
  const mono = story.source.replace(/^www\./, '').trim().slice(0, 2)
  const variant = h % 3
  return (
    <div className={'wire-art wire-art--' + variant + (lead ? ' is-lead' : '')} aria-hidden>
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
        {variant === 0 &&
          [0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={320} cy={40} r={40 + i * 34} fill="none" stroke="#ff924e" strokeOpacity={0.32 - i * 0.045} />
          ))}
        {variant === 1 &&
          Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={30 + i * 30} y={200 - ((h >> i) % 7) * 18 - 30} width="16" height={((h >> i) % 7) * 18 + 30} rx="4" fill="#ffbd77" fillOpacity={0.1 + (i % 4) * 0.06} />
          ))}
        {variant === 2 && (
          <path
            d={'M0 170 ' + Array.from({ length: 9 }, (_, i) => `Q ${i * 50 + 25} ${120 + ((h >> i) % 5) * 22} ${i * 50 + 50} 150`).join(' ')}
            fill="none"
            stroke="#ff924e"
            strokeOpacity=".5"
            strokeWidth="3"
          />
        )}
      </svg>
      <span className="wire-mono">{mono}</span>
    </div>
  )
}
function SaveButton({ on, toggle, ar }: { on: boolean; toggle: () => void; ar: boolean }) {
  return (
    <button
      type="button"
      className="wire-save"
      aria-pressed={on}
      aria-label={on ? (ar ? 'شيل من القراءة لاحقاً' : 'Remove from read later') : ar ? 'احفظ للقراءة لاحقاً' : 'Save to read later'}
      onClick={(e) => {
        e.preventDefault()
        toggle()
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M6 4h12v16l-6-4-6 4z" />
      </svg>
    </button>
  )
}
export default function Wire({
  ar,
  items,
  updated,
  home,
  status = 'ok',
  retry,
}: {
  ar: boolean
  items: WireStory[]
  updated: number
  home?: boolean
  status?: 'loading' | 'ok' | 'error'
  retry?: () => void
}) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [cat, setCat] = useState('all')
  const [view, setView] = useState<'latest' | 'later'>('latest')
  const [later, setLater] = useState<Story[]>([])
  const [progress, setProgress] = useState(0)
  const [local, setLocal] = useState(false)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setLater(readLater())
      setLocal(location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    })
    return () => cancelAnimationFrame(raf)
  }, [])
  useEffect(() => {
    if (home) return
    const onScroll = () => {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      setProgress(max > 0 ? (h.scrollTop / max) * 100 : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [home])
  const safe = useMemo(() => items.filter((x): x is Story => Boolean(x.title && x.url)), [items])
  const filtered = useMemo(() => {
    const c = CATS.find((x) => x.key === cat)
    if (!c || !c.match.length) return safe
    return safe.filter((x) => c.match.some((m) => (' ' + x.title + ' ' + x.source + ' ').toLowerCase().includes(m)))
  }, [safe, cat])
  const isSaved = (s: Story) => later.some((x) => x.url === s.url)
  const toggle = (s: Story) => {
    const next = isSaved(s) ? later.filter((x) => x.url !== s.url) : [{ title: s.title, url: s.url, source: s.source, date: s.date }, ...later].slice(0, 50)
    setLater(next)
    localStorage.setItem(LATER, JSON.stringify(next))
  }
  if (home) {
    const homeLead = safe[0]
    return (
      <section className="news sam-wire-compact">
        <div className="heading">
          <h2>{t('The Wire', 'على الرادار')}</h2>
          <a href={ar ? '/ar/news' : '/news'}>{t('Open the newsroom', 'افتح غرفة الأخبار')}</a>
        </div>
        {homeLead ? (
          <a className="wire-story wire-story--home" href={homeLead.url} target="_blank" rel="noopener noreferrer">
            <div className="wire-body">
              <small>
                {homeLead.source} · {homeLead.date}
              </small>
              <strong>{homeLead.title}</strong>
            </div>
          </a>
        ) : (
          <p>{t('No reviewed stories yet. Every story is checked before it goes up.', 'لسه مفيش أخبار متراجعة. بنراجع كل خبر قبل ما ينزل.')}</p>
        )}
      </section>
    )
  }
  const card = (story: Story) =>
    story.fixture ? (
      <article key={story.url} className="wire-story is-fixture">
        <StoryArt story={story} />
        <div className="wire-body">
          <small>{story.source}</small>
          <strong>{story.title}</strong>
        </div>
      </article>
    ) : (
      <article key={story.url} className="wire-story">
        <a href={story.url} target="_blank" rel="noopener noreferrer" className="wire-link">
          <StoryArt story={story} />
          <div className="wire-body">
            <small>
              {story.source} · <time>{story.date}</time>
            </small>
            <strong>{story.title}</strong>
          </div>
        </a>
        <SaveButton on={isSaved(story)} toggle={() => toggle(story)} ar={ar} />
      </article>
    )
  const lead = filtered[0]
  const list = view === 'later' ? later : filtered.slice(1)
  return (
    <div className="sam-page wire-page">
      <div className="wire-progress" aria-hidden>
        <span style={{ width: progress + '%' }} />
      </div>
      <div className="wire-masthead">
        <div>
          <p className="sam-eyebrow">{t('The Wire', 'على الرادار')}</p>
          <h1 className="sam-title">
            {t('Technology, explained with care', 'تكنولوجيا بشرح مدروس')}
            <i>.</i>
          </h1>
          <p className="sam-lede">
            {t(
              'Every headline links to its original publisher, with the source and date in plain sight.',
              'كل عنوان بيودّيك للناشر الأصلي، والمصدر والتاريخ قدامك على طول.',
            )}
          </p>
        </div>
        <p className="wire-refresh">
          <span className={'wire-dot' + (status === 'error' ? ' is-off' : '')} aria-hidden />
          {status === 'loading'
            ? t('Checking for reviewed stories…', 'بندوّر على أخبار متراجعة…')
            : updated
              ? t('Last refresh ', 'آخر تحديث ') + new Date(updated).toLocaleString(ar ? 'ar-EG' : 'en-GB')
              : t('Reviewed by hand before publishing', 'بتتراجع يدوياً قبل النشر')}
        </p>
      </div>
      <div className="wire-bar">
        <div className="reels-seg" role="group" aria-label={t('View', 'العرض')}>
          <button type="button" aria-pressed={view === 'latest'} onClick={() => setView('latest')}>
            {t('Latest', 'الأحدث')}
          </button>
          <button type="button" aria-pressed={view === 'later'} onClick={() => setView('later')}>
            {t('Read later', 'اقرأ لاحقاً')}
            {later.length > 0 && <span className="wire-count">{later.length}</span>}
          </button>
        </div>
        {view === 'latest' && (
          <div className="wire-cats" role="group" aria-label={t('Categories', 'التصنيفات')}>
            {CATS.map((c) => (
              <button key={c.key} type="button" className="sam-chip" aria-pressed={cat === c.key} onClick={() => setCat(c.key)}>
                {ar ? c.ar : c.en}
              </button>
            ))}
          </div>
        )}
      </div>
      {view === 'latest' && status === 'loading' && !safe.length ? (
        <div className="wire-skeleton" aria-busy="true" aria-label={t('Loading stories', 'بيحمّل الأخبار')}>
          <div className="sk sk-lead" />
          <div className="sk" />
          <div className="sk" />
          <div className="sk" />
        </div>
      ) : view === 'latest' && status === 'error' && !safe.length ? (
        <div className="sam-empty">
          <strong>{t('The newsroom could not refresh', 'غرفة الأخبار مقدرتش تتحدّث')}</strong>
          <p>{t('Your connection or the feed paused. Nothing was lost.', 'الاتصال أو المصدر وقف شوية. مفيش حاجة ضاعت.')}</p>
          {retry && (
            <button type="button" className="sam-chip" onClick={retry}>
              {t('Try again', 'جرّب تاني')}
            </button>
          )}
        </div>
      ) : view === 'latest' && !lead ? (
        <div className="sam-empty wire-empty">
          <svg viewBox="0 0 120 80" aria-hidden className="wire-empty-art">
            <rect x="8" y="10" width="104" height="60" rx="10" />
            <path d="M22 28h50M22 40h76M22 52h40" />
          </svg>
          <strong>{safe.length ? t('Nothing in this category yet', 'مفيش أخبار في التصنيف ده لسه') : t('No reviewed stories yet', 'لسه مفيش أخبار متراجعة')}</strong>
          <p>
            {t(
              'Stories appear here only after they are checked. Get the short digest instead of refreshing.',
              'الأخبار بتظهر هنا بعد ما تتراجع بس. خد الملخص على بريدك بدل ما تعمل ريفرش.',
            )}
          </p>
          <a className="sam-chip" href={ar ? '/ar/preferences' : '/preferences'}>
            {t('Email me the digest', 'ابعتلي الملخص')}
          </a>
        </div>
      ) : view === 'latest' && lead ? (
        <article className="wire-lead">
          <a className="wire-lead-visual" href={lead.url} target="_blank" rel="noopener noreferrer" aria-hidden tabIndex={-1}>
            <StoryArt story={lead} lead />
          </a>
          <div className="wire-lead-copy">
            <p className="sam-eyebrow">{lead.breaking ? t('Breaking', 'عاجل') : t('Lead story', 'الخبر الرئيسي')}</p>
            <h2>
              <a href={lead.url} target="_blank" rel="noopener noreferrer">
                {lead.title}
              </a>
            </h2>
            <small>
              {lead.source} · <time>{lead.date}</time>
            </small>
            <div className="wire-lead-actions">
              <a className="primary" href={lead.url} target="_blank" rel="noopener noreferrer">
                {t('Read on the original site', 'اقرأ على الموقع الأصلي')}
              </a>
              <SaveButton on={isSaved(lead)} toggle={() => toggle(lead)} ar={ar} />
            </div>
          </div>
        </article>
      ) : null}
      {view === 'later' && !later.length && (
        <div className="sam-empty">
          <strong>{t('Nothing saved yet', 'لسه مفيش حاجة محفوظة')}</strong>
          <p>{t('Tap the bookmark on any story. It stays on this device.', 'دوس على علامة الحفظ في أي خبر. بيفضل على الجهاز ده.')}</p>
        </div>
      )}
      {list.length > 0 && <div className="wire-mosaic">{list.map(card)}</div>}
      {local && view === 'latest' && (
        <aside className="wire-fixture" aria-label={t('Layout preview', 'معاينة التخطيط')}>
          <strong>{t('Layout preview only (localhost)', 'معاينة التخطيط فقط (محلي)')}</strong>
          <p>{t('These cards are not real news.', 'البطاقات دي مش أخبار حقيقية.')}</p>
          <div className="wire-mosaic">{FIXTURES.map(card)}</div>
        </aside>
      )}
    </div>
  )
}
