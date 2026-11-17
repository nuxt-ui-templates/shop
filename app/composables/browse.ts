import type { ProductFilter } from '@shopify/hydrogen'

import { formatMoney, getFilterRemovalUrl, getSearchResultUrl, getSortByValue, isFilterInputActive, normalizeCollectionSearch, parseCollectionParams } from '@shopify/hydrogen'
import { useCollection } from '@shopify/hydrogen/vue'
import { parseURL } from 'ufo'

export interface BrowseOptions {
  filters: FilterFieldsFragment[]
  currencyCode?: string
  sortOptions: Array<{ label: string, value: string }>
  defaultSort: string
  term?: string
}

export const useRouteSearch = () => {
  const route = useRoute()

  return computed(() => normalizeCollectionSearch(parseURL(route.fullPath).search))
}

/**
 * The number of products of a collection page, which the Storefront API only gives through the availability filter counts.
 * Without that filter it is only known when every product fits on one page.
 */
export const getResultCount = (options: {
  dataSearch: string
  filters?: FilterFieldsFragment[]
  pageInfo?: { hasNextPage: boolean, hasPreviousPage: boolean }
  length: number
}) => {
  const availability = options.filters?.find(filter => filter.id === 'filter.v.availability')

  if (availability?.values.length) {
    const { filters } = parseCollectionParams(new URLSearchParams(options.dataSearch))
    const active = availability.values.filter(value => isFilterInputActive(filters, value.input))

    return (active.length ? active : availability.values).reduce((sum, value) => sum + value.count, 0)
  }

  if (options.pageInfo && !options.pageInfo.hasNextPage && !options.pageInfo.hasPreviousPage) return options.length
}

/**
 * The applied filters as removable chips and the current sort, shared by the toolbar and the filters drawer.
 * It reads the collection store, so call it inside a `CollectionProvider`.
 */
export const useBrowseState = (options: BrowseOptions) => {
  const route = useRoute()
  const search = useRouteSearch()
  const { locale, t } = useI18n()

  const state = useCollection()

  const sort = computed(() => state.value.sortKey ? getSortByValue(state.value.sortKey, state.value.reverse) : options.defaultSort)

  const sortLabel = computed(() => options.sortOptions.find(option => option.value === sort.value)?.label ?? options.sortOptions[0]?.label)

  const clearPath = computed(() => options.term ? getSearchResultUrl({ baseUrl: route.path, term: options.term }) : route.path)

  const money = (amount: number) => options.currencyCode
    ? formatMoney({ amount: String(amount), currencyCode: options.currencyCode }, { locale: locale.value }).toString()
    : String(amount)

  const label = (filter: ProductFilter) => {
    if (filter.price) {
      const { min, max } = filter.price

      if (min !== undefined && min !== null && max !== undefined && max !== null) return t('filters.price.range', { min: money(min), max: money(max) })
      if (min !== undefined && min !== null) return t('filters.price.from', { min: money(min) })
      if (max !== undefined && max !== null) return t('filters.price.upTo', { max: money(max) })
    }

    const value = options.filters.flatMap(group => group.values).find(value => isFilterInputActive([filter], value.input))

    return value?.label ?? t('filters.active')
  }

  const chips = computed(() => state.value.filters.map((filter) => {
    const removal = getFilterRemovalUrl(new URLSearchParams(search.value), filter)

    return {
      key: JSON.stringify(filter),
      label: label(filter),
      to: removal === '?' ? route.path : `${route.path}${removal}`
    }
  }))

  return {
    state,
    sort,
    sortLabel,
    chips,
    clearPath
  }
}
