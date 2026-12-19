import { state } from '../../server'
import { archive } from '../../../lib/integrations/news'
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  const ar = new URL(req.url).searchParams.get('locale') === 'ar'
  return Response.json(
    { items: archive((await state(ar)).data.items, ar), updated: 0 },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
