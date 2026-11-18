import type { RouteLocationResolved } from 'vue-router'

import { getSelectedProductOptions, normalizeCollectionSearch } from '@shopify/hydrogen'
import { parseURL } from 'ufo'

// Runs the queries of a product or collection page as soon as a visitor points at, focuses or touches a link to it,
// usually a few hundred milliseconds before the click. The page then reads them from the browser cache of
// `useStorefront()`, so it renders and its view transition starts without waiting on Shopify.
// Nuxt already prefetches the code of every visible link, this adds the data and the first images
export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()
  const $img = useImage()
  const { shopify: { collection: { perPage } } } = useAppConfig()

  // Once per URL and visit, the cache keeps the result for as long as the page would.
  // The `prefetch` middleware waits for one still on its way, so a quick click doesn't send the same queries twice
  const prefetches = new Map<string, Promise<void>>()

  // Same URL and same candidate as `NuxtImg` will pick, so the image is already decoded when the page shows it
  const warmImage = (image: ImageFieldsFragment | null | undefined, sizes: string) => {
    if (!image?.url) return

    const { src, srcset, sizes: imageSizes } = $img.getSizes(image.url, {
      provider: 'shopify',
      sizes,
      modifiers: { width: image.width ?? undefined, height: image.height ?? undefined }
    })

    const element = new Image()

    if (imageSizes) element.sizes = imageSizes
    if (srcset) element.srcset = srcset
    if (src) element.src = src
  }

  const prefetchProduct = async (storefront: ReturnType<typeof useStorefront>, route: RouteLocationResolved, localization: Parameters<typeof loadAllProducts>[1]['localization']) => {
    const handle = String(route.params.handle)

    const [{ data }] = await Promise.all([
      storefront.request(PRODUCT_QUERY, {
        variables: productInputSchema.parse({
          handle,
          selectedOptions: getSelectedProductOptions({ searchParams: toSearchParams(route.query) }),
          ...localization
        }),
        cache: 'long'
      }),
      storefront.request(PRODUCT_RECOMMENDATIONS_QUERY, {
        variables: productInputSchema.parse({ handle, ...localization }),
        cache: 'long'
      })
    ])

    // The gallery leads with the image of the variant in the URL, see `ProductGallery`
    const media = flattenConnection(data?.product?.media)
    const variantUrl = data?.product?.selectedOrFirstAvailableVariant?.image?.url
    const lead = media.find(item => mediaUrl(item) === variantUrl) ?? media[0]

    if (lead?.__typename === 'MediaImage') warmImage(lead.image, PRODUCT_IMAGE_SIZES)
  }

  const prefetchCollection = async (storefront: ReturnType<typeof useStorefront>, route: RouteLocationResolved, localization: Parameters<typeof loadAllProducts>[1]['localization'], locale: string) => {
    const search = normalizeCollectionSearch(parseURL(route.fullPath).search)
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
    const route = router.resolve(href)
    // Localized routes are named like `products-handle___de-de`
    const [name, locale] = String(route.name ?? '').split('___')

    if (prefetches.has(route.fullPath) || !locale || !['products-handle', 'collections-handle-type', 'collections-all'].includes(name!)) return

    const [language, country] = locale.split('-')
    const localization = localizationParamsSchema.parse({ language, country })
    const storefront = nuxtApp.runWithContext(() => useStorefront()) as ReturnType<typeof useStorefront>

    const task = name === 'products-handle'
      ? prefetchProduct(storefront, route, localization)
      : prefetchCollection(storefront, route, localization, locale)

    // A failed prefetch costs nothing, the page fetches again on its own
    prefetches.set(route.fullPath, task.catch(() => {
      prefetches.delete(route.fullPath)
    }))
  }

  const onIntent = (event: Event) => {
    const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null

    if (!link || link.origin !== window.location.origin || link.target === '_blank') return

    prefetch(`${link.pathname}${link.search}`)
  }

  for (const type of ['pointerover', 'focusin', 'touchstart']) {
    document.addEventListener(type, onIntent, { capture: true, passive: true })
  }

  return {
    provide: {
      prefetching: (path: string) => prefetches.get(path)
    }
  }
})
