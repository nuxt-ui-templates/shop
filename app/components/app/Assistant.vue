<script setup lang="ts">
import type { MCPClient } from '@ai-sdk/mcp'
import type { DynamicToolUIPart, ToolUIPart } from 'ai'

import { createMCPClient, Experimental_WebMCPTransport as WebMCPTransport } from '@ai-sdk/mcp'
import { useChat } from '@ai-sdk/vue'
import { Markdown } from '@comark/vue'
import security from '@comark/vue/plugins/security'
import { isPartStreaming, isToolStreaming } from '@nuxt/ui/utils/ai'
import { DefaultChatTransport, getToolName, isTextUIPart, isToolUIPart, lastAssistantMessageIsCompleteWithToolCalls } from 'ai'
import { initBotId } from 'botid/client/core'

// Vercel checks the requests to the assistant come from a browser, see `server/api/assistant.post.ts`
initBotId({ protect: [{ path: '/api/assistant', method: 'POST' }] })

const { open, save, restore } = useAssistant()

// The panel mounts on its first open, with `open` already true: the sidebar would render expanded without a transition,
// and on phones its slideover wouldn't open. It stays closed for a paint first, like Vue's `Transition` does
const painted = ref(false)

onMounted(() => requestAnimationFrame(() => requestAnimationFrame(() => painted.value = true)))

const panelOpen = computed({
  get: () => painted.value && open.value,
  set: value => open.value = value
})

const { t, te, locale } = useI18n()
const route = useRoute()

const plugins = [security({ blockedTags: ['script', 'style', 'iframe', 'object', 'embed', 'form'] })]

const input = ref('')

// Where the visitor is, which the model reads with each message
const page = () => ({ path: route.fullPath, title: document.title })

// The tools run in this tab: the WebMCP client reads them from the page, Shopify's and the app's, and runs the calls
let client: MCPClient | undefined
const ready = ref(false)
const setupError = ref<Error>()

const connecting = createMCPClient({ transport: new WebMCPTransport({ modelContext: getModelContext()! }) })
  .then((value) => {
    client = value
    ready.value = true

    return value
  })

connecting.catch((cause: unknown) => setupError.value = cause instanceof Error ? cause : new Error(String(cause)))

onBeforeUnmount(() => client?.close())

// After the agent opens another page, its tools register as the page renders, like the discount form of the cart once
// the cart loads. The list waits until it stops changing, so the model's next step sees them
async function settledTools() {
  const client = await connecting
  const started = Date.now()
  let result = await client.listTools()

  while (Date.now() - started < 1500) {
    await new Promise(resolve => setTimeout(resolve, 150))

    const next = await client.listTools()
    const same = next.tools.length === result.tools.length && next.tools.every((tool, index) => tool.name === result.tools[index]?.name)

    result = next

    if (same) break
  }

  return result
}

const { messages, status, error, sendMessage, stop, regenerate, addToolOutput, clearError } = useChat({
  messages: restore(),
  transport: new DefaultChatTransport({
    api: '/api/assistant',
    // The tools change with the page, so each request sends the ones on screen
    async prepareSendMessagesRequest({ messages }) {
      const { tools } = await settledTools()

      return { body: { messages, tools, page: page(), locale: locale.value } }
    }
  }),
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  async onToolCall({ toolCall }) {
    if (!toolCall.dynamic) return

    try {
      const output = await (await connecting).callTool({
        name: toolCall.toolName,
        arguments: toolCall.input as Record<string, unknown>
      })

      addToolOutput({ tool: toolCall.toolName, toolCallId: toolCall.toolCallId, output })
    } catch (cause) {
      addToolOutput({
        tool: toolCall.toolName,
        toolCallId: toolCall.toolCallId,
        state: 'output-error',
        errorText: cause instanceof Error ? cause.message : String(cause)
      })
    }
  }
})

watch([messages, open], () => save(messages.value), { deep: true })

// A market change reloads the page right after its tool answered, so the model's reply to it continues here
onMounted(() => {
  if (lastAssistantMessageIsCompleteWithToolCalls({ messages: messages.value })) sendMessage()
})

