'use client'
import { useEffect, useState } from 'react'
export default function Lab({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [items, setItems] = useState<{ id: string; title: string; summary: string }[]>([])
  useEffect(() => {
    fetch('/api/v1/academy/courses')
      .then((r) => r.json() as Promise<{ items?: { id: string; title: string; summary: string }[] }>)
      .then((x) => setItems(x.items || []))
      .catch(() => setItems([]))
  }, [])
  const planned = [
    [t('AI for Everyone', 'الذكاء الاصطناعي للكل'), t('Foundations, prompts and checking claims.', 'الأساسيات والبرومبت ومراجعة الكلام.')],
    [t('AI for Professionals', 'الذكاء الاصطناعي للمهنيين'), t('Marketing, sales, operations and service.', 'التسويق والمبيعات والتشغيل وخدمة العملاء.')],
    [t('AI for Builders', 'الذكاء الاصطناعي للبنّائين'), t('APIs, automation and agents.', 'واجهات البرمجة والأتمتة والوكلاء.')],
  ]
  return (
    <main>
      <h1>
        {t('The Lab', 'المعمل')}
        <i>.</i>
      </h1>
      <p>
        {t(
          'Courses appear here only after Sam publishes real lessons. The outlines below are planned, not finished classes.',
          'الكورسات هتظهر هنا بعد ما سام ينشر دروس حقيقية. العناوين تحت خطة، مش كورسات مكتملة.',
        )}
      </p>
      <div className="grid">
        {planned.map(([title, summary]) => (
          <article key={title} className="card">
            <strong>{title}</strong>
            <span>{summary}</span>
            <small>{t('Planned', 'مخطط')}</small>
          </article>
        ))}
      </div>
      {items.length > 0 && (
        <section>
          <h2>{t('Private previews', 'معاينات خاصة')}</h2>
          {items.map((item) => (
            <p key={item.id}>
              {item.title} — {item.summary}
            </p>
          ))}
        </section>
      )}
    </main>
  )
}
