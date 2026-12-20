'use client'
import { useEffect, useState } from 'react'
export default function Club({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [items, setItems] = useState<{ id: string; body: string; alias: string }[]>()
  const [error, setError] = useState(false)
  useEffect(() => {
    fetch('/api/submissions')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((rows) => setItems(Array.isArray(rows) ? rows : []))
      .catch(() => {
        setItems([])
        setError(true)
      })
  }, [])
  const loading = items === undefined
  return (
    <main className="sam-page club-page">
      <div className="club-hero">
        <div className="club-hero-art" aria-hidden>
          <svg viewBox="0 0 400 200">
            <defs>
              <linearGradient id="clubg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ff924e" stopOpacity=".35" />
                <stop offset="1" stopColor="#c55320" stopOpacity=".08" />
              </linearGradient>
            </defs>
            <rect width="400" height="200" fill="#0b0a0c" />
            <rect width="400" height="200" fill="url(#clubg)" />
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={80 + i * 120} cy={100} r={36 + i * 8} fill="none" stroke="#ffbd77" strokeOpacity={0.2 - i * 0.04} />
            ))}
          </svg>
        </div>
        <div>
          <p className="sam-eyebrow">{t('Community', 'المجتمع')}</p>
          <h1 className="sam-title">
            {t('The Club', 'النادي')}
            <i>.</i>
          </h1>
          <p className="sam-lede">
            {t(
              'Tips and questions Sam approves after review. No open chat, no public inbox — just curated notes worth keeping.',
              'نصائح وأسئلة سام بيوافق عليها بعد المراجعة. مفيش شات مفتوح ولا صندوق عام — ملاحظات مختارة تستاهل تتقري.',
            )}
          </p>
        </div>
      </div>
      {loading ? (
        <div className="club-grid" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="club-note club-sk" />
          ))}
        </div>
      ) : error ? (
        <div className="sam-empty club-empty" role="alert">
          <strong>{t('Could not load notes', 'مقدرناش نحمّل الملاحظات')}</strong>
          <p>{t('Try again in a moment. Nothing is lost on your side.', 'جرّب تاني بعد شوية. مفيش حاجة ضاعت من عندك.')}</p>
        </div>
      ) : items.length ? (
        <ul className="club-grid">
          {items.map((item) => (
            <li key={item.id} className="club-note">
              <span className="club-alias">{item.alias}</span>
              <p>{item.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="sam-empty club-empty">
          <strong>{t('No approved notes yet', 'لسه مفيش ملاحظات معتمدة')}</strong>
          <p>
            {t(
              'When Sam publishes community tips, they will show here. Meanwhile, grab prompts and tools from Reels — no account needed.',
              'لما سام ينشر نصائح مجتمعية هتظهر هنا. دلوقتي خد البرومبتات والأدوات من الريلز — من غير حساب.',
            )}
          </p>
          <div className="reel-actions">
            <a className="primary" href={ar ? '/ar/reels' : '/reels'}>
              {t('Open After the Reel', 'افتح بعد الريل')}
            </a>
            <a className="sam-chip" href={ar ? '/ar/tools' : '/tools'}>
              {t('Browse tools', 'تصفّح الأدوات')}
            </a>
          </div>
        </div>
      )}
    </main>
  )
}