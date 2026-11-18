<script setup lang="ts">
const props = defineProps<{
  /** The current collection handle, `all` for every product */
  handle: string
  /** The current type within a department, like `tops` on `/collections/men/tops` */
  type?: string
}>()

const localePath = useLocalePath()
const { t } = useI18n()
const { params: localization } = useLocalization()

const { data: menu } = await useMenu('main-menu')
const { data: collections } = await useStoreCollections()

const types = useCollectionTypes(collections, menu)
const department = computed(() => departmentHandles(menu.value ?? []).has(props.handle))

// The tags of a department's products tell which types it has, so Women doesn't link to an empty Shoes tab
const { data: tags } = await useStorefrontData(localizedKey('department-tags', () => props.handle), `#graphql
  query FetchDepartmentTags($handle: String!, $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    collection(handle: $handle) {
      products(first: 250) {
        nodes {
          tags
        }
      }
    }
  }
`, {
  variables: computed(() => ({ handle: props.handle, ...localization.value })),
  transform: data => [...new Set(data.collection?.products.nodes.flatMap(product => product.tags))],
  cache: 'long'
})

const items = computed(() => {
  if (department.value) {
    const base = localePath(`/collections/${props.handle}`)

    return [
      { label: t('collection.tabs.all'), to: base, active: !props.type },
      ...types.value
        .filter(item => tags.value?.includes(item.handle))
        .map(item => ({ label: item.title, to: `${base}/${item.handle}`, active: item.handle === props.type }))
    ]
  }

  return [
    { label: t('collection.allProducts.title'), to: localePath('/collections/all'), active: props.handle === 'all' },
    ...types.value.map(item => ({ label: item.title, to: localePath(`/collections/${item.handle}`), active: item.handle === props.handle }))
  ]
})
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
