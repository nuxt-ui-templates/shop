<script setup lang="ts">
definePageMeta({
  validate: route =>
    typeof route.params.blogHandle === 'string'
    && typeof route.params.articleHandle === 'string'
})

const { shopify: { shopName } } = useAppConfig()
const localePath = useLocalePath()
const route = useRoute()
const { t, localeProperties } = useI18n()

const handle = computed(() => route.params.blogHandle as string)
const article = computed(() => route.params.articleHandle as string)

const { params: localization } = useLocalization()

const { data: blog, error } = await useStorefrontData(localizedKey('article', handle, article), `#graphql
  query FetchBlogArticle($handle: String!, $article: String!, $language: LanguageCode, $country: CountryCode)
  @inContext(language: $language, country: $country) {
    blog(handle: $handle) {
      title
      articleByHandle(handle: $article) {
        ...ArticleFields
        authorV2 {
          name
        }
      }
      articles(first: 3, sortKey: PUBLISHED_AT, reverse: true) {
        nodes {
          id
          title
          handle
          excerpt
          publishedAt
        }
      }
    }
  }
`, {
  variables: computed(() => ({
    handle: handle.value,
    article: article.value,
    ...localization.value
  })),
  transform: data => data?.blog,
  cache: 'long'
})

const articleData = computed(() => blog.value?.articleByHandle)

// The board shows two recent articles next to each other, never the one being read
const more = computed(() => blog.value?.articles.nodes.filter(item => item.handle !== article.value).slice(0, 2) ?? [])

if (error.value) {
  throw createError({
    status: error.value.status,
    statusText: error.value.statusText,
    message: error.value.message,
    fatal: true
  })
}

if (!articleData.value) {
  throw createError({
    status: 404,
    statusText: `${t('error.notFound')}: ${route.fullPath}`,
    message: t('error.article'),
    fatal: true
  })
}

useSeoMeta({
  title: `${articleData.value?.seo?.title ?? articleData.value?.title} | ${shopName}`,
  description: articleData.value?.seo?.description ?? articleData.value?.excerpt ?? t('seo.description')
})
</script>

<template>
  <UContainer class="pb-24">
    <article class="mx-auto max-w-170">
      <header class="py-12 text-center">
        <ContentBreadcrumb
          :items="[
            { label: $t('breadcrumb.blogs'), to: localePath('/blogs') },
            { label: blog?.title, to: localePath(`/blogs/${handle}`), active: false }
          ]"
        />

        <h1 class="mt-4 text-[32px]/[1.15] sm:text-[40px]/[1.15] font-medium text-highlighted text-balance">
          {{ articleData?.title }}
        </h1>

        <p
          v-if="articleData?.excerpt"
          class="mt-4 mx-auto max-w-140 text-[19px]/[1.55] text-muted text-pretty"
        >
          {{ articleData.excerpt }}
        </p>

        <p
          v-if="articleData?.publishedAt"
          class="mt-5 text-sm text-muted"
        >
          <NuxtTime
            :datetime="articleData.publishedAt"
            :locale="localeProperties.language"
            year="numeric"
            month="long"
            day="numeric"
          />
          <template v-if="articleData.authorV2?.name">
            · {{ articleData.authorV2.name }}
          </template>
        </p>
      </header>

      <ShopifyHtml
        v-if="articleData?.contentHtml"
        :value="articleData.contentHtml"
        class="border-t border-default pt-10 text-[17px]/[1.7] text-toned text-pretty *:first:mt-0 *:last:mb-0"
      />
    </article>

    <section
      v-if="more.length"
      aria-labelledby="more-articles"
      class="mx-auto mt-24 max-w-170"
    >
      <div class="mb-5 flex items-baseline justify-between gap-4">
        <h2
          id="more-articles"
          class="text-xl font-medium text-highlighted"
        >
          {{ $t('article.more', { blog: blog?.title }) }}
        </h2>

        <NuxtLink
          :to="localePath(`/blogs/${handle}`)"
          class="shrink-0 text-sm font-medium text-muted transition-colors hover:text-toned hover:underline hover:decoration-1 hover:underline-offset-4"
        >
          {{ $t('article.viewAll') }}
        </NuxtLink>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <NuxtLink
          v-for="item in more"
          :key="item.id"
          :to="localePath(`/blogs/${handle}/${item.handle}`)"
          class="group flex flex-col rounded-lg bg-elevated p-6 transition-colors duration-250 hover:bg-accented focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <NuxtTime
            :datetime="item.publishedAt"
            :locale="localeProperties.language"
            year="numeric"
            month="long"
            day="numeric"
            class="text-[13px] text-muted"
          />

          <h3 class="mt-2 text-[17px]/[1.35] font-medium text-highlighted">
            {{ item.title }}
          </h3>

          <p
            v-if="item.excerpt"
            class="mt-2 line-clamp-3 text-sm/[1.6] text-muted"
          >
            {{ item.excerpt }}
          </p>

          <span class="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-highlighted">
            {{ $t('blogs.read') }}
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4 transition-transform duration-250 group-hover:translate-x-0.5"
            />
          </span>
        </NuxtLink>
      </div>
    </section>
  </UContainer>
</template>
