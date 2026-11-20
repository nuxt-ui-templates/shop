// The homepage and catalog pages are the same HTML for every visitor. On Vercel, they're ISR pages rendered again every
// hour, see `nuxt.config.ts`. Elsewhere, the CDN keeps them for a minute and refreshes them in the background.
// The TTL is set here rather than in `routeRules`, which Vercel applies at the edge to every response of a path, the
// error pages included
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    if (event.method !== 'GET' && event.method !== 'HEAD') return
    if (!isCachedPage(event.path.split('?')[0]!)) return

    // Nothing rendered here may depend on the visitor: the cart, the customer session and the market cookie are read
    // in the browser instead
    delete event.node.req.headers.cookie
    event.context.cached = true

    if (!getRouteRules(event).isr) {
      setResponseHeader(event, 'cache-control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=3600')
    }
  })

  // A cached page sets no cookie, it would reach every visitor
  nitroApp.hooks.hook('beforeResponse', (event) => {
    if (event.context.cached) removeResponseHeader(event, 'set-cookie')
  })

  // Nitro's error handler only replaces the header above on a 404, so an error a page rethrows from Shopify, like a 429,
  // would be cached too. ISR never stores them: a render that ends in another status than 200, a redirect, 404 or 410
  // keeps the previous page and is retried 30 seconds later
  nitroApp.hooks.hook('error', (error, { event }) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500

    if (event && status >= 400) setResponseHeader(event, 'cache-control', 'no-store')
  })
})
