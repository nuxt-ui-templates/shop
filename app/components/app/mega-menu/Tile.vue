<script setup lang="ts">
const props = defineProps<{
  to: string
  title: string
  image?: ImageFieldsFragment | null
  meta?: string
  cta: string
}>()
</script>

<template>
  <li class="group text-center">
    <NuxtLink
      :to="props.to"
      tabindex="-1"
      aria-hidden="true"
      class="block aspect-4/3 overflow-hidden rounded-lg bg-elevated"
    >
      <NuxtImg
        v-if="props.image"
        provider="shopify"
        :src="props.image.url"
        alt=""
        :width="480"
        :height="360"
        sizes="320px"
        class="size-full object-cover transition-transform duration-500 ease-soft group-hover:scale-104"
      />
    </NuxtLink>

    <NuxtLink
      :to="props.to"
      class="mt-3.5 block text-[17px] font-medium"
    >
      {{ props.title }}
    </NuxtLink>

    <p class="mt-1.5 flex justify-center gap-4.5 text-sm text-muted">
      <slot name="meta">
        <span v-if="props.meta">{{ props.meta }}</span>
      </slot>

      <NuxtLink
        :to="props.to"
        class="text-toned underline decoration-primary/30 underline-offset-4 transition-[text-decoration-color] hover:decoration-primary"
      >
        {{ props.cta }}
      </NuxtLink>
    </p>
  </li>
</template>
