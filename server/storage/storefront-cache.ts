import { getCache } from '@vercel/functions'

const GID = /gid:\/\/shopify\/(Product|Collection)\/(\d+)/g

// A list changes when a product or collection is created or deleted, and so does a lookup that found nothing. The
// response is stored as an escaped string, hence the optional backslashes
const PRODUCTS_INDEX = /\\?"(?:products\\?":\{|product\\?":null)/
const COLLECTIONS_INDEX = /\\?"(?:collections\\?":\{|collection\\?":null)/

// A response is tagged with every product and collection it contains, the same tags as the pages that show them, so a
// webhook purges both at once
export const getStorefrontCacheTags = (value: string) => {
  const tags = new Set(['all'])

  for (const [, type, id] of value.matchAll(GID)) tags.add(`${type!.toLowerCase()}-${id}`)

  if (PRODUCTS_INDEX.test(value)) tags.add('products-index')
  if (COLLECTIONS_INDEX.test(value)) tags.add('collections-index')

  return [...tags].slice(0, 128)
}

// The Storefront API cache of `@nuxtjs/shopify` in Vercel's runtime cache, shared by every instance of a region
export default (options: { base?: string } = {}) => {
  const cache = getCache({ namespace: options.base || 'storefront', namespaceSeparator: ':' })

  return {
    name: 'storefront-runtime-cache',

    async hasItem(key: string) {
      return await cache.get(key) != null
    },

    async getItem(key: string) {
      return await cache.get(key) ?? null
    },

    async setItem(key: string, value: string, options?: { ttl?: number }) {
      await cache.set(key, value, { ttl: options?.ttl, tags: getStorefrontCacheTags(value) })
    },

    async removeItem(key: string) {
      await cache.delete(key)
    },

    // Entries are purged by tag, see `server/utils/cache.ts`
    getKeys: () => [],
    clear: () => {}
  }
}
