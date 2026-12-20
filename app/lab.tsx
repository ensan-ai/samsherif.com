'use client'
import { useEffect, useState } from 'react'
type Course = { id: string; title: string; summary: string }
export default function Lab({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [items, setItems] = useState<Course[]>([])
  const preview = (ar ? '/ar/academy/preview' : '/academy/preview') as string
  useEffect(() => {
    fetch('/api/v1/academy/courses')
      .then((r) => r.json() as Promise<{ items?: Course[] }>)
      .then((x) => setItems(x.items || []))
      .catch(() => setItems([]))
  }, [])
  const paths = [
    {
      key: 'everyone',
      className: 'path-everyone',
      title: t('AI for Everyone', 'الذكاء الاصطناعي للكل'),
      summary: t(
        'Foundations, prompts, and checking claims before you share them.',
        'أساسيات، برومبتات، ومراجعة الكلام قبل ما تنشره.',
      ),
      modules: [t('What AI is good at', 'الذكاء الاصطناعي شاطر في إيه'), t('Prompts that work', 'برومبتات بتشتغل'), t('Check before you share', 'راجع قبل ما تنشر')],
    },
    {
      key: 'pro',
      className: 'path-pro',
      title: t('AI for Professionals', 'الذكاء الاصطناعي للمهنيين'),
      summary: t(
        'Marketing, sales, operations, and customer care with real guardrails.',
        'تسويق، مبيعات، تشغيل، وخدمة عملاء بحدود واضحة.',
      ),
      modules: [t('Meetings to action plans', 'من الاجتماع لخطة عمل'), t('Client follow-ups', 'متابعة العملاء'), t('Guardrails for teams', 'حدود آمنة للفرق')],
    },
    {
      key: 'builder',
      className: 'path-builder',
      title: t('AI for Builders', 'الذكاء الاصطناعي للبنّائين'),
      summary: t('APIs, automation, and agents — only when the architecture is ready.', 'واجهات برمجة، أتمتة، ووكلاء — لما يكون التصميم جاهز.'),
      modules: [t('Your first automation', 'أول أتمتة ليك'), t('Calling a model API', 'استدعاء API لنموذج'), t('Agents with limits', 'وكلاء بحدود')],
    },
  ]
  return (
    <main className="sam-page lab-landing">
      <p className="sam-eyebrow">{t('The Lab', 'المعمل')}</p>
      <h1 className="sam-title">
        {t('Learn with calm focus', 'اتعلّم بهدوء وتركيز')}
        <i>.</i>
      </h1>
      <p className="sam-lede">
        {t(
          'Courses appear only after real lessons are published. The paths below are the roadmap — not finished classes.',
          'الكورسات بتظهر بعد نشر دروس حقيقية. المسارات تحت خريطة طريق — مش صفوف جاهزة.',
        )}
      </p>
      <section className="lab-hero" aria-hidden>
        <div>
          <p className="sam-eyebrow">{t('Cinematic learning', 'تعلّم سينمائي')}</p>
          <h2 style={{ margin: 0, fontSize: 'clamp(24px,3vw,36px)' }}>
            {t('Video, transcripts, and progress in one place', 'فيديو ونص وتقدّم في مكان واحد')}
          </h2>
        </div>
      </section>
      <section className="lab-paths" aria-label={t('Learning paths', 'مسارات التعلّم')}>
        {paths.map((p) => (
          <article key={p.key} className={'path-card ' + p.className}>
            <PathArt kind={p.key} />
            <div className="path-meta">
              <small>{t('Pathway', 'مسار')}</small>
              <span className="path-pill">{t('Planned', 'مخطط')}</span>
            </div>
            <strong>{p.title}</strong>
            <span>{p.summary}</span>
            <ol className="path-modules">
              {p.modules.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
          </article>
        ))}
      </section>
      {items[0] && (
        <section className="lab-catalog">
          <p className="sam-eyebrow">{t('In progress locally', 'قيد التجهيز محلياً')}</p>
          <h2 style={{ margin: '0 0 8px' }}>{items[0].title}</h2>
          <p className="sam-lede">{items[0].summary}</p>
          <div className="reel-actions" style={{ marginTop: 16 }}>
            <a className="primary" href={preview}>
              {t('Open fixture lesson player', 'افتح مشغّل العينة المحلية')}
            </a>
          </div>
        </section>
      )}
    </main>
  )
}
function PathArt({ kind }: { kind: string }) {
  return (
    <svg className="path-art" viewBox="0 0 320 150" aria-hidden>
      <defs>
        <linearGradient id={'pa-' + kind} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#ffbd77" />
          <stop offset="1" stopColor="#c55320" />
        </linearGradient>
      </defs>
      {kind === 'everyone' && (
        <g fill="none" stroke={'url(#pa-' + kind + ')'} strokeWidth="5" strokeLinecap="round">
          <circle cx="160" cy="78" r="44" strokeOpacity=".35" />
          <circle cx="160" cy="78" r="18" fill={'url(#pa-' + kind + ')'} stroke="none" />
          <path d="M60 120 C 100 120, 110 78, 142 78" strokeDasharray="2 10" />
          <path d="M260 36 C 220 36, 210 78, 178 78" strokeDasharray="2 10" />
          <circle cx="56" cy="120" r="8" />
          <circle cx="264" cy="36" r="8" />
        </g>
      )}
      {kind === 'pro' && (
        <g>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={70 + i * 66} y={30 + i * 14} width="56" height={96 - i * 14} rx="12" fill="#ffffff0d" stroke="#ffffff2a" />
          ))}
          <path d="M86 100 L132 72 L176 86 L238 44" fill="none" stroke={'url(#pa-' + kind + ')'} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="238" cy="44" r="9" fill={'url(#pa-' + kind + ')'} />
        </g>
      )}
      {kind === 'builder' && (
        <g fontFamily="Manrope,monospace" fontWeight="800">
          <rect x="64" y="24" width="192" height="104" rx="16" fill="#0b0a0c" stroke="#ffffff2a" />
          <circle cx="84" cy="42" r="5" fill="#ff6b57" />
          <circle cx="100" cy="42" r="5" fill="#ffbd77" />
          <circle cx="116" cy="42" r="5" fill="#7dd88f" />
          <text x="84" y="80" fontSize="18" fill={'url(#pa-' + kind + ')'}>
            {'agent.run('}
          </text>
          <rect x="84" y="94" width="96" height="10" rx="5" fill="#ffffff22" />
          <rect x="190" y="94" width="40" height="10" rx="5" fill={'url(#pa-' + kind + ')'} />
        </g>
      )}
    </svg>
  )
}
