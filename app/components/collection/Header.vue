<script setup lang="ts">
defineProps<{
  title?: string
  description?: string
}>()
</script>

<template>
  <div class="pt-12 pb-8 text-center">
    <h1 class="text-4xl font-medium sm:text-[40px]/[1.1]">
      {{ title }}
    </h1>

    <p
      v-if="description"
      class="mx-auto mt-2.5 max-w-130 text-[15px]/[1.6] text-muted"
    >
      {{ description }}
    </p>

    <slot />
  </div>
</template>
