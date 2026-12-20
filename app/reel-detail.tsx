'use client'
import { Community } from './account'
import ReelCover from './reel-cover'
type Reel = {
  id: string
  uid?: string
  path: string
  title?: string
  ar?: string
  desc?: string
  arDesc?: string
  image?: string
  prompt?: string
  steps?: string[]
  url?: string
  reel?: string
  resources?: { label: string; url: string }[]
  related: { id: string; path: string; title: string }[]
}
export default function ReelDetail({
  ar,
  item,
  onCopy,
}: {
  ar: boolean
  item: Reel
  onCopy: (s: string) => void
}) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const title = (ar && item.ar ? item.ar : item.title) || item.id
  const desc = (ar && item.arDesc ? item.arDesc : item.desc) || ''
  return (
    <main className="sam-page reel-detail-page">
      <p className="sam-eyebrow">{t('After the Reel', 'بعد الريل')}</p>
      <div className="reel-detail">
        <div className="reel-cover">
          <ReelCover path={item.path} id={item.id} ar={ar} title={title} />
        </div>
        <div>
          <h1 className="sam-title">
            {title}
            <i>.</i>
          </h1>
          <p className="sam-lede">{desc}</p>
          {item.prompt && (
            <section className="reel-prompt" aria-labelledby="reel-prompt-heading">
              <h2 id="reel-prompt-heading" style={{ margin: 0, fontSize: 18 }}>
                {t('Copyable prompt', 'برومبت جاهز للنسخ')}
              </h2>
              <pre>{item.prompt}</pre>
              <button type="button" className="primary" onClick={() => onCopy(item.prompt || '')}>
                {t('Copy prompt', 'انسخ البرومبت')}
              </button>
            </section>
          )}
          {item.steps?.length ? (
            <ol className="reel-steps">
              {item.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : null}
          <div className="reel-actions">
            {item.url && (
              <a className="primary" href={item.url} target="_blank" rel="noreferrer">
                {t('Open tool', 'افتح الأداة')}
              </a>
            )}
            {item.reel && (
              <a href={item.reel} target="_blank" rel="noreferrer">
                Instagram
              </a>
            )}
            {(item.resources || []).map((r) => (
              <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer">
                {r.label}
              </a>
            ))}
            {item.related.map((r) => (
              <a key={r.id} href={r.path}>
                {r.title}
              </a>
            ))}
          </div>
          {item.uid && <Community id={item.uid} ar={ar} />}
        </div>
      </div>
    </main>
  )
}