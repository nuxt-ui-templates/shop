<script setup lang="ts">
const props = defineProps<{
  first?: number
}>()

const localePath = useLocalePath()

const first = computed(() => props.first ?? 10)

const { params: localization } = useLocalization()

const { data: collections } = await useStorefrontData(localizedKey('collections', () => String(first.value)), `#graphql
  query FetchCollections($first: Int, $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    collections(
      first: $first
    ) {
      ...CollectionConnectionFields
    }
  }
`, {
  variables: computed(() => connectionParamsSchema.extend(localizationParamsSchema.shape).parse({
    first: first.value,
    ...localization.value
  })),
  transform: data => flattenConnection(data?.collections),
  cache: 'long'
})

const { data: menu } = await useMenu('main-menu')

// Departments already have their own menu item and hidden collections only merchandise the home page
const types = useCollectionTypes(collections, menu)

const sorted = computed(() => sortByMenu(types.value, menu.value))
</script>

<template>
  <!-- Collection images come in any ratio: a 4:3 frame crops portrait and landscape ones about as much, a bit above center to keep faces -->
  <div class="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
    <NuxtLink
      v-for="(collection, index) in sorted"
      :key="collection.id"
      :to="localePath(`/collections/${collection.handle}`)"
      class="group block"
    >
      <div class="aspect-4/3 overflow-hidden rounded-lg bg-accented">
        <NuxtImg
          v-if="collection.image"
          provider="shopify"
          :src="collection.image.url"
          :alt="collection.image.altText ?? ''"
          :width="collection.image.width ?? undefined"
          :height="collection.image.height ?? undefined"
          sizes="xs:50vw lg:25vw"
          :loading="index < 4 ? 'eager' : 'lazy'"
          :fetchpriority="index < 4 ? 'high' : undefined"
          class="size-full object-cover object-[50%_30%] transition-transform duration-600 ease-soft group-hover:scale-105"
        />
      </div>

      <h2 class="mt-3.5 text-[15px] font-medium">
        {{ collection.title }}
      </h2>

      <p
        v-if="collection.description"
        class="mt-1 text-sm/[1.5] text-muted max-sm:line-clamp-3"
      >
        {{ collection.description }}
      </p>
    </NuxtLink>
  </div>
</template>
