<script setup lang="ts">
definePageMeta({
  cart: true
})

const { shopify: { shopName } } = useAppConfig()

const lines = useCart(state => state.data.lines.nodes)

useSeoMeta({
  title: `${$t('cart.title')} | ${shopName}`,
  description: $t('cart.description'),
  robots: 'noindex, nofollow'
})
</script>

<template>
  <UContainer class="pb-24">
    <div class="pt-12 pb-10 text-center">
      <h1 class="text-4xl sm:text-[40px]/[1.1] font-medium text-highlighted">
        {{ $t('cart.title') }}
      </h1>

      <p class="mt-2.5 text-[15px]/[1.6] text-muted">
        {{ $t('cart.description') }}
      </p>
    </div>

    <div
      class="grid gap-10 items-start max-w-290 mx-auto"
      :class="{ 'lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16': lines.length }"
    >
      <CartLines size="lg" />

      <aside
        v-if="lines.length"
        class="flex flex-col gap-7 p-7 rounded-lg border border-default lg:sticky lg:top-[calc(var(--ui-header-height)+24px)]"
      >
        <CartDiscounts size="lg" />

        <CartNote />

        <CartSummary
          size="lg"
          class="pt-6 border-t border-default"
        />
      </aside>
    </div>
  </UContainer>
</template>
