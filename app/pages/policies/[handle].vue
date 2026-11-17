<script setup lang="ts">
definePageMeta({
  validate: route => typeof route.params.handle === 'string'
})

const { shopify: { shopName } } = useAppConfig()
const localePath = useLocalePath()
const route = useRoute()

const handle = computed(() => route.params.handle as string)

const { data: policies, error } = await usePolicies()

const policy = computed(() => policies.value?.find(p => p.handle === handle.value))

if (error.value) {
  throw createError({
    status: error.value.status,
    statusText: error.value.statusText,
    message: error.value.message,
    fatal: true
  })
}

if (!policy.value) {
  throw createError({
    status: 404,
    statusText: `${$t('error.notFound')}: ${route.fullPath}`,
    message: $t('error.policy'),
    fatal: true
  })
}

useSeoMeta({
  title: `${policy.value?.title} | ${shopName}`,
  description: $t('policies.description')
})
</script>

<template>
  <UContainer class="pb-24">
    <header class="py-14 text-center">
      <h1 class="text-[32px]/[1.15] sm:text-[40px]/[1.15] font-medium text-highlighted text-balance">
        {{ policy?.title }}
      </h1>
    </header>

    <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,680px)_minmax(0,1fr)] lg:gap-x-16">
      <div class="hidden lg:block justify-self-end w-50">
        <nav
          :aria-label="$t('policies.title')"
          class="sticky top-24"
        >
          <ULink
            :to="localePath('/policies')"
            raw
            class="block mb-1.5 px-3 py-1.5 rounded-md text-[13px] text-muted transition-colors duration-250 hover:bg-elevated hover:text-highlighted"
          >
            {{ $t('policies.title') }}
          </ULink>

          <ul class="grid gap-0.5">
            <li
              v-for="item in policies"
              :key="item.id"
            >
              <ULink
                :to="localePath(`/policies/${item.handle}`)"
                raw
                class="block px-3 py-2 rounded-md text-sm transition-colors duration-250"
                active-class="bg-elevated font-medium text-highlighted"
                inactive-class="text-muted hover:bg-elevated hover:text-highlighted"
              >
                {{ item.title }}
              </ULink>
            </li>
          </ul>
        </nav>
      </div>

      <ShopifyHtml
        v-if="policy?.body"
        :value="policy.body"
        class="mx-auto w-full max-w-170 text-[17px]/[1.7] text-toned text-pretty *:first:mt-0 *:last:mb-0 lg:mx-0"
      />
    </div>
  </UContainer>
</template>
