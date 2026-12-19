import MiniSearch from 'minisearch'
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[ً-ٟـ]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/^(وال|لل|ال|و(?=ا))(?=[ء-ي]{4})/, '')
    .replace(/ى/g, 'ي')
    .trim()
const synonyms: Record<string, string> = {
  translate: 'سماعات السماعات ترجمة headphones earbuds',
  claude: 'كلود',
  chatgpt: 'شات جي بي تي',
  gemini: 'جيميني',
  obsidian: 'اوبسيديان',
  command: 'تيليجرام',
}
type Doc = { id: string; title: string; summary: string; kind: string }
export function createSearch(items: Doc[]) {
  const index = new MiniSearch({ fields: ['title', 'aliases', 'summary'], processTerm: normalize })
  index.addAll(items.map((x) => ({ ...x, aliases: synonyms[x.id] || '' })))
  return (query: string) => {
    const q = normalize(query).replace(/^(فين |بتاع |where is |the )+/g, '')
    if (!q) return []
    const exact = items.filter((x) => x.kind === 'faqs' && normalize(x.title) === q)
    return exact.length
      ? exact.map((x) => x.id)
      : index
          .search(q, {
            boost: { title: 4, aliases: 3 },
            prefix: (term) => term.length >= 4,
            fuzzy: (term) => (term.length >= 5 ? 1 : false),
          })
          .map((x) => String(x.id))
  }
}
