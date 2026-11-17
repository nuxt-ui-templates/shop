<script setup lang="ts">
const localePath = useLocalePath()
</script>

<template>
  <NuxtLink
    :to="localePath('/')"
    :aria-label="$t('header.home')"
    class="inline-flex shrink-0 items-center gap-2.5 text-base font-semibold tracking-[0.02em] uppercase"
  >
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class="shrink-0"
    >
      <path d="M2 19h7.5L13.5 12 9 4.5 2 19z" />
      <path d="M13.5 19H22l-4.2-7.3-4.3 7.3" />
    </svg>

    Nuxt Shopify
  </NuxtLink>
</template>
