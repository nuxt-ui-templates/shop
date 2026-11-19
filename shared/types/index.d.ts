declare module 'nuxt/schema' {
  interface AppConfig {
    shopify: {
      shopName: string
      version: string

      collection: {
        perPage: number
        /** Merchandising collections kept out of the category tabs, like Featured */
        hidden: string[]
      }
    }
  }
}

declare module 'h3' {
  interface H3EventContext {
    /** The Vercel cache tags of a page the CDN caches, see `server/plugins/cache.ts` */
    cacheTags?: Set<string>
  }
}

export {}
