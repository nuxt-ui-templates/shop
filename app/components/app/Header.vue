<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { data: items } = await useMenu('main-menu')

const localePath = useLocalePath()

const route = useRoute()

// The value of the open mega menu item, empty when it is closed
const active = ref('')

// A page sets `definePageMeta({ transparentHeader: true })` to lay the header over its hero
const transparent = computed(() => !!route.meta.transparentHeader && !active.value)

const toNavigation = (item: MenuItem): NavigationMenuItem => ({
  label: item.label,
  to: item.to,
  children: item.children.length ? item.children.map(toNavigation) : undefined
})

const mobileItems = computed(() => (items.value ?? []).map(toNavigation))
</script>

<template>
  <UHeader
    :class="{ 'absolute inset-x-0': route.meta.transparentHeader }"
    :ui="{
      root: ['border-none transition-colors duration-300', transparent ? 'bg-transparent backdrop-blur-none' : active ? 'bg-default' : 'bg-default/94 backdrop-blur-md'],
      container: 'max-w-none',
      left: 'flex-1',
      right: 'flex-1 gap-0.5',
      header: 'px-6',
      body: 'px-4 sm:px-4'
    }"
  >
    <template #left>
      <NuxtLink
        :to="localePath('/')"
        :aria-label="$t('header.home')"
        class="focus-visible:outline-3 outline-primary/25 rounded-md p-1 -ms-1"
      >
        <AppLogo class="w-auto h-6 shrink-0" />
      </NuxtLink>
    </template>

    <AppMegaMenu
      v-model:active="active"
      :items="items ?? []"
    />

    <template #right>
      <SearchModal />

      <AppLocaleSelect>
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-globe"
          square
          :aria-label="$t('localization.title')"
        />
      </AppLocaleSelect>

      <AccountMenu />

      <CartModal />
    </template>

    <template #body>
      <UNavigationMenu
        :items="mobileItems"
        orientation="vertical"
        :ui="{
          link: 'py-2.5 text-base font-medium text-highlighted',
          childLink: 'text-[15px] text-muted'
        }"
      />
    </template>
  </UHeader>

  <Transition
    enter-active-class="transition-opacity duration-300"
    enter-from-class="opacity-0"
    leave-active-class="transition-opacity duration-300"
    leave-to-class="opacity-0"
  >
    <div
      v-if="active"
      aria-hidden="true"
      class="fixed inset-0 z-40 bg-inverted/8 backdrop-blur-[14px]"
      @click="active = ''"
    />
  </Transition>
</template>
