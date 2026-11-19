import { addCacheTag } from '@vercel/functions'

// The homepage and catalog pages are the same HTML for every visitor. On Vercel with a webhook secret, they're ISR
// pages purged by the Shopify webhooks, see `modules/cache.ts`. Elsewhere, the CDN keeps them for a minute and
// refreshes them in the background.
// The TTL is set here rather than in `routeRules`, which Vercel applies at the edge to every response of a path, the
// error pages included
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', async (event) => {
    if (event.method !== 'GET' && event.method !== 'HEAD') return

    const pathname = event.path.split('?')[0]!

    if (!isCachedPage(pathname)) return

    // Nothing rendered here may depend on the visitor: the cart, the customer session and the market cookie are read
    // in the browser instead
    delete event.node.req.headers.cookie

    event.context.cacheTags = new Set(getPageCacheTags(pathname))

    // Tagged now, so redirects and error pages that never reach the renderer can be purged too
    await addCacheTag(limitCacheTags(event.context.cacheTags))

    if (!getRouteRules(event).isr) {
      setResponseHeader(event, 'cache-control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=3600')
    }
  })

  nitroApp.hooks.hook('render:response', async (response, { event }) => {
    const tags = event.context.cacheTags

    if (!tags) return

    if (typeof response.body === 'string') {
      for (const tag of getLinkedProductTags(response.body)) tags.add(tag)
    }

    const list = limitCacheTags(tags)

    // The header tags the CDN cache, `addCacheTag` the ISR cache, which never reads the response headers
    response.headers = { ...response.headers, 'vercel-cache-tag': list.join(',') }

    await addCacheTag(list)
  })

  // A cached page sets no cookie, it would reach every visitor
  nitroApp.hooks.hook('beforeResponse', (event) => {
    if (event.context.cacheTags) removeResponseHeader(event, 'set-cookie')
  })

  // Nitro's error handler only replaces the header above on a 404, so an error a page rethrows from Shopify, like a 429,
  // would be cached too. ISR never stores them: a render that ends in another status than 200, a redirect, 404 or 410
  // keeps the previous page and is retried 30 seconds later
  nitroApp.hooks.hook('error', (error, { event }) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500

    if (event && status >= 400) setResponseHeader(event, 'cache-control', 'no-store')
  })
})
