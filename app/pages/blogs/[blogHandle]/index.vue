<script setup lang="ts">
definePageMeta({
  validate: route => typeof route.params.blogHandle === 'string'
})

const { shopify: { shopName } } = useAppConfig()
const localePath = useLocalePath()
const route = useRoute()
const { t, localeProperties } = useI18n()

const handle = computed(() => route.params.blogHandle as string)

const perPage = 10

const after = computed(() => typeof route.query.after === 'string' ? route.query.after : undefined)
const before = computed(() => typeof route.query.before === 'string' ? route.query.before : undefined)

const { params: localization } = useLocalization()

const { data: blog, error, status } = await useStorefrontData(localizedKey('blog', handle, before, after), `#graphql
  query FetchBlog(
    $handle: String!,
    $first: Int,
    $last: Int,
    $after: String,
    $before: String,
    $language: LanguageCode,
    $country: CountryCode
  )
  @inContext(language: $language, country: $country) {
    blog(handle: $handle) {
      id
      title
      seo {
        title
        description
      }
      articles(
        first: $first,
        last: $last,
        after: $after,
        before: $before,
        sortKey: PUBLISHED_AT,
        reverse: true
      ) {
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
        nodes {
          id
          title
          handle
          excerpt
          publishedAt
          authorV2 {
            name
          }
        }
      }
    }
  }
`, {
  variables: computed(() => ({
    handle: handle.value,
    ...(before.value ? { last: perPage, before: before.value } : { first: perPage, after: after.value }),
    ...localization.value
  })),
  transform: data => data?.blog,
  cache: 'long'
})

if (error.value) throw toQueryError(error.value)

// Pagination refetches on the client after setup, so its errors need to reach the error page too
watch(error, (value) => {
  if (value) showError(toQueryError(value))
})

if (!blog.value) {
  throw createError({
    status: 404,
    statusText: `${t('error.notFound')}: ${route.fullPath}`,
    message: t('error.blog'),
    fatal: true
  })
}

const articles = computed(() => blog.value?.articles.nodes ?? [])
const pageInfo = computed(() => blog.value?.articles.pageInfo)

// The total is only known when every article fits on one page
const count = computed(() => pageInfo.value && !pageInfo.value.hasNextPage && !pageInfo.value.hasPreviousPage
  ? t('blogs.articles', articles.value.length)
  : undefined)

const pagePath = (cursor: 'after' | 'before', value?: string | null) => ({
  path: route.path,
  query: value ? { [cursor]: value } : {}
})

useSeoMeta({
  title: `${blog.value?.seo?.title ?? blog.value?.title} | ${shopName}`,
  description: blog.value?.seo?.description ?? t('seo.description')
})
</script>

<template>
  <UContainer class="pb-24">
    <div class="pt-12 pb-10 text-center">
      <ContentBreadcrumb
        :items="[
          { label: $t('breadcrumb.blogs'), to: localePath('/blogs') },
          { label: blog?.title }
        ]"
      />

      <h1 class="mt-3.5 text-[32px]/[1.15] sm:text-[40px]/[1.15] font-medium text-highlighted text-balance">
        {{ blog?.title }}
      </h1>

      <p
        v-if="count || blog?.seo?.description"
        class="mt-3 mx-auto max-w-130 text-[15px]/[1.6] text-muted"
      >
        {{ count ?? blog?.seo?.description }}
      </p>
    </div>

    <div class="mx-auto max-w-170">
      <div
        v-if="pageInfo?.hasPreviousPage"
        class="mb-10 flex justify-center"
      >
        <UButton
          :to="pagePath('before', pageInfo.startCursor)"
          color="neutral"
          variant="soft"
          size="xl"
          icon="i-lucide-arrow-up"
          :label="$t('pagination.previous')"
          class="min-w-60"
        />
      </div>

      <div
        v-if="articles.length"
        class="border-b border-default transition-opacity"
        :class="{ 'opacity-50': status === 'pending' }"
        :aria-busy="status === 'pending'"
      >
        <article
          v-for="article in articles"
          :key="article.id"
          class="border-t border-default py-10"
        >
          <p class="text-sm text-muted">
            <NuxtTime
              :datetime="article.publishedAt"
              :locale="localeProperties.language"
              year="numeric"
              month="long"
              day="numeric"
            />
            <template v-if="article.authorV2?.name">
              · {{ article.authorV2.name }}
            </template>
          </p>

          <h2 class="mt-2.5 text-[28px]/[1.25] font-medium text-highlighted text-balance">
            <NuxtLink
              :to="localePath(`/blogs/${handle}/${article.handle}`)"
              class="transition-colors hover:text-toned hover:underline hover:decoration-1 hover:underline-offset-4"
            >
              {{ article.title }}
            </NuxtLink>
          </h2>

          <p
            v-if="article.excerpt"
            class="mt-3 text-[17px]/[1.7] text-toned text-pretty"
          >
            {{ article.excerpt }}
          </p>

          <UButton
            :to="localePath(`/blogs/${handle}/${article.handle}`)"
            :label="$t('blogs.read')"
            :aria-label="$t('blogs.readLabel', { title: article.title })"
            color="neutral"
            variant="soft"
            trailing-icon="i-lucide-arrow-right"
            class="mt-5 h-9 px-4 font-medium"
          />
        </article>
      </div>

      <p
        v-else
        class="text-center text-[15px] text-muted"
      >
        {{ $t('blogs.noArticles') }}
      </p>

      <div
        v-if="pageInfo?.hasNextPage"
        class="mt-12 flex justify-center"
      >
        <UButton
          :to="pagePath('after', pageInfo.endCursor)"
          color="neutral"
          variant="soft"
          size="xl"
          icon="i-lucide-arrow-down"
          :label="$t('pagination.next')"
          class="min-w-60"
        />
      </div>
    </div>
  </UContainer>
</template>
