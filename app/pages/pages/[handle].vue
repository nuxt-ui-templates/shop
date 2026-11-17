<script setup lang="ts">
definePageMeta({
  validate: route => typeof route.params.handle === 'string'
})

const { shopify: { shopName } } = useAppConfig()
const route = useRoute()
const { t } = useI18n()

const handle = computed(() => route.params.handle as string)

const { params: localization } = useLocalization()

const { data: page, error } = await useStorefrontData(localizedKey('page', handle), `#graphql
  query FetchPage($handle: String!, $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    page(handle: $handle) {
      ...PageFields
    }
  }
`, {
  variables: computed(() => pageInputSchema.parse({
    handle: handle.value,
    ...localization.value
  })),
  transform: data => data?.page,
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

if (!page.value) {
  throw createError({
    status: 404,
    statusText: `${t('error.notFound')}: ${route.fullPath}`,
    message: t('error.page'),
    fatal: true
  })
}

useSeoMeta({
  title: `${page.value?.seo?.title ?? page.value?.title} | ${shopName}`,
  description: page.value?.seo?.description ?? page.value?.bodySummary ?? t('seo.description')
})
</script>

<template>
  <UContainer class="pb-24">
    <article class="mx-auto max-w-170">
      <header class="pt-14 pb-12 text-center">
        <h1 class="text-[32px]/[1.15] sm:text-[40px]/[1.15] font-medium text-highlighted text-balance">
          {{ page?.title }}
        </h1>
      </header>

      <ShopifyHtml
        v-if="page?.body"
        :value="page.body"
        class="text-[17px]/[1.7] text-toned text-pretty *:first:mt-0 *:last:mb-0"
      />
    </article>
  </UContainer>
</template>
