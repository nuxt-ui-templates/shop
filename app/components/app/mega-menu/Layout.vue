<script setup lang="ts">
defineProps<{
  label: string
  links?: { label: string, to: string }[]
}>()
</script>

<template>
  <div
    role="region"
    :aria-label="$t('megaMenu.label', { title: label })"
    class="mx-auto grid max-w-310 gap-16 px-12 pt-12 pb-18"
    :class="links?.length ? 'grid-cols-[minmax(0,1fr)_345px]' : 'grid-cols-1'"
  >
    <div class="min-w-0">
      <slot />
    </div>

    <ul
      v-if="links?.length"
      class="border-s border-default ps-16"
    >
      <li
        v-for="link in links"
        :key="link.to"
      >
        <ULink
          :to="link.to"
          class="block py-2 text-[15px] font-medium text-highlighted underline-offset-4 hover:underline"
          raw
        >
          {{ link.label }}
        </ULink>
      </li>
    </ul>
  </div>
</template>
