import { authorize } from '../lib/auth/provider'
import { scheduledNews } from '../lib/integrations/news'
import { privateRoute } from '../lib/private'
import { publicRoute } from '../lib/content/routes'
import handler from 'vinext/server/fetch-handler'
import { runWithConnectorBinding } from '../lib/connector-context'
import type { ConnectorBinding } from '../lib/connector-contract.mjs'

const worker = {
  scheduled(_: ScheduledController, env: Cloudflare.Env, ctx: ExecutionContext) {
    ctx.waitUntil(scheduledNews(env))
  },
  async fetch(
    request: Request,
    env: Cloudflare.Env,
    ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>,
  ) {
    const area = new URL(request.url).pathname.match(/^\/(?:ar\/)?(academy|store)\/?$/)?.[1]
    if (area) {
      const settings = env as Cloudflare.Env & { ACADEMY_ENABLED?: string; STORE_ENABLED?: string }
      if (
        (area === 'academy' ? settings.ACADEMY_ENABLED : settings.STORE_ENABLED) !== 'true' ||
        !(await authorize(request, env).catch(() => null))
      )
        return new Response(null, { status: 404, headers: { 'Cache-Control': 'private,no-store' } })
    }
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

export default worker
