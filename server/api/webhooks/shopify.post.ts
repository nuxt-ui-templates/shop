import { createHmac, timingSafeEqual } from 'node:crypto'

const parsePayload = (text: string) => {
  try {
    const payload = JSON.parse(text)

    return payload && typeof payload === 'object' ? payload : {}
  } catch {
    return {}
  }
}

// Purges the pages a product or collection appears on when Shopify changes it. Subscribe the store to the
// `products/*` and `collections/*` topics, see the README
export default defineEventHandler(async (event) => {
  const secret = useRuntimeConfig(event).shopifyWebhookSecret

  if (!secret) throw createError({ status: 404, statusText: 'Not Found' })

  const body = await readRawBody(event, false)
  const hmac = getRequestHeader(event, 'x-shopify-hmac-sha256')

  const expected = createHmac('sha256', secret).update(body ?? '').digest()
  const received = Buffer.from(hmac ?? '', 'base64')

  if (!body?.length || expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw createError({ status: 401, statusText: 'Unauthorized' })
  }

  const topic = getRequestHeader(event, 'x-shopify-topic') ?? ''

  const tags = getWebhookCacheTags(topic, parsePayload(body.toString('utf8')))

  await purgeCache(tags)

  return { topic, tags }
})
