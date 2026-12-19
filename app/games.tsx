'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { X, Download, Link2 } from 'lucide-react'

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
const ranks = ['Bronze', 'Silver', 'Gold', 'Obsidian']
function badge(i: number) {
  return (
    <span
      aria-hidden="true"
      className="rankIcon"
      style={{ backgroundPosition: (i % 2 ? '100%' : '0%') + ' ' + (i > 1 ? '100%' : '0%') }}
    />
  )
}
export default function Games({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const packs = courses(ar)
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, select] = useState(0),
    [level, step] = useState(0),
    [answer, pick] = useState(''),
    [done, save] = useState<string[]>([]),
    [share, setShare] = useState('')
  const ranked = packs.filter((p) => done.includes(p.id)).length
  const [preview, inspect] = useState<number | null>(null)
  const [promoted, promote] = useState(false)
  const target = preview ?? Math.min(ranked, 3)
  function open(i: number) {
    promote(false)
    inspect(null)
    select(i)
    step(0)
    pick('')
    setShare('')
    dialog.current?.showModal()
  }
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const ids = JSON.parse(localStorage.getItem(storageKey) || '[]')
        if (Array.isArray(ids)) save(ids)
      } catch {}
      const id = new URLSearchParams(location.search).get('pack')
      const i = courses(false).findIndex((p) => p.id === id)
      if (i >= 0) open(i)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  const pack = packs[index],
    task = pack.tasks[level],
    won = level === pack.tasks.length
  const correct = task && answer === task[2]
  function advance() {
    if (level === 2) {
      promote(!done.includes(pack.id))
      const ids = [...new Set([...done, pack.id])]
      save(ids)
      try {
        localStorage.setItem(storageKey, JSON.stringify(ids))
      } catch {}
    }
    pick('')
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
  return (
    <main className="games">
      <div className="gamesBrand" dir="ltr">
        SAM SHERIF GAMES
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
            <strong>{ranked * 300} XP</strong>
            <span>{ranked ? ranks[ranked - 1] : 'ROOKIE'}</span>
          </div>
          <div className="xpTrack" dir="ltr">
            <span style={{ width: ranked * 25 + '%' }} />
          </div>
          <div aria-live="polite">
            {target < ranked
              ? t('Unlocked', 'فتحت رتبة')
              : t(
                  target + 1 - ranked + ' more to unlock',
                  'باقي ' + (target + 1 - ranked) + ' باك على',
                )}{' '}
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
          <button key={p.id} onClick={() => open(i)} data-pack={p.id}>
            <span className="foil" style={{ '--pos': (i * 100) / 3 + '%' } as CSSProperties}>
              <img src="/identity/logo-white.svg" alt="" />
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
      <dialog ref={dialog} aria-label={pack.name}>
        <button
          className="gameClose"
          aria-label={t('Close', 'إغلاق')}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {won && (
          <div className="winArt">
            <img
              className="prize"
              src="/games/winner.webp"
              alt={t('Sam Sherif Games — Final level complete', 'سام شريف — خلّصت آخر مرحلة')}
            />
            {promoted && (
              <div className="rise" dir="ltr">
                {badge(ranked - 1)}
                <strong>{ranks[ranked - 1]} ↑</strong>
                <span>+300 XP</span>
              </div>
            )}
          </div>
        )}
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
                <button onClick={copy}>
                  <Link2 />
                  {t('Challenge a friend', 'اتحدّى صاحبك')}
                </button>
              </div>
              {share && <small dir="auto">{share}</small>}
            </>
          ) : (
            <>
              <small dir="ltr">
                {pack.name} · {level + 1} / 3
              </small>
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
              <div className="choices" dir="ltr">
                {[0, 1, 2].map((n) => {
                  const value = task[2 + ((n + level + index) % 3)]
                  return (
                    <button
                      key={value}
                      aria-pressed={answer === value}
                      disabled={correct && value !== answer}
                      onClick={() => pick(value)}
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
                    ? t('Try another answer.', 'جرّب إجابة تانية.')
                    : t('Fill the blank.', 'اختار الكود الناقص.')}
                </p>
              )}
            </>
          )}
        </div>
      </dialog>
    </main>
  )
}
