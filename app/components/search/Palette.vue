<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'
import type { MoneyV2 } from '#shopify/storefront'

import { formatMoney, getPredictiveSearchItemUrl, getSearchResultUrl } from '@shopify/hydrogen'
import { usePredictiveSearch, usePredictiveSearchActions } from '@shopify/hydrogen/vue'

interface SearchItem extends CommandPaletteItem {
  image?: { src: string, alt: string }
  price?: string
}

const props = defineProps<{
  suggestions?: FetchSearchSuggestionsQuery | null
}>()

const emit = defineEmits<{
  close: []
}>()

const routeTemplates = useRuntimeConfig().public._shopify?.routeTemplates ?? {}
const localePath = useLocalePath()
const { locale } = useI18n()

const result = usePredictiveSearch(state => state.result)
const loading = usePredictiveSearch(state => state.status === 'loading')
const error = usePredictiveSearch(state => state.error)

const { search } = usePredictiveSearchActions()

const searchTerm = ref('')
const term = computed(() => searchTerm.value.trim())

type Image = { url: string, altText?: string | null } | null | undefined
type Price = Pick<MoneyV2, 'amount' | 'currencyCode'>

const toImage = (image: Image) => image ? { src: image.url, alt: image.altText ?? '' } : undefined
const toPrice = (price?: Price) => price ? formatMoney(price, { locale: locale.value }).toString() : undefined

const suggestionGroups = computed<CommandPaletteGroup<SearchItem>[]>(() => {
  const { products, collections, articles } = props.suggestions ?? {}

  return [
    {
      id: 'products',
      label: $t('search.products'),
      items: products?.nodes.map(product => ({
        label: product.title,
        to: localePath(`/products/${product.handle}`),
        image: toImage(product.selectedOrFirstAvailableVariant?.image),
        price: toPrice(product.selectedOrFirstAvailableVariant?.price),
        onSelect: () => emit('close')
      }))
    },
    {
      id: 'collections',
      label: $t('search.collections'),
      items: collections?.nodes.map(collection => ({
        label: collection.title,
        to: localePath(`/collections/${collection.handle}`),
        image: toImage(collection.image),
        onSelect: () => emit('close')
      }))
    },
    {
      id: 'articles',
      label: $t('search.articles'),
      items: articles?.nodes.map(article => ({
        label: article.title,
        to: localePath(`/blogs/${article.blog.handle}/${article.handle}`),
        icon: 'i-lucide-file-text',
        onSelect: () => emit('close')
      }))
    }
  ]
})

const groups = computed<CommandPaletteGroup<SearchItem>[]>(() => {
  if (!term.value) return suggestionGroups.value

  const { queries, products, collections, articles } = result.value.items
  const link = { routes: routeTemplates, term: result.value.term, pathPrefix: localePath('/') }

  return [
    // First so Enter opens the full results, like submitting a search form
    {
      id: 'all',
      ignoreFilter: true,
      items: [{
        label: $t('search.all', { term: term.value }),
        icon: 'i-lucide-search',
        to: getSearchResultUrl({ baseUrl: localePath('/search'), term: term.value }),
        onSelect: () => emit('close')
      }]
    },
    {
      id: 'queries',
      label: $t('search.queries'),
      ignoreFilter: true,
      items: queries.map(query => ({
        label: query.text,
        to: getPredictiveSearchItemUrl(query, { routes: routeTemplates, pathPrefix: localePath('/') }),
        icon: 'i-lucide-search',
        onSelect: () => emit('close')
      }))
    },
    {
      id: 'products',
      label: $t('search.products'),
      ignoreFilter: true,
      items: products.map(product => ({
        label: product.title,
        to: getPredictiveSearchItemUrl(product, link),
        image: toImage(product.selectedOrFirstAvailableVariant?.image),
        price: toPrice(product.selectedOrFirstAvailableVariant?.price),
        onSelect: () => emit('close')
      }))
    },
    {
      id: 'collections',
      label: $t('search.collections'),
      ignoreFilter: true,
      items: collections.map(collection => ({
        label: collection.title,
        to: getPredictiveSearchItemUrl(collection, link),
        image: toImage(collection.image),
        onSelect: () => emit('close')
      }))
    },
    {
      id: 'articles',
      label: $t('search.articles'),
      ignoreFilter: true,
      items: articles.map(article => ({
        label: article.title,
        to: getPredictiveSearchItemUrl(article, link),
        image: toImage(article.image),
        icon: 'i-lucide-file-text',
        onSelect: () => emit('close')
      }))
    }
  ]
})

watch(searchTerm, search)
</script>

<template>
  <UCommandPalette
    v-model:search-term="searchTerm"
    :loading="loading"
    :placeholder="$t('search.placeholder')"
    :groups="groups"
    :close="{ color: 'neutral', variant: 'soft', square: true, class: 'size-9 justify-center' }"
    :ui="{
      input: '[&>input]:h-15 [&>input]:ps-13 [&>input]:pe-14 [&>input]:text-[17px] [&_[data-slot=leading]]:ps-5 [&_[data-slot=leadingIcon]]:size-5 [&_[data-slot=leadingIcon]]:text-muted [&_[data-slot=trailing]]:pe-3',
      viewport: 'divide-y-0 p-2',
      group: 'p-0 [&+&]:pt-1',
      label: 'px-3 pt-2.5 pb-1.5 text-[13px] font-normal text-muted',
      item: 'h-13 items-center gap-3 px-3 py-0 text-[15px] data-highlighted:not-data-disabled:before:bg-elevated',
      itemLabelBase: 'font-medium text-highlighted',
      itemTrailingIcon: 'hidden',
      empty: 'px-3 py-10 text-[15px]',
      footer: 'p-0'
    }"
    @update:open="emit('close')"
  >
    <template #item-leading="{ item }">
      <span class="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-elevated text-muted">
        <img
          v-if="item.image"
          :src="item.image.src"
          :alt="item.image.alt"
          class="size-full object-cover"
        >

        <UIcon
          v-else-if="item.icon"
          :name="item.icon"
          class="size-4.5"
        />
      </span>
    </template>

    <template #item-trailing="{ item }">
      <span
        v-if="item.price"
        class="text-sm text-muted"
      >
        {{ item.price }}
      </span>
    </template>

    <template #empty>
      <p role="status">
        {{ term ? $t('search.count', { term, count: 0 }, 0) : $t('search.prompt') }}
      </p>
    </template>

    <template
      v-if="error"
      #footer
    >
      <UAlert
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        :title="$t('search.error')"
        :description="error"
        class="rounded-none"
      />
    </template>
  </UCommandPalette>
</template>
