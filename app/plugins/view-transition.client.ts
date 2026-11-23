// A view transition only runs when a product card's image morphs into the gallery, or the gallery back into the card
// on the page it was opened from. Capturing the page before any other navigation would hold it for about 100 ms with
// nothing to animate
export default defineNuxtPlugin(() => {
  const router = useRouter()
  const transition = useProductTransition()

  // The card link just clicked, read before the router runs its guards and before `ProductCard` names its image
  let clicked: string | undefined
  // The page the product was opened from, where the gallery morphs back into the card
  let openedFrom: string | undefined

  document.addEventListener('click', (event) => {
    clicked = ((event.target as Element | null)?.closest?.('article a[href]') as HTMLAnchorElement | null)?.pathname
  }, { capture: true, passive: true })

  const isProduct = (name: unknown) => String(name ?? '').startsWith('products-handle')

  router.beforeEach((to, from) => {
    const opening = isProduct(to.name) && (clicked === to.path || (
      // Back or forward to the product last opened, whose card still has the image's name
      transition.value?.handle === to.params.handle && !!document.querySelector(`article a[href="${CSS.escape(to.path)}"]`)
    ))
    const closing = isProduct(from.name) && transition.value?.handle === from.params.handle && to.fullPath === openedFrom

    if (opening) openedFrom = from.fullPath

    to.meta.viewTransition = opening || closing
  })

  router.afterEach(() => {
    clicked = undefined
  })
})
