<script setup lang="ts">
import { PredictiveSearchProvider } from '@shopify/hydrogen/vue'

const open = ref(false)
const localePath = useLocalePath()
const route = useRoute()

const { params: localization } = useLocalization()

// Fetched once the search is about to open, so every page doesn't carry suggestions most visitors never see
const { data: suggestions, status, execute } = useStorefrontData(localizedKey('search-suggestions'), `#graphql
  query FetchSearchSuggestions($language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    products(first: 4, sortKey: BEST_SELLING) {
      nodes {
        handle
        title
        selectedOrFirstAvailableVariant {
          image {
            ...ImageFields
          }
          price {
            ...PriceFields
          }
        }
      }
    }
    collections(first: 5) {
      nodes {
        handle
        title
        image {
          ...ImageFields
        }
      }
    }
    articles(first: 3, sortKey: PUBLISHED_AT, reverse: true) {
      nodes {
        handle
        title
        blog {
          handle
        }
        image {
          ...ImageFields
        }
      }
    }
  }
`, {
  variables: localization,
  cache: 'long',
  immediate: false
})

// Again after a failure, the next time the search opens
const loadSuggestions = () => {
  if (status.value === 'idle' || status.value === 'error') execute()
}

watch(open, value => value && loadSuggestions())

// iOS only raises the keyboard for a focus inside the tap, and the first time the palette arrives after it,
// so a hidden input takes the focus right away and hands it over to the palette input once it mounts
let returnFocus: HTMLElement | null = null
let focusHolder: HTMLInputElement | null = null

const holdFocus = () => {
  const input = focusHolder = document.createElement('input')

  input.tabIndex = -1
  input.setAttribute('aria-hidden', 'true')
  input.style.cssText = 'position:fixed;top:1rem;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none'
  input.addEventListener('blur', () => input.remove(), { once: true })

  returnFocus = document.activeElement as HTMLElement | null
  document.body.append(input)
  input.focus({ preventScroll: true })
}

const openSearch = (event: MouseEvent) => {
  event.preventDefault()

  holdFocus()
  open.value = true
}

const content = {
  // Without the palette there is nothing to focus yet, and moving the focus to the dialog would drop the keyboard
  onOpenAutoFocus: (event: Event) => {
    if (!(event.target as HTMLElement).querySelector('input')) event.preventDefault()
  },
  // The dialog would return the focus to the hidden input, which may still hold it when closed early
  onCloseAutoFocus: (event: Event) => {
    event.preventDefault()
    focusHolder?.remove()
    returnFocus?.focus()
  }
}

watch(() => route.fullPath, () => open.value = false)
</script>

<template>
  <UButton
    :to="localePath('/search')"
    icon="i-lucide-search"
    color="neutral"
    variant="ghost"
    square
    :aria-label="$t('search.label')"
    aria-haspopup="dialog"
    @pointerenter="loadSuggestions"
    @focus="loadSuggestions"
    @click="openSearch"
  />

  <UModal
    v-model:open="open"
    :title="$t('search.label')"
    :description="$t('search.description')"
    :content="content"
    :ui="{
      content: 'top-4 max-h-[calc(100dvh-2rem)] max-w-160 translate-y-0 rounded-xl shadow-[0_24px_64px_color-mix(in_oklab,var(--ui-bg-inverted)_18%,transparent)] ring-0 sm:top-24 sm:max-h-[calc(100dvh-10rem)]'
    }"
  >
    <template #content>
      <PredictiveSearchProvider
        :types="['QUERY', 'PRODUCT', 'COLLECTION', 'ARTICLE']"
        :search-action="localePath('/search')"
      >
        <!-- Loaded with the first search, the palette and its fuzzy matching weigh more than the rest of the header -->
        <LazySearchPalette
          :suggestions="suggestions"
          :loading-suggestions="status === 'idle' || status === 'pending'"
          @close="open = false"
        />
      </PredictiveSearchProvider>
    </template>
  </UModal>
</template>
