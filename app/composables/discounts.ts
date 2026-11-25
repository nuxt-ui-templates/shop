import { formatMoney } from '@shopify/hydrogen'

/**
 * A WebMCP tool on every page that lists the store's discounted products. Shopify's tools give only the current price,
 * and a collection page only shows its first products, so an agent couldn't tell what is on sale
 */
export const useDiscountsTool = () => {
  const storefront = useStorefront()
  const { params: localization } = useLocalization()
  const localePath = useLocalePath()
  const { locale } = useI18n()

  useAgentTool(defineAgentTool({
    name: 'list_discounts',
    description: 'List the products on sale in the whole store, with their price before and after the discount. Use when the user asks about discounts, deals, sales or promotions.',
    annotations: { readOnlyHint: true },
    async execute(_, { signal }) {
      // Every product of the store, 250 at a time, the most a page of the Storefront API holds. A store with more than
      // 2,000 products only has its best sellers read
      const nodes = []
      let after: string | undefined

      for (let page = 0; page < 8 && !signal.aborted; page++) {
        const { data } = await storefront.request(`#graphql
        query AgentDiscountedProducts($after: String, $language: LanguageCode, $country: CountryCode)
        @inContext(language: $language, country: $country) {
          products(first: 250, after: $after, sortKey: BEST_SELLING) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              ...AgentProductListFields
              compareAtPriceRange {
                minVariantPrice {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
      `, {
          variables: { after, ...localization.value },
          cache: 'short'
        })

        if (!data) throw new Error('The store could not be read.')

        nodes.push(...data.products.nodes)

        if (!data.products.pageInfo.hasNextPage) break

        after = data.products.pageInfo.endCursor ?? undefined
      }

      const money = (value: { amount: string, currencyCode: string }) => formatMoney(value, { locale: locale.value }).toString()

      const products = nodes.flatMap((product) => {
        const price = product.priceRange.minVariantPrice
        const compareAtPrice = product.compareAtPriceRange.minVariantPrice

        if (!isDiscounted(price, compareAtPrice)) return []

        return [{
          title: product.title,
          path: localePath(`/products/${product.handle}`),
          price: `${Number(price.amount) === Number(product.priceRange.maxVariantPrice.amount) ? '' : 'from '}${money(price)}`,
          compareAtPrice: money(compareAtPrice),
          discount: `${discountPercentage(price, compareAtPrice)}%`,
          available: product.availableForSale
        }]
      })

      if (!products.length) return 'No product is on sale right now.'

      // The best selling ones first, enough to answer without filling the conversation
      return products.length > 30 ? { total: products.length, products: products.slice(0, 30) } : { products }
    }
  }))
}
