<script setup lang="ts">
const { data: menu } = await useMenu('footer')

const { countries } = await useLocaleSelect()

const { t, localeProperties } = useI18n()
const localePath = useLocalePath()

// Stores without a `footer` menu still link to their policies
const policies = menu.value?.length ? [] : (await usePolicies()).data.value ?? []

const showCookiePreferences = () => window.privacyBanner?.showPreferences()

const country = computed(() => {
  const active = countries.value.find(country => country.active)

  if (!active) return

  // Some stores, like mock.shop, return countries without a name
  const name = active.label || new Intl.DisplayNames([localeProperties.value.language ?? 'en'], { type: 'region' }).of(active.code)

  return `${name} · ${active.currency.split(' ')[0]}`
})

const columns = computed(() => [{
  label: t('footer.shop'),
  links: [
    { label: t('footer.links.allProducts'), to: localePath('/collections/all') },
    { label: t('footer.links.collections'), to: localePath('/collections') },
    { label: t('footer.links.blogs'), to: localePath('/blogs') },
    { label: t('footer.links.search'), to: localePath('/search') }
  ]
}, {
  label: t('footer.resources'),
  links: [
    { label: t('footer.links.github'), to: 'https://github.com/nuxt-modules/shopify', target: '_blank' },
    { label: t('footer.links.module'), to: 'https://nuxt.com/modules/shopify', target: '_blank' },
    { label: t('footer.links.documentation'), to: 'https://shopify.nuxtjs.org', target: '_blank' },
    { label: t('footer.links.npm'), to: 'https://npmx.dev/package/@nuxtjs/shopify', target: '_blank' }
  ]
}, {
  label: t('footer.policies'),
  links: menu.value?.length
    ? menu.value.map(item => ({ label: item.label, to: item.to }))
    : policies.map(policy => ({ label: policy.title, to: localePath(`/policies/${policy.handle}`) })),
  cookies: true
}])
</script>

<template>
  <UFooter
    class="bg-inverted text-dimmed"
    :ui="{
      top: 'pt-20 pb-0 lg:pt-20 lg:pb-0',
      container: 'relative mt-16 flex flex-wrap items-center justify-between gap-4 py-6 text-[13px] before:absolute before:inset-x-6 before:top-0 before:h-px before:bg-(--ui-color-neutral-800) lg:gap-4 lg:py-6',
      left: 'order-1 mt-0 justify-start lg:order-1',
      right: 'order-2 mt-0 justify-end lg:order-2'
    }"
  >
    <template #top>
      <UContainer class="grid grid-cols-2 gap-12 lg:grid-cols-[minmax(0,6fr)_repeat(3,minmax(0,2fr))]">
        <div class="col-span-2 lg:col-span-1">
          <AppLogo class="text-inverted" />

          <p class="mt-4 max-w-85 text-sm/[1.6]">
            {{ $t('footer.description') }}
          </p>
        </div>

        <nav
          v-for="column in columns"
          :key="column.label"
          :aria-label="column.label"
        >
          <p class="mb-4 text-sm font-medium text-inverted">
            {{ column.label }}
          </p>

          <ul class="flex flex-col gap-2.5 text-sm">
            <li
              v-for="link in column.links"
              :key="link.to"
            >
              <ULink
                :to="link.to"
                :target="'target' in link ? link.target : undefined"
                class="text-dimmed transition-colors hover:text-inverted"
                raw
              >
                {{ link.label }}
              </ULink>
            </li>

            <li v-if="'cookies' in column">
              <button
                type="button"
                class="cursor-pointer text-dimmed transition-colors hover:text-inverted"
                @click="showCookiePreferences"
              >
                {{ $t('footer.cookies') }}
              </button>
            </li>
          </ul>
        </nav>
      </UContainer>
    </template>

    <template #left>
      <p>
        {{ $t('footer.builtWith') }}
        <ULink
          to="https://github.com/nuxt-modules/shopify/tree/main/template"
          target="_blank"
          class="text-dimmed transition-colors hover:text-inverted"
          raw
        >Nuxt Shopify</ULink>.
        {{ $t('footer.message') }}
      </p>
    </template>

    <template #right>
      <AppLocaleSelect>
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-globe"
          :label="country ?? $t('localization.title')"
          class="-ms-3 h-9 px-3 sm:ms-0 sm:-me-3 text-[13px] font-normal text-(--ui-color-neutral-300) hover:bg-transparent hover:text-inverted active:bg-transparent"
          :ui="{ leadingIcon: 'size-4' }"
        />
      </AppLocaleSelect>
    </template>
  </UFooter>
</template>
