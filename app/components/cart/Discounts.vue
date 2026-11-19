<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** `md` for the drawer, `lg` for the cart page */
  size?: 'md' | 'lg'
}>(), {
  size: 'md'
})

const discountCodes = useCart(state => state.data.discountCodes)
const pending = useCart(state => state.pending.discountCodes)
const errors = useCart(state => state.errors.discountCodes)

const { formProps, register } = useCartForm()

const draft = ref('')

const validate = (event: SubmitEvent) => {
  const code = draft.value.trim().toLowerCase()

  if (!code || discountCodes.value.some(discount => discount.code.toLowerCase() === code)) event.preventDefault()
}

const reset = () => draft.value = ''

const errorOf = (code: string) => {
  const group = errors.value.get(code)

  return (group?.userErrors[0] ?? group?.warnings[0])?.message
}

const lg = computed(() => props.size === 'lg')

const errorId = useId()
</script>

<template>
  <UFormField
    :label="$t('cart.discount.label')"
    class="w-full"
    :ui="{ label: lg ? 'text-default' : 'sr-only', container: lg ? undefined : 'mt-0' }"
  >
    <ul
      v-if="discountCodes.length"
      class="flex flex-col gap-2"
      :class="lg ? 'mb-2.5' : 'mb-3'"
    >
      <li
        v-for="(discount, index) in discountCodes"
        :key="discount.code"
        class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px]"
      >
        <UBadge
          as="form"
          v-bind="formProps()"
          :color="discount.applicable ? 'success' : 'error'"
          variant="soft"
          :icon="discount.applicable ? 'i-lucide-tag' : 'i-lucide-circle-alert'"
          :label="discount.code"
          class="h-7 ps-2.5 pe-1 py-0 gap-1.5 text-[13px] font-semibold transition-opacity"
          :class="{ 'opacity-50': pending.has(discount.code) }"
          :ui="{ leadingIcon: 'size-3.5' }"
        >
          <template #trailing>
            <input
              type="hidden"
              v-bind="register('discountCode', { value: discount.code })"
            >

            <UButton
              type="submit"
              v-bind="register('discount-remove')"
              :color="discount.applicable ? 'success' : 'error'"
              variant="ghost"
              icon="i-lucide-x"
              square
              class="size-5.5 justify-center rounded-full"
              :ui="{ leadingIcon: 'size-3' }"
              :aria-label="$t('cart.discount.remove', { code: discount.code })"
              :aria-describedby="discount.applicable && !errorOf(discount.code) ? undefined : `${errorId}-${index}`"
            />
          </template>
        </UBadge>

        <span
          v-if="discount.applicable && !errorOf(discount.code)"
          class="sr-only"
        >
          {{ $t('cart.discount.applied') }}
        </span>

        <!-- Shopify's own reason, like an unknown code, when it gives one -->
        <p
          v-else
          :id="`${errorId}-${index}`"
          role="alert"
          class="text-error"
        >
          {{ errorOf(discount.code) ?? $t('cart.discount.notApplicable') }}
        </p>
      </li>
    </ul>

    <form
      v-bind="formProps({ beforeSubmit: validate, afterSubmit: reset })"
      class="flex gap-2"
    >
      <UInput
        v-model="draft"
        data-vaul-no-drag
        v-bind="register('discountCode', { defaultValue: '' })"
        :placeholder="$t('cart.discount.placeholder')"
        autocomplete="off"
        variant="outline"
        size="md"
        class="grow min-w-0"
        :ui="{ base: ['px-3.5 sm:text-sm', lg ? 'h-11' : 'h-10'] }"
      />

      <UButton
        type="submit"
        v-bind="register('discount-apply')"
        color="neutral"
        variant="soft"
        :label="$t('cart.discount.apply')"
        class="justify-center"
        :class="lg ? 'h-11 px-5' : 'h-10 px-4.5'"
      />
    </form>
  </UFormField>
</template>
