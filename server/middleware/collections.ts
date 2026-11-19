import { parseURL } from 'ufo'

// The store has no page listing its collections, the Collections menu item opens a panel instead.
// Links to `/collections` from Shopify, like menus or emails, land on every product of the market.
export default defineEventHandler((event) => {
  const { pathname, search } = parseURL(event.path)
  const match = pathname.match(/^(?:\/([^/]+))?\/collections\/?$/)

  if (!match) return

  const [, market] = match

  if (market && !getMarketCodes().has(market)) return

  return sendRedirect(event, `${market ? `/${market}` : ''}/collections/all${search}`, 301)
})
