<script setup lang="ts">
import type { BreadcrumbItem } from '@nuxt/ui'

defineProps<{
  items: BreadcrumbItem[]
}>()
</script>

<template>
  <UBreadcrumb
    :items="items"
    color="neutral"
    :ui="{
      list: 'justify-center gap-2',
      link: 'text-[13px] font-normal',
      separator: 'text-[13px] text-muted'
    }"
  >
    <template #separator>
      <span aria-hidden="true">/</span>
    </template>
  </UBreadcrumb>
</template>
