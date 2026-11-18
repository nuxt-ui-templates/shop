// A link clicked while its page is still being prefetched waits for it, a second at most, instead of fetching the
// same queries again. The page then renders from the browser cache, see `plugins/prefetch.client.ts`
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const prefetching = useNuxtApp().$prefetching?.(to.fullPath)

  if (prefetching) await Promise.race([prefetching, new Promise(resolve => setTimeout(resolve, 1000))])
})
