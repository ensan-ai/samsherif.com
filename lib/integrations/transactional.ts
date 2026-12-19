import type { Inbox } from './consent'
import { problem } from '../content/store'
type MailConfig = {
  TRANSACTIONAL_ENABLED?: string
  PUBLIC_ORIGIN?: string
  TRANSACTIONAL_MAIL?: {
    send: (message: { to: string; subject: string; text: string }) => Promise<void>
  }
}
export function mailAdapter(env: MailConfig, locale: string): Inbox | undefined {
  const channel = env.TRANSACTIONAL_MAIL,
    origin = env.PUBLIC_ORIGIN
  if (
    !channel ||
    env.TRANSACTIONAL_ENABLED !== 'true' ||
    !origin ||
    !/^https:\/\/[a-z0-9.-]+$/.test(origin)
  )
    return
  const ar = locale === 'ar'
  return async ({ email, purpose, token }) => {
    const subject =
      purpose === 'manage'
        ? ar
          ? 'إدارة تفضيلات البريد'
          : 'Manage email preferences'
        : purpose === 'confirm'
          ? ar
            ? 'تأكيد اشتراك البريد'
            : 'Confirm email subscription'
          : ar
            ? 'إلغاء الاشتراك'
            : 'Unsubscribe'
    const link = origin + (ar ? '/ar' : '') + '/preferences#' + new URLSearchParams({ purpose, token })
    const text =
      subject +
      '\n' +
      link +
      '\n' +
      (ar ? 'لو ما طلبتش الرسالة دي تجاهلها.' : 'If you did not request this message, ignore it.')
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        channel.send({ to: email, subject, text }),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(problem(503)), 5000)
        }),
      ])
    } finally {
      clearTimeout(timer)
    }
  }
}
