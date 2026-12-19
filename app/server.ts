import { calendarLink } from '../lib/integrations/booking'
import { archive } from '../lib/integrations/news'
import { defaults } from '../lib/content/studio'
import { env } from 'cloudflare:workers'
import { seed } from './data'
import { catalog } from '../lib/content/catalog'
export const db = () => env.DB!
export async function state(ar = false) {
  const { localized, epoch } = await catalog(db())
  const items = localized(ar ? 'ar' : 'en')
  const settings = await db()
    .prepare(
      "SELECT draft_json FROM settings_live JOIN settings_history USING(key,seq) WHERE key='site'",
    )
    .first<string>('draft_json')
  return {
    calendar: calendarLink(env as Parameters<typeof calendarLink>[0]),
    news: archive(items, ar),
    data: {
      ...seed,
      ...(settings ? (JSON.parse(settings) as typeof defaults) : defaults),
      items,
    },
    ar,
    owner: false,
    email: '',
    subscribed: false,
    rev: epoch,
    mail: false,
  }
}
