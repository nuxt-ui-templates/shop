// A link opens when the mouse button goes down instead of when it comes back up, which starts the navigation about
// 100 ms sooner. The link is clicked right away, so its own handlers run as they would, and the click that follows the
// release is dropped. Modified clicks, links that open elsewhere and the slides of a carousel, which can be dragged,
// keep the browser's behavior. So do touch and pen, whose `mousedown` only comes right before the click, and whose tap
// on a mega menu item opens its panel instead of its page
export default defineNuxtPlugin(() => {
  let pressed: HTMLAnchorElement | undefined
  let replaying = false
  let pointerType = ''

  document.addEventListener('pointerdown', (event) => {
    pointerType = event.pointerType
  }, { capture: true, passive: true })

  document.addEventListener('mousedown', (event) => {
    if (pointerType !== 'mouse' || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return

    const target = event.target as Element | null
    const link = target?.closest?.('a[href]') as HTMLAnchorElement | null

    if (!link || link.origin !== window.location.origin || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
    // A control inside the link handles its own click
    const control = target!.closest('button, input, select, textarea, [contenteditable="true"], [role="button"]')

    if ((control && link.contains(control)) || link.closest('[aria-roledescription]')) return

    // Prevented so a press doesn't start a drag or a selection, which also keeps the link from getting focus. A drawer
    // it opens returns focus to it on close, like the cart
    event.preventDefault()
    link.focus({ preventScroll: true })

    replaying = true

    try {
      link.click()
    } finally {
      replaying = false
    }

    pressed = link
  }, { capture: true })

  document.addEventListener('click', (event) => {
    if (replaying || !pressed) return

    const link = pressed

    pressed = undefined

    if (!link.contains(event.target as Node)) return

    event.preventDefault()
    event.stopImmediatePropagation()
  }, { capture: true })
})
