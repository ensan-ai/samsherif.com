import Site from './site'
import { state } from './server'
import { pages } from './data'
import { notFound } from 'next/navigation'
import { cache } from 'react'
const current = cache(state)
const origin = 'https://samsherif.com'
type Props = {
  params?: Promise<{ section?: string; slug?: string }>
  searchParams?: Promise<{ lang?: string }>
}
async function resolve({ params, searchParams }: Props) {
  const { section = 'home', slug } = (await params) || {}
  const ar = (await searchParams)?.lang === 'ar' || section === 'ar'
  const page = section === 'ar' ? 'home' : section
  const initial = await current(ar)
  if (page === 'academy' && slug === 'preview') {
    return { ar, page: 'academy-preview', initial, item: undefined }
  }
  const item = slug ? initial.data.items.find((x) => x.path === '/' + page + '/' + slug) : undefined
  if (
    slug
      ? !item
      : !pages.includes(page) &&
        ![
          'resources',
          'reels',
          'work-with-me',
          'account',
          'studio',
          'preferences',
          'privacy',
          'academy',
          'store',
          'community',
          'connect',
        ].includes(page)
  )
    notFound()
  return { ar, page, initial, item }
}
export async function generateMetadata(props: Props) {
  const { item, ar, page } = await resolve(props)
  if (
    page === 'account' ||
    page === 'studio' ||
    page === 'preferences' ||
    page === 'academy' ||
    page === 'store'
  )
    return { robots: { index: false, follow: false } }
  const path = item?.path || '/' + (page === 'home' ? '' : page)
  const title = item
    ? (ar ? item.ar : item.title) + ' · Sam Sherif'
      : page === 'games'
      ? ar
        ? 'ألعاب البرمجة · سام شريف'
        : 'Sam Sherif Games'
      : page === 'privacy'
        ? ar
          ? 'الخصوصية · سام شريف'
          : 'Privacy · Sam Sherif'
      : 'Sam Sherif — AI Solutions Engineer'
  const description = item
    ? ar
      ? item.arDesc
      : item.desc
      : page === 'games'
      ? ar
        ? 'اختار باك وحل ٣ تحديات ونزّل كود مشروعك.'
        : 'Pick a pack, solve three challenges and download your project.'
      : page === 'privacy'
        ? ar
          ? 'إزاي موقع سام شريف بيتعامل مع الحساب والبحث والتواصل.'
          : 'How the Sam Sherif site handles accounts, search and contact.'
      : ar
        ? 'أدوات ومشاريع سام شريف'
        : 'Tools and projects by Sam Sherif'
  return {
    title,
    description,
    alternates: {
      canonical: origin + (ar ? '/ar' : '') + path,
      languages: {
        ...(!item || item.en ? { en: origin + path } : {}),
        ...(!item || item.ar ? { ar: origin + '/ar' + path } : {}),
      },
    },
    openGraph: {
      title,
      description,
      images: [
        origin +
          (page === 'about' || (item?.id === 'sam' && item.image === '/f1.webp')
            ? '/identity/studio-portrait.webp'
            : item?.image || '/identity/glass-emblem.webp'),
      ],
    },
  }
}
export default async function Page(props: Props) {
  const { initial, page, item, ar } = await resolve(props)
  const schema = item
    ? {
        '@type': 'Article',
        headline: ar ? item.ar : item.title,
        description: ar ? item.arDesc : item.desc,
      }
    : { '@type': 'Person', name: 'Sam Sherif', url: origin }
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({ '@context': 'https://schema.org', ...schema }).replaceAll(
            '<',
            '\\u003c',
          ),
        }}
      />
      <Site page={page} initial={initial} detail={item?.id} />
    </>
  )
}
