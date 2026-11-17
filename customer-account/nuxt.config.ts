// Customer accounts: the account pages, the header menu and their Customer Account API queries
// The template only extends this layer when a customer account client ID is set, see `nuxt.config.ts` at the root
export default defineNuxtConfig({
  routeRules: {
    '/account/**': { headers: { 'cache-control': 'no-store' } },
    '/*/account/**': { headers: { 'cache-control': 'no-store' } }
  }
})
