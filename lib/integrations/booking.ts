export function calendarLink(options: { BOOKING_ENABLED?: string; CAL_EVENT_URL?: string }) {
  if (options.BOOKING_ENABLED !== 'true' || !options.CAL_EVENT_URL) return null
  return /^https:\/\/cal\.com\/[a-z0-9-]+\/[a-z0-9-]+$/.test(options.CAL_EVENT_URL)
    ? options.CAL_EVENT_URL
    : null
}
export function showTime(instant: number, zone: string, locale = 'en') {
  return new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: 'numeric',
    timeZoneName: 'short',
  }).format(instant)
}
