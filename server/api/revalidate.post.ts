import { createHash, timingSafeEqual } from 'node:crypto'

// Purges the cached pages of the given tags, like `?tag=product-sweatpants` or `?tag=all` for every page, with
// `Authorization: Bearer <NUXT_REVALIDATE_SECRET>`. For the changes Shopify sends no webhook for, like a menu
export default defineEventHandler(async (event) => {
  const secret = useRuntimeConfig(event).revalidateSecret

  if (!secret) throw createError({ status: 404, statusText: 'Not Found' })

  // Hashing both values gives `timingSafeEqual` the same length
  const digest = (value: string) => createHash('sha256').update(value).digest()

  if (!timingSafeEqual(digest(getRequestHeader(event, 'authorization') ?? ''), digest(`Bearer ${secret}`))) {
    throw createError({ status: 401, statusText: 'Unauthorized' })
  }

  const tags = limitCacheTags([getQuery(event).tag ?? []].flat().map(String))

  if (!tags.length || tags.length > 16) {
    throw createError({ status: 400, statusText: 'Bad Request', message: 'Pass 1 to 16 `tag` parameters' })
  }

  await purgeCache(tags)

  return { tags }
})
