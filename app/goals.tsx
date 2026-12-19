import { useState } from 'react'
const labels = [
  ['video', 'Video', 'الفيديو'],
  ['design', 'Design', 'التصميم'],
  ['data', 'Data analysis', 'تحليل البيانات'],
  ['apps', 'Build apps', 'بناء التطبيقات'],
  ['automation', 'Automation', 'الأتمتة'],
  ['business', 'Business growth', 'نمو الأعمال'],
  ['learning', 'Learning', 'التعلم'],
  ['research', 'Research', 'البحث'],
]
const defaults: Record<string, string[]> = {
  translate: ['learning'],
  meeting: ['automation', 'business'],
  command: ['apps', 'automation'],
  chatgpt: ['business'],
  gemini: ['design'],
  claude: ['data', 'research'],
  obsidian: ['research', 'learning'],
  audit: ['automation'],
  lead: ['business'],
  engage: ['automation'],
}
export default function Goals<T extends { id: string; goals: string[] }>({
  items,
  ar,
  card,
}: {
  items: T[]
  ar: boolean
  card: (x: T) => React.ReactNode
}) {
  const [goal, set] = useState('')
  const matches = items.filter((x) => (x.goals.length ? x.goals : defaults[x.id] || []).includes(goal))
  return (
    <section className="row goals">
      <h2>{ar ? 'استكشف حسب هدفك' : 'Explore by goal'}</h2>
      <div className="actions">
        {labels.map(([id, en, arabic]) => (
          <button key={id} aria-pressed={goal === id} onClick={() => set(goal === id ? '' : id)}>
            {ar ? arabic : en}
          </button>
        ))}
      </div>
      {goal &&
        (matches.length ? (
          <div className="rail">{matches.map(card)}</div>
        ) : (
          <p role="status">
            {ar ? 'لا توجد نتائج' : 'No results'} ·{' '}
            <button onClick={() => set('')}>{ar ? 'إزالة الفلتر' : 'Clear filter'}</button>
          </p>
        ))}
    </section>
  )
}
