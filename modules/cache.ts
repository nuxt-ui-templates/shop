import type { LocaleObject } from '@nuxtjs/i18n'
import type { NitroRouteConfig } from 'nitropack'

import { defineNuxtModule, useLogger } from 'nuxt/kit'

// Pages without a query, like the homepage, are cached once. Products select their options and collections their
// filters, sort and page in the query, so each query string is cached on its own and passed to the renderer
const page: NitroRouteConfig['isr'] = { expiration: false, allowQuery: [] }
const catalog: NitroRouteConfig['isr'] = { expiration: false, passQuery: true }
// Shopify sends no webhook when a page, a blog post or a policy changes, so they're rendered again every hour
const content: NitroRouteConfig['isr'] = { expiration: 60 * 60, passQuery: true }

// Caches the homepage and the catalog with ISR until a Shopify webhook purges them, see `server/api/webhooks`
export default defineNuxtModule<{ enabled: boolean }>({
  meta: {
    name: 'cache'
  },

  setup(options, nuxt) {
    if (!options.enabled) return

    // The markets are only known once `modules/markets.ts` has read them from Shopify
    nuxt.hook('nitro:config', (nitroConfig) => {
      const { defaultLocale, locales = [] } = nuxt.options.i18n
      const markets = (locales as LocaleObject[]).map(locale => locale.code).filter(code => code !== defaultLocale)

      const rules: Record<string, NitroRouteConfig> = {
        '/': { isr: page },
        // A market's homepage is listed one by one, a `/*` rule would also cache the cart and the search
        ...Object.fromEntries(markets.map(code => [`/${code}`, { isr: page }])),
        ...Object.fromEntries(['', '/*'].flatMap(prefix => [
          [`${prefix}/products/**`, { isr: catalog }],
          [`${prefix}/collections/**`, { isr: catalog }],
          [`${prefix}/blogs`, { isr: content }],
          [`${prefix}/blogs/**`, { isr: content }],
          [`${prefix}/pages/**`, { isr: content }],
          [`${prefix}/policies/**`, { isr: content }]
        ]))
      }

      for (const [path, rule] of Object.entries(rules)) {
        nitroConfig.routeRules ??= {}
        nitroConfig.routeRules[path] = { ...nitroConfig.routeRules[path], ...rule }
      }

      useLogger('cache').info(`Caching ${Object.keys(rules).length} routes with ISR until a Shopify webhook purges them`)
    })
  }
})
