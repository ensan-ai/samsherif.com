'use client'
import { useEffect, useState, type CSSProperties, type PointerEvent } from 'react'
import Games from './games'
import PlayerRoad from './player-road'
type Question = { id: string; stem: string; options: { id: string; text: string }[]; stage: string }
type Board = {
  enabled: boolean
  items: { position: number; alias: string; avatar: string; xp: number; tier: string }[]
  you: { xp: number; tier: string; mastered: number; listed: boolean; position: number | null } | null
}
type Daily = { available: boolean; day?: string; question?: Question }
type Answer = { correct: boolean; explanation: string; awarded: number; chosen: string }
/** Local, honest progress: only rounds actually finished on this device. */
type Local = { rounds: number; best: number; perfect: number; days: string[] }
const LOCAL = 'sam.play.v1'
const ROUND = 5
function readLocal(): Local {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL) || '{}')
    return {
      rounds: Number(v.rounds) || 0,
      best: Number(v.best) || 0,
      perfect: Number(v.perfect) || 0,
      days: Array.isArray(v.days) ? v.days.filter((d: unknown) => typeof d === 'string').slice(-30) : [],
    }
  } catch {
    return { rounds: 0, best: 0, perfect: 0, days: [] }
  }
}
function streak(days: string[]) {
  const set = new Set(days)
  let n = 0
  const d = new Date()
  for (;;) {
    const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(d)
    if (!set.has(key)) break
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
function codePacks() {
  try {
    const ids = JSON.parse(localStorage.getItem('sam.games.v1') || '[]')
    return Array.isArray(ids) ? new Set(ids.filter((x) => typeof x === 'string')).size : 0
  } catch {
    return 0
  }
}
async function call<T>(path: string, method = 'GET', data?: unknown) {
  const response = await fetch(path, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'x-sam-action': 'edit' },
    body: data ? JSON.stringify(data) : undefined,
  })
  if (!response.ok) throw Error(String(response.status))
  return (await response.json()) as T
}
export default function Playground({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const num = (n: number) => n.toLocaleString(ar ? 'ar-EG' : 'en-US')
  const [count, setCount] = useState(0)
  const [session, setSession] = useState('')
  const [question, setQuestion] = useState<Question>()
  const [answer, setAnswer] = useState<Answer>()
  const [score, setScore] = useState({ right: 0, done: 0, xp: 0 })
  const [result, setResult] = useState<{ right: number; xp: number }>()
  const [error, setError] = useState('')
  const [board, setBoard] = useState<Board>()
  const [daily, setDaily] = useState<Daily>()
  const [busy, setBusy] = useState(false)
  const [local, setLocal] = useState<Local>({ rounds: 0, best: 0, perfect: 0, days: [] })
  const [packs, setPacks] = useState(0)
  const [rank, setRank] = useState<{ xp: number; tier: string; mastered: number }>()
  const [light, setLight] = useState({ mx: '50%', my: '30%' })
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setLocal(readLocal())
      setPacks(codePacks())
    })
    call<{ count: number }>('/api/v1/games/bank')
      .then((x) => setCount(x.count))
      .catch(() => setCount(0))
    call<Daily>('/api/v1/games/daily?locale=' + (ar ? 'ar' : 'en'))
      .then(setDaily)
      .catch(() => setDaily({ available: false }))
    call<Board>('/api/v1/games/leaderboard')
      .then(setBoard)
      .catch(() => setBoard({ enabled: false, items: [], you: null }))
    fetch('/api/v1/me/game-rank', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((value) => setRank(value as { xp: number; tier: string; mastered: number } | undefined))
      .catch(() => undefined)
    const saved = sessionStorage.getItem('sam.game.session')
    if (saved)
      call<{ id: string; question?: Question; done: boolean; remaining?: number }>(
        '/api/v1/games/sessions/' + saved + '?locale=' + (ar ? 'ar' : 'en'),
      )
        .then((next) => {
          if (!next.done && next.question) {
            setSession(saved)
            setQuestion(next.question)
            setScore({ right: 0, done: ROUND - (next.remaining || ROUND), xp: 0 })
          }
        })
        .catch(() => sessionStorage.removeItem('sam.game.session'))
    return () => cancelAnimationFrame(raf)
  }, [ar])
  useEffect(() => {
    if (question || result) document.getElementById('play-round')?.scrollIntoView({ block: 'nearest' })
  }, [question, result])
  async function start() {
    setBusy(true)
    setError('')
    setResult(undefined)
    setAnswer(undefined)
    try {
      const next = await call<{ id: string; question: Question }>('/api/v1/games/sessions', 'POST', {
        size: ROUND,
        locale: ar ? 'ar' : 'en',
        stage: 'rookie',
      })
      setSession(next.id)
      sessionStorage.setItem('sam.game.session', next.id)
      setQuestion(next.question)
      setScore({ right: 0, done: 0, xp: 0 })
    } catch {
      setError(t('The challenge is unavailable right now. Try again in a moment.', 'التحدي مش متاح دلوقتي. جرّب كمان شوية.'))
    } finally {
      setBusy(false)
    }
  }
  function finish(right: number, xp: number) {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date())
    const prev = readLocal()
    const next: Local = {
      rounds: prev.rounds + 1,
      best: Math.max(prev.best, right),
      perfect: prev.perfect + (right === ROUND ? 1 : 0),
      days: [...new Set([...prev.days, day])].slice(-30),
    }
    localStorage.setItem(LOCAL, JSON.stringify(next))
    setLocal(next)
    setResult({ right, xp })
    setQuestion(undefined)
    setSession('')
    sessionStorage.removeItem('sam.game.session')
    call<Board>('/api/v1/games/leaderboard').then(setBoard).catch(() => undefined)
  }
  async function choose(optionId: string) {
    if (!session || !question || answer) return
    setBusy(true)
    try {
      const r = await call<{ correct: boolean; explanation: string; done: boolean; awarded: number }>(
        '/api/v1/games/sessions/' + session + '/answers',
        'POST',
        { questionId: question.id, optionId, locale: ar ? 'ar' : 'en', idempotencyKey: crypto.randomUUID() },
      )
      const next = { right: score.right + (r.correct ? 1 : 0), done: score.done + 1, xp: score.xp + (r.awarded ? 10 : 0) }
      setScore(next)
      setAnswer({ correct: r.correct, explanation: r.explanation, awarded: r.awarded, chosen: optionId })
    } catch {
      setError(t('This round expired. Start a fresh one.', 'الجولة انتهت. ابدأ جولة جديدة.'))
      setQuestion(undefined)
      setSession('')
      sessionStorage.removeItem('sam.game.session')
    } finally {
      setBusy(false)
    }
  }
  async function proceed() {
    if (score.done >= ROUND) return finish(score.right, score.xp)
    setBusy(true)
    try {
      const next = await call<{ question?: Question; done: boolean }>(
        '/api/v1/games/sessions/' + session + '?locale=' + (ar ? 'ar' : 'en'),
      )
      if (next.done || !next.question) return finish(score.right, score.xp)
      setAnswer(undefined)
      setQuestion(next.question)
    } catch {
      finish(score.right, score.xp)
    } finally {
      setBusy(false)
    }
  }
  function onHeroLight(e: PointerEvent<HTMLElement>) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = e.currentTarget.getBoundingClientRect()
    setLight({ mx: ((e.clientX - box.left) / box.width) * 100 + '%', my: ((e.clientY - box.top) / box.height) * 100 + '%' })
  }
  const days = streak(local.days)
  const achievements = [
    { key: 'first', on: local.rounds > 0, icon: '1', en: 'First round', ar: 'أول جولة', hint: [t('Finish one round', 'خلّص جولة واحدة')] },
    { key: 'perfect', on: local.perfect > 0, icon: '5/5', en: 'Perfect round', ar: 'جولة كاملة', hint: [t('Answer all five right', 'جاوب الخمسة صح')] },
    { key: 'streak', on: days >= 3, icon: '3d', en: 'Three-day streak', ar: 'سلسلة ٣ أيام', hint: [t('Play three days in a row', 'العب ٣ أيام ورا بعض')] },
    { key: 'ten', on: local.rounds >= 10, icon: '10', en: 'Ten rounds', ar: 'عشر جولات', hint: [t(`${local.rounds}/10 rounds`, `${num(local.rounds)}/١٠ جولات`)] },
    { key: 'code', on: packs > 0, icon: '</>', en: 'First code pack', ar: 'أول باك كود', hint: [t('Open a Code Games pack below', 'افتح باك من ألعاب الكود تحت')] },
  ]
  const verdict = result
    ? result.right === ROUND
      ? { tone: 'win', en: 'Perfect round', ar: 'جولة كاملة', sub: t('Five for five. That is sharp judgement.', 'خمسة من خمسة. ده حكم شاطر جداً.') }
      : result.right >= 3
        ? { tone: 'good', en: 'Solid round', ar: 'جولة قوية', sub: t('More right than wrong. Read the misses and go again.', 'الصح أكتر من الغلط. راجع اللي فاتك والعب تاني.') }
        : { tone: 'lose', en: 'Tough round', ar: 'جولة صعبة', sub: t('These are judgement calls, not trivia. A fresh round mixes new questions.', 'دي مواقف محتاجة حكم، مش حفظ. الجولة الجاية فيها أسئلة جديدة.') }
    : null
  const pct = score.done / ROUND
  const mastery = rank ? Math.min(100, Math.round((rank.mastered / 200) * 100)) : 0
  const academy = ar ? '/ar/academy' : '/academy'
  return (
    <>
      <div className="sam-page play-journey">
        <Games ar={ar} lobby packsLead />
        <PlayerRoad
          ar={ar}
          academy={academy}
          rounds={local.rounds}
          packs={packs}
          mastered={rank?.mastered || 0}
        />
      </div>
      <main className="sam-page play-lobby" id="play-challenges">
        <header className="play-hud" aria-label={t('Playground status', 'حالة الساحة')} dir="ltr">
          <span className="play-hud-brand">SAM · PLAYGROUND</span>
          <span className="play-hud-live" aria-hidden />
          <span className="play-hud-bank">{count ? `${num(count)} Q bank` : '…'}</span>
          {rank && <span className="play-tier-chip">{rank.tier}</span>}
        </header>
        <div className="play-arena">
          <section
            className="play-hero"
            style={{ '--mx': light.mx, '--my': light.my } as CSSProperties}
            onPointerMove={onHeroLight}
          >
            <div className="play-deck" aria-hidden={false}>
              <div className="play-avatar-ring">
                <img src="/avatars/avatar-07.webp" width={96} height={96} alt="" />
              </div>
              <div className="play-rank-readout">
                <span className="play-tier-chip">{rank?.tier || 'ROOKIE'}</span>
                {rank ? (
                  <>
                    <div className="play-xp-track" aria-label={t('Mastery progress', 'تقدّم الإتقان')}>
                      <span style={{ width: mastery + '%' }} />
                    </div>
                    <small dir="ltr">
                      {num(rank.mastered)}/200 · {num(rank.xp)} XP
                    </small>
                  </>
                ) : (
                  <small>{t('Guest run — sign in to verify XP', 'ضيف — سجّل دخول عشان توثّق النقاط')}</small>
                )}
              </div>
            </div>
            <div className="play-hero-copy">
              <p className="sam-eyebrow">{t('Level check', 'قياس المستوى')}</p>
              <h1 className="sam-title">
                {t('We ask — you see where you stand', 'بنسألك — تشوف مكانك')}
                <i>.</i>
              </h1>
              <p className="sam-lede">
                {t(
                  'Five questions per round. No building, no fake scores — just honest feedback on judgement. Packs above are for studying code ideas after that.',
                  'خمس أسئلة في الجولة. مفيش بناء ولا أرقام وهمية — رد صريح على حكمك. الباكات فوق للدراسة بعد ما نعرف مستواك.',
                )}
              </p>
              <div className="play-cta">
                <button className="primary play-go" disabled={!count || busy || Boolean(question)} onClick={start}>
                  {question ? t('Round live', 'الجولة شغّالة') : t('Quick match · 5 questions', 'مباراة سريعة · ٥ أسئلة')}
                </button>
              </div>
            </div>
            <dl className="play-meter" aria-label={t('Your progress on this device', 'تقدّمك على الجهاز ده')}>
              <div>
                <dt>{t('Rounds', 'جولات')}</dt>
                <dd>{num(local.rounds)}</dd>
              </div>
              <div>
                <dt>{t('Best', 'أحسن')}</dt>
                <dd>
                  {num(local.best)}
                  <small>/{num(ROUND)}</small>
                </dd>
              </div>
              <div>
                <dt>{t('Streak', 'سلسلة')}</dt>
                <dd>
                  {num(days)}
                  <small>{t('d', 'ي')}</small>
                </dd>
              </div>
            </dl>
          </section>
          <nav className="play-modes" aria-label={t('Game modes', 'أوضاع اللعب')}>
            <button type="button" className="play-mode-tile is-hot" disabled={!count || busy || Boolean(question)} onClick={start}>
              <em>{t('Featured', 'مميز')}</em>
              <strong>{t('Quick match', 'مباراة سريعة')}</strong>
              <span>{t('5 questions · mixed difficulty', '٥ أسئلة · مستويات متنوعة')}</span>
            </button>
            <a className="play-mode-tile" href="#play-daily">
              <em>{t('Daily', 'يومي')}</em>
              <strong>{t('Ops briefing', 'مهمة اليوم')}</strong>
              <span>{daily?.available ? t('Question ready', 'السؤال جاهز') : t('Check back', 'ارجع بعدين')}</span>
            </a>
            <a className="play-mode-tile" href="#play-board">
              <em>{t('Ranked', 'ترتيب')}</em>
              <strong>{t('Top five board', 'أفضل خمسة')}</strong>
              <span>{board?.items.length ? t('Live standings', 'ترتيب حي') : t('Opt-in only', 'اختياري فقط')}</span>
            </a>
            <a className="play-mode-tile play-mode-tile--code" href="#code-games">
              <em>{t('Step 3', 'الخطوة ٣')}</em>
              <strong>{t('Packs above', 'الباكات فوق')}</strong>
              <span>{t('Scroll up to open', 'اطلع فوق وافتح')}</span>
            </a>
          </nav>
        {(question || result || error) && (
          <section id="play-round" className={'play-round' + (verdict ? ' is-' + verdict.tone : '')} aria-live="polite">
            {question && (
              <>
                <div className="play-round-top">
                  <span className="play-stage">{question.stage}</span>
                  <ol className="play-dots" aria-label={t(`Question ${score.done + 1} of ${ROUND}`, `سؤال ${num(score.done + 1)} من ${num(ROUND)}`)}>
                    {Array.from({ length: ROUND }, (_, i) => (
                      <li key={i} className={i < score.done ? 'is-done' : i === score.done ? 'is-now' : ''} />
                    ))}
                  </ol>
                  <span className="play-xp" dir="ltr">
                    {rank ? `+${score.xp} XP` : `${score.right}/${score.done}`}
                  </span>
                </div>
                <div className="play-bar" aria-hidden>
                  <span style={{ width: pct * 100 + '%' }} />
                </div>
                <h2 className="play-stem">{question.stem}</h2>
                <div className="play-choices">
                  {question.options.map((option, i) => (
                    <button
                      key={option.id}
                      type="button"
                      disabled={busy || Boolean(answer)}
                      className={answer && answer.chosen === option.id ? (answer.correct ? 'is-right' : 'is-wrong') : ''}
                      onClick={() => choose(option.id)}
                    >
                      <span className="play-key" aria-hidden>
                        {'ABCD'[i]}
                      </span>
                      {option.text}
                    </button>
                  ))}
                </div>
                {answer && (
                  <div className={'play-feedback ' + (answer.correct ? 'is-right' : 'is-wrong')} role="status">
                    <strong>
                      {answer.correct ? t('Correct', 'صح') : t('Not quite', 'مش بالظبط')}
                      {answer.awarded ? <span dir="ltr"> · +10 XP</span> : null}
                    </strong>
                    <p>{answer.explanation}</p>
                    <button type="button" className="primary" onClick={proceed} disabled={busy} autoFocus>
                      {score.done >= ROUND ? t('See my result', 'شوف النتيجة') : t('Next question', 'السؤال اللي بعده')}
                    </button>
                  </div>
                )}
              </>
            )}
            {result && verdict && (
              <div className="play-result">
                <div className="play-ring" style={{ '--p': result.right / ROUND } as CSSProperties} aria-hidden>
                  <span dir="ltr">
                    {num(result.right)}
                    <small>/{num(ROUND)}</small>
                  </span>
                </div>
                <div>
                  <p className="sam-eyebrow">{t('Round complete', 'الجولة خلصت')}</p>
                  <h2>{ar ? verdict.ar : verdict.en}</h2>
                  <p className="sam-lede">{verdict.sub}</p>
                  <p className="play-result-xp">
                    {result.xp
                      ? t(`+${result.xp} XP saved to your account`, `+${num(result.xp)} نقطة اتحفظت في حسابك`)
                      : rank
                        ? t('No new XP this round — questions you already mastered don’t count twice.', 'مفيش نقاط جديدة — الأسئلة اللي خلصتها قبل كده مبتتحسبش مرتين.')
                        : t('Sign in to keep verified XP. Your local stats are saved on this device.', 'سجّل دخول عشان تحفظ نقاط موثّقة. إحصائياتك محفوظة على الجهاز ده.')}
                  </p>
                  <div className="reel-actions">
                    <button type="button" className="primary" onClick={start} disabled={busy}>
                      {t('Play another round', 'العب جولة تانية')}
                    </button>
                    {!rank && (
                      <a className="sam-chip" href={ar ? '/ar/account' : '/account'}>
                        {t('Sign in to save XP', 'سجّل دخول واحفظ النقاط')}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
            {error && !question && !result && (
              <div className="play-feedback is-wrong" role="alert">
                <strong>{error}</strong>
                <button type="button" className="sam-chip" onClick={start} disabled={busy}>
                  {t('Start again', 'ابدأ من جديد')}
                </button>
              </div>
            )}
          </section>
        )}
        <div className="play-bento">
          <section className="play-daily play-mission" id="play-daily" aria-labelledby="daily-h">
            <span className="play-mission-tag">{daily?.available ? t('Live', 'مباشر') : t('Briefing', 'إيجاز')}</span>
            <div className="play-daily-head">
              <p className="sam-eyebrow" id="daily-h">
                {t("Today's ops", 'مهمة النهارده')}
              </p>
              {daily?.day && (
                <time dateTime={daily.day}>
                  {new Date(daily.day + 'T12:00:00').toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                </time>
              )}
            </div>
            {daily?.available && daily.question ? (
              <>
                <h2>{daily.question.stem}</h2>
                <ul className="play-preview">
                  {daily.question.options.map((o, i) => (
                    <li key={o.id}>
                      <span className="play-key" aria-hidden>
                        {'ABCD'[i]}
                      </span>
                      {o.text}
                    </li>
                  ))}
                </ul>
                <p className="play-note">
                  {t('Think it through, then play a round to test your judgement. A new question lands every day at midnight Dubai time.', 'فكّر فيه، وبعدين العب جولة واختبر حكمك. سؤال جديد كل يوم الساعة ١٢ بتوقيت دبي.')}
                </p>
              </>
            ) : daily ? (
              <p className="play-note">{t('Today’s question is not ready yet.', 'سؤال النهارده لسه مجهزش.')}</p>
            ) : (
              <div className="play-sk" aria-busy="true" />
            )}
          </section>
          <aside className="play-side">
            <section className="play-achievements play-trophy-case" aria-labelledby="ach-h">
              <p className="sam-eyebrow" id="ach-h">
                {t('Trophy case', 'خزانة الإنجازات')}
              </p>
              <ul>
                {achievements.map((a) => (
                  <li key={a.key} className={a.on ? 'is-on' : ''}>
                    <span className="play-medal" aria-hidden>
                      {a.icon}
                    </span>
                    <div>
                      <strong>{ar ? a.ar : a.en}</strong>
                      <small>{a.on ? t('Unlocked', 'اتفتح') : a.hint[0]}</small>
                    </div>
                    <span className="sr-only">{a.on ? t('unlocked', 'مفتوح') : t('locked', 'مقفول')}</span>
                  </li>
                ))}
              </ul>
            </section>
            <StatsSplit ar={ar} board={board} rank={rank} setBoard={setBoard} />
          </aside>
        </div>
        </div>
      </main>
    </>
  )
}
function StatsSplit({
  ar,
  board,
  rank,
  setBoard,
}: {
  ar: boolean
  board?: Board
  rank?: { xp: number; tier: string; mastered: number }
  setBoard: (b: Board) => void
}) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const top = board?.items.slice(0, 5) || []
  const podium = top.slice(0, 3)
  const podiumOrder = [podium[1], podium[0], podium[2]].filter(Boolean)
  return (
    <section className="play-board" id="play-board" aria-label={t('Leaderboard', 'لوحة الترتيب')}>
      <div className="play-board-head">
        <p className="sam-eyebrow">{t('Top five · verified XP', 'أفضل خمسة · نقاط موثّقة')}</p>
        {rank && (
          <button
            type="button"
            className="sam-chip"
            onClick={() =>
              call('/api/v1/me/leaderboard', 'PATCH', { optIn: !board?.you?.listed }).then(() =>
                call<Board>('/api/v1/games/leaderboard').then(setBoard),
              )
            }
          >
            {board?.you?.listed
              ? t('Hide me from the public board', 'اخفيني من اللوحة العامة')
              : t('Show my alias on the public board', 'اظهر اسمي على اللوحة العامة')}
          </button>
        )}
      </div>
      {top.length >= 3 ? (
        <>
          <ol className="play-podium">
            {podiumOrder.map((row) => (
              <li
                key={row.position}
                className={row.position === 1 ? 'is-first' : row.position === 2 ? 'is-second' : 'is-third'}
              >
                <span className="play-podium-rank">#{row.position}</span>
                <img src={row.avatar || '/avatars/avatar-01.webp'} alt="" width={48} height={48} />
                <strong>{row.alias}</strong>
                <span className="play-tier-chip is-small">{row.tier}</span>
                <span dir="ltr" className="play-podium-xp">
                  {row.xp} XP
                </span>
              </li>
            ))}
          </ol>
          {top.length > 3 && (
            <ol className="play-board-rest">
              {top.slice(3).map((row) => (
                <li key={row.position}>
                  <span className="medal">{row.position}</span>
                  <span>
                    {row.alias} · {row.tier}
                  </span>
                  <span dir="ltr">{row.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
        </>
      ) : top.length ? (
        <ol>
          {top.map((row) => (
            <li key={row.position}>
              <span className="medal">{row.position}</span>
              <span>
                {row.alias} · {row.tier}
              </span>
              <span dir="ltr">{row.xp} XP</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="play-board-empty">
          <ol aria-hidden>
            {[1, 2, 3].map((n) => (
              <li key={n}>
                <span className="medal">{n}</span>
                <span className="ghost" />
              </li>
            ))}
          </ol>
          <p>
            {t(
              'No public ranks yet. Members choose whether their alias appears here — nobody is listed by default.',
              'لسه مفيش ترتيب عام. الأعضاء بيختاروا إذا كان اسمهم يظهر هنا — محدش بيظهر تلقائياً.',
            )}
          </p>
        </div>
      )}
      {board?.you && (
        <p className="play-note">
          {t('You', 'إنت')}: {board.you.tier} · {board.you.xp} XP
          {board.you.listed ? '' : t(' · not listed', ' · مش ظاهر')}
        </p>
      )}
    </section>
  )
}
