<script setup lang="ts">
withDefaults(defineProps<{
  count?: number
}>(), {
  count: 6
})
</script>

<template>
  <ul class="grid grid-cols-3 gap-x-8 gap-y-10">
    <li
      v-for="index in count"
      :key="index"
      class="flex flex-col items-center"
    >
      <USkeleton class="aspect-4/3 w-full rounded-lg" />
      <USkeleton class="mt-4 h-4 w-1/2" />
      <USkeleton class="mt-2.5 h-3.5 w-1/3" />
    </li>
  </ul>
</template>
