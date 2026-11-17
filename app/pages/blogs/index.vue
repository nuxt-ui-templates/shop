<script setup lang="ts">
const { shopify: { shopName } } = useAppConfig()
const localePath = useLocalePath()
const { t } = useI18n()

const { params: localization } = useLocalization()

// Counting every article would exceed the query cost limit, so the count stops at one page and shows "24+" past it
const articlesLimit = 24

const { data: blogs, error } = await useStorefrontData(localizedKey('blogs'), `#graphql
  query FetchBlogs($first: Int, $articles: Int, $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    blogs(first: $first) {
      nodes {
        id
        handle
        title
        seo {
          description
        }
        articles(first: $articles) {
          pageInfo {
            hasNextPage
          }
          nodes {
            id
          }
        }
      }
    }
  }
`, {
  variables: computed(() => ({
    ...connectionParamsSchema.extend(localizationParamsSchema.shape).parse({
      first: 50,
      ...localization.value
    }),
    articles: articlesLimit
  })),
  transform: data => data?.blogs.nodes,
  cache: 'long'
})

if (error.value) {
  throw createError({
    status: error.value.status,
    statusText: error.value.statusText,
    message: error.value.message,
    fatal: true
  })
}

type Blog = NonNullable<typeof blogs.value>[number]

const articleCount = (blog: Blog) => blog.articles.pageInfo.hasNextPage
  ? t('blogs.articlesMore', { count: blog.articles.nodes.length })
  : t('blogs.articles', blog.articles.nodes.length)

useSeoMeta({
  title: `${t('blogs.title')} | ${shopName}`,
  description: t('blogs.description')
})
</script>

<template>
  <UContainer class="pb-24">
    <div class="pt-14 pb-10 text-center">
      <h1 class="text-[32px]/[1.15] sm:text-[40px]/[1.15] font-medium text-highlighted text-balance">
        {{ $t('blogs.title') }}
      </h1>

      <p class="mt-3 mx-auto max-w-130 text-[15px]/[1.6] text-muted">
        {{ $t('blogs.description') }}
      </p>
    </div>

    <ul
      v-if="blogs?.length"
      class="mx-auto grid max-w-170 gap-3"
    >
      <li
        v-for="blog in blogs"
        :key="blog.id"
      >
        <NuxtLink
          :to="localePath(`/blogs/${blog.handle}`)"
          class="group flex items-center justify-between gap-6 rounded-lg bg-elevated px-6 py-6 sm:px-8 sm:py-7 transition-colors duration-250 hover:bg-accented focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <div class="min-w-0">
            <h2 class="text-2xl/[1.3] font-medium text-highlighted">
              {{ blog.title }}
            </h2>

            <span
              v-if="blog.seo?.description"
              class="mt-1 block line-clamp-2 text-[15px]/[1.5] text-toned"
            >
              {{ blog.seo.description }}
            </span>

            <span class="mt-1 block text-[15px] text-muted">
              {{ articleCount(blog) }}
            </span>
          </div>

          <span class="grid size-10 shrink-0 place-items-center rounded-full bg-default">
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4 transition-transform duration-250 group-hover:translate-x-0.5"
            />
          </span>
        </NuxtLink>
      </li>
    </ul>

    <p
      v-else
      class="text-center text-[15px] text-muted"
    >
      {{ $t('blogs.empty') }}
    </p>
  </UContainer>
</template>
