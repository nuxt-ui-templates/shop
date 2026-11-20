// The homepage of each market and the catalog look the same for every visitor, so the CDN caches them. The cart and
// the customer load in the browser there. The market prefix of these sections is loose like their `/*/products/**`
// ISR rules in `nuxt.config.ts`, which would take one rule per market and section otherwise. A URL with an unknown
// prefix renders the 404 page
const SECTION = /^(?:\/(?!api\/|_)[^/]+)?\/(?:products|collections|pages|policies|blogs)(?:\/|$)/

export const isCachedPage = (pathname: string) => pathname === '/'
  || getMarketCodes().has(pathname.slice(1).replace(/\/$/, ''))
  || SECTION.test(pathname)
