<script setup lang="ts">
import type { OrderDetailsFieldsFragment, OrderFieldsFragment } from '#shopify/customer-account'

import { formatMoney } from '@shopify/hydrogen'

const props = defineProps<{
  order: OrderFieldsFragment & Partial<Pick<OrderDetailsFieldsFragment, 'fulfillmentStatus'>>
}>()

const localePath = useLocalePath()
const { locale } = useI18n()

const to = computed(() => localePath(`/account/orders/${parseGid(props.order.id)}`))

const items = computed(() => flattenConnection(props.order.lineItems))

const date = computed(() => new Intl.DateTimeFormat(locale.value, {
  dateStyle: 'medium',
  timeZone: 'UTC'
}).format(new Date(props.order.processedAt)))

const total = computed(() => formatMoney(props.order.totalPrice, { locale: locale.value }).toString())

const statuses = computed(() => [
  props.order.financialStatus && {
    label: $t(`account.orders.status.${props.order.financialStatus}`),
    color: orderFinancialColors[props.order.financialStatus] ?? 'neutral'
  },
  props.order.fulfillmentStatus && {
    label: $t(`account.orders.fulfillment.${props.order.fulfillmentStatus}`),
    color: orderFulfillmentColors[props.order.fulfillmentStatus] ?? 'neutral'
  }
].filter(status => !!status))
</script>

<template>
  <article class="grid grid-cols-1 items-center gap-6 rounded-lg border border-default px-6 py-5 transition-colors hover:border-accented md:grid-cols-[auto_minmax(0,1fr)_auto]">
    <div class="flex w-34 gap-2">
      <NuxtImg
        v-for="item in items.slice(0, 2)"
        :key="item.id"
        provider="shopify"
        :src="item.image?.url"
        :alt="item.image?.altText ?? item.title ?? ''"
        width="128"
        height="128"
        class="size-16 rounded-md bg-elevated object-cover"
      />
    </div>

    <div class="min-w-0">
      <h3 class="text-[15px] font-medium text-highlighted">
        <NuxtLink :to="to">
          {{ order.name }}
        </NuxtLink>
      </h3>

      <p class="mt-1 text-sm text-muted">
        <time :datetime="order.processedAt">{{ date }}</time> &middot; {{ $t('account.orders.items', { count: items.length }) }}
      </p>

      <div
        v-if="statuses.length"
        class="mt-2.5 flex flex-wrap gap-1.5"
      >
        <UBadge
          v-for="status in statuses"
          :key="status.label"
          :color="status.color"
          variant="soft"
          :label="status.label"
          class="h-6 rounded-full px-2.5 font-medium"
        />
      </div>
    </div>

    <div class="flex items-center justify-between gap-6 md:justify-end">
      <span class="text-[15px] font-medium text-highlighted">
        {{ total }}
      </span>

      <UButton
        :to="to"
        color="neutral"
        variant="soft"
        size="lg"
        :label="$t('account.orders.view')"
        :aria-label="$t('account.orders.viewLabel', { name: order.name })"
        trailing-icon="i-lucide-arrow-right"
        :ui="{ trailingIcon: 'size-4' }"
        class="h-10 px-4"
      />
    </div>
  </article>
</template>
