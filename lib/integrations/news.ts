import { XMLParser, XMLValidator } from 'fast-xml-parser'
import { download, importDraft, digest } from './imports'
import { problem } from '../content/store'
export async function pull(db: D1Database, feed: string, hosts: string[], transport: typeof fetch) {
  const xml = await download(
    feed,
    hosts,
    transport,
    /^(?:application\/(?:rss\+|atom\+)?xml|text\/xml)\b/i,
  )
  if (
    /<!DOCTYPE|<!ENTITY|<xi:include|<\?xml-stylesheet/i.test(xml) ||
    XMLValidator.validate(xml) !== true
  )
    throw problem(422)
  const result = new XMLParser({
    ignoreAttributes: false,
    processEntities: false,
    parseTagValue: false,
    maxNestedTags: 32,
  }).parse(xml)
  const entries = result.rss?.channel?.item || result.feed?.entry || []
  let count = 0
  for (const item of [entries].flat().slice(0, 12)) {
    const raw = item.link?.['@_href'] || item.link
    const date = Math.floor(Date.parse(item.pubDate || item.published || item.updated) / 1000)
    const title = item.title?.['#text'] || item.title
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.length > 180 ||
      /[<>]/.test(title) ||
      !date ||
      date < 0 ||
      date > Date.now() / 1000 ||
      typeof raw !== 'string'
    )
      continue
    try {
      await importDraft(db, 'feeds', raw, await digest(raw), hosts, { date, title })
      count++
    } catch (e) {
      if (
        (e as { status?: number; name?: string }).status !== 422 &&
        (e as { status?: number; name?: string }).name !== 'ZodError'
      )
        throw e
    }
  }
  return count
}
export async function scheduledNews(
  env: Cloudflare.Env & { FEEDS_ENABLED?: string; FEED_URLS?: string; FEED_HOSTS?: string },
) {
  if (env.FEEDS_ENABLED !== 'true' || !env.FEED_URLS || !env.FEED_HOSTS) return
  for (const url of env.FEED_URLS.split(',').slice(0, 4)) {
    try {
      await pull(env.DB!, url, env.FEED_HOSTS.split(','), fetch)
    } catch {
      console.warn('feed_unavailable')
    }
  }
}
export function archive(
  items: {
    kind: string
    id: string
    title?: string
    ar?: string
    url?: string
    sourceDate?: number
    breakingUntil?: number
  }[],
  ar: boolean,
  now = Date.now() / 1000,
) {
  return items
    .filter((x) => x.kind === 'news' && x.sourceDate && x.url)
    .sort((a, b) => b.sourceDate! - a.sourceDate!)
    .map((x) => ({
      id: x.id,
      title: ar ? x.ar : x.title,
      source: new URL(x.url!).hostname,
      url: x.url,
      date: new Date(x.sourceDate! * 1000).toISOString().slice(0, 10),
      until: x.breakingUntil || 0,
      breaking: (x.breakingUntil || 0) > now,
    }))
}
