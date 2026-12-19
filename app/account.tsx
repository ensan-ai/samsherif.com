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
  if (!rank) return null
  return (
    <section>
      <h2>{ar ? 'مساحتي' : 'My Space'}</h2>
      <p>
        {rank.tier} · {rank.xp} XP · {rank.mastered}/200
      </p>
      <a href={ar ? '/ar/games' : '/games'}>{ar ? 'كمّل التحدي' : 'Resume the challenge'}</a>
      <a href={ar ? '/ar/academy' : '/academy'}>{ar ? 'المعمل' : 'The Lab'}</a>
    </section>
  )
}
export default function Account({ ar, standalone }: { ar: boolean; standalone?: boolean }) {
  const Heading = standalone ? 'h1' : 'h2'
  const t = (a: string, b: string) => (ar ? b : a)
  const [me, set] = useState<ProfileData | null>(),
    [message, status] = useState('')
  const refresh = () =>
    api<ProfileData>('me')
      .then(set)
      .catch(() => set(null))
  useEffect(() => {
    refresh()
  }, [])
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
  return (
    <div className="account">
      <Heading>{t('Your account', 'حسابك')}</Heading>
      {me === undefined ? (
        '…'
      ) : !me ? (
        <button
          className="primary"
          onClick={() =>
            run(async () => {
              const result = await api('auth/sign-in/social', 'POST', {
                provider: 'google',
                callbackURL: ar ? '/ar/account' : '/account',
              })
              if (new URL(result.url).origin !== 'https://accounts.google.com') throw Error()
              location.assign(result.url)
            })
          }
        >
          {t('Continue with Google', 'الدخول بحساب جوجل')}
        </button>
      ) : (
        <>
          <Profile me={me} ar={ar} run={run} />
          <Space ar={ar} />
          {me.role !== 'member' && <Link href="/studio">Studio</Link>}
          <button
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
          {me.saves.map((id: string) => (
            <a key={id} href={(ar ? '/ar' : '') + '/?item=' + encodeURIComponent(id)}>
              {id}
            </a>
          ))}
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
      <div>
        {current && !failed ? (
          <img
            width="48"
            height="48"
            alt={current.label[ar ? 'ar' : 'en']}
            src={current.src}
            onError={() => fail(true)}
          />
        ) : (
          <span aria-hidden>◯</span>
        )}{' '}
        {me.alias}
      </div>
      <label>
        {ar ? 'الاسم العام' : 'Public alias'}
        <input
          defaultValue={me.alias}
          maxLength={40}
          onBlur={(e) => {
            if (e.target.value !== me.alias) patch({ alias: e.target.value })
          }}
        />
      </label>
      <details>
        <summary>{ar ? 'اختر صورتك' : 'Choose avatar'}</summary>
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
