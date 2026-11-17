<script setup lang="ts">
const props = defineProps<{
  /** The localized path of the current page */
  current: string
}>()

const localePath = useLocalePath()
const { t } = useI18n()
const { params: localization } = useLocalization()

const { data: menu } = await useMenu('main-menu')

const { data: collections } = await useStorefrontData(localizedKey('collection-tabs'), `#graphql
  query FetchCollectionTabs($language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    collections(first: 20) {
      nodes {
        handle
        title
      }
    }
  }
`, {
  variables: localization,
  transform: data => data.collections.nodes,
  cache: 'long'
})

const find = (items: MenuItem[]): MenuItem | undefined => {
  for (const item of items) {
    if (item.to === props.current) return item

    const child = find(item.children)

    if (child) return child
  }
}

// The sub-items of the current collection in the main menu, or every collection of the store
const tabs = computed(() => {
  const item = find(menu.value ?? [])

  if (item?.children.length) {
    return [
      { label: t('collection.tabs.all'), to: item.to },
      ...item.children.map(child => ({ label: child.label, to: child.to }))
    ]
  }

  return [
    { label: t('collection.allProducts.title'), to: localePath('/collections/all') },
    ...(collections.value ?? []).map(collection => ({ label: collection.title, to: localePath(`/collections/${collection.handle}`) }))
  ]
})
</script>

<template>
  <nav
    v-if="tabs.length > 1"
    :aria-label="$t('collection.tabs.label')"
    class="overflow-x-auto shadow-[inset_0_-1px_0_var(--ui-border)] [scrollbar-width:none]"
  >
    <ul class="mx-auto flex w-max gap-8 text-sm font-medium">
      <li
        v-for="tab in tabs"
        :key="tab.to"
      >
        <NuxtLink
          :to="tab.to"
          :aria-current="tab.to === current ? 'page' : undefined"
          class="block border-b-2 py-3.5 whitespace-nowrap transition-colors"
          :class="tab.to === current ? 'border-inverted text-highlighted' : 'border-transparent text-muted hover:text-highlighted'"
        >
          {{ tab.label }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
