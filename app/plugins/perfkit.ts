// Shopify's performance monitoring script ran a 100 to 200 ms task on slow phones while the page hydrated, and its CDN
// only caches it for an hour. It reads the page's metrics from buffered performance entries, so the server renders its
// tag without a `src` and it loads once the page is hydrated and the browser is idle
const ID = 'shopify-perfkit'

export default defineNuxtPlugin(() => {
  if (import.meta.server) {
    injectHead().hooks?.hook('tags:resolve', ({ tags }) => {
      for (const tag of tags) {
        if (tag.tag !== 'script' || tag.props.id !== ID || !tag.props.src) continue

        tag.props['data-src'] = tag.props.src

        delete tag.props.src
        delete tag.props.async
      }
    })

    return
  }

  onNuxtReady(() => {
    const placeholder = document.querySelector<HTMLScriptElement>(`script#${ID}[data-src]`)

    if (!placeholder?.dataset.src) return

    const script = document.createElement('script')

    for (const { name, value } of placeholder.attributes) {
      if (name !== 'data-src') script.setAttribute(name, value)
    }

    script.async = true
    script.src = placeholder.dataset.src

    placeholder.replaceWith(script)
  })
})
