import { getCache, invalidateByTag } from '@vercel/functions'

// The homepage of each market and the catalog look the same for every visitor, so the CDN caches them. The cart and
// the customer load in the browser there. The market prefix of these sections is loose like their `/*/products/**`
// ISR rules in `modules/cache.ts`, which would take one rule per market and section otherwise. A URL with an unknown
// prefix renders the 404 page
const SECTION = /^(?:\/(?!api\/|_)[^/]+)?\/(products|collections|pages|policies|blogs)(?=\/|$)(?:\/([^/]+))?(?:\/([^/]+))?/

// A cached page has at most 128 tags
const MAX_TAGS = 128

const isMarketHome = (pathname: string) => pathname === '/' || getMarketCodes().has(pathname.slice(1).replace(/\/$/, ''))

export const isCachedPage = (pathname: string) => isMarketHome(pathname) || SECTION.test(pathname)

// The tags a page gets from its URL alone, so the 404 of a product that doesn't exist yet is purged when it's created
export const getPageCacheTags = (pathname: string) => {
  if (isMarketHome(pathname)) return ['all', 'products-index', 'collections-index']

  const [, section, handle, child] = pathname.match(SECTION) ?? []
  const name = handle?.replace(/\.md$/, '')

  if (section === 'products') return ['all', ...name ? [`product-${name}`] : []]

  if (section === 'collections') {
    return ['all', 'products-index', 'collections-index', ...[name, child?.replace(/\.md$/, '')].filter(Boolean).map(value => `collection-${value}`)]
  }

  return ['all', 'content']
}

let productLink: RegExp | undefined

// The product links of a rendered page, so a product's change reaches the cards and the menus that show it
export const getLinkedProductTags = (html: string) => {
  productLink ??= new RegExp(`href="(?:/(?:${[...getMarketCodes()].join('|')}))?/products/([^"?#/]+)`, 'g')

  return [...html.matchAll(productLink)].map(([, handle]) => `product-${handle}`)
}

// A tag has at most 256 bytes and no comma, which separates the tags of the header
export const limitCacheTags = (tags: Iterable<string>) => [...new Set(tags)]
  .filter(tag => tag && !tag.includes(',') && Buffer.byteLength(tag) <= 256)
  .slice(0, MAX_TAGS)

// The numeric part of a GID, which is the `id` of a webhook payload
const toNumericId = (value: unknown) => String(value ?? '').match(/(\d+)$/)?.[1]

// The pages a webhook changes. A product shows on its own page and on every page that links to it. One that's
// created or deleted also changes the collections and the homepage. Collections work the same way
export const getWebhookCacheTags = (topic: string, payload: { id?: unknown, admin_graphql_api_id?: unknown, handle?: unknown }) => {
  const [resource, action] = topic.split('/')
  const id = toNumericId(payload.admin_graphql_api_id ?? payload.id)
  const handle = typeof payload.handle === 'string' ? payload.handle : undefined

  if (resource === 'products' || resource === 'collections') {
    const singular = resource.slice(0, -1)

    return limitCacheTags([
      ...action === 'create' || action === 'delete' ? [`${resource}-index`] : [],
      ...handle ? [`${singular}-${handle}`] : [],
      ...id ? [`${singular}-${id}`] : []
    ])
  }

  return []
}

// The Storefront API responses go first, otherwise the pages would be rendered again from the data that just changed.
// In Vercel's runtime cache, they carry the same tags as the pages, see `server/storage/storefront-cache.ts`. In memory,
// on other hosts, the whole cache of the instance is emptied
export const purgeCache = async (tags: string[]) => {
  if (!tags.length) return

  const storage = useStorage('storefront-cache')

  if (storage.getMount('').driver.name === 'storefront-runtime-cache') await getCache().expireTag(tags)
  else await storage.clear()

  await invalidateByTag(tags)
}
