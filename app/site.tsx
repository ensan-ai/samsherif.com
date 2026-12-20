'use client'
import Playground from './playground'
import Preview from './preview'
import Lab from './lab'
import LabPlayer from './lab-player'
import Club from './club'
import ReelsHub from './reels-hub'
import Wire from './wire'
import ReelDetail from './reel-detail'
import ReelCover from './reel-cover'
import Account, { Community } from './account'
import Ask from './ask'
import { useState, useEffect, useRef } from 'react'
import { pages, names, arabic } from './data'
import {
  Search,
  UserRound,
  Zap,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  X,
  Camera,
  Mail,
  Menu,
  Bookmark,
  Check,
  Copy,
  Share2,
} from 'lucide-react'
import LogoBand from './logo-band'
import Newsletter from './newsletter'
import Booking from './booking'
import Goals from './goals'
import Studio from './studio'
type Initial = Awaited<ReturnType<typeof import('./server').state>>
type Item = Initial['data']['items'][number]
export default function Site({
  initial,
  page,
  detail,
}: {
  initial: Initial
  page: string
  detail?: string
}) {
  const d = initial.data,
    items = d.items
  const ar = initial.ar,
    [modal, M] = useState(''),
    [q, Q] = useState(''),
    [index, I] = useState(0),
    [pause, P] = useState(false),
    [hold, H] = useState(false),
    [msg, T] = useState(''),
    [saved, F] = useState<string[]>([]),
    [feed, N] = useState<{ items: Initial['news']; updated: number }>({
      items: initial.news,
      updated: 0,
    }),
    [tick, K] = useState(0),
    [wireStatus, WS] = useState<'loading' | 'ok' | 'error'>(initial.news.length ? 'ok' : 'loading')
  const video = useRef<HTMLVideoElement>(null),
    popup = useRef<HTMLDialogElement>(null),
    touch = useRef(0)
  const t = (en: string, a: string) => (ar ? a : en),
    label = (k: string) =>
      (ar ? arabic : names)[pages.indexOf(k)] ||
      (
        {
          reels: t('Reels', 'من الريلز'),
          resources: t('Resources', 'موارد'),
          'work-with-me': t('Work with me', 'اشتغل معايا'),
          connect: t("Let's Talk", 'خلّينا نتكلم'),
          academy: t('Learn', 'اتعلم'),
          community: t('Community', 'المجتمع'),
          privacy: t('Privacy', 'الخصوصية'),
        } as Record<string, string>
      )[k] ||
      '',
    title = (x: Item) => (ar && x.ar) || x.title,
    desc = (x: Item) => (ar && x.arDesc) || x.desc,
    path = (p: string) => (ar ? '/ar' : '') + '/' + (p === 'home' ? '' : p)
  const slides = items.filter((x: Item) => x.slide).sort((a: Item, b: Item) => a.slide - b.slide),
    slide = slides[index % slides.length],
    item = items.find((x: Item) => x.id === modal)
  const direct = items.find((x: Item) => x.id === detail)
  const work = (
    <a className="primary" href={path('work-with-me')}>
      {t('Book a call with Sam', 'احجز مكالمة مع سام')}
    </a>
  )
  const home = page === 'home',
    news = feed.items[tick % feed.items.length]
  useEffect(() => {
    const expire = () => {
      const now = Date.now() / 1000
      N((current) => ({
        ...current,
        items: current.items.map((x) =>
          x.breaking && x.until <= now ? { ...x, breaking: false } : x,
        ),
      }))
    }
    const timers = feed.items
      .filter((x) => x.breaking)
      .map((x) =>
        setTimeout(expire, Math.min(2147483647, Math.max(0, x.until * 1000 - Date.now()))),
      )
    document.addEventListener('visibilitychange', expire)
    return () => {
      timers.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', expire)
    }
  }, [feed.items])
  useEffect(() => {
    const init = requestAnimationFrame(() => {
      const params = new URLSearchParams(location.search)
      M(params.get('item') || (params.has('account') ? 'account' : ''))
      try {
        const value = JSON.parse(localStorage.saves || '[]')
        if (Array.isArray(value)) F(value.filter((x) => typeof x === 'string'))
      } catch {}
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        video.current?.pause()
        P(true)
        H(true)
      } else video.current?.play().catch(() => P(true))
    })
    function update() {
      fetch('/api/news?locale=' + (ar ? 'ar' : 'en'))
        .then((r) => r.json())
        .then((j: unknown) => {
          if (j && typeof j === 'object' && 'items' in j && Array.isArray(j.items))
            N({ items: j.items, updated: Date.now() })
          WS('ok')
        })
        .catch(() => WS('error'))
    }
    update()
    const timer = setInterval(update, 600000),
      ticker = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? undefined
        : setInterval(() => K((i) => i + 1), 8500)
    return () => {
      cancelAnimationFrame(init)
      clearInterval(timer)
      clearInterval(ticker)
    }
  }, [ar])
  useEffect(() => {
    document.documentElement.dir = ar ? 'rtl' : 'ltr'
    document.documentElement.lang = ar ? 'ar' : 'en'
  }, [ar])
  useEffect(() => {
    if (!home || hold || modal || !d.auto || slides.length < 2) return
    const timer = setInterval(() => I((i) => (i + 1) % slides.length), 1000 * d.seconds)
    return () => clearInterval(timer)
  }, [home, hold, modal, index, d.auto, d.seconds, slides.length])
  useEffect(() => {
    if (modal) {
      popup.current?.showModal()
      document.body.style.overflow = 'hidden'
    } else {
      popup.current?.close()
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [modal])
  const trigger = useRef<HTMLElement | null>(null)
  function open(id: string) {
    trigger.current = document.activeElement as HTMLElement
    const url = new URL(location.href)
    url.searchParams.set('item', id)
    history.pushState({ detail: true }, '', url)
    M(id)
  }
  useEffect(() => {
    function back() {
      M(new URLSearchParams(location.search).get('item') || '')
      requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
    }
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])
  function close() {
    T('')
    if (history.state?.detail) {
      history.back()
      return
    }
    M('')
    const url = new URL(location.href)
    url.searchParams.delete('item')
    url.searchParams.delete('account')
    history.replaceState({}, '', url)
  }
  function change() {
    const u = new URL(location.href)
    u.searchParams.delete('lang')
    u.pathname = (ar ? '' : '/ar') + u.pathname.replace(/^[/]ar(?=[/]|$)/, '') || '/'
    location.assign(u)
  }
  function move(n: number) {
    I((index + slides.length + n) % slides.length)
  }
  function save(id: string) {
    const a = saved.includes(id) ? saved.filter((s) => s !== id) : [...saved, id]
    F(a)
    localStorage.saves = JSON.stringify(a)
  }
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s)
      T(t('Copied', 'تم النسخ'))
    } catch {
      T(s)
    }
  }
  function links() {
    const primary = [
      ['home', t('Home', 'الرئيسية')],
      ['reels', t('Reels', 'من الريلز')],
      ['tools', t('Tools', 'الأدوات')],
      ['news', t('News', 'الأخبار')],
      ['games', t('Games', 'الألعاب')],
      ['academy', t('Learn', 'اتعلم')],
    ]
    return primary.map(([p, name]) => (
      <a key={p} className={p === page ? 'active' : ''} href={path(p)}>
        {name}
      </a>
    ))
  }
  function cover(x: Item, spotlight = false) {
    if (x.id === 'sam' && x.image === '/f1.webp')
      return (
        <img
          loading="lazy"
          src={spotlight ? '/identity/start-calm.webp' : '/identity/studio-portrait.webp'}
          alt={
            spotlight
              ? t('Sam Sherif wearing headphones', 'سام شريف بالسماعات')
              : t('Sam Sherif in the studio', 'سام شريف في الاستوديو')
          }
        />
      )
    if (x.kind === 'reels' || x.path.includes('/reels/')) {
      return (
        <div className="thumb thumb--reel">
          <ReelCover path={x.path} id={x.id} ar={ar} compact />
        </div>
      )
    }
    return x.image ? (
      <img alt="" src={x.image} loading="lazy" className={x.id === 'translate' ? 'portrait' : ''} />
    ) : (
      <div className={'graphic ' + x.id}>{title(x)}</div>
    )
  }
  function reelsHomeRow() {
    const arr = items
      .filter((x: Item) => x.kind === 'reels' || x.path.includes('/reels/'))
      .slice(0, 6)
    if (!arr.length) return null
    return (
      <section className="row reels-home">
        <div className="heading">
          <h2>{t('After the Reel', 'بعد الريل')}</h2>
          <a href={path('reels')}>{t('Browse resources', 'تصفّح الموارد')}</a>
        </div>
        <div className="rail">
          {arr.map((x: Item) => (
            <a key={x.id} className="card card--reel" href={(ar ? '/ar' : '') + x.path}>
              <div className="thumb">{cover(x)}</div>
              <strong>{title(x)}</strong>
              <span>{desc(x)}</span>
            </a>
          ))}
        </div>
      </section>
    )
  }
  function card(x: Item) {
    return (
      <button key={x.id} className="card" onClick={() => open(x.id)}>
        <div className="thumb">{cover(x)}</div>
        <strong>
          {title(x)}{' '}
          {x.count > 0 && (
            <small>
              · {x.count} {t('reels', 'ريلز')}
            </small>
          )}
        </strong>
        <span>{desc(x)}</span>
      </button>
    )
  }
  function row(k: string) {
    const arr = items.filter((x: Item) => x.kind === k)
    if (!arr.length) return null
    return (
      <section className="row" key={k}>
        <div className="heading">
          <h2>{label(k)}</h2>
          <a href={path(k)}>{t('View all', 'عرض الكل')}</a>
          <button
            aria-label={t('Previous', 'السابق')}
            onClick={(e) =>
              e.currentTarget
                .parentElement!.parentElement!.querySelector('.rail')!
                .scrollBy({ left: ar ? 380 : -380, behavior: 'smooth' })
            }
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={t('Next', 'التالي')}
            onClick={(e) =>
              e.currentTarget
                .parentElement!.parentElement!.querySelector('.rail')!
                .scrollBy({ left: ar ? -380 : 380, behavior: 'smooth' })
            }
          >
            <ChevronRight />
          </button>
        </div>
        {k === 'projects' && (
          <img
            className="behind"
            loading="lazy"
            width="1440"
            height="810"
            src="/identity/behind-work.webp"
            alt={t('Sam working at his laptop', 'سام يعمل على اللابتوب')}
          />
        )}
        <div className="rail">{arr.map(card)}</div>
      </section>
    )
  }
  return (
    <div className="site" style={{ '--accent': d.accent } as React.CSSProperties}>
      <header>
        <a className="brand" href={path('home')} dir="ltr">
          <img src="/identity/logo-amber.svg" alt="" />
          {d.title}
        </a>
        <nav>{links()}</nav>
        <div className="controls">
          <button onClick={change}>{ar ? 'EN' : 'عربي'}</button>
          <a aria-label={t('News', 'الأخبار')} href={path('news')}>
            <Zap />
          </a>
          <button aria-label={t('Search', 'بحث')} onClick={() => M('search')}>
            <Search />
          </button>
          <button aria-label={t('Account', 'الحساب')} onClick={() => M('account')}>
            <UserRound />
          </button>
          <button className="mobile" aria-label={t('Menu', 'القائمة')} onClick={() => M('menu')}>
            <Menu />
          </button>
        </div>
      </header>
      {page === 'games' ? (
        <Playground ar={ar} />
      ) : page === 'academy-preview' ? (
        <LabPlayer ar={ar} />
      ) : page === 'academy' ? (
        <Lab ar={ar} />
      ) : page === 'store' ? (
        <Preview area={page} ar={ar} />
      ) : page === 'community' ? (
        <Club ar={ar} />
      ) : page === 'preferences' ? (
        <main>
          <Newsletter ar={ar} />
        </main>
      ) : page === 'privacy' ? (
        <main className="detail">
          <h1>
            {t('Privacy', 'الخصوصية')}
            <i>.</i>
          </h1>
          <p>
            {t(
              'This site is run by Sam Sherif. Public pages show published tools, guides, projects and news. Search stays in your browser and is not sent to the server.',
              'الموقع ده بيديره سام شريف. الصفحات العامة بتعرض الأدوات والأدلة والمشاريع والأخبار المنشورة. البحث بيحصل جوه المتصفح ومش بيتبعت للسيرفر.',
            )}
          </p>
          <p>
            {t(
              'If you sign in with Google, the site stores your account identifier, public alias, avatar choice, bookmarks and session. Your email is used for sign-in and is not shown on public pages. Owner access is never granted from an email address alone.',
              'لو دخلت بحساب جوجل، الموقع بيحفظ معرّف الحساب والاسم العام والصورة المختارة والمحفوظات والجلسة. الإيميل بيتستخدم للدخول ومش بيظهر في الصفحات العامة. صلاحية المالك مش بتتحدد من الإيميل لوحده.',
            )}
          </p>
          <p>
            {t(
              'Email updates stay off until you confirm a subscription. Booking is currently arranged by email. Contact: ',
              'تحديثات البريد بتفضل مقفولة لحد ما تأكد الاشتراك. الحجز دلوقتي بيتم بالإيميل. للتواصل: ',
            )}
            <a href="mailto:samsherif.media@outlook.com">samsherif.media@outlook.com</a>
          </p>
        </main>
      ) : page === 'account' ? (
        <main className="sam-page">
          <Account standalone ar={ar} />
        </main>
      ) : direct && (direct.kind === 'reels' || direct.path.includes('/reels/')) ? (
        <ReelDetail
          ar={ar}
          item={{
            ...direct,
            title: title(direct),
            desc: desc(direct),
            related: direct.related.map((r) => ({ ...r, title: r.title || r.id })),
          }}
          onCopy={(s) => {
            copy(s)
          }}
        />
      ) : direct ? (
        <main className="detail">
          <h1>{title(direct)}</h1>
          <p>{desc(direct)}</p>
          {direct.image && cover(direct)}
          {direct.prompt && (
            <div className="promised">
              <pre>{direct.prompt}</pre>
              <button className="primary" onClick={() => direct.prompt && copy(direct.prompt)}>
                {t('Copy prompt', 'انسخ البرومبت')}
              </button>
            </div>
          )}
          <div className="actions">
            {[direct.url, direct.reel].map(
              (u, i) =>
                u && (
                  <a key={i} href={u} rel="noreferrer">
                    {i ? 'Instagram' : t('Visit website', 'افتح الموقع')}
                  </a>
                ),
            )}
            {direct.related.map((r: Item['related'][number]) => (
              <a key={r.id} href={r.path}>
                {r.title}
              </a>
            ))}
          </div>
          <Community id={direct.uid} ar={ar} />
        </main>
      ) : home ? (
        <div role="main">
          <section className="hero">
            {d.video ? (
              <video
                ref={video}
                muted
                loop
                playsInline
                poster={d.poster}
                className={d.video === '/orbit.mp4' ? 'original' : ''}
                src={d.video}
              />
            ) : (
              <img src={d.poster} alt="" />
            )}
            <div className="copy">
              <b>{ar ? d.roleAr : d.role}</b>
              <h1>
                {ar && d.title === 'Sam Sherif' ? 'سام شريف' : d.title}
                <i>.</i>
              </h1>
              <p>{ar ? d.introAr : d.intro}</p>
              <div className="actions">
                <a className="primary" href={path('tools')}>
                  {t('Explore AI tools', 'تصفّح الأدوات')}
                </a>
                <a href={d.contact || path('projects')}>
                  {d.contact ? t('Work with me', 'اشتغل معايا') : t('View projects', 'شوف مشاريعي')}
                </a>
              </div>
            </div>
            {d.video && (
              <button
                className="pause"
                aria-label={pause ? t('Play film', 'تشغيل الفيلم') : t('Pause film', 'إيقاف الفيلم')}
                onClick={() => {
                  if (pause) video.current?.play()
                  else video.current?.pause()
                  P(!pause)
                }}
              >
                {pause ? <Play /> : <Pause />}
              </button>
            )}
          </section>
          {news && (
            <div className="ticker">
              <a href={path('news')}>
                <Zap size={17} />
                {news.breaking ? t('Breaking', 'عاجل') : t('Archive', 'أرشيف')}
              </a>
              <a key={news.url} href={news.url} target="_blank" rel="noreferrer">
                {news.title}
              </a>
              <small>
                {news.source} · {news.date}
              </small>
            </div>
          )}
          {slide && (
            <section
              className="feature"
              onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                const dx = touch.current - e.changedTouches[0].clientX
                if (Math.abs(dx) > 50) move((ar ? -1 : 1) * Math.sign(dx))
              }}
            >
              <div className="heading">
                <h2>{t('In the spotlight', 'تحت الضوء')}</h2>
                {d.auto && (
                  <button className="push" aria-label={t('Toggle slides', 'تشغيل أو إيقاف الشرائح')} onClick={() => H(!hold)}>
                    {hold ? <Play /> : <Pause />}
                  </button>
                )}
                <button aria-label={t('Previous slide', 'الشريحة السابقة')} onClick={() => move(-1)}>
                  <ChevronLeft />
                </button>
                <button aria-label={t('Next slide', 'الشريحة التالية')} onClick={() => move(1)}>
                  <ChevronRight />
                </button>
              </div>
              <div className="stage">
                <button
                  key={slide.id}
                  className="film"
                  data-intro={slide.id === 'sam' && slide.image === '/f1.webp'}
                  onClick={() => open(slide.id)}
                >
                  {cover(slide, true)}
                  <div>
                    <b>{label(slide.kind)}</b>
                    <h2>{title(slide)}</h2>
                    <span>{desc(slide)}</span>
                  </div>
                </button>
                <div className="queue">
                  {slides.map((x: Item, i: number) => (
                    <button
                      key={x.id}
                      onClick={() => I(i)}
                      className={slide.id === x.id ? 'selected' : ''}
                    >
                      <div>{cover(x, true)}</div>
                      {title(x)}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}
          <LogoBand ar={ar} settings={d.band} />
          <Goals ar={ar} items={items} card={card} />
          <section className="row home-pair">
            <a className="home-door" href={path('games')}>
              <h2>{t('Daily challenge', 'تحدي اليوم')}</h2>
              <p>
                {t(
                  'Five plain-language questions. No account needed for practice.',
                  'خمس أسئلة بلغة بسيطة. التدريب مش محتاج حساب.',
                )}
              </p>
              <span>{t('Open the Playground', 'افتح ساحة التحدي')}</span>
            </a>
            <a className="home-door" href={path('academy')}>
              <h2>{t('The Lab', 'المعمل')}</h2>
              <p>
                {t(
                  'Three learning paths in the works: for everyone, for professionals and for builders.',
                  'تلات مسارات بتتجهّز: للكل، وللمهنيين، وللبنّائين.',
                )}
              </p>
              <span>{t('See planned paths', 'شوف المسارات المخططة')}</span>
            </a>
          </section>
          {reelsHomeRow()}
          {d.rows.map(row)}
          <Wire ar={ar} items={feed.items} updated={feed.updated} home />
          <section className="row">
            <Booking ar={ar} link={initial.calendar} />
            <Newsletter ar={ar} compact />
          </section>
        </div>
      ) : page === 'studio' ? (
        <Studio />
      ) : (
        <main>
          {page === 'work-with-me' || page === 'connect' ? (
            <div className="sam-page">
              <p className="sam-eyebrow">{t('Let’s talk', 'خلينا نتكلم')}</p>
              <h1 className="sam-title">
                {t('Book a calm, focused call', 'احجز مكالمة هادية ومركّزة')}
                <i>.</i>
              </h1>
              <p className="sam-lede">
                {t(
                  'Pick a time that fits your zone. Optional questions help Sam prepare — nothing is invented on this page.',
                  'اختار ميعاد يناسب منطقتك. أسئلة اختيارية تساعد سام يجهّز — مفيش مواعيد وهمية على الصفحة.',
                )}
              </p>
              <div className="connect-stage">
                <div className="connect-visual">
                  <img
                    src="/identity/studio-portrait.webp"
                    alt={t('Sam Sherif in the studio', 'سام شريف في الاستوديو')}
                    loading="lazy"
                  />
                </div>
                <div className="connect-panel">
                  <Booking standalone ar={ar} link={initial.calendar} />
                </div>
              </div>
            </div>
          ) : page === 'reels' ? (
            <ReelsHub
              ar={ar}
              items={items}
              base={ar ? '/ar' : ''}
              tools={items.filter((x: Item) => x.kind === 'tools')}
            />
          ) : page === 'news' ? (
            <Wire
              ar={ar}
              items={feed.items}
              updated={feed.updated}
              status={wireStatus}
              retry={() => location.reload()}
            />
          ) : (
            <>
              <h1>
                {label(page)}
                <i>.</i>
              </h1>
              {page === 'projects' && (
                <img
                  className="behind"
                  loading="lazy"
                  width="1440"
                  height="810"
                  src="/identity/behind-work.webp"
                  alt={t('Sam working at his laptop', 'سام يعمل على اللابتوب')}
                />
              )}
              {page === 'about' ? (
                items
                  .filter((x: Item) => x.kind === 'about')
                  .map((x: Item) => (
                    <div className="bio" key={x.id}>
                      <img
                        width="1440"
                        height="810"
                        src="/identity/studio-portrait.webp"
                        alt={t('Sam Sherif in the studio', 'سام شريف في الاستوديو')}
                      />
                      <div>
                        <h2>{title(x)}</h2>
                        <p>{desc(x)}</p>
                        <button className="primary" onClick={() => open(x.id)}>
                          {t('Details', 'التفاصيل')}
                        </button>{' '}
                        {work}
                      </div>
                    </div>
                  ))
              ) : (
                <>
                  <input
                    className="query"
                    aria-label={t('Search', 'بحث')}
                    placeholder={t('Search this collection', 'بحث في القسم')}
                    value={q}
                    onChange={(e) => Q(e.target.value)}
                  />
                  <div className="grid">
                    {items
                      .filter(
                        (x: Item) =>
                          x.kind === page &&
                          [x.title, x.desc, x.ar, x.arDesc]
                            .join(' ')
                            .toLowerCase()
                            .includes(q.toLowerCase()),
                      )
                      .map(card)}
                    <span className="empty">{t('No results', 'لا توجد نتائج')}</span>
                  </div>
                </>
              )}
            </>
          )}
          {page === 'projects' && work}
        </main>
      )}
      {page === 'about' && <LogoBand ar={ar} settings={d.band} />}
      <footer>
        <strong>{d.title}</strong>
        {<a href="mailto:samsherif.media@outlook.com">{t('Work with me', 'اشتغل معايا')}</a>}
        {d.instagram && <a href={d.instagram}>Instagram</a>}
        <a href={path('preferences')}>
          <Mail />
          {t('Email updates', 'تحديثات البريد')}
        </a>
        <a href={path('privacy')}>{t('Privacy', 'الخصوصية')}</a>
      </footer>
      <dialog
        ref={popup}
        onCancel={close}
        onClick={(e) => {
          if (e.target === popup.current) close()
        }}
      >
        <div className="panel">
          <button aria-label={t('Close', 'إغلاق')} className="close" onClick={close}>
            <X />
          </button>
          {item ? (
            <>
              <div className="modalArt">{cover(item)}</div>
              <b>{label(item.kind)}</b>
              <h2>{title(item)}</h2>
              <p>{desc(item)}</p>
              <a href={(ar ? '/ar' : '') + item.path}>{t('Full page', 'الصفحة الكاملة')}</a>
              {item.related.map((r: Item['related'][number]) => (
                <p key={r.id}>
                  <a href={r.path}>{r.title}</a>
                </p>
              ))}
              {item.prompt && (
                <>
                  <pre>{item.prompt}</pre>
                  <button onClick={() => copy(item.prompt || '')}>
                    <Copy />
                    {t('Copy text', 'نسخ النص')}
                  </button>
                </>
              )}
              <div className="actions">
                {item.kind === 'guides' && (
                  <a
                    href={
                      'data:text/plain;charset=utf-8,' +
                      encodeURIComponent(title(item) + '\n\n' + desc(item) + '\n\n' + item.prompt)
                    }
                    download={title(item) + '.txt'}
                  >
                    {t('Download TXT', 'تحميل TXT')}
                  </a>
                )}
                {item.url && (
                  <a className="primary" target="_blank" rel="noreferrer" href={item.url}>
                    {t('Visit website', 'افتح الموقع')}
                  </a>
                )}
                {item.reel && (
                  <a href={item.reel} target="_blank" rel="noreferrer">
                    <Camera />
                    Instagram Reel
                  </a>
                )}
                <button aria-label={t('Bookmark', 'حفظ')} onClick={() => save(item.id)}>
                  {saved.includes(item.id) ? <Check /> : <Bookmark />}
                </button>
                <button
                  aria-label={t('Copy link', 'نسخ الرابط')}
                  onClick={() => copy(location.origin + (ar ? '/ar' : '') + item.path)}
                >
                  <Share2 />
                </button>
              </div>
            </>
          ) : modal === 'search' ? (
            <Ask ar={ar} />
          ) : modal === 'saved' ? (
            <>
              <h2>{t('Saved on this device', 'المحفوظ على الجهاز')}</h2>
              <div className="results">
                {items
                  .filter((x: Item) => saved.includes(x.id))
                  .map((x: Item) => (
                    <button key={x.id} onClick={() => open(x.id)}>
                      {title(x)}
                      <small>{label(x.kind)}</small>
                    </button>
                  ))}
                <span className="empty">{t('No items found', 'لا توجد نتائج')}</span>
              </div>
            </>
          ) : modal === 'menu' ? (
            <div className="menu">
              {links()}
              {[
                ['guides', t('Guides', 'الأدلة')],
                ['projects', t('Projects', 'المشاريع')],
                ['about', t('About', 'عن سام')],
                ['community', t('Community', 'المجتمع')],
                ['work-with-me', t('Connect', 'تواصل')],
              ].map(([p, name]) => (
                <a key={p} href={path(p)}>
                  {name}
                </a>
              ))}
            </div>
          ) : modal === 'account' ? (
            <>
              <Account ar={ar} />
              <button onClick={() => M('saved')}>
                <Bookmark />
                {t('Saved on this device', 'المحفوظ على الجهاز')}
              </button>
            </>
          ) : modal ? (
            t('Item unavailable', 'المحتوى غير متاح')
          ) : null}
          {msg && <p role="status">{msg}</p>}
        </div>
      </dialog>
    </div>
  )
}
