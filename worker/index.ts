import { drain } from '../lib/operations'
import { authorize } from '../lib/auth/provider'
import { scheduledNews } from '../lib/integrations/news'
import { privateRoute } from '../lib/private'
import { publicRoute } from '../lib/content/routes'
import { v1Route } from '../lib/v1'
import { seedLocal } from '../lib/local-seed'
import handler from 'vinext/server/fetch-handler'
import { runWithConnectorBinding } from '../lib/connector-context'
import type { ConnectorBinding } from '../lib/connector-contract.mjs'

const worker = {
  scheduled(_: ScheduledController, env: Cloudflare.Env, ctx: ExecutionContext) {
    ctx.waitUntil(Promise.all([scheduledNews(env), drain(env.DB!)]))
  },
  async fetch(
    request: Request,
    env: Cloudflare.Env,
    ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>,
  ) {
    const area = new URL(request.url).pathname.match(/^\/(?:ar\/)?(academy|store)\/?$/)?.[1]
    if (area === 'store') {
      const settings = env as Cloudflare.Env & { ACADEMY_ENABLED?: string; STORE_ENABLED?: string }
      if (settings.STORE_ENABLED !== 'true' || !(await authorize(request, env).catch(() => null)))
        return new Response(null, { status: 404, headers: { 'Cache-Control': 'private,no-store' } })
    }
    const host = new URL(request.url).hostname
    if ((host === '127.0.0.1' || host === 'localhost') && env.DB) await seedLocal(env.DB)
    const platform = v1Route(request, env)
    if (platform) return platform
    const restricted = privateRoute(request, env)
    if (restricted) return restricted
    if (request.method === 'GET' || request.method === 'HEAD') {
      const response = await publicRoute(env.DB!, new URL(request.url))
      if (response) return response
    }
    let binding = ctx.props?.CONNECTORS
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS
      const expiresAt = Date.now() + 60_000
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: 'request_context_expired' }
          return preview.getContext?.() ?? { status: 'binding_unavailable' }
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return {
              status: 'request_context_expired',
              message: 'This request has expired. Please try again.',
            }
          }
          return preview.invoke(connectorId, actionName, args)
        },
      }
    }
    const url = new URL(request.url)
    const ar = url.pathname.startsWith('/ar/') || url.searchParams.get('lang') === 'ar'
    if (url.pathname === '/ar/') {
      url.pathname = '/ar'
      request = new Request(url, request)
    }
    const response = await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx))
    if (/^\/(ar\/)?(account|studio|preferences|academy|store)$/.test(url.pathname)) {
      response.headers.set('Cache-Control', 'private,no-store')
      response.headers.set('X-Robots-Tag', 'noindex')
    }
    if (ar && response.headers.get('content-type')?.includes('text/html')) {
      return new HTMLRewriter()
        .on('html', {
          element(el) {
            el.setAttribute('lang', 'ar').setAttribute('dir', 'rtl')
          },
        })
        .transform(response)
    }
    return response
  },
}

async function stagingGate(request: Request, env: Cloudflare.Env & { STAGING_LOCK?: string }) {
  const lock = env.STAGING_LOCK
  if (!lock) return null
  const url = new URL(request.url)
  const cookies = request.headers.get('cookie') || ''
  const authed = cookies.split(';').some((part) => part.trim() === 'staging=' + lock)
  if (url.pathname === '/__staging' && request.method === 'POST') {
    const form = await request.formData()
    if (String(form.get('key') || '') === lock)
      return new Response(null, {
        status: 303,
        headers: {
          Location: '/',
          'Set-Cookie': 'staging=' + lock + '; Path=/; HttpOnly; Secure; SameSite=Lax',
          'Cache-Control': 'no-store',
        },
      })
    return new Response('Denied', { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }
  if (authed) return null
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Sam Sherif staging</title><body style="background:#0b0a0c;color:#fff;font:16px sans-serif;padding:12vh 8%"><h1>Private staging</h1><form method="post" action="/__staging"><input name="key" type="password" autocomplete="current-password" required><button>Enter</button></form></body>',
    {
      status: 401,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex,nofollow',
      },
    },
  )
}

const service = {
  scheduled: worker.scheduled,
  async fetch(...args: Parameters<typeof worker.fetch>) {
    const start = Date.now()
    const requestId = crypto.randomUUID()
    try {
      const gated = await stagingGate(args[0], args[1] as Cloudflare.Env & { STAGING_LOCK?: string })
      if (gated) return gated
      const response = await worker.fetch(...args)
      const result = new Response(response.body, response)
      result.headers.set('X-Content-Type-Options', 'nosniff')
      result.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
      result.headers.set(
        'Content-Security-Policy',
        "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; frame-src https://cal.com; form-action 'self' https://accounts.google.com",
      )
      result.headers.set('X-Request-ID', requestId)
      if (result.status >= 500 || Date.now() - start > 2500)
        console.warn(JSON.stringify({ requestId, status: result.status, ms: Date.now() - start }))
      return result
    } catch {
      console.error(JSON.stringify({ requestId, status: 503 }))
      return Response.json(
        { error: 'unavailable', requestId },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
  },
}
export default service
