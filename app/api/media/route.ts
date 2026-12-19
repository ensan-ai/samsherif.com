// Legacy bucket keys have no release or entitlement record.
export function GET() {
  return new Response(null, { status: 404 })
}
export function POST() {
  return new Response(null, { status: 403 })
}
