// The homepage and catalog pages are the same HTML for every visitor. On Vercel, they're ISR pages rendered again every
// hour, see `routeRules`. Elsewhere, the CDN keeps them for a minute and refreshes them in the background.
// The TTL is set here rather than in `routeRules`, which Vercel applies at the edge to every response of a path, the
// error pages included
const CACHEABLE = /^(?:\/[a-z]{2}-[a-z]{2})?(?:\/(?:products|collections|pages|policies|blogs)(?:[/?]|$)|\/?(?:\?|$))/

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    if (event.method !== 'GET' && event.method !== 'HEAD') return

    const { isr } = getRouteRules(event)

    if (!isr && !CACHEABLE.test(event.path)) return

    // Nothing rendered here may depend on the visitor: the cart, the customer session and the market cookie are read
    // in the browser instead
    delete event.node.req.headers.cookie
    event.context.cached = true

    if (!isr) setResponseHeader(event, 'cache-control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=3600')
  })

  // Nitro's error handler only replaces the header above on a 404, so a page that failed to render would be cached too
  nitroApp.hooks.hook('error', (error, { event }) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500

    if (event && status >= 500) setResponseHeader(event, 'cache-control', 'no-store')
  })
})
