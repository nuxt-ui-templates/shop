// Chrome fetches `modulepreload` links at high priority, so the 80 to 110 chunks a page preloads shared the bandwidth of
// a phone with its largest image. At low priority they still start from the head, but after the image and the fonts
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    html.head = html.head.map(chunk => chunk.replaceAll('<link rel="modulepreload"', '<link rel="modulepreload" fetchpriority="low"'))
  })
})
