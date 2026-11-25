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
    async execute() {
      const { data } = await storefront.request(`#graphql
        query AgentDiscountedProducts($language: LanguageCode, $country: CountryCode)
        @inContext(language: $language, country: $country) {
          products(first: 100, sortKey: BEST_SELLING) {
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
        variables: localization.value,
        cache: 'short'
      })

      if (!data) throw new Error('The store could not be read.')

      const money = (value: { amount: string, currencyCode: string }) => formatMoney(value, { locale: locale.value }).toString()

      const products = data.products.nodes.flatMap((product) => {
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

      return products.length ? { products } : 'No product is on sale right now.'
    }
  }))
}
