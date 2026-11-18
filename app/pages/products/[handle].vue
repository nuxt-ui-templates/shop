<script setup lang="ts">
import type { ValidProductSelectionResult } from '@shopify/hydrogen'

import { getSelectedProductOptions } from '@shopify/hydrogen'

import { ProductProvider } from '~/utils/product-form'

definePageMeta({
  validate: route => typeof route.params.handle === 'string'
})

const { shopify: { shopName } } = useAppConfig()
const localePath = useLocalePath()
const router = useRouter()
const route = useRoute()

const handle = computed(() => route.params.handle as string)
const selectedOptions = computed(() => getSelectedProductOptions({ searchParams: toSearchParams(route.query) }))

const { params: localization } = useLocalization()

const { data: product, error, status } = await useStorefrontData(localizedKey('product', handle), `#graphql
  query FetchProduct($handle: String, $selectedOptions: [SelectedOptionInput!], $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    product(handle: $handle) {
      ...ProductFormFields
      vendor
      productType
      description
      seo {
        title
        description
      }
    }
  }
`, {
  variables: computed(() => productInputSchema.parse({
    handle: handle.value,
    selectedOptions: selectedOptions.value,
    ...localization.value
  })),
  transform: data => data?.product,
  watch: [selectedOptions],
  cache: 'long'
})

if (error.value) {
  throw createError({
    status: error.value.status,
    statusText: error.value.statusText,
    message: error.value.message,
    fatal: true
  })
}

if (!product.value) {
  throw createError({
    status: 404,
    statusText: `${$t('error.notFound')}: ${route.fullPath}`,
    message: $t('error.product'),
    fatal: true
  })
}

const { data: recommendations } = await useStorefrontData(localizedKey('product-recommendations', handle), `#graphql
  query FetchProductRecommendations($handle: String!, $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    productRecommendations(productHandle: $handle) {
      ...ProductFields
    }
  }
`, {
  variables: computed(() => productInputSchema.parse({
    handle: handle.value,
    ...localization.value
  })),
  transform: data => data?.productRecommendations,
  cache: 'long'
})

const variant = computed(() => product.value?.selectedOrFirstAvailableVariant)

useSeoMeta({
  title: `${product.value?.seo.title ?? product.value?.title} | ${shopName}`,
  ogTitle: product.value?.seo.title ?? product.value?.title,
  description: product.value?.seo.description ?? product.value?.description ?? $t('seo.description')
})

const breadcrumb = computed(() => [
  { label: $t('home.label'), to: localePath('/') },
  { label: $t('breadcrumb.products'), to: localePath('/collections/all') },
  { label: product.value?.title }
])

const details = computed(() => [
  { label: $t('product.vendor'), value: product.value?.vendor },
  { label: $t('product.type'), value: product.value?.productType }
].filter(detail => detail.value))

const select = (result: ValidProductSelectionResult) => router.replace(productSelectionPath(
  localePath(`/products/${result.selectedVariant?.product?.handle ?? handle.value}`),
  result.selectedOptions,
  product.value?.options.map(option => option.name) ?? [],
  route.query
))
</script>

<template>
  <div v-if="product">
    <ProductProvider
      :product="product"
      :on-select="select"
    >
      <!-- The page scrolls the options while the gallery stays in view, so the aside needs no scrollbar of its own -->
      <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start">
        <ProductGallery
          :product="product"
          class="h-105 sm:h-140 lg:sticky lg:top-(--ui-header-height) lg:h-[calc(100vh-var(--ui-header-height))] lg:min-h-160"
        >
          <UBreadcrumb
            :items="breadcrumb"
            separator-icon="i-lucide-slash"
            class="absolute top-5 left-6 right-6"
          />
        </ProductGallery>

        <aside
          :aria-label="$t('product.configure', { title: product.title })"
          class="lg:border-l lg:border-default"
        >
          <ProductConfigurator
            :product="product"
            :query="route.query"
            :loading="status === 'pending'"
            class="lg:min-h-[calc(100vh-var(--ui-header-height))]"
          >
            <template v-if="product.description || details.length">
              <h2 class="mb-2.5 text-center text-xl font-medium">
                {{ $t('product.details') }}
              </h2>

              <p
                v-if="product.description"
                class="mb-5 text-center text-sm/[1.7] text-toned"
              >
                {{ product.description }}
              </p>

              <dl
                v-if="details.length"
                class="divide-y divide-default text-sm"
              >
                <div
                  v-for="detail in details"
                  :key="detail.label"
                  class="flex justify-between gap-4 py-3"
                >
                  <dt class="text-muted">
                    {{ detail.label }}
                  </dt>

                  <dd class="text-end">
                    {{ detail.value }}
                  </dd>
                </div>
              </dl>
            </template>
          </ProductConfigurator>
        </aside>
      </div>
    </ProductProvider>

    <UContainer
      v-if="recommendations?.length"
      class="py-24"
    >
      <h2 class="mb-12 text-center text-4xl font-medium">
        {{ $t('product.recommendations') }}
      </h2>

      <div class="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
        <ProductCard
          v-for="item in recommendations.slice(0, 4)"
          :key="item.id"
          :product="item"
        />
      </div>
    </UContainer>

    <ShopifyProductView
      v-if="variant"
      :data="{
        products: [{
          id: product.id,
          title: product.title,
          vendor: product.vendor,
          price: variant.price,
          variantId: variant.id,
          variantTitle: variant.title,
          quantity: 1
        }]
      }"
    />
  </div>
</template>
