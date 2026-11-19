// Tags the cached page with the IDs of the resources it renders, since the webhook of a deleted product or collection
// only carries its ID. The URL and the product links already tag the page with handles, see `server/plugins/cache.ts`
export const useCacheTags = (gids: (string | undefined)[]) => {
  const tags = import.meta.server ? useRequestEvent()?.context.cacheTags : undefined

  if (!tags) return

  for (const gid of gids) {
    // `gid://shopify/Product/123` is `product-123`
    const [, type, id] = gid?.match(/^gid:\/\/shopify\/(\w+)\/(\d+)/) ?? []

    if (type && id) tags.add(`${type.toLowerCase()}-${id}`)
  }
}
