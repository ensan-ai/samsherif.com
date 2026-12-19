'use client'
import { useEffect, useState } from 'react'
import Games from './games'
type Question = { id: string; stem: string; options: { id: string; text: string }[]; stage: string }
type Board = {
  enabled: boolean
  items: { position: number; alias: string; avatar: string; xp: number; tier: string }[]
  you: { xp: number; tier: string; mastered: number; listed: boolean; position: number | null } | null
}
async function call<T>(path: string, method = 'GET', data?: unknown) {
  const response = await fetch(path, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'x-sam-action': 'edit' },
    body: data ? JSON.stringify(data) : undefined,
  })
  if (!response.ok) throw Error(String(response.status))
  return (await response.json()) as T
}
export default function Playground({ ar }: { ar: boolean }) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const [count, setCount] = useState(0)
  const [session, setSession] = useState('')
  const [question, setQuestion] = useState<Question>()
  const [feedback, setFeedback] = useState('')
  const [board, setBoard] = useState<Board>()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    call<{ count: number }>('/api/v1/games/bank')
      .then((x) => setCount(x.count))
      .catch(() => setCount(0))
    call<Board>('/api/v1/games/leaderboard')
      .then(setBoard)
      .catch(() => setBoard({ enabled: false, items: [], you: null }))
  }, [])
  async function start() {
    setBusy(true)
    setFeedback('')
    try {
      const next = await call<{ id: string; question: Question }>('/api/v1/games/sessions', 'POST', {
        size: 5,
        locale: ar ? 'ar' : 'en',
        stage: 'rookie',
      })
      setSession(next.id)
      setQuestion(next.question)
    } catch {
      setFeedback(t('The challenge is unavailable right now.', 'التحدي مش متاح دلوقتي.'))
    } finally {
      setBusy(false)
    }
  }
  async function answer(optionId: string) {
    if (!session || !question) return
    setBusy(true)
    try {
      const result = await call<{ correct: boolean; explanation: string; done: boolean; awarded: number }>(
        '/api/v1/games/sessions/' + session + '/answers',
        'POST',
        {
          questionId: question.id,
          optionId,
          locale: ar ? 'ar' : 'en',
          idempotencyKey: crypto.randomUUID(),
        },
      )
      setFeedback(
        (result.correct ? t('Correct. ', 'صح. ') : t('Not yet. ', 'لسه. ')) +
          result.explanation +
          (result.awarded ? t(' +10 XP', ' +١٠ نقاط') : ''),
      )
      if (result.done) {
        setQuestion(undefined)
        setSession('')
      } else {
        const next = await call<{ question?: Question; done: boolean }>(
          '/api/v1/games/sessions/' + session + '?locale=' + (ar ? 'ar' : 'en'),
        )
        setQuestion(next.question)
      }
    } catch {
      setFeedback(t('This session expired. Start again.', 'الجلسة انتهت. ابدأ من جديد.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="play">
      <h1>
        {t('The Playground', 'ساحة التحدي')}
        <i>.</i>
      </h1>
      <p>
        {t(
          'Start with plain-language AI questions. Code games stay below for anyone who wants them.',
          'ابدأ بأسئلة ذكاء اصطناعي بلغة بسيطة. ألعاب الكود تحت لأي حد حابب يجربها.',
        )}
      </p>
      <section className="hud">
        <div>
          <b>{t('AI challenge', 'تحدي الذكاء الاصطناعي')}</b>
          <p>
            {count
              ? t(count + ' reviewed questions ready.', count + ' سؤال مراجع جاهز.')
              : t('Questions are not published yet.', 'الأسئلة لسه مش منشورة.')}
          </p>
          {!question && (
            <button className="primary" disabled={!count || busy} onClick={start}>
              {t('Start a 5-question round', 'ابدأ جولة من ٥ أسئلة')}
            </button>
          )}
        </div>
        <aside className="board">
          <b>{t('Leaderboard', 'لوحة الترتيب')}</b>
          {board?.items.length ? (
            board.items.slice(0, 5).map((row) => (
              <p key={row.position}>
                #{row.position} · {row.alias} · {row.tier} · {row.xp}
              </p>
            ))
          ) : (
            <p>{t('No public ranks yet.', 'لسه مفيش ترتيب عام.')}</p>
          )}
          {board?.you && (
            <p>
              {t('You', 'إنت')}: {board.you.tier} · {board.you.xp} XP
              {board.you.listed ? '' : t(' · not listed', ' · مش ظاهر')}
            </p>
          )}
        </aside>
      </section>
      {question && (
        <section className="quiz">
          <small>{question.stage}</small>
          <h2>{question.stem}</h2>
          <div className="choices">
            {question.options.map((option) => (
              <button key={option.id} disabled={busy} onClick={() => answer(option.id)}>
                {option.text}
              </button>
            ))}
          </div>
        </section>
      )}
      {feedback && <p role="status">{feedback}</p>}
      <Games ar={ar} />
    </main>
  )
}
