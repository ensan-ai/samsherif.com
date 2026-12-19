import { env } from 'cloudflare:workers'
import { readMedia } from '../../../lib/content/media'
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  return readMedia(env.DB!, env.BUCKET!, new URL(req.url).searchParams.get('id') || '')
}
export function POST() {
  return new Response(null, { status: 403 })
}
