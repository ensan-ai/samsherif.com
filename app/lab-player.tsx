'use client'
import { useEffect, useRef, useState } from 'react'
type Lesson = { id: string; position: number; preview: number }
type Cue = { start: number; end: number; text: string }
type Progress = Record<string, { pct: number; done: boolean; at: number }>
const KEY = 'sam.lab.progress.v1'
const NOTES = 'sam.lab.notes.v1'
function parseVtt(src: string): Cue[] {
  const sec = (s: string) => {
    const [h, m, rest] = s.trim().split(':')
    return Number(h) * 3600 + Number(m) * 60 + Number(rest)
  }
  return src
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim().split(/\r?\n/))
    .filter((lines) => lines.some((l) => l.includes('-->')))
    .map((lines) => {
      const i = lines.findIndex((l) => l.includes('-->'))
      const [a, b] = lines[i].split('-->')
      return { start: sec(a), end: sec(b.trim().split(' ')[0]), text: lines.slice(i + 1).join(' ') }
    })
}
const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
function readJson<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null')
    return v && typeof v === 'object' ? (v as T) : fallback
  } catch {
    return fallback
  }
}
export default function LabPlayer({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [lessons, setLessons] = useState<Lesson[]>()
  const [active, setActive] = useState<Lesson>()
  const [tab, setTab] = useState<'chapters' | 'transcript' | 'resources' | 'notes'>('chapters')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [cues, setCues] = useState<Cue[]>([])
  const [now, setNow] = useState(0)
  const [progress, setProgress] = useState<Progress>({})
  const video = useRef<HTMLVideoElement>(null)
  const base = ar ? '/ar/academy' : '/academy'
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setProgress(readJson<Progress>(KEY, {}))
      setNotes(readJson<Record<string, string>>(NOTES, {}))
    })
    fetch('/api/v1/academy/courses')
      .then((r) => r.json() as Promise<{ items?: { id: string; title: string; summary: string }[] }>)
      .then(async (x) => {
        const course = x.items?.[0]
        if (!course) return setLessons([])
        setTitle(course.title)
        setSummary(course.summary)
        const detail = (await fetch('/api/v1/academy/courses/' + course.id).then((r) => r.json())) as {
          lessons?: Lesson[]
        }
        setLessons(detail.lessons || [])
        setActive(detail.lessons?.find((l) => l.preview) || detail.lessons?.[0])
      })
      .catch(() => setLessons([]))
    return () => cancelAnimationFrame(raf)
  }, [])
  useEffect(() => {
    fetch(ar ? '/fixtures/lab-preview.ar.vtt' : '/fixtures/lab-preview.en.vtt')
      .then((r) => r.text())
      .then((x) => setCues(parseVtt(x)))
      .catch(() => setCues([]))
  }, [ar])
  function record(done = false) {
    const v = video.current
    if (!active || !v) return
    const pct = v.duration ? Math.min(1, v.currentTime / v.duration) : 0
    const prev = progress[active.id]
    const next = {
      ...progress,
      [active.id]: { pct: done ? 1 : Math.max(prev?.pct || 0, pct), done: done || prev?.done || pct > 0.95, at: v.currentTime },
    }
    setProgress(next)
    localStorage.setItem(KEY, JSON.stringify(next))
  }
  async function save(completed = false) {
    record(completed)
    if (!active || !video.current) return
    await fetch('/api/v1/academy/lessons/' + active.id + '/progress', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-sam-action': 'edit' },
      body: JSON.stringify({ offset: Math.floor(video.current.currentTime), completed }),
    }).catch(() => undefined)
  }
  function seek(s: number) {
    if (!video.current) return
    video.current.currentTime = s
    video.current.play().catch(() => undefined)
  }
  const all = lessons || []
  const open = all.filter((l) => l.preview)
  const doneCount = all.filter((l) => progress[l.id]?.done).length
  const coursePct = all.length ? Math.round((doneCount / all.length) * 100) : 0
  const mine = active ? progress[active.id] : undefined
  const watched = Math.round((mine?.pct || 0) * 100)
  const note = active ? notes[active.id] || '' : ''
  return (
    <main className="sam-page lab-player-page">
      <a href={base} className="lab-back">
        <span aria-hidden>{ar ? '→' : '←'}</span> {t('Learning paths', 'مسارات التعلّم')}
      </a>
      <div className="lab-player-head">
        <div>
          <p className="sam-eyebrow">{t('The Lab', 'المعمل')}</p>
          <h1 className="sam-title">
            {title || t('Lesson player', 'مشغّل الدرس')}
            <i>.</i>
          </h1>
          {summary && <p className="sam-lede">{summary}</p>}
          <span className="lab-fixture-badge">{t('Local fixture · not a public paid course', 'عينة محلية · مش كورس مدفوع منشور')}</span>
        </div>
        <div className="lab-course-progress">
          <div className="play-ring" style={{ ['--p' as string]: coursePct / 100 }} aria-hidden>
            <span>
              {coursePct}
              <small>%</small>
            </span>
          </div>
          <small>{t(`${doneCount} of ${all.length} lessons complete`, `${doneCount} من ${all.length} دروس خلصت`)}</small>
        </div>
      </div>
      <div className="lab-lesson-layout">
        <article className="lab-lesson-main">
          <div className="lab-stage">
            {lessons === undefined ? (
              <div className="lab-locked is-loading" aria-busy="true" />
            ) : active?.preview ? (
              <video
                ref={video}
                controls
                preload="metadata"
                playsInline
                onLoadedMetadata={() => {
                  if (video.current && mine?.at && !mine.done) video.current.currentTime = mine.at
                }}
                onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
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
              <div className="lab-locked">
                <svg viewBox="0 0 24 24" aria-hidden>
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                <strong>{t('This lesson is locked', 'الدرس ده مقفول')}</strong>
                <p>{t('It opens once access is granted for this course.', 'بيتفتح أول ما يتمنح وصول للكورس ده.')}</p>
              </div>
            )}
          </div>
          {active?.preview ? (
            <div className="lab-progress">
              <div className="lab-progress-bar" aria-hidden>
                <span style={{ width: watched + '%' }} />
              </div>
              <small>{mine?.done ? t('Completed', 'خلص') : t(`${watched}% watched`, `اتشاف ${watched}%`)}</small>
              {!mine?.done && (
                <button type="button" className="sam-chip" onClick={() => save(true)}>
                  {t('Mark complete', 'علّم إنه خلص')}
                </button>
              )}
            </div>
          ) : null}
          <div className="lab-tabs" role="tablist" aria-label={t('Lesson panels', 'أقسام الدرس')}>
            {(
              [
                ['chapters', t('Chapters', 'فصول')],
                ['transcript', t('Transcript', 'النص')],
                ['resources', t('Resources', 'موارد')],
                ['notes', t('Notes', 'ملاحظات')],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
          <div className="lab-panel" role="tabpanel">
            {tab === 'chapters' &&
              (cues.length ? (
                <ol className="lab-chapters">
                  {cues.map((c, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        aria-current={now >= c.start && now < c.end}
                        onClick={() => seek(c.start)}
                        disabled={!active?.preview}
                      >
                        <time dir="ltr">{clock(c.start)}</time>
                        <span>{c.text}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="space-note">{t('Chapters appear with the published lesson.', 'الفصول بتظهر مع الدرس المنشور.')}</p>
              ))}
            {tab === 'transcript' && (
              <div className="lab-transcript">
                {cues.map((c, i) => (
                  <p key={i} className={now >= c.start && now < c.end ? 'is-now' : ''}>
                    {c.text}
                  </p>
                ))}
              </div>
            )}
            {tab === 'resources' && (
              <p className="space-note">{t('Course resources ship with the published lesson.', 'موارد الكورس بتنزل مع الدرس المنشور.')}</p>
            )}
            {tab === 'notes' && (
              <label className="lab-notes">
                <span className="space-note">{t('Private notes, saved on this device.', 'ملاحظات خاصة، محفوظة على الجهاز ده.')}</span>
                <textarea
                  value={note}
                  onChange={(e) => {
                    if (!active) return
                    const next = { ...notes, [active.id]: e.target.value.slice(0, 4000) }
                    setNotes(next)
                    localStorage.setItem(NOTES, JSON.stringify(next))
                  }}
                />
              </label>
            )}
          </div>
        </article>
        <aside className="lab-sidebar" aria-label={t('Curriculum', 'المنهج')}>
          <div className="lab-sidebar-head">
            <strong>{t('Curriculum', 'المنهج')}</strong>
            <small>
              {t(`${open.length} open · ${all.length - open.length} locked`, `${open.length} مفتوح · ${all.length - open.length} مقفول`)}
            </small>
          </div>
          {all.map((lesson) => {
            const p = progress[lesson.id]
            return (
              <button key={lesson.id} type="button" aria-current={active?.id === lesson.id} onClick={() => setActive(lesson)}>
                <span className={'lab-status' + (p?.done ? ' is-done' : lesson.preview ? '' : ' is-locked')} aria-hidden>
                  {p?.done ? '✓' : lesson.preview ? '▶' : ''}
                </span>
                <span className="lab-lesson-name">
                  {t('Lesson', 'درس')} {lesson.position}
                  <small>{p?.done ? t('Completed', 'خلص') : lesson.preview ? t('Preview', 'معاينة') : t('Locked', 'مقفول')}</small>
                </span>
              </button>
            )
          })}
        </aside>
      </div>
    </main>
  )
}
