export const dynamic = 'force-dynamic'
import Page, { generateMetadata as meta } from '../../../render'
const arabic = (props: Parameters<typeof Page>[0]) => ({
  ...props,
  searchParams: Promise.resolve({ lang: 'ar' }),
})
export const generateMetadata = (props: Parameters<typeof Page>[0]) => meta(arabic(props))
export default function Arabic(props: Parameters<typeof Page>[0]) {
  return Page(arabic(props))
}
