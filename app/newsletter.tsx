import { useEffect, useState } from 'react'
import { api } from './account'
export default function Newsletter({ ar, compact = false }: { ar: boolean; compact?: boolean }) {
  const [ready, enable] = useState(false),
    [busy, lock] = useState(false),
    [done, finish] = useState(false)
  const Heading = compact ? 'h2' : 'h1'
  const t = (a: string, b: string) => (ar ? b : a)
  const [message, status] = useState(''),
    [link, set] = useState({ token: '', purpose: '' })
  useEffect(() => {
    api<{ enabled: boolean }>('newsletter')
      .then((x) => enable(x.enabled))
      .catch(() => enable(false))
    if (compact) return
    function readLink() {
      const params = new URLSearchParams(location.hash.slice(1))
      if (!params.has('token')) return
      status('')
      finish(false)
      set({ token: params.get('token') || '', purpose: params.get('purpose') || '' })
    }
    const id = requestAnimationFrame(readLink)
    window.addEventListener('hashchange', readLink)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('hashchange', readLink)
    }
  }, [compact])
  const { token, purpose } = link
  useEffect(() => {
    if (token) history.replaceState({}, '', location.pathname)
  }, [token])
  if (compact && !ready) return null
  const stop = purpose === 'unsubscribe',
    confirm = purpose === 'confirm'
  return (
    <section className="booking">
      <Heading>{t('Email preferences', 'تفضيلات البريد')}</Heading>
      {!token && !ready && (
        <p>{t('Email delivery is not active yet.', 'إرسال البريد غير متاح حاليًا.')}</p>
      )}
      {(!done || !token) && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            lock(true)
            const fields = Object.fromEntries(new FormData(e.currentTarget))
            try {
              await api(
                stop
                  ? 'newsletter/unsubscribe'
                  : confirm
                    ? 'newsletter/confirm'
                    : token
                      ? 'preferences'
                      : 'newsletter',
                'POST',
                {
                  ...fields,
                  token,
                  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                  locale: ar ? 'ar' : 'en',
                },
              )
              finish(true)
              status(
                stop
                  ? t('Unsubscribed', 'تم الإلغاء')
                  : token
                    ? t('Confirmed', 'تم التأكيد')
                    : t('Check your inbox', 'راجع بريدك'),
              )
            } catch {
              status(
                t(
                  'Unavailable or expired link. Request a new link later.',
                  'الخدمة غير متاحة أو الرابط منتهي. اطلب رابط جديد لاحقًا.',
                ),
              )
            } finally {
              lock(false)
            }
          }}
        >
          {!token && (
            <label>
              {t('Email', 'البريد الإلكتروني')}
              <input required name="email" type="email" autoComplete="email" />
            </label>
          )}
          {!stop &&
            !confirm &&
            ['news', 'offers'].map((topic, i) => (
              <label key={topic}>
                {i ? t('Offers', 'العروض') : t('News', 'الأخبار')}
                <select name={topic}>
                  <option value="off">{t('Off', 'إيقاف')}</option>
                  <option value="daily">{t('Daily', 'يومي')}</option>
                  <option value="weekly">{t('Weekly', 'أسبوعي')}</option>
                </select>
              </label>
            ))}
          <button className="primary" disabled={busy || (!ready && !stop)}>
            {!token
              ? done
                ? t('Resend', 'إعادة الإرسال')
                : t('Request confirmation', 'طلب التأكيد')
              : stop
                ? t('Unsubscribe', 'إلغاء الاشتراك')
                : t('Confirm', 'تأكيد')}
          </button>
        </form>
      )}
      <p role="status">{message}</p>
    </section>
  )
}
