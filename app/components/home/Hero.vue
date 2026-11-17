<script lang="ts">
export interface HomeSlide {
  title: string
  text?: string
  link?: { label: string, to: string }
  image?: ImageFieldsFragment
  primary: { label: string, to: string }
  secondary?: { label: string, to: string }
}
</script>

<script setup lang="ts">
const props = defineProps<{
  slides: HomeSlide[]
}>()

const carousel = useTemplateRef('carousel')

const selected = ref(0)
const multiple = computed(() => props.slides.length > 1)

// Auto-advance only starts on the client, once we know the visitor doesn't prefer reduced motion
const reducedMotion = ref(true)

onMounted(() => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  const update = () => {
    reducedMotion.value = query.matches
  }

  update()
  query.addEventListener('change', update)
  onBeforeUnmount(() => query.removeEventListener('change', update))
})

const autoplay = computed(() => multiple.value && !reducedMotion.value
  ? { delay: 6000, stopOnInteraction: false }
  : false)

// Pause while the pointer or the focus is anywhere in the hero, arrows and dots included
const autoplayPlugin = () => carousel.value?.emblaApi?.plugins()?.autoplay

const pause = () => autoplayPlugin()?.stop()
const resume = () => {
  if (autoplay.value) autoplayPlugin()?.play()
}

const onFocusOut = (event: FocusEvent) => {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) resume()
}
</script>

<template>
  <UCarousel
    ref="carousel"
    v-slot="{ item: slide, index }"
    as="section"
    :items="props.slides"
    :aria-label="$t('home.hero.label')"
    :arrows="multiple"
    :dots="multiple"
    :autoplay="autoplay"
    :watch-drag="multiple"
    :duration="40"
    prev-icon="i-lucide-chevron-left"
    next-icon="i-lucide-chevron-right"
    :prev="{ variant: 'glass', size: 'xl' }"
    :next="{ variant: 'glass', size: 'xl' }"
    fade
    loop
    class="group h-screen min-h-180 max-h-250 bg-accented"
    :ui="{
      viewport: 'h-full',
      container: 'h-full ms-0',
      item: 'h-full ps-0',
      prev: 'start-6 sm:start-6 size-11 justify-center opacity-0 transition-opacity duration-250 group-hover:opacity-100 focus-visible:opacity-100 max-md:hidden',
      next: 'end-6 sm:end-6 size-11 justify-center opacity-0 transition-opacity duration-250 group-hover:opacity-100 focus-visible:opacity-100 max-md:hidden',
      dots: 'bottom-16 gap-2',
      dot: 'size-auto w-2 h-1 rounded-xs bg-inverted/25 transition-[width,background-color] duration-300 data-[state=active]:w-6'
    }"
    @select="selected = $event"
    @pointerenter="pause"
    @pointerleave="resume"
    @focusin="pause"
    @focusout="onFocusOut"
  >
    <div
      :inert="index !== selected"
      class="relative isolate flex h-full flex-col items-center justify-between overflow-hidden px-6 pt-30 pb-26 text-center"
    >
      <NuxtImg
        v-if="slide.image"
        provider="shopify"
        :src="slide.image.url"
        :alt="slide.image.altText ?? ''"
        :width="slide.image.width ?? undefined"
        :height="slide.image.height ?? undefined"
        sizes="xs:100vw sm:100vw md:100vw lg:100vw xl:100vw 2xl:100vw"
        :loading="index === 0 ? 'eager' : 'lazy'"
        :fetchpriority="index === 0 ? 'high' : undefined"
        class="absolute inset-0 -z-10 size-full object-cover transition-transform duration-6000 ease-out motion-reduce:transition-none"
        :class="index === selected ? 'scale-100' : 'scale-104'"
      />

      <div>
        <h2 class="text-4xl sm:text-[44px]/[1.1] font-medium tracking-[-0.01em] text-highlighted">
          {{ slide.title }}
        </h2>

        <p
          v-if="slide.text || slide.link"
          class="mx-auto mt-2.5 max-w-xl text-base text-toned"
        >
          {{ slide.text }}

          <ULink
            v-if="slide.link"
            :to="slide.link.to"
            target="_blank"
            class="text-toned underline decoration-primary/30 underline-offset-4 transition-[text-decoration-color] hover:text-toned hover:decoration-primary"
          >
            {{ slide.link.label }}
          </ULink>
        </p>
      </div>

      <div class="flex w-full max-w-90 flex-col gap-5 md:w-auto md:max-w-none md:flex-row">
        <UButton
          size="xl"
          :label="slide.primary.label"
          :to="slide.primary.to"
          class="md:min-w-60"
        />

        <UButton
          v-if="slide.secondary"
          size="xl"
          variant="glass"
          :label="slide.secondary.label"
          :to="slide.secondary.to"
          class="md:min-w-60"
        />
      </div>
    </div>
  </UCarousel>
</template>
