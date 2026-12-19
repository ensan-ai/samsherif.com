// No approved Meet identity proof. Calendar availability cannot substitute for presence.
export const dynamic = 'force-dynamic'
export function GET() {
  return Response.json({ kind: 'unknown', expiresAt: 0 }, { headers: { 'Cache-Control': 'no-store' } })
}
