<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

definePageMeta({
  middleware: 'shopify:customer-account'
})

const { login } = useCustomerAccountSession()
const localePath = useLocalePath()
const route = useRoute()
const { t } = useI18n()

const { data: customer, error } = await useCustomerAccountData('account-customer', `#graphql
  query FetchAccountCustomer {
    customer {
      firstName
      lastName
    }
  }
`, {
  transform: data => data?.customer
})

if (error.value?.status === 401) {
  await login({ returnTo: route.fullPath })
} else if (error.value) {
  throw createError({
    status: error.value.status,
    statusText: error.value.statusText,
    message: error.value.message || t('account.toast.error.get'),
    fatal: true
  })
}

const name = computed(() => [customer.value?.firstName, customer.value?.lastName].filter(Boolean).join(' '))

const links = computed<NavigationMenuItem[]>(() => [
  { label: t('account.orders.title'), to: localePath('/account/orders') },
  { label: t('account.profile.title'), to: localePath('/account/profile') },
  { label: t('account.addresses.title'), to: localePath('/account/addresses') }
])

useSeoMeta({
  robots: 'noindex, nofollow'
})
</script>

<template>
  <UContainer class="pb-24">
    <div class="pt-12 pb-7 text-center">
      <h1 class="text-4xl sm:text-[40px]/[1.1] font-medium text-highlighted">
        {{ name ? $t('account.greeting', { name }) : $t('account.welcome') }}
      </h1>

      <form
        method="post"
        action="/account/logout"
        class="mt-3.5"
      >
        <UButton
          type="submit"
          color="neutral"
          variant="ghost"
          size="lg"
          icon="i-lucide-log-out"
          :label="$t('account.logout')"
          :ui="{ leadingIcon: 'size-4' }"
          class="h-9 px-3.5 text-muted hover:text-highlighted"
        />
      </form>
    </div>

    <UNavigationMenu
      :items="links"
      variant="link"
      color="neutral"
      highlight
      highlight-color="primary"
      :aria-label="$t('account.label')"
      :ui="{
        root: 'justify-center border-b border-default',
        list: 'gap-8',
        item: 'py-0',
        link: 'px-0 py-3.5 hover:text-highlighted transition-colors after:-bottom-px after:inset-x-0 after:h-0.5 after:rounded-none'
      }"
    />

    <div class="max-w-240 mx-auto pt-12">
      <NuxtPage />
    </div>
  </UContainer>
</template>
