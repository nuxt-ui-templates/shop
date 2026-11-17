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

const items = computed(() => tabs.value.map(tab => ({ ...tab, active: tab.to === props.current })))
</script>

<template>
  <UNavigationMenu
    v-if="items.length > 1"
    :items="items"
    variant="link"
    color="neutral"
    highlight
    highlight-color="primary"
    :aria-label="$t('collection.tabs.label')"
  />
</template>
