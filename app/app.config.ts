export default defineAppConfig({
  shopify: {
    shopName: 'Nuxt Shopify Demo Store',

    collection: {
      perPage: 12
    }
  },

  ui: {
    colors: {
      primary: 'neutral',
      neutral: 'neutral'
    },

    container: {
      base: 'w-full max-w-(--ui-container) mx-auto px-6 sm:px-6 lg:px-6'
    },

    button: {
      variants: {
        variant: {
          glass: ''
        },
        size: {
          xl: {
            base: 'h-11 px-6 text-sm gap-2 justify-center',
            leadingIcon: 'size-5',
            trailingIcon: 'size-5'
          }
        }
      },
      compoundVariants: [{
        color: 'primary',
        variant: 'solid',
        class: 'text-inverted bg-primary/86 hover:bg-primary active:bg-primary disabled:bg-primary/86 aria-disabled:bg-primary/86'
      }, {
        color: 'neutral',
        variant: 'solid',
        class: 'text-inverted bg-inverted/86 hover:bg-inverted active:bg-inverted disabled:bg-inverted/86 aria-disabled:bg-inverted/86'
      }, {
        color: 'neutral',
        variant: 'ghost',
        class: 'hover:bg-inverted/6 active:bg-inverted/6 data-[state=open]:bg-inverted/6'
      }, {
        variant: 'glass',
        class: 'text-highlighted bg-default/72 backdrop-blur-sm hover:bg-default/92 active:bg-default/92 disabled:bg-default/72 aria-disabled:bg-default/72 outline-inverted/25 focus-visible:outline-3'
      }]
    },

    // Reading style of the rich text from Shopify (articles, pages and policies) rendered by `ShopifyHtml`
    prose: {
      p: {
        base: 'my-0 mb-6 leading-[1.7]'
      },
      h1: {
        slots: {
          base: 'mt-14 mb-4 text-[28px]/[1.25] font-medium text-balance'
        }
      },
      h2: {
        slots: {
          base: 'mt-14 mb-4 text-2xl/[1.3] font-medium text-balance'
        }
      },
      h3: {
        slots: {
          base: 'mt-10 mb-3 text-xl/[1.35] font-medium text-balance'
        }
      },
      h4: {
        slots: {
          base: 'mt-8 mb-2 text-lg font-medium'
        }
      },
      ul: {
        base: 'my-0 mb-6 ps-5.5 marker:text-dimmed'
      },
      ol: {
        base: 'my-0 mb-6 ps-5.5'
      },
      li: {
        base: 'my-0 mb-3 ps-1.5 leading-[1.7]'
      },
      strong: {
        base: 'font-medium text-highlighted'
      },
      a: {
        base: 'text-highlighted font-normal border-b-0 underline decoration-primary/30 underline-offset-4 transition-[text-decoration-color] hover:decoration-primary'
      },
      img: {
        slots: {
          base: 'rounded-lg'
        }
      }
    }
  }
})
