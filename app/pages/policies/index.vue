<script setup lang="ts">
const { shopify: { shopName } } = useAppConfig()
const localePath = useLocalePath()

const { data: policies, error } = await usePolicies()

if (error.value) {
  throw createError({
    status: error.value.status,
    statusText: error.value.statusText,
    message: error.value.message,
    fatal: true
  })
}

useSeoMeta({
  title: `${$t('policies.title')} | ${shopName}`,
  description: $t('policies.description')
})
</script>

<template>
  <UContainer class="pb-24">
    <div class="pt-14 pb-10 text-center">
      <h1 class="text-[32px]/[1.15] sm:text-[40px]/[1.15] font-medium text-highlighted text-balance">
        {{ $t('policies.title') }}
      </h1>

      <p class="mt-3 mx-auto max-w-130 text-[15px]/[1.6] text-muted">
        {{ $t('policies.description') }}
      </p>
    </div>

    <ul
      v-if="policies?.length"
      class="mx-auto max-w-170 border-t border-default"
    >
      <li
        v-for="policy in policies"
        :key="policy.id"
        class="border-b border-default"
      >
        <NuxtLink
          :to="localePath(`/policies/${policy.handle}`)"
          class="group flex items-center gap-6 px-3 py-6 transition-colors duration-250 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <div class="flex-1 min-w-0">
            <h2 class="text-[17px]/[1.4] font-medium">
              {{ policy.title }}
            </h2>

            <span class="block mt-1 truncate text-[15px]/[1.5] text-muted">
              {{ policyExcerpt(policy.body) }}
            </span>
          </div>

          <UIcon
            name="i-lucide-chevron-right"
            class="shrink-0 size-4.5 text-muted transition-transform duration-250 group-hover:translate-x-0.75"
          />
        </NuxtLink>
      </li>
    </ul>

    <p
      v-else
      class="text-center text-[15px] text-muted"
    >
      {{ $t('policies.empty') }}
    </p>
  </UContainer>
</template>
