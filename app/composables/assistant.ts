import type { Experimental_WebMCPModelContext as WebMCPModelContext } from '@ai-sdk/mcp'
import type { UIMessage } from 'ai'

const STORAGE_KEY = 'shop-assistant'

/** The page's WebMCP tools, in Chrome with the origin trial or the flag. The assistant runs them in the tab */
export const getModelContext = () => {
  const context = (document as Document & { modelContext?: Partial<WebMCPModelContext> }).modelContext

  return context?.getTools && context.executeTool ? context as WebMCPModelContext : undefined
}

/**
 * The assistant panel. Its code loads on the first open, and only browsers with WebMCP offer it, since it acts through
 * the page's tools. The conversation survives the reloads a market change or the checkout cause, for the tab
 */
export const useAssistant = () => {
  const open = useState('assistant-open', () => false)
  const mounted = useState('assistant-mounted', () => false)
  const supported = useState('assistant-supported', () => false)
  // The height of a bar pinned to the bottom of the screen, like the product page's buy bar, which the button sits above
  const offset = useState('assistant-offset', () => 0)

  const toggle = () => {
    mounted.value = true
    open.value = !open.value
  }

  const save = (messages: UIMessage[]) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ open: open.value, messages }))
    } catch {
      // Without storage, the conversation lasts as long as the page
    }
  }

  const restore = (): UIMessage[] => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as { open?: boolean, messages?: UIMessage[] } | null
      const messages = saved?.messages ?? []

      // A reload during a tool call leaves the call without a result, which the model can't continue from
      const last = messages.at(-1)

      if (last?.role === 'assistant' && last.parts.some(part => part.type === 'dynamic-tool' && part.state !== 'output-available' && part.state !== 'output-error')) messages.pop()

      return messages
    } catch {
      return []
    }
  }

  const reopen = () => {
    try {
      if (JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null')?.open) {
        mounted.value = true
        open.value = true
      }
    } catch {
      // Nothing to restore
    }
  }

  return { open, mounted, supported, offset, toggle, save, restore, reopen }
}
