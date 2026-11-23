// A view transition only runs when a product card's image morphs into the gallery, or the gallery back into the card.
// Capturing the page before any other navigation would hold it for about 100 ms with nothing to animate
export default defineNuxtPlugin(() => {
  const router = useRouter()
  const transition = useProductTransition()

  const isProduct = (name: unknown) => String(name ?? '').startsWith('products-handle')

  router.beforeEach((to, from) => {
    const opening = isProduct(to.name) && !!document.querySelector(`article a[href="${CSS.escape(to.path)}"]`)
    const closing = isProduct(from.name) && !!transition.value && transition.value.handle === from.params.handle && !isProduct(to.name)

    to.meta.viewTransition = opening || closing
  })
})
