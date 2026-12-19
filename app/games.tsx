'use client'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Download, Link2, Share2, Volume2, VolumeX, X } from 'lucide-react'

function courses(ar: boolean) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  // Each blank in the downloadable source corresponds to one challenge.
  return [
    {
      id: 'html',
      name: 'HTML + CSS',
      title: t('Profile card', 'كارت تعارف'),
      file: 'profile.html',
      src: '<!doctype html>\n<meta charset="utf-8">\n<title>Sam</title>\n<style>\n  article { background: #241d20; ___: white; padding: 2rem; ___: 20px; }\n  a { color: orange; }\n</style>\n<article><h1>Sam</h1><a ___="mailto:hello@example.com">Contact me</a></article>',
      tasks: [
        [
          t('Make the text white.', 'خلّي لون الكتابة أبيض.'),
          '___: white;',
          'color',
          'font',
          'style',
        ],
        [
          t('Round the corners.', 'دوّر زوايا الكارت.'),
          '___: 20px;',
          'border-radius',
          'margin',
          'outline',
        ],
        [
          t('Add an email link.', 'اربط الزر بالإيميل.'),
          '<a ___="mailto:hello@example.com">',
          'href',
          'src',
          'alt',
        ],
      ],
    },
    {
      id: 'js',
      name: 'JavaScript',
      title: t('Score counter', 'عدّاد النقط'),
      file: 'score.html',
      src: '<!doctype html>\n<title>Score</title>\n<button id="hit">+10</button> <output id="score">0</output>\n<script>\n___ points = 0;\ndocument.querySelector("#hit").addEventListener("___", () => {\n  points ___ 10;\n  document.querySelector("#score").textContent = points;\n});\n</script>',
      tasks: [
        [
          t('Declare a variable you can update.', 'عرّف متغيّر تقدر تغيّر قيمته.'),
          '___ points = 0;',
          'let',
          'const',
          'def',
        ],
        [
          t('Listen for a button click.', 'استنى ضغطة على الزر.'),
          'addEventListener("___", …)',
          'click',
          'load',
          'blur',
        ],
        [
          t('Add ten points each time.', 'زوّد النقط عشرة كل مرة.'),
          'points ___ 10;',
          '+=',
          '=',
          '*=',
        ],
      ],
    },
    {
      id: 'sql',
      name: 'SQL',
      title: t('Leaderboard', 'لوحة الصدارة'),
      file: 'leaders.sql',
      src: "WITH scores(name, points) AS (VALUES ('Sam',20), ('Mai',50), ('Aly',30), ('Nour',40))\n___ name, points FROM scores\nORDER BY points ___\n___ 3;",
      tasks: [
        [
          t('Read names and scores.', 'اعرض الأسامي والنقط.'),
          '___ name, points FROM scores',
          'SELECT',
          'UPDATE',
          'DROP',
        ],
        [
          t('Put the top score first.', 'رتّب من أعلى نتيجة للأقل.'),
          'ORDER BY points ___',
          'DESC',
          'ASC',
          'SUM',
        ],
        [
          t('Return only three rows in SQLite.', 'اعرض أول ٣ صفوف بس في SQLite.'),
          '___ 3;',
          'LIMIT',
          'OFFSET',
          'COUNT',
        ],
      ],
    },
    {
      id: 'python',
      name: 'Python',
      title: t('Discount calculator', 'حاسبة الخصم'),
      file: 'discount.py',
      src: 'price = ___(input("Price: "))\nsaving = price ___ 0.20\nprint(f"Total: {price ___ saving:.2f}")',
      tasks: [
        [
          t('Accept a price with decimals.', 'حوّل السعر لرقم فيه كسور.'),
          'price = ___(input("Price: "))',
          'float',
          'int',
          'str',
        ],
        [
          t('Calculate a 20% saving.', 'احسب قيمة خصم ٢٠٪.'),
          'saving = price ___ 0.20',
          '*',
          '/',
          '+',
        ],
        [
          t('Calculate the final price.', 'احسب السعر بعد الخصم.'),
          'price ___ saving',
          '-',
          '+',
          '%',
        ],
      ],
    },
  ]
}

const storageKey = 'sam.games.v1'
const muteKey = 'sam.games.mute'
const ranks = ['Bronze', 'Silver', 'Gold', 'Obsidian']
const packIds = ['html', 'js', 'sql', 'python']
const openMs = 1180

