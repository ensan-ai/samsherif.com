import { useEffect, useState } from 'react'
export default function Booking({
  ar,
  link,
  standalone,
}: {
  ar: boolean
  link: string | null
  standalone?: boolean
}) {
  const Heading = standalone ? 'h1' : 'h2'
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [zone, set] = useState(''),
    [embed, open] = useState(false),
    [task, select] = useState('')
  useEffect(() => {
    const id = requestAnimationFrame(() => set(Intl.DateTimeFormat().resolvedOptions().timeZone))
    return () => cancelAnimationFrame(id)
  }, [])
  const options = [
    [
      'Repeated copying',
      'نسخ بيانات متكرر',
      'Connect the tools that share those records.',
      'اربط الأدوات اللي بتتبادل البيانات.',
    ],
    [
      'Slow approvals',
      'تعطّل الموافقات',
      'Track each approval and its next owner.',
      'حدّد مسؤول كل موافقة وخطوة المتابعة.',
    ],
    [
      'Repeated replies',
      'ردود متكررة',
      'Create a reviewed answer library.',
      'جهّز مكتبة إجابات مراجعة.',
    ],
  ]
  return (
    <section className="booking">
      <Heading>{t('Book a call with Sam', 'احجز مكالمة مع سام')}</Heading>
      <p>{t('Let’s find the next step for your work.', 'خلينا نحدد أنسب خطوة لشغلك.')}</p>
      <small>
        {t('Your time zone', 'منطقتك الزمنية')} · <bdi>{zone}</bdi>
      </small>
      <details>
        <summary>{t('Optional assessment', 'تقييم اختياري')}</summary>
        <label>
          {t('Where does work slow down?', 'فين بيتعطّل العمل؟')}
          <select value={task} onChange={(e) => select(e.target.value)}>
            <option value="">{t('Skip', 'تخطّي')}</option>
            {options.map((o, i) => (
              <option key={i} value={i}>
                {t(o[0], o[1])}
              </option>
            ))}
          </select>
        </label>
        {task && <p role="status">{t(options[+task][2], options[+task][3])}</p>}
      </details>
      {link ? (
        <>
          <div className="actions">
            <button className="primary" onClick={() => open(!embed)}>
              {t('Choose a time', 'اختار ميعاد')}
            </button>
            <a target="_blank" rel="noreferrer" href={link}>
              {t('Open Cal.com', 'فتح التقويم')}
            </a>
          </div>
          {embed && (
            <iframe
              title={t('Scheduling', 'اختيار الموعد')}
              src={link + '?embed=true'}
              referrerPolicy="no-referrer"
            />
          )}
        </>
      ) : (
        <p>
          {t(
            'Calendar unavailable. Email Sam to arrange a call.',
            'التقويم غير متاح. راسل سام لتحديد موعد.',
          )}
        </p>
      )}
      <a href="mailto:samsherif.media@outlook.com">samsherif.media@outlook.com</a>
    </section>
  )
}
