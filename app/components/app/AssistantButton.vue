<script setup lang="ts">
const { open, supported, offset, toggle } = useAssistant()
</script>

<template>
  <!-- Hidden while the panel is open, which has its own close button -->
  <div
    v-if="supported && !open"
    class="fixed end-6 z-40 transition-[bottom] duration-200"
    :style="{ bottom: `calc(${offset}px + 1rem)` }"
  >
    <UTooltip
      :text="$t('assistant.open')"
      :kbds="['meta', 'i']"
      :content="{ side: 'left' }"
    >
      <UButton
        v-bind="carouselArrow"
        icon="i-lucide-message-circle"
        :aria-label="$t('assistant.open')"
        aria-haspopup="dialog"
        class="size-11 justify-center rounded-full shadow-sm"
        @click="toggle"
      />
    </UTooltip>
  </div>
</template>
