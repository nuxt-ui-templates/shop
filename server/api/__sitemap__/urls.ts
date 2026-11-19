import type { H3Event } from 'h3'

const SITEMAP_TYPES = {
  products: 'PRODUCT',
  collections: 'COLLECTION',
  pages: 'PAGE'
} as const

// Shopify's sitemap pages are fetched a few at a time, a large catalog has hundreds of them
const CONCURRENCY = 4

// Every product, collection, page, blog, article and policy of the store, as paths of the default market.
// `@nuxtjs/sitemap` adds each market's prefix and the `hreflang` alternates, and lists the template's own pages.
// Cached for an hour and refreshed in the background, so a crawler fetching every market's sitemap, or anyone calling
// this route, doesn't walk the whole catalog each time
const getStoreUrls = defineCachedFunction(async (event: H3Event) => {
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

    const fetchPage = (page: number) => storefront.request(`#graphql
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
      variables: { type, page }
    })

    const count = data?.sitemap.pagesCount?.count ?? 0
    const pages: Awaited<ReturnType<typeof fetchPage>>[] = []

    for (let page = 1; page <= count; page += CONCURRENCY) {
      pages.push(...await Promise.all(Array.from({ length: Math.min(CONCURRENCY, count - page + 1) }, (_, index) => fetchPage(page + index))))
    }

    return pages.flatMap(({ data }) => (data?.sitemap.resources?.items ?? []).map(({ handle, updatedAt }) => ({
      loc: `/${path}/${handle}`,
      lastmod: updatedAt
    })))
  }))

  // Shopify's sitemap only has the handle of an article, without its blog, so blogs and articles are walked page by page
  const blogs: Array<{ handle: string }> = []
  const articles: Array<{ handle: string, publishedAt: string, blog: { handle: string } }> = []

  for (let after: string | undefined, next = true; next;) {
    const { data } = await storefront.request(`#graphql
      query SitemapBlogs($after: String) {
        blogs(first: 250, after: $after) {
          nodes {
            handle
          }
          pageInfo {
            hasNextPage
            endCursor
          }
        }
      }
    `, {
      variables: { after }
    })

    blogs.push(...data?.blogs.nodes ?? [])
    next = !!data?.blogs.pageInfo.hasNextPage
    after = data?.blogs.pageInfo.endCursor ?? undefined
  }

  for (let after: string | undefined, next = true; next;) {
    const { data } = await storefront.request(`#graphql
      query SitemapArticles($after: String) {
        articles(first: 250, after: $after) {
          nodes {
            handle
            publishedAt
            blog {
              handle
            }
          }
          pageInfo {
            hasNextPage
            endCursor
          }
        }
      }
    `, {
      variables: { after }
    })

    articles.push(...data?.articles.nodes ?? [])
    next = !!data?.articles.pageInfo.hasNextPage
    after = data?.articles.pageInfo.endCursor ?? undefined
  }

  const { data } = await storefront.request(`#graphql
    query SitemapPolicies {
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
    ...blogs.map(blog => ({ loc: `/blogs/${blog.handle}` })),
    ...articles.map(article => ({ loc: `/blogs/${article.blog.handle}/${article.handle}`, lastmod: article.publishedAt })),
    ...Object.values(data?.shop ?? {}).flatMap(policy => policy?.handle ? [{ loc: `/policies/${policy.handle}` }] : [])
  ].map(entry => ({ ...entry, _i18nTransform: true }))
}, {
  name: 'sitemap-store-urls',
  maxAge: 60 * 60,
  getKey: () => 'all'
})

export default defineSitemapEventHandler(event => getStoreUrls(event))
