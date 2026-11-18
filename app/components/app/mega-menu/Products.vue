<script setup lang="ts">
const props = defineProps<{
  item: MenuItem
  /** Every item of the main menu, to tell departments from types */
  menu: MenuItem[]
}>()

const { t } = useI18n()
const localePath = useLocalePath()
const { params: localization } = useLocalization()

const all = computed(() => props.item.kind === 'products')

const { data, status } = useStorefrontData(localizedKey('mega-menu', 'products', () => props.item.handle ?? 'all'), `#graphql
  query MegaMenuProducts($handle: String!, $all: Boolean!, $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    collection(handle: $handle) @skip(if: $all) {
      title
      products(first: 6) {
        nodes {
          ...MegaMenuProductFields
        }
      }
      tagged: products(first: 250) {
        nodes {
          tags
        }
      }
    }
    products(first: 6, sortKey: BEST_SELLING) @include(if: $all) {
      nodes {
        ...MegaMenuProductFields
      }
    }
    collections(first: 12) {
      nodes {
        handle
        title
      }
    }
  }

  fragment MegaMenuProductFields on Product {
    id
    handle
    title
    featuredImage {
      ...ImageFields
    }
    priceRange {
      minVariantPrice {
        ...PriceFields
      }
      maxVariantPrice {
        ...PriceFields
      }
    }
  }
`, {
  variables: computed(() => ({
    handle: props.item.handle ?? 'all',
    all: all.value,
    ...localization.value
  })),
  transform: data => ({
    title: data?.collection?.title,
    products: data?.collection?.products.nodes ?? data?.products?.nodes ?? [],
    collections: data?.collections.nodes ?? [],
    tags: [...new Set(data?.collection?.tagged.nodes.flatMap(product => product.tags))]
  }),
  lazy: true,
  getCachedData: keepCachedData,
  cache: 'long'
})

const types = useCollectionTypes(() => data.value?.collections, () => props.menu)

const links = computed(() => {
  const title = data.value?.title ?? props.item.label
  const shopAll = { label: all.value ? t('megaMenu.allProducts') : t('megaMenu.shopAll', { title }), to: props.item.to }

  if (props.item.children.length) return [shopAll, ...props.item.children]

  // A department links to the types its products carry, like Men's Tops, other items to every type
  const department = departmentHandles(props.menu).has(props.item.handle ?? '')

  const others = types.value
    .filter(type => type.handle !== props.item.handle && (!department || data.value?.tags.includes(type.handle)))
    .slice(0, 6)
    .map(type => ({ label: type.title, to: department ? `${props.item.to}/${type.handle}` : localePath(`/collections/${type.handle}`) }))

  return [shopAll, ...others]
})
</script>

<template>
  <AppMegaMenuLayout
    :label="props.item.label"
    :links="links"
  >
    <AppMegaMenuSkeleton v-if="status === 'pending' && !data" />

    <!-- Tiles keep the skeleton's size whatever the count, two per row for 2 or 4 products, so the panel doesn't grow once they load -->
    <ul
      v-else-if="data?.products.length"
      class="grid grid-cols-3 gap-x-8 gap-y-10"
      :class="{ '[&>li:nth-child(odd)]:col-start-1': data.products.length % 3 && data.products.length % 2 === 0 }"
    >
      <AppMegaMenuTile
        v-for="product in data.products"
        :key="product.id"
        :to="localePath(`/products/${product.handle}`)"
        :title="product.title"
        :image="product.featuredImage"
        :cta="$t('megaMenu.shop')"
      >
        <template #meta>
          <ProductPrice
            :price="product.priceRange.minVariantPrice"
            :from="Number(product.priceRange.minVariantPrice.amount) !== Number(product.priceRange.maxVariantPrice.amount)"
          />
        </template>
      </AppMegaMenuTile>
    </ul>
  </AppMegaMenuLayout>
</template>
