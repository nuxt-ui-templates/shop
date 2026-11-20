import type { LocaleObject } from '@nuxtjs/i18n'
import type { NitroRouteConfig } from 'nitropack'

import { defineNuxtModule, useLogger } from 'nuxt/kit'

// The Storefront API responses are cached for an hour, see the `long` preset of `@nuxtjs/shopify`, so a page rendered
// again sooner would show the same data
const HOUR = 60 * 60

// Caches the homepage and the catalog with ISR. They're rendered again every hour, or kept until a Shopify webhook
// purges them when the webhooks are set up, see `server/api/webhooks`
export default defineNuxtModule<{ enabled: boolean, webhooks: boolean }>({
  meta: {
    name: 'cache'
  },

  setup(options, nuxt) {
    if (!options.enabled) return

    const expiration = options.webhooks ? false : HOUR

    // Pages without a query, like the homepage, are cached once. Products select their options and collections their
    // filters, sort and page in the query, so each query string is cached on its own and passed to the renderer
    const page: NitroRouteConfig['isr'] = { expiration, allowQuery: [] }
    const catalog: NitroRouteConfig['isr'] = { expiration, passQuery: true }
    // Shopify sends no webhook when a page, a blog post or a policy changes, so they're rendered again every hour
    const content: NitroRouteConfig['isr'] = { expiration: HOUR, passQuery: true }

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

      useLogger('cache').info(`Caching ${Object.keys(rules).length} routes with ISR ${options.webhooks ? 'until a Shopify webhook purges them' : 'for an hour'}`)
    })
  }
})
