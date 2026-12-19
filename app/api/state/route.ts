import { state } from '../../server'
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  return Response.json(await state(new URL(req.url).searchParams.get('lang') === 'ar'), {
    headers: { 'Cache-Control': 'private,no-store' },
  })
}
export function POST() {
  return Response.json({ error: 'disabled' }, { status: 403 })
}