const busy = computed(() => status.value === 'submitted' || status.value === 'streaming')

function ask(text: string) {
  if (!text.trim() || busy.value || !ready.value) return

  sendMessage({ text: text.trim(), metadata: { page: page() } })
  input.value = ''
}

function clear() {
  stop()
  clearError()
  messages.value = []
}

// Each call reads like the activity pill, Shopify's tools included
const toolText = (part: ToolUIPart | DynamicToolUIPart) => {
  const name = getToolName(part)

  const text = te(`agent.tools.${name}`) ? t(`agent.tools.${name}`) : t('assistant.tool', { name })

  return part.state === 'output-error' ? `${text}: ${part.errorText}` : text
}

const suggestions = computed(() => [t('assistant.suggestions.search'), t('assistant.suggestions.returns'), t('assistant.suggestions.cart')])

// The panel stays mounted once opened, so the prompt's `autofocus` only fires the first time
const prompt = useTemplateRef('prompt')

watch(open, value => value && nextTick(() => prompt.value?.textareaRef?.focus()))

const prose = {
  prose: {
    p: { base: 'my-2 text-sm/6' },
    li: { base: 'my-0.5 text-sm/6' },
    ul: { base: 'my-2' },
    ol: { base: 'my-2' },
    h1: { base: 'text-base mb-2' },
    h2: { base: 'text-base mt-4 mb-2' },
    h3: { base: 'text-sm mt-3 mb-1.5' },
    table: { root: 'my-2' }
  }
}
</script>

<template>
  <!-- Its dividers stay, transparent, like the site header's and the cart drawer's -->
  <USidebar
    v-model:open="panelOpen"
    side="right"
    :title="$t('assistant.title')"
    close
    breakpoint="xl"
    :style="{ '--sidebar-width': '24rem' }"
    :ui="{ inner: 'divide-transparent', body: 'pb-0', actions: 'gap-0.5' }"
    class="bg-default"
  >
    <template #actions>
      <UTooltip
        v-if="messages.length"
        :text="$t('assistant.clear')"
      >
        <UButton
          icon="i-lucide-list-x"
          color="neutral"
          variant="ghost"
          :aria-label="$t('assistant.clear')"
          @click="clear"
        />
      </UTooltip>
    </template>

    <div
      v-if="!messages.length"
      class="flex flex-1 flex-col gap-4 pb-4"
    >
      <p class="text-sm/6 text-muted">
        {{ $t('assistant.intro') }}
      </p>

      <div class="flex flex-col items-start gap-2">
        <UButton
          v-for="suggestion in suggestions"
          :key="suggestion"
          :label="suggestion"
          color="neutral"
          variant="soft"
          size="sm"
          class="rounded-full px-3"
          :disabled="!ready"
          @click="ask(suggestion)"
        />
      </div>
    </div>

    <UTheme
      v-else
      :ui="prose"
    >
      <UChatMessages
        should-auto-scroll
        :messages="messages"
        :status="status"
        compact
        class="gap-2 px-0"
        :user="{ ui: { container: 'max-w-full', text: 'text-sm/6' } }"
      >
        <template #part="{ part, message, streaming }">
          <UChatTool
            v-if="isToolUIPart(part)"
            :text="toolText(part)"
            :streaming="isToolStreaming(part, streaming)"
            :error="part.state === 'output-error'"
          />

          <Markdown
            v-else-if="isTextUIPart(part) && message.role === 'assistant'"
            :value="part.text"
            :streaming="isPartStreaming(part, streaming)"
            :plugins="plugins"
            class="*:first:mt-0 *:last:mb-0"
          />
        </template>
      </UChatMessages>
    </UTheme>

    <template #footer>
      <UChatPrompt
        ref="prompt"
        v-model="input"
        :error="error ?? setupError"
        :disabled="!ready"
        :placeholder="$t('assistant.placeholder')"
        variant="soft"
        @submit="ask(input)"
      >
        <UChatPromptSubmit
          size="lg"
          :status="status"
          class="rounded-full"
          @stop="stop()"
          @reload="regenerate()"
        />
      </UChatPrompt>
    </template>
  </USidebar>
</template>