function readDone() {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (!Array.isArray(ids)) return []
    return [...new Set(ids.filter((id) => packIds.includes(id)))]
  } catch {
    return []
  }
}

function badge(i: number) {
  return (
    <span
      aria-hidden="true"
      className="rankIcon"
      style={{ backgroundPosition: (i % 2 ? '100%' : '0%') + ' ' + (i > 1 ? '100%' : '0%') }}
    />
  )
}

function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

function tone(
  ctx: AudioContext,
  freq: number,
  dur: number,
  type: OscillatorType,
  gain: number,
  at = 0,
) {
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + at)
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + at + 0.02)
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur)
  osc.connect(amp)
  amp.connect(ctx.destination)
  osc.start(ctx.currentTime + at)
  osc.stop(ctx.currentTime + at + dur + 0.02)
}

export default function Games({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const packs = courses(ar)
  const dialog = useRef<HTMLDialogElement>(null)
  const audio = useRef<AudioContext | null>(null)
  const openTimer = useRef(0)
  const [index, select] = useState(0),
    [level, step] = useState(0),
    [answer, pick] = useState(''),
    [done, save] = useState<string[]>([]),
    [share, setShare] = useState(''),
    [phase, setPhase] = useState<'open' | 'play' | 'win'>('play'),
    [muted, setMuted] = useState(true),
    [shownXp, setShownXp] = useState(0),
    [miss, setMiss] = useState(''),
    [tilt, setTilt] = useState({ i: -1, rx: 0, ry: 0, mx: 50, my: 30 })
  const xpShown = useRef(0)
  const ranked = packs.filter((p) => done.includes(p.id)).length
  const [preview, inspect] = useState<number | null>(null)
  const [promoted, promote] = useState(false)
  const target = preview ?? Math.min(ranked, 3)
  const xp = ranked * 300

  function sound(kind: 'open' | 'ok' | 'bad' | 'rank' | 'win') {
    if (muted) return
    const ctx = audio.current ?? new AudioContext()
    audio.current = ctx
    if (ctx.state === 'suspended') void ctx.resume()
    if (kind === 'open') {
      tone(ctx, 180, 0.18, 'triangle', 0.05)
      tone(ctx, 420, 0.22, 'sine', 0.04, 0.08)
    } else if (kind === 'ok') {
      tone(ctx, 520, 0.12, 'sine', 0.05)
      tone(ctx, 780, 0.16, 'sine', 0.04, 0.07)
    } else if (kind === 'bad') {
      tone(ctx, 160, 0.16, 'square', 0.03)
    } else if (kind === 'rank') {
      tone(ctx, 392, 0.14, 'triangle', 0.05)
      tone(ctx, 523, 0.16, 'triangle', 0.05, 0.1)
      tone(ctx, 659, 0.28, 'triangle', 0.05, 0.2)
    } else {
      tone(ctx, 330, 0.12, 'sine', 0.04)
      tone(ctx, 494, 0.18, 'sine', 0.045, 0.1)
      tone(ctx, 740, 0.32, 'sine', 0.05, 0.22)
    }
  }

  function finishOpen() {
    window.clearTimeout(openTimer.current)
    setPhase('play')
  }

  function open(i: number) {
    promote(false)
    inspect(null)
    select(i)
    step(0)
    pick('')
    setMiss('')
    setShare('')
    const skip = reducedMotion()
    setPhase(skip ? 'play' : 'open')
    dialog.current?.showModal()
    sound('open')
    window.clearTimeout(openTimer.current)
    if (!skip) openTimer.current = window.setTimeout(() => setPhase('play'), openMs)
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      save(readDone())
      try {
        setMuted(localStorage.getItem(muteKey) !== '0')
      } catch {}
      const id = new URLSearchParams(location.search).get('pack')
      const i = courses(false).findIndex((p) => p.id === id)
      if (i >= 0) open(i)
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(openTimer.current)
    }
  }, [])

  useEffect(() => {
    const from = xpShown.current
    if (from === xp) return
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      if (reducedMotion()) {
        xpShown.current = xp
        setShownXp(xp)
        return
      }
      const p = Math.min(1, (now - start) / 640)
      const eased = 1 - (1 - p) ** 3
      const next = Math.round(from + (xp - from) * eased)
      xpShown.current = next
      setShownXp(next)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [xp])

  const pack = packs[index],
    task = pack.tasks[level],
    won = phase === 'win' || level === pack.tasks.length
  const correct = Boolean(task && answer === task[2])

  function choose(value: string) {
    if (correct) return
    pick(value)
    if (task && value === task[2]) {
      setMiss('')
      sound('ok')
    } else {
      setMiss(value)
      sound('bad')
    }
  }

  function advance() {
    if (level === 2) {
      const first = !done.includes(pack.id)
      promote(first)
      const ids = [...new Set([...done, pack.id].filter((id) => packIds.includes(id)))]
      save(ids)
      try {
        localStorage.setItem(storageKey, JSON.stringify(ids))
      } catch {}
      setPhase('win')
      sound(first ? 'rank' : 'win')
    }
    pick('')
    setMiss('')
    step(level + 1)
    dialog.current?.scrollTo(0, 0)
  }

  async function copy() {
    const url = location.origin + location.pathname + '?pack=' + pack.id
    try {
      await navigator.clipboard.writeText(url)
      setShare(t('Challenge link copied', 'نسخت لينك التحدي'))
    } catch {
      setShare(url)
    }
  }

  async function shareCard() {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1080
    const g = canvas.getContext('2d')
    if (!g) return
    g.fillStyle = '#0b0a0c'
    g.fillRect(0, 0, 1080, 1080)
    const glow = g.createRadialGradient(540, 300, 40, 540, 420, 560)
    glow.addColorStop(0, '#ff7a2e55')
    glow.addColorStop(1, '#0b0a0c00')
    g.fillStyle = glow
    g.fillRect(0, 0, 1080, 1080)
    g.direction = 'ltr'
    g.fillStyle = '#ff924e'
    g.font = '700 28px Manrope, Cairo, sans-serif'
    g.textAlign = 'center'
    g.fillText('SAM SHERIF GAMES', 540, 120)
    g.fillStyle = '#fff'
    g.font = '800 72px Manrope, Cairo, sans-serif'
    g.fillText(ranked ? ranks[ranked - 1].toUpperCase() : 'ROOKIE', 540, 220)
    g.fillStyle = '#ffbe76'
    g.font = '700 44px Manrope, Cairo, sans-serif'
    g.fillText(xp + ' XP', 540, 282)
    try {
      const img = new Image()
      img.src = '/games/ranks.webp'
      await img.decode()
      if (ranked) {
        const i = ranked - 1
        const sx = (i % 2) * (img.width / 2)
        const sy = (i > 1 ? 1 : 0) * (img.height / 2)
        g.drawImage(img, sx, sy, img.width / 2, img.height / 2, 250, 310, 580, 290)
      }
    } catch {}
    g.direction = ar ? 'rtl' : 'ltr'
    g.fillStyle = '#f3e6dc'
    g.font = '700 40px Cairo, Manrope, sans-serif'
    g.fillText(t(pack.title + ' unlocked', 'فتحت مشروع ' + pack.title), 540, 680)
    g.fillStyle = '#cbb8ad'
    g.font = '600 30px Cairo, Manrope, sans-serif'
    g.fillText(t(ranked + ' of 4 packs complete', ranked + ' من ٤ باكات'), 540, 740)
    g.direction = 'ltr'
    g.fillStyle = '#ff924e'
    g.font = '700 28px Manrope, Cairo, sans-serif'
    g.fillText('samsherif.com', 540, 1000)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return
    const file = new File([blob], 'sam-sherif-games.png', { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Sam Sherif Games' })
        setShare(t('Achievement ready to share', 'الإنجاز جاهز للمشاركة'))
        return
      }
    } catch {}
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = file.name
    a.click()
    URL.revokeObjectURL(href)
    setShare(t('Achievement card saved', 'اتحفظت بطاقة الإنجاز'))
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    try {
      localStorage.setItem(muteKey, next ? '1' : '0')
    } catch {}
  }

  function onTilt(e: PointerEvent<HTMLButtonElement>, i: number) {
    if (reducedMotion() || e.pointerType === 'touch') return
    const box = e.currentTarget.getBoundingClientRect()
    const mx = ((e.clientX - box.left) / box.width) * 100
    const my = ((e.clientY - box.top) / box.height) * 100
    setTilt({
      i,
      rx: (50 - my) * 0.16,
      ry: (mx - 50) * 0.2,
      mx,
      my,
    })
  }

  const remain = Math.max(0, target + 1 - ranked)
  const remainCopy = ar
    ? remain === 1
      ? 'باقي باك واحد على'
      : 'باقي ' + remain + ' باكات على'
    : remain + ' more to unlock'

  return (
    <main className="games">
      <div className="gamesTop">
        <div className="gamesBrand" dir="ltr">
          SAM SHERIF GAMES
        </div>
        <button
          className="muteBtn"
          type="button"
          aria-pressed={!muted}
          aria-label={muted ? t('Unmute sound', 'تشغيل الصوت') : t('Mute sound', 'كتم الصوت')}
          onClick={toggleMute}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
      </div>
      <h1>{t('Unlock your first project', 'افتح أول مشروع')}</h1>
      <p>
        {t(
          'Pick a pack, solve 3 challenges and download the code.',
          'اختار باك، حلّ ٣ تحديات، ونزّل كود مشروعك.',
        )}
      </p>
      <section className="rankRoad" aria-label={t('Rank progression', 'تقدّم الرتب')}>
        <div className="rankInfo">
          <div className="rankStats" dir="ltr">
            <strong>{shownXp} XP</strong>
            <span>{ranked ? ranks[ranked - 1] : 'ROOKIE'}</span>
          </div>
          <div className="xpTrack" dir="ltr">
            <span style={{ width: ranked * 25 + '%' }} />
          </div>
          <div aria-live="polite">
            {target < ranked ? t('Unlocked', 'فتحت رتبة') : remainCopy}{' '}
            <strong>{ranks[target]}</strong>
          </div>
        </div>
        <div className="badges" dir="ltr">
          {ranks.map((rank, i) => (
            <button
              key={rank}
              className={i < ranked ? 'earned' : ''}
              aria-pressed={i === target}
              onClick={() => inspect(i === preview ? null : i)}
            >
              {badge(i)}
              <strong>{rank}</strong>
              <span>
                {i < ranked ? '✓ ' : ''}
                {(i + 1) * 300} XP
              </span>
            </button>
          ))}
        </div>
      </section>
      <div className="packs" dir="ltr">
        {packs.map((p, i) => (
          <button
            key={p.id}
            onClick={() => open(i)}
            data-pack={p.id}
            className={done.includes(p.id) ? 'cleared' : ''}
            onPointerMove={(e) => onTilt(e, i)}
            onPointerLeave={() => setTilt({ i: -1, rx: 0, ry: 0, mx: 50, my: 30 })}
            style={
              tilt.i === i
                ? ({
                    '--rx': tilt.rx + 'deg',
                    '--ry': tilt.ry + 'deg',
                    '--mx': tilt.mx + '%',
                    '--my': tilt.my + '%',
                  } as CSSProperties)
                : undefined
            }
          >
            <span className="packTilt">
              <span className="foil" style={{ '--pos': (i * 100) / 3 + '%' } as CSSProperties}>
                <img src="/identity/logo-white.svg" alt="" />
              </span>
              <span className="packSheen" />
            </span>
            <strong>{p.name}</strong>
            <span dir={ar ? 'rtl' : 'ltr'}>{p.title}</span>
            <small>
              {done.includes(p.id)
                ? t('✓ Play again', '✓ العب تاني')
                : t('Open pack', 'افتح الباك')}
            </small>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label={pack.name}
        data-phase={phase}
        className={phase === 'open' ? 'packOpen' : won ? 'packWin' : ''}
        onClose={() => {
          window.clearTimeout(openTimer.current)
          setPhase('play')
        }}
      >
        <button
          className="gameClose"
          aria-label={t('Close', 'إغلاق')}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {phase === 'open' && (
          <button className="tearStage" type="button" onClick={finishOpen}>
            <span className="tearPack" style={{ '--pos': (index * 100) / 3 + '%' } as CSSProperties}>
              <span className="tearHalf tearTop">
                <span className="foil" style={{ '--pos': (index * 100) / 3 + '%' } as CSSProperties}>
                  <img src="/identity/logo-white.svg" alt="" />
                </span>
              </span>
              <span className="tearHalf tearBottom">
                <span className="foil" style={{ '--pos': (index * 100) / 3 + '%' } as CSSProperties}>
                  <img src="/identity/logo-white.svg" alt="" />
                </span>
              </span>
              <span className="tearFlash" />
            </span>
            <strong>{t('Tearing the pack…', 'بنفتح الباك…')}</strong>
            <small>{t('Tap to skip', 'اضغط للتخطي')}</small>
          </button>
        )}
        {won && phase !== 'open' && (
          <div className="winArt">
            <img
              className="prize"
              src="/games/winner.webp"
              alt={t('Sam Sherif Games — Final level complete', 'سام شريف — خلّصت آخر مرحلة')}
            />
            <div className="winCopy">
              <img src="/identity/logo-white.svg" alt="" />
              <strong>SAM SHERIF GAMES</strong>
              <span>{t('Final level complete', 'آخر مرحلة خلصت')}</span>
            </div>
            {promoted && (
              <div className="rise" dir="ltr">
                {badge(ranked - 1)}
                <strong>{ranks[ranked - 1]} ↑</strong>
                <span>+300 XP</span>
              </div>
            )}
            <span className="sparks" aria-hidden="true" />
          </div>
        )}
        {phase !== 'open' && (
          <div className="gameBody" aria-live="polite">
            {won ? (
              <>
                <h2>
                  {t('You unlocked ', 'فتحت مشروع ')}
                  {pack.title}
                </h2>
                {ranked === 4 && <strong className="maxRank">OBSIDIAN • 1200 XP</strong>}
                <div className="gameActions">
                  <a
                    className="gameGo"
                    download={pack.file}
                    href={
                      'data:text/plain;charset=utf-8,' +
                      encodeURIComponent(
                        pack.tasks.reduce((s, q) => s.replace('___', q[2]), pack.src),
                      )
                    }
                  >
                    <Download />
                    {t('Download code', 'نزّل الكود')}
                  </a>
                  <button data-challenge="" onClick={copy}>
                    <Link2 />
                    {t('Challenge a friend', 'اتحدّى صاحبك')}
                  </button>
                  <button data-card="" onClick={shareCard}>
                    <Share2 />
                    {t('Share rank', 'شارك الرتبة')}
                  </button>
                </div>
                {share && <small dir="auto">{share}</small>}
              </>
            ) : (
              <>
                <div className="challengeHead">
                  <span
                    className="foil miniFoil"
                    style={{ '--pos': (index * 100) / 3 + '%' } as CSSProperties}
                  >
                    <img src="/identity/logo-white.svg" alt="" />
                  </span>
                  <small dir="ltr">
                    {pack.name} · {level + 1} / 3
                  </small>
                </div>
                <div className="roundBar" dir="ltr">
                  <div className="xpTrack">
                    <span style={{ width: ((level + Number(correct)) * 100) / 3 + '%' }} />
                  </div>
                  <strong key={level + Number(correct)}>
                    {done.includes(pack.id)
                      ? t('Replay', 'إعادة')
                      : (level + Number(correct)) * 100 + ' / 300 XP'}
                  </strong>
                </div>
                <h2 key={level}>{task[0]}</h2>
                <pre dir="ltr">{task[1]}</pre>
                <div className={'choices' + (miss ? ' shook' : '')} dir="ltr">
                  {[0, 1, 2].map((n) => {
                    const value = task[2 + ((n + level + index) % 3)]
                    const state =
                      answer === value ? (correct ? 'hit' : 'miss') : correct ? 'dim' : ''
                    return (
                      <button
                        key={value}
                        className={state}
                        aria-pressed={answer === value}
                        disabled={correct && value !== answer}
                        onClick={() => choose(value)}
                      >
                        {value}
                      </button>
                    )
                  })}
                </div>
                {correct ? (
                  <button className="gameGo" onClick={advance}>
                    {level === 2
                      ? t('Claim project', 'استلم مشروعك')
                      : t('Correct! Next level', 'صح! المرحلة الجاية')}
                  </button>
                ) : (
                  <p>
                    {answer
                      ? t('Not yet — try another line.', 'لسه — جرّب سطر تاني.')
                      : t('Fill the blank.', 'اختار الكود الناقص.')}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </dialog>
    </main>
  )
}
