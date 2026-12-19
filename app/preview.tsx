import { useState, useEffect } from 'react'
import { api } from './account'
export default function Preview({ area, ar }: { area: string; ar: boolean }) {
  const [rows, set] = useState<
      {
        id: string
        title: string
        summary: string
        price_minor: number
        currency: string
        offset_seconds: number
        preview: number
      }[]
    >([]),
    [message, status] = useState('')
  useEffect(() => {
    api<typeof rows>(area)
      .then(set)
      .catch(() => status(ar ? 'غير متاح' : 'Unavailable'))
  }, [area, ar])
  return (
    <main>
      <h1>{ar ? 'معاينة خاصة' : 'Private preview'}</h1>
      {rows.map((x) => (
        <article key={x.id}>
          <h2>{x.title}</h2>
          <p>{x.summary}</p>
          {x.price_minor != null && (
            <p>
              {new Intl.NumberFormat(ar ? 'ar' : 'en', {
                style: 'currency',
                currency: x.currency,
              }).format(x.price_minor / 100)}
            </p>
          )}
          {area === 'academy' ? (
            <video
              style={{ width: '100%' }}
              controls
              preload="metadata"
              src={'/api/academy/' + x.id}
              onLoadedMetadata={(e) => {
                e.currentTarget.currentTime = x.offset_seconds || 0
              }}
              onPause={(e) =>
                api(area + '/' + x.id, 'PUT', {
                  offset: Math.floor(e.currentTarget.currentTime),
                  completed: e.currentTarget.ended,
                }).catch(() => status(ar ? 'تعذّر الحفظ' : 'Progress unavailable'))
              }
            />
          ) : (
            <a href={'/api/store/' + x.id}>
              {x.preview ? (ar ? 'عينة' : 'Sample') : ar ? 'تحميل' : 'Download'}
            </a>
          )}
        </article>
      ))}
      <p role="status">{message}</p>
    </main>
  )
}
