const SITEMAP_TYPES = {
  products: 'PRODUCT',
  collections: 'COLLECTION',
  pages: 'PAGE'
} as const

// Every product, collection, page, blog, article and policy of the store, as paths of the default market.
// `@nuxtjs/sitemap` adds each market's prefix and the `hreflang` alternates, and lists the template's own pages
export default defineSitemapEventHandler(async (event) => {
  const storefront = useStorefront(event)

  const resources = await Promise.all(Object.entries(SITEMAP_TYPES).map(async ([path, type]) => {
    const { data } = await storefront.request(`#graphql
      query SitemapPagesCount($type: SitemapType!) {
        sitemap(type: $type) {
          pagesCount {
            count
          }
        }
      }
    `, {
      variables: { type }
    })

    const pages = await Promise.all(Array.from({ length: data?.sitemap.pagesCount?.count ?? 0 }, (_, index) => storefront.request(`#graphql
      query SitemapResources($type: SitemapType!, $page: Int!) {
        sitemap(type: $type) {
          resources(page: $page) {
            items {
              handle
              updatedAt
            }
          }
        }
      }
    `, {
      variables: { type, page: index + 1 }
    })))

    return pages.flatMap(({ data }) => (data?.sitemap.resources?.items ?? []).map(({ handle, updatedAt }) => ({
      loc: `/${path}/${handle}`,
      lastmod: updatedAt
    })))
  }))

  const { data } = await storefront.request(`#graphql
    query SitemapContent {
      blogs(first: 250) {
        nodes {
          handle
          articles(first: 250) {
            nodes {
              handle
              publishedAt
            }
          }
        }
      }
      shop {
        privacyPolicy { handle }
        refundPolicy { handle }
        shippingPolicy { handle }
        termsOfService { handle }
      }
    }
  `)

  return [
    ...resources.flat(),
    ...(data?.blogs.nodes ?? []).flatMap(blog => [
      { loc: `/blogs/${blog.handle}` },
      ...blog.articles.nodes.map(article => ({ loc: `/blogs/${blog.handle}/${article.handle}`, lastmod: article.publishedAt }))
    ]),
    ...Object.values(data?.shop ?? {}).flatMap(policy => policy?.handle ? [{ loc: `/policies/${policy.handle}` }] : [])
  ].map(entry => ({ ...entry, _i18nTransform: true }))
})
