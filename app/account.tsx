'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
type ProfileData = { alias: string; avatar_id: string; role: string; saves: string[] }
type Avatar = { id: string; src: string; label: { en: string; ar: string } }
type Result = { id: string; version: number; url: string; state: string }
export async function api<T = Result>(path: string, method = 'GET', data?: unknown, version?: number) {
  const response = await fetch('/api/' + path, {
    method,
    cache: 'no-store',
    headers: {
      ...(version === undefined ? {} : { 'If-Match': String(version) }),
      'Content-Type': 'application/json',
      'x-sam-action': 'edit',
    },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw Error(String(response.status))
  return (await response.json()) as T
}
function Space({ ar }: { ar: boolean }) {
  const [rank, setRank] = useState<{ xp: number; tier: string; mastered: number }>()
  useEffect(() => {
    fetch('/api/v1/me/game-rank', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((value) => setRank(value as { xp: number; tier: string; mastered: number } | undefined))
      .catch(() => setRank(undefined))
  }, [])
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  return (
    <section className="space-grid" aria-label={t('My Space', 'مساحتي')}>
      <article className="space-tile space-tile--play">
        <p className="sam-eyebrow">{t('Playground', 'ساحة التحدي')}</p>
        {rank ? (
          <p>
            <b>{rank.tier}</b> · {rank.xp} XP · {rank.mastered}/200
          </p>
        ) : (
          <p>{t('Play a round to start earning verified XP.', 'العب جولة وابدأ تجمع نقاط موثّقة.')}</p>
        )}
        <a href={ar ? '/ar/games' : '/games'}>{t('Continue challenge', 'كمّل التحدي')}</a>
      </article>
      <article className="space-tile">
        <p className="sam-eyebrow">{t('The Lab', 'المعمل')}</p>
        <p>{t('Courses resume where you left off.', 'الكورسات بتكمل من آخر نقطة.')}</p>
        <a href={ar ? '/ar/academy' : '/academy'}>{t('Open learning paths', 'افتح مسارات التعلّم')}</a>
      </article>
      <article className="space-tile">
        <p className="sam-eyebrow">{t('The Wire', 'على الرادار')}</p>
        <p>{t('Saved articles stay on this device until merged.', 'المقالات المحفوظة على الجهاز لحد ما تدمجها.')}</p>
        <a href={ar ? '/ar/news' : '/news'}>{t('Browse headlines', 'تصفّح العناوين')}</a>
      </article>
    </section>
  )
}
export default function Account({ ar, standalone }: { ar: boolean; standalone?: boolean }) {
  const Heading = standalone ? 'h1' : 'h2'
  const t = (a: string, b: string) => (ar ? b : a)
  const [titles, setTitles] = useState<Record<string, string>>({})
  const [me, set] = useState<ProfileData | null>(),
    [message, status] = useState('')
  const refresh = () =>
    api<ProfileData>('me')
      .then(set)
      .catch(() => set(null))
  useEffect(() => {
    refresh()
  }, [])
  useEffect(() => {
    if (!me?.saves.length) return
    fetch('/api/state')
      .then((r) => r.json() as Promise<{ data?: { items?: { id: string; title?: string; ar?: string }[] } }>)
      .then((j) =>
        setTitles(Object.fromEntries((j.data?.items || []).map((x) => [x.id, (ar ? x.ar : x.title) || x.title || x.id]))),
      )
      .catch(() => undefined)
  }, [me, ar])
  async function run(fn: () => Promise<unknown>) {
    try {
      status('…')
      await fn()
      status('')
      await refresh()
    } catch {
      status(t('Action unavailable. Please try again later.', 'الخدمة غير متاحة حاليًا. حاول لاحقًا.'))
    }
  }
  const signIn = () =>
            run(async () => {
              const result = await api('auth/sign-in/social', 'POST', {
                provider: 'google',
                callbackURL: ar ? '/ar/account' : '/account',
              })
              if (new URL(result.url).origin !== 'https://accounts.google.com') throw Error()
              location.assign(result.url)
            })
  const deviceSaves = () => {
    try {
      const v = JSON.parse(localStorage.saves || '[]')
      return Array.isArray(v) ? v.length : 0
    } catch {
      return 0
    }
  }
  if (standalone && me === null)
    return (
      <div className="account space-shell">
        <section className="space-welcome">
          <div className="space-stack" aria-hidden>
            {['01', '04', '07', '10', '03'].map((n, i) => (
              <img key={n} src={'/avatars/avatar-' + n + '.webp'} alt="" width={120} height={120} style={{ ['--i' as string]: i }} />
            ))}
          </div>
          <p className="sam-eyebrow">{t('My Space', 'مساحتي')}</p>
          <h1 className="sam-title">
            {t('Your corner of the platform', 'ركنك الخاص في المنصة')}
            <i>.</i>
          </h1>
          <p className="sam-lede">
            {t(
              'Keep your Playground XP, saved reels and lesson progress in one place — on any device. You get a friendly 3D avatar; your email stays private.',
              'نقاطك في ساحة التحدي، الريلز المحفوظة، وتقدّمك في الدروس — في مكان واحد وعلى أي جهاز. هتاخد أفاتار ثلاثي الأبعاد لطيف، وإيميلك بيفضل خاص.',
            )}
          </p>
          <button className="primary space-google" onClick={signIn}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z" />
              <path fill="#34A853" d="M12 23c3 0 5.5-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z" />
              <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z" />
              <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
            </svg>
            {t('Continue with Google', 'الدخول بحساب جوجل')}
          </button>
          <p className="space-fine">
            {t('No posting, no contacts access. ', 'مفيش نشر ولا وصول لجهات الاتصال. ')}
            <a href={ar ? '/ar/privacy' : '/privacy'}>{t('How we handle your data', 'إزاي بنتعامل مع بياناتك')}</a>
          </p>
        </section>
        <ul className="space-perks">
          {[
            ['XP', t('Verified Playground XP', 'نقاط موثّقة في ساحة التحدي'), t('Your rank follows you between phone and laptop.', 'ترتيبك بيمشي معاك بين الموبايل واللابتوب.')],
            ['★', t('Saved reels & stories', 'ريلز وأخبار محفوظة'), t('Bookmarks on this device can be merged in one tap.', 'المحفوظات على الجهاز تقدر تضمها بضغطة.')],
            ['▶', t('Lessons that resume', 'دروس بتكمل من مكانها'), t('The Lab remembers where you stopped.', 'المعمل فاكر وقفت فين.')],
          ].map(([icon, title, body]) => (
            <li key={title}>
              <span aria-hidden>{icon}</span>
              <strong>{title}</strong>
              <small>{body}</small>
            </li>
          ))}
        </ul>
        <p role="status">{message}</p>
      </div>
    )
  return (
    <div className={'account' + (standalone ? ' space-shell' : '')}>
      {!standalone && <Heading>{t('Your account', 'حسابك')}</Heading>}
      {me === undefined ? (
        <div className="space-sk" aria-busy="true" aria-label={t('Loading your space', 'بيحمّل مساحتك')} />
      ) : !me ? (
        <button className="primary" onClick={signIn}>
          {t('Continue with Google', 'الدخول بحساب جوجل')}
        </button>
      ) : (
        <>
          <section className="space-card space-profile">
            {standalone && <p className="sam-eyebrow">{t('My Space', 'مساحتي')}</p>}
            {standalone && (
              <h1 className="sam-title">
                {t('Welcome back', 'أهلاً بيك تاني')}
                <i>.</i>
              </h1>
            )}
            <Profile me={me} ar={ar} run={run} />
          </section>
          <Space ar={ar} />
          <section className="space-card">
            <p className="sam-eyebrow">{t('Saved', 'المحفوظات')}</p>
            {me.saves.length ? (
              <div className="space-saves">
                {me.saves.map((id: string) => (
                  <a key={id} className="sam-chip" href={(ar ? '/ar' : '') + '/?item=' + encodeURIComponent(id)}>
                    {titles[id] || id}
                  </a>
                ))}
              </div>
            ) : (
              <p className="space-note">{t('Nothing saved to your account yet.', 'لسه مفيش حاجة محفوظة في حسابك.')}</p>
            )}
            {deviceSaves() > 0 && (
              <button
                className="sam-chip"
                onClick={() =>
                  run(() =>
                    api('me/saves/merge', 'POST', {
                      confirm: true,
                      ids: JSON.parse(localStorage.saves || '[]'),
                    }),
                  )
                }
              >
                {t('Add device bookmarks to account', 'ضم محفوظات الجهاز للحساب')}
              </button>
            )}
          </section>
          <section className="space-card space-data">
            <p className="sam-eyebrow">{t('Privacy & data', 'الخصوصية والبيانات')}</p>
            <div className="space-actions">
              {me.role !== 'member' && <Link href="/studio">Studio</Link>}
          <button
            onClick={() =>
              run(async () => {
                if (!confirm(t('Download your profile?', 'تنزيل ملفك؟'))) return
                const link = document.createElement('a')
                link.href = URL.createObjectURL(
                  new Blob([JSON.stringify(await api('me/export', 'POST', { confirm: true }))], {
                    type: 'application/json',
                  }),
                )
                link.download = 'profile.json'
                link.click()
                setTimeout(() => URL.revokeObjectURL(link.href), 2000)
              })
            }
          >
            {t('Export profile', 'تصدير الملف')}
          </button>
          {me.role === 'member' && (
            <button
              onClick={() =>
                run(async () => {
                  if (
                    confirm(t('Request account deletion and sign out?', 'طلب حذف الحساب وتسجيل الخروج؟'))
                  )
                    await api('me/delete-request', 'POST', { confirm: true })
                })
              }
            >
              {t('Request deletion', 'طلب الحذف')}
            </button>
          )}
          <button
            onClick={() =>
              run(async () => {
                await api('auth/sign-out', 'POST', {})
                set(null)
                location.replace(ar ? '/ar/' : '/')
              })
            }
          >
            {t('Sign out', 'خروج')}
          </button>
            </div>
          </section>
        </>
      )}
      <p role="status">{message}</p>
    </div>
  )
}

function Profile({
  me,
  ar,
  run,
}: {
  me: ProfileData
  ar: boolean
  run: (fn: () => Promise<unknown>) => void
}) {
  const [avatars, set] = useState<Avatar[]>([])
  const [failed, fail] = useState(false)
  useEffect(() => {
    api<Avatar[]>('avatars')
      .then(set)
      .catch(() => set([]))
  }, [])
  const current = avatars.find((x) => x.id === me.avatar_id)
  const patch = (data: unknown) => run(() => api('me/profile', 'PATCH', data))
  return (
    <>
      <div className="space-id">
        {current && !failed ? (
          <img
            width="48"
            height="48"
            alt={current.label[ar ? 'ar' : 'en']}
            src={current.src}
            onError={() => fail(true)}
          />
        ) : (
          <span className="space-id-fallback" aria-hidden />
        )}
        <strong>{me.alias}</strong>
      </div>
      <label className="space-field">
        {ar ? 'الاسم العام' : 'Public alias'}
        <input
          defaultValue={me.alias}
          maxLength={40}
          onBlur={(e) => {
            if (e.target.value !== me.alias) patch({ alias: e.target.value })
          }}
        />
      </label>
      <details className="space-picker">
        <summary>{ar ? 'غيّر الأفاتار' : 'Change avatar'}</summary>
        <div className="avatars">
          {avatars.map((x) => (
            <button
              key={x.id}
              aria-pressed={x.id === me.avatar_id}
              onClick={() => {
                fail(false)
                patch({ avatar_id: x.id })
              }}
            >
              <img src={x.src} alt={x.label[ar ? 'ar' : 'en']} width="72" height="72" />
            </button>
          ))}
        </div>
      </details>
    </>
  )
}
export function Community({ id, ar }: { id: string; ar: boolean }) {
  const [rows, set] = useState<{ id: string; alias: string; body: string }[]>([]),
    [message, status] = useState('')
  useEffect(() => {
    api<typeof rows>('submissions?target=' + id)
      .then(set)
      .catch(() => set([]))
  }, [id])
  function act(path: string, method: string, data: unknown) {
    api(path, method, data)
      .then((x) => status(x.state ? (ar ? 'بانتظار المراجعة' : 'Pending review') : ar ? 'تم' : 'Saved'))
      .catch(() => status(ar ? 'سجّل الدخول وتحقق من البيانات' : 'Sign in and check the details'))
  }
  return (
    <section>
      <div className="actions">
        {['like', 'useful', 'inspiring', 'remove'].map((kind, i) => (
          <button
            key={kind}
            onClick={() => act('me/reactions/' + id, i === 3 ? 'DELETE' : 'PUT', { kind })}
          >
            {ar ? ['إعجاب', 'مفيد', 'ملهم', 'إزالة'][i] : kind}
          </button>
        ))}
        <button onClick={() => act('me/saves/' + id, 'PUT', {})}>
          {ar ? 'حفظ في الحساب' : 'Save to account'}
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          act('submissions', 'POST', {
            target: id,
            kind: 'experience',
            body: new FormData(e.currentTarget).get('body'),
          })
        }}
      >
        <label>
          {ar ? 'تجربتك' : 'Your experience'}
          <textarea name="body" required minLength={3} maxLength={1500} />
        </label>
        <button>{ar ? 'إرسال للمراجعة' : 'Submit for review'}</button>
      </form>
      <p role="status">{message}</p>
      {rows.map((x) => (
        <p key={x.id}>
          {x.alias} · {x.body}{' '}
          <button
            onClick={() => {
              const reason = prompt(ar ? 'سبب البلاغ' : 'Report reason')
              if (reason) act('submissions/' + x.id + '/reports', 'POST', { reason })
            }}
          >
            {ar ? 'إبلاغ' : 'Report'}
          </button>
        </p>
      ))}
    </section>
  )
}
