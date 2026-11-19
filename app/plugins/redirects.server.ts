// Shopify's URL redirects are saved without a market prefix, so `/de-de/products/old-handle` finds none and 404s.
// When the lookup of `@nuxtjs/shopify` misses, this one tries the path without its prefix and keeps the visitor's market
export default defineNuxtPlugin(() => {
  const shopify = useRequestEvent()?.context._shopify
  const redirect = shopify?.redirect

  if (!shopify || !redirect) return

  const { locales, defaultLocale } = useRuntimeConfig().public.i18n
  const prefixes = new Set(locales.map(locale => (locale as { code: string }).code).filter(code => code !== defaultLocale))
  const storefront = useStorefront()
  const url = useRequestURL()

  shopify.redirect = async (event) => {
    const response = await redirect(event)

    if (response) return response

    const [, prefix, ...segments] = url.pathname.split('/')

    if (!prefix || !prefixes.has(prefix.toLowerCase()) || !segments.some(Boolean)) return null

    const path = `/${segments.join('/')}`.replace(/\/+$/, '').toLowerCase()

    const { data } = await storefront.request(`#graphql
      query UrlRedirect($query: String) {
        urlRedirects(first: 1, query: $query) {
          nodes {
            target
          }
        }
      }
    `, { variables: { query: `path:${path}` } }).catch(() => ({ data: undefined }))

    const target = data?.urlRedirects.nodes[0]?.target

    if (!target) return null

    // A target on another site stays as it is, a path on this one gets the market prefix back
    const location = new URL(target.startsWith('/') ? `/${prefix}${target}` : target, url.origin)

    for (const [key, value] of url.searchParams) location.searchParams.append(key, value)

    return new Response(null, {
      status: 301,
      headers: { location: location.origin === url.origin ? `${location.pathname}${location.search}` : location.href }
    })
  }
})
