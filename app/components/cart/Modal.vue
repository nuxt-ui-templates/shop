<script setup lang="ts">
const open = useCartDrawer()
const localePath = useLocalePath()
const route = useRoute()

const totalQuantity = useCart(state => state.data.totalQuantity)
const hasLines = useCart(state => state.data.lines.nodes.length > 0)

const openDrawer = (event: MouseEvent) => {
  if (route.meta.cart) return

  event.preventDefault()

  open.value = true
}

onMounted(() => window.Shopify?.actions?.openCart?.configure({
  handler: async () => {
    open.value = true
  }
}))

watch(() => route.path, () => open.value = false)
</script>

<template>
  <UButton
    :to="localePath('/cart')"
    icon="i-lucide-shopping-bag"
    color="neutral"
    variant="ghost"
    :label="totalQuantity ? String(totalQuantity) : undefined"
    :aria-label="totalQuantity ? $t('cart.openCount', totalQuantity) : $t('cart.open')"
    aria-haspopup="dialog"
    class="h-10 gap-1.5 tabular-nums"
    :class="totalQuantity ? 'px-2.5' : 'w-10 justify-center'"
    :ui="{ leadingIcon: 'size-5' }"
    @click="openDrawer"
  />

  <USlideover
    v-model:open="open"
    :description="$t('cart.description')"
    :close="{ square: true, class: 'size-10 justify-center', ui: { leadingIcon: 'size-5' } }"
    :ui="{
      overlay: 'bg-inverted/42',
      content: 'sm:max-w-115 sm:ring-0 sm:shadow-none',
      header: 'h-16 min-h-16 py-0 ps-6 pe-4 sm:ps-6 sm:pe-4 justify-between',
      title: 'flex items-center gap-2.5 text-xl font-medium',
      description: 'sr-only',
      close: 'static',
      body: 'flex flex-col p-0 sm:p-0',
      footer: 'block pt-5 px-6 pb-6 sm:px-6'
    }"
  >
    <template #title>
      {{ $t('cart.title') }}

      <UBadge
        color="neutral"
        variant="soft"
        :label="String(totalQuantity)"
        class="justify-center h-6 min-w-6 px-1.75 rounded-full text-toned tabular-nums"
      />
    </template>

    <template #body>
      <CartLines class="grow" />
    </template>

    <template
      v-if="hasLines"
      #footer
    >
      <CartDiscounts />

      <CartSummary class="mt-5">
        <UButton
          :to="localePath('/cart')"
          color="neutral"
          variant="soft"
          size="xl"
          :label="$t('cart.view')"
        />
      </CartSummary>
    </template>
  </USlideover>
</template>
