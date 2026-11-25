<script setup lang="ts">
const { open, supported, offset, toggle } = useAssistant()
</script>

<template>
  <!-- Hidden while the panel is open, which has its own close button -->
  <div
    v-if="supported && !open"
    class="fixed end-4 z-40 transition-[bottom] duration-200"
    :style="{ bottom: `calc(${offset}px + 1rem)` }"
  >
    <UTooltip
      :text="$t('assistant.open')"
      :kbds="['meta', 'i']"
      :content="{ side: 'left' }"
    >
      <UButton
        icon="i-lucide-sparkles"
        color="neutral"
        variant="outline"
        :aria-label="$t('assistant.open')"
        aria-haspopup="dialog"
        class="size-12 justify-center rounded-full bg-default shadow-lg"
        :ui="{ leadingIcon: 'size-5' }"
        @click="toggle"
      />
    </UTooltip>
  </div>
</template>
