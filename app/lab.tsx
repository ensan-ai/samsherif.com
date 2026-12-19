'use client'
import { useEffect, useRef, useState } from 'react'
type Course = { id: string; title: string; summary: string }
type Lesson = { id: string; position: number; preview: number }
export default function Lab({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [items, setItems] = useState<Course[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [active, setActive] = useState<Lesson>()
  const [note, setNote] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    fetch('/api/v1/academy/courses')
      .then((r) => r.json() as Promise<{ items?: Course[] }>)
      .then(async (x) => {
        const courses = x.items || []
        setItems(courses)
        if (!courses[0]) return
        const detail = (await fetch('/api/v1/academy/courses/' + courses[0].id).then((r) => r.json())) as {
          lessons?: Lesson[]
        }
        setLessons(detail.lessons || [])
        setActive(detail.lessons?.find((lesson) => lesson.preview) || detail.lessons?.[0])
      })
      .catch(() => setItems([]))
  }, [])
  async function save(completed = false) {
    if (!active || !video.current) return
    await fetch('/api/v1/academy/lessons/' + active.id + '/progress', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-sam-action': 'edit' },
      body: JSON.stringify({ offset: Math.floor(video.current.currentTime), completed }),
    }).catch(() => undefined)
  }
  const planned = [
    [t('AI for Everyone', 'الذكاء الاصطناعي للكل'), t('Foundations, prompts and checking claims.', 'الأساسيات والبرومبت ومراجعة الكلام.')],
    [t('AI for Professionals', 'الذكاء الاصطناعي للمهنيين'), t('Marketing, sales, operations and service.', 'التسويق والمبيعات والتشغيل وخدمة العملاء.')],
    [t('AI for Builders', 'الذكاء الاصطناعي للبنّائين'), t('APIs, automation and agents.', 'واجهات البرمجة والأتمتة والوكلاء.')],
  ]
  return (
    <main className="lab">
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
      {items[0] && (
        <section className="player">
          <h2>{items[0].title}</h2>
          <p>{items[0].summary}</p>
          <p>
            <small>{t('Local fixture · not a public paid course', 'عينة محلية · مش كورس مدفوع منشور')}</small>
          </p>
          {active?.preview ? (
            <video
              ref={video}
              controls
              preload="metadata"
              playsInline
              onPause={() => save(false)}
              onEnded={() => save(true)}
            >
              <source src="/fixtures/lab-preview.mp4" type="video/mp4" />
              <track
                kind="captions"
                src={ar ? '/fixtures/lab-preview.ar.vtt' : '/fixtures/lab-preview.en.vtt'}
                srcLang={ar ? 'ar' : 'en'}
                label={ar ? 'العربية' : 'English'}
                default
              />
            </video>
          ) : (
            <p>{t('This lesson stays locked until a grant exists.', 'الدرس ده مقفول لحد ما يتمنح تصريح.')}</p>
          )}
          <div className="choices">
            {lessons.map((lesson) => (
              <button key={lesson.id} onClick={() => setActive(lesson)}>
                {t('Lesson', 'درس') + ' ' + lesson.position}
                {lesson.preview ? t(' · preview', ' · معاينة') : t(' · locked', ' · مقفول')}
              </button>
            ))}
          </div>
          <label>
            {t('Notes', 'ملاحظات')}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </section>
      )}
    </main>
  )
}
