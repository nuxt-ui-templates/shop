<script setup lang="ts">
import type { OrderDetailsFieldsFragment, OrderFieldsFragment } from '#shopify/customer-account'

defineProps<{
  orders: (OrderFieldsFragment & Partial<Pick<OrderDetailsFieldsFragment, 'fulfillmentStatus'>>)[]
}>()

const localePath = useLocalePath()
</script>

<template>
  <section>
    <h2 class="mb-6 text-2xl/[1.25] font-medium text-highlighted">
      {{ $t('account.orders.title') }}
    </h2>

    <div
      v-if="orders?.length"
      class="flex flex-col gap-3"
    >
      <AccountOrder
        v-for="order in orders"
        :key="order.id"
        :order="order"
      />
    </div>

    <div
      v-else
      class="flex flex-col items-center gap-4 py-16 text-center"
    >
      <UIcon
        name="i-lucide-package-open"
        class="size-10 text-dimmed"
      />

      <p class="text-[15px] text-muted">
        {{ $t('account.orders.empty') }}
      </p>

      <UButton
        :to="localePath('/')"
        size="xl"
        :label="$t('account.orders.browse')"
        class="mt-2 min-w-60"
      />
    </div>
  </section>
</template>
