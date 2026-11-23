// Nuxt loads the `_payload.json` of an ISR page before navigating to it, including when only its query changes, like
// a product variant, a filter, the sort or the next page of a collection. Each query is its own ISR page, rendered
// again on the server the first time it's asked for, which held a variant change for about 600 ms.
// These navigations get an empty payload instead: the previous one's data is dropped and the page runs its own
// queries, which `plugins/prefetch.client.ts` started on hover
const EMPTY_PAYLOAD = '[{"data":1},{}]'

export default defineNuxtPlugin(() => {
  const router = useRouter()
  const fetch = window.fetch.bind(window)

  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href)

    if (url.origin === window.location.origin && url.pathname.endsWith('/_payload.json')) {
      const path = url.pathname.slice(0, -'/_payload.json'.length) || '/'

      // The route is still the one being left while Nuxt loads the payload of the next
      if (path === router.currentRoute.value.path) {
        return Promise.resolve(new Response(EMPTY_PAYLOAD, { headers: { 'content-type': 'application/json' } }))
      }
    }

    return fetch(input, init)
  }
})
