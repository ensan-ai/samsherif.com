'use client'
import { useEffect, useState } from 'react'
export default function Club({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [items, setItems] = useState<{ id: string; body: string; alias: string }[]>([])
  useEffect(() => {
    fetch('/api/submissions?target=')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setItems(Array.isArray(rows) ? rows : []))
      .catch(() => setItems([]))
  }, [])
  return (
    <main>
      <h1>
        {t('The Club', 'النادي')}
        <i>.</i>
      </h1>
      <p>
        {t(
          'Approved tips and questions appear here after review. There is no open chat and no public inbox.',
          'النصائح والأسئلة المعتمدة بتظهر هنا بعد المراجعة. مفيش شات مفتوح ولا صندوق عام.',
        )}
      </p>
      {items.length ? (
        items.map((item) => (
          <article key={item.id}>
            <strong>{item.alias}</strong>
            <p>{item.body}</p>
          </article>
        ))
      ) : (
        <p>{t('No approved community notes yet.', 'لسه مفيش ملاحظات مجتمع معتمدة.')}</p>
      )}
    </main>
  )
}
