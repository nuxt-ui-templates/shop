<script setup lang="ts">
const props = defineProps<{
  product: ProductFormFieldsFragment
  sizes?: string
}>()

const selection = useProduct()
const carousel = useTemplateRef('carousel')

const mediaUrl = (item: MediaFieldsFragment) => item.__typename === 'MediaImage'
  ? item.image?.url
  : item.previewImage?.url

// The variant image the page was loaded with goes first, so it shows before hydration and without JS.
// The order then stays fixed for this product and later variant changes scroll to their slide.
const leadUrl = ref(selection.selectedVariant?.image?.url)

watch(() => props.product.id, () => {
  leadUrl.value = selection.selectedVariant?.image?.url
})

const media = computed(() => {
  const items = flattenConnection(props.product.media)
  const lead = items.findIndex(item => mediaUrl(item) === leadUrl.value)

  return lead > 0 ? [items[lead]!, ...items.slice(0, lead), ...items.slice(lead + 1)] : items
})

const variantIndex = computed(() => {
  const url = selection.selectedVariant?.image?.url

  return Math.max(0, url ? media.value.findIndex(item => mediaUrl(item) === url) : 0)
})

const startIndex = 0

watch(variantIndex, index => carousel.value?.emblaApi?.scrollTo(index))
</script>

<template>
  <div class="group/gallery relative overflow-hidden bg-elevated">
    <UCarousel
      v-if="media.length > 1"
      ref="carousel"
      v-slot="{ item, index }"
      :items="media"
      :start-index="startIndex"
      :prev="{ color: 'neutral', variant: 'glass' }"
      :next="{ color: 'neutral', variant: 'glass' }"
      prev-icon="i-lucide-chevron-left"
      next-icon="i-lucide-chevron-right"
      :ui="{
        root: 'size-full',
        viewport: 'size-full',
        container: 'h-full ms-0',
        item: 'h-full ps-0 bg-elevated',
        prev: 'start-4 sm:start-6 size-11 justify-center transition-opacity duration-250 lg:opacity-0 lg:group-hover/gallery:opacity-100 lg:focus-visible:opacity-100',
        next: 'end-4 sm:end-6 size-11 justify-center transition-opacity duration-250 lg:opacity-0 lg:group-hover/gallery:opacity-100 lg:focus-visible:opacity-100',
        dots: 'bottom-7 gap-2',
        dot: 'w-2 h-1 rounded-xs bg-inverted/25 outline-inverted/25 transition-[width,background-color] duration-300 data-[state=active]:w-6 data-[state=active]:bg-inverted'
      }"
      arrows
      dots
      fade
      loop
    >
      <ProductMedia
        :media="item"
        :sizes="props.sizes"
        :loading="index === startIndex ? 'eager' : 'lazy'"
        :fetchpriority="index === startIndex ? 'high' : 'low'"
        :title="`${props.product.title}${index !== 0 ? ` (${index})` : ''}`"
      />
    </UCarousel>

    <ProductMedia
      v-else-if="media[0]"
      :media="media[0]"
      :sizes="props.sizes"
      :title="props.product.title"
      loading="eager"
    />

    <slot />
  </div>
</template>
