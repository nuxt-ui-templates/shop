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
    class="h-10 tabular-nums"
    :class="totalQuantity ? 'px-2.5' : 'w-10 justify-center'"
    @click="openDrawer"
  />

  <USlideover
    v-model:open="open"
    :description="$t('cart.description')"
    :ui="{
      content: 'sm:max-w-115',
      header: 'h-(--ui-header-height) py-0 ps-6 pe-4 sm:ps-6 sm:pe-4 justify-between',
      title: 'flex items-center gap-2.5 text-xl',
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
        class="justify-center min-w-6 px-1.75 tabular-nums"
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
