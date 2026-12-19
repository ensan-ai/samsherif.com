import { useEffect, useState } from 'react'
import { api } from './account'
export default function Newsletter({ ar }: { ar: boolean }) {
  const t = (a: string, b: string) => (ar ? b : a)
  const [message, status] = useState(''),
    [link, set] = useState({ token: '', purpose: '' })
  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1))
    const id = requestAnimationFrame(() =>
      set({ token: params.get('token') || '', purpose: params.get('purpose') || '' }),
    )
    if (location.hash) history.replaceState({}, '', location.pathname)
    return () => cancelAnimationFrame(id)
  }, [])
  const { token, purpose } = link
  const stop = purpose === 'unsubscribe',
    confirm = purpose === 'confirm'
  return (
    <section className="booking">
      <h1>{t('Email preferences', 'تفضيلات البريد')}</h1>
      {!token && <p>{t('Email delivery is not active yet.', 'إرسال البريد غير متاح حاليًا.')}</p>}
      <form
        onSubmit={async (e) => {
          e.preventDefault()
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
        <button className="primary" disabled={!token}>
          {stop ? t('Unsubscribe', 'إلغاء الاشتراك') : t('Confirm', 'تأكيد')}
        </button>
      </form>
      <p role="status">{message}</p>
    </section>
  )
}
