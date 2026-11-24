<script setup lang="ts">
import type { DrawerProps } from '@nuxt/ui'
import type { Locale } from '#i18n'

const { countries, languages, select } = await useLocaleSelect()
const { locale: current, locales } = useI18n()

const open = ref(false)
const focus = useDrawerFocus(open)
const drawer = useLazyDrawer(open)

// The drawer rises to the footer's height, so it reads as the footer turning into the settings
const footerHeight = ref<number>()

const measure = () => {
  footerHeight.value = document.querySelector('footer')?.offsetHeight
}

watch(open, (value) => {
  if (!value) return

  measure()
  window.addEventListener('resize', measure)
})

watch(open, (value) => {
  if (!value) window.removeEventListener('resize', measure)
})

onBeforeUnmount(() => window.removeEventListener('resize', measure))

// Besides the focus handlers, `DrawerContent` passes extra attributes to the element, so the height can live on the
// drawer itself
const content = computed(() => ({
  ...focus,
  ...(footerHeight.value ? { style: { '--footer-height': `${footerHeight.value}px` } } : {})
}) as DrawerProps['content'])

const country = computed(() => countries.value.find(item => item.active)?.locale)
const language = computed(() => languages.value.find(item => item.active)?.locale)

const change = async (locale?: Locale) => {
  if (!locale || locale === current.value) return

  open.value = false

  await select(locale)
}

const matches = (item: { code: string, label: string }, query: string) =>
  [item.code, item.label].some(value => value.toLowerCase() === query.trim().toLowerCase())

useAgentTool(defineAgentTool<{ country?: string, language?: string }>({
  name: 'set_market',
  description: 'Change the country and language of the store, which sets the currency of its prices. Use when the user is shopping from another country, or wants prices in another currency or the site in another language.',
  inputSchema: {
    type: 'object',
    properties: {
      country: { type: 'string', description: 'The country, as its name or ISO code, like "Germany" or "DE". The current one by default.' },
      language: { type: 'string', description: 'The language, as its name or code, like "Deutsch" or "de". The current one by default.' }
    }
  },
  execute({ country, language }) {
    const target = {
      country: country ? countries.value.find(item => matches(item, country)) : countries.value.find(item => item.active),
      language: language ? languages.value.find(item => matches(item, language)) : languages.value.find(item => item.active)
    }

    if (!target.country) throw new Error(`The store doesn't sell to "${country}". It sells to ${countries.value.map(item => item.code).join(', ')}.`)
    if (!target.language) throw new Error(`The store isn't in "${language}". It's in ${languages.value.map(item => item.label).join(', ')}.`)

    const locale = `${target.language.code}-${target.country.code}`.toLowerCase() as Locale

    if (!locales.value.some(item => item.code === locale)) throw new Error(`The store isn't in ${target.language.label} for ${target.country.label}.`)
    if (locale === current.value) return `The store already shows ${target.country.label} in ${target.language.label}.`

    // The store reloads in the new market, so it waits for the agent to have this answer
    setTimeout(() => change(locale), 250)

    return `Switching the store to ${target.country.label} in ${target.language.label}, with prices in ${target.country.currency}. The page reloads, so read it again before acting on it.`
  }
}))
</script>

<template>
  <component
    :is="drawer"
    v-if="drawer"
    v-model:open="open"
    :content="content"
    :title="$t('localization.title')"
    :description="$t('localization.description')"
    :ui="{
      content: footerHeight ? 'h-(--footer-height)' : undefined,
      container: 'w-full max-w-(--ui-container) mx-auto px-6 pt-10 pb-12',
      title: 'text-xl font-medium',
      description: 'text-[15px]'
    }"
  >
    <slot />

    <template #body>
      <!-- Loaded when the drawer opens, the menus and their search weigh more than the rest of the header -->
      <LazyAppLocaleSelectFields
        :country="country"
        :language="language"
        :countries="countries"
        :languages="languages"
        @change="change"
      />
    </template>
  </component>

  <!-- The button alone until the drawer renders, a click renders it open -->
  <span
    v-else
    class="contents"
    @click="open = true"
  >
    <slot />
  </span>
</template>
