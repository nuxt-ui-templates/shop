import type { RouteLocationResolved } from 'vue-router'

// Runs the queries of a product or collection page as soon as a visitor rests the pointer on a link, touches it or
// focuses it, usually a few hundred milliseconds before the click. The page then reads them from the browser cache of
// `useStorefront()`, so it renders and its view transition starts without waiting on Shopify.
// Nuxt prefetches the code of the same links, this adds the data and the first images
export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()
  const warmImage = useWarmImage()
  const { shopify: { collection: { perPage } } } = useAppConfig()

  // Long enough to skip the links a pointer only crosses, like the other items of the mega menu on its way
  const INTENT_DELAY = 80

  // Once per URL and visit, the cache keeps the result for as long as the page would.
  // The `prefetch` middleware waits for one still on its way, so a quick click doesn't send the same queries twice
  const prefetches = new Map<string, Promise<void>>()
  // Links already looked at, prefetched or not, so moving over a card's image and title doesn't resolve its route again
  const seen = new Set<string>()

  type Localization = Parameters<typeof productRecommendationsVariables>[1]
  type Storefront = ReturnType<typeof useStorefront>

  const prefetchProduct = async (storefront: Storefront, route: RouteLocationResolved, localization: Localization) => {
    const handle = String(route.params.handle)

    const [{ data }] = await Promise.all([
      storefront.request(PRODUCT_QUERY, { variables: productVariables(handle, route.query, localization), cache: 'long' }),
      storefront.request(PRODUCT_RECOMMENDATIONS_QUERY, { variables: productRecommendationsVariables(handle, localization), cache: 'long' })
    ])

    // The gallery leads with the image of the variant in the URL, see `ProductGallery`
    const media = flattenConnection(data?.product?.media)
    const variantUrl = data?.product?.selectedOrFirstAvailableVariant?.image?.url
    const lead = media.find(item => mediaUrl(item) === variantUrl) ?? media[0]

    if (lead?.__typename === 'MediaImage') warmImage(lead.image, PRODUCT_IMAGE_SIZES)
  }

  const prefetchCollection = async (storefront: Storefront, route: RouteLocationResolved, localization: Localization, locale: string) => {
    const search = collectionSearch(route.fullPath)
    const handle = route.params.handle ? String(route.params.handle) : undefined

    // The tabs of a department without nested menu items come from its products' tags, see `CollectionTabs`
    const { data: menu } = nuxtApp.runWithContext(() => useNuxtData<MenuItem[]>(`${locale}-menu-main-menu`)) as ReturnType<typeof useNuxtData<MenuItem[]>>
    const department = handle && menu.value?.find(item => item.kind === 'collection' && item.handle === handle)

    const [result] = await Promise.all([
      handle
        ? loadCollection(storefront, { handle, type: route.params.type ? String(route.params.type) : undefined, search, perPage, localization })
            .then(({ collection }) => flattenConnection(collection?.products))
        : loadAllProducts(storefront, { search, perPage, localization })
            .then(({ products }) => flattenConnection(products)),
      department && !department.children.length && handle ? loadDepartmentTags(storefront, handle, localization) : undefined,
      storefront.request(STORE_COLLECTIONS_QUERY, { variables: localization, cache: 'long' })
    ])

    // The first row of cards, which the page loads eagerly
    for (const product of result.slice(0, 4)) warmImage(flattenConnection(product.images)[0], PRODUCT_CARD_IMAGE_SIZES)
  }

  const prefetch = (href: string) => {
    if (seen.has(href)) return

    seen.add(href)

    const route = router.resolve(href)
    // Localized routes are named like `products-handle___de-de`
    const [name, locale] = String(route.name ?? '').split('___')

    if (prefetches.has(route.fullPath) || !locale || !['products-handle', 'collections-handle-type', 'collections-all'].includes(name!)) return

    const [language, country] = locale.split('-')
    const localization = toLocalizationParams({ language: language!, country: country! })
    const storefront = nuxtApp.runWithContext(() => useStorefront()) as Storefront

    const task = name === 'products-handle'
      ? prefetchProduct(storefront, route, localization)
      : prefetchCollection(storefront, route, localization, locale)

    // A failed prefetch costs nothing, the page fetches again on its own, and the next visit to the link retries
    prefetches.set(route.fullPath, task.catch(() => {
      prefetches.delete(route.fullPath)
      seen.delete(href)
    }))
  }

  const linkOf = (event: Event) => {
    const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null

    if (!link || link.origin !== window.location.origin || link.target === '_blank') return

    return link
  }

  const hrefOf = (link: HTMLAnchorElement) => `${link.pathname}${link.search}`

  // A touch fires `pointerover` too, and `pointercancel` once the browser takes it over to scroll
  let intent: { link: HTMLAnchorElement, timer: ReturnType<typeof setTimeout> } | undefined

  const cancel = (event: Event) => {
    if (intent && (event.type === 'pointercancel' || !intent.link.contains((event as PointerEvent).relatedTarget as Node | null))) {
      clearTimeout(intent.timer)
      intent = undefined
    }
  }

  document.addEventListener('pointerover', (event) => {
    const link = linkOf(event)

    if (!link || link === intent?.link || seen.has(hrefOf(link))) return
    if (intent) clearTimeout(intent.timer)

    intent = {
      link,
      timer: setTimeout(() => {
        intent = undefined
        prefetch(hrefOf(link))
      }, INTENT_DELAY)
    }
  }, { capture: true, passive: true })

  document.addEventListener('pointerout', cancel, { capture: true, passive: true })
  document.addEventListener('pointercancel', cancel, { capture: true, passive: true })

  // Keyboard focus says what comes next as surely as a click. A click, a tap shorter than the delay above, starts it
  // before the navigation does, so the middleware waits for it instead of the page sending the same queries
  for (const type of ['focusin', 'click']) {
    document.addEventListener(type, (event) => {
      const link = linkOf(event)

      if (!link) return
      if (intent?.link === link) {
        clearTimeout(intent.timer)
        intent = undefined
      }

      prefetch(hrefOf(link))
    }, { capture: true, passive: true })
  }

  // A touch screen has no hover, so a link shows no intent before it's tapped. Once scrolling stops, the links nearest
  // the middle of the screen are the likeliest taps, and they get their code and data like a hovered link would
  const SETTLE_DELAY = 300
  const SETTLE_LIMIT = 4

  const touch = window.matchMedia('(hover: none)')
  // Links already warmed this way, so scrolling back over them doesn't start again
  const settled = new Set<string>()
  let settleTimer: ReturnType<typeof setTimeout> | undefined

  // The same check as Nuxt's own prefetching, nothing speculative on a data saver or a 2G connection
  const canPrefetch = () => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean, effectiveType?: string } }).connection

    return document.visibilityState === 'visible' && !connection?.saveData && !connection?.effectiveType?.includes('2g')
  }

  const settle = () => {
    if (!touch.matches || !canPrefetch()) return

    const center = window.innerHeight / 2
    const distances = new Map<string, number>()

    for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (link.origin !== window.location.origin || link.pathname === window.location.pathname || (link.target && link.target !== '_self') || link.hasAttribute('download')) continue

      const href = hrefOf(link)

      if (settled.has(href)) continue

      // Only the middle half of the screen, which leaves out a sticky header and links that are hidden or barely in view
      const rect = link.getBoundingClientRect()
      const distance = Math.abs(rect.top + rect.height / 2 - center)

      if (!rect.width || !rect.height || distance > center / 2) continue

      distances.set(href, Math.min(distances.get(href) ?? Infinity, distance))
    }

    const nearest = [...distances].sort((a, b) => a[1] - b[1]).slice(0, SETTLE_LIMIT)

    for (const [href] of nearest) {
      settled.add(href)
      preloadRouteComponents(href).catch(() => {})
      // The payload of a cached page, the same hook `NuxtLink` calls when it prefetches
      nuxtApp.callHook('link:prefetch', href)?.catch(() => {})
      prefetch(href)
    }
  }

  // Scrolls before the page is ready are left alone, they would compete with its largest image
  onNuxtReady(() => {
    window.addEventListener('scroll', () => {
      clearTimeout(settleTimer)
      settleTimer = setTimeout(settle, SETTLE_DELAY)
    }, { capture: true, passive: true })

    // A tap already prefetches its own link, the others would only compete with it
    document.addEventListener('pointerdown', () => clearTimeout(settleTimer), { capture: true, passive: true })
  })

  return {
    provide: {
      prefetching: (path: string) => prefetches.get(path)
    }
  }
})
