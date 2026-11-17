<script setup lang="ts">
const props = defineProps<{
  filters: FilterFieldsFragment[]
  currencyCode?: string
  sortOptions: Array<{ label: string, value: string }>
  defaultSort: string
  term?: string
  /** The id of the filters panel the button controls */
  controls: string
  count?: number
  expanded?: boolean
}>()

const emit = defineEmits<{
  open: []
}>()

const route = useRoute()

const { chips, sortLabel } = useBrowseState(props)

// Without JavaScript a link to the panel replaces the button and opens it through `:target`.
// It keeps the query so the hash change doesn't reload the page without its filters.
const triggers = computed(() => [
  { key: 'button', class: 'noscript:hidden', onClick: () => emit('open') },
  { key: 'link', class: 'hidden noscript:inline-flex', to: { path: route.path, query: route.query, hash: `#${props.controls}` } }
])
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 pt-5 pb-7">
    <div class="flex flex-wrap items-center gap-2">
      <p
        v-if="count !== undefined && !term"
        role="status"
        class="me-2 text-[13px] font-medium"
      >
        {{ $t('collection.results', { count }, count) }}
      </p>

      <UButton
        v-for="chip in chips"
        :key="chip.key"
        :to="chip.to"
        :label="chip.label"
        :aria-label="$t('filters.remove', { filter: chip.label })"
        color="neutral"
        variant="outline"
        trailing-icon="i-lucide-x"
        class="h-9 rounded-full px-3.5 text-[13px] font-normal ring-accented hover:bg-transparent hover:ring-inverted"
        :ui="{ trailingIcon: 'size-3.5 text-muted' }"
      />
    </div>

    <div class="flex items-center gap-4">
      <p class="text-[13px] text-muted">
        {{ $t('sort.sortedBy', { sort: sortLabel }) }}
      </p>

      <UButton
        v-for="trigger in triggers"
        :key="trigger.key"
        :to="trigger.to"
        color="neutral"
        variant="soft"
        icon="i-lucide-sliders-horizontal"
        aria-haspopup="dialog"
        :aria-controls="controls"
        :aria-expanded="expanded"
        class="h-9 rounded-full px-4 text-[13px]"
        :class="trigger.class"
        :ui="{ leadingIcon: 'size-4' }"
        @click="trigger.onClick?.()"
      >
        {{ $t('filters.label') }}

        <span
          v-if="chips.length"
          class="grid h-5 min-w-5 place-items-center rounded-full bg-inverted px-1.5 text-[11px] text-inverted"
        >
          {{ chips.length }}
        </span>
      </UButton>
    </div>
  </div>
</template>
