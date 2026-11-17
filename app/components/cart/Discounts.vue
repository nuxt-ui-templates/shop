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

const inputId = useId()
const errorId = useId()
</script>

<template>
  <div class="w-full">
    <label
      :for="inputId"
      :class="lg ? 'block mb-2 text-sm font-medium' : 'sr-only'"
    >
      {{ $t('cart.discount.label') }}
    </label>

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
        <form
          v-bind="formProps()"
          class="inline-flex items-center gap-1 h-7 ps-3 pe-1 rounded-full bg-elevated font-medium transition-opacity"
          :class="{ 'opacity-50': pending.has(discount.code) }"
        >
          <input
            type="hidden"
            v-bind="register('discountCode', { value: discount.code })"
          >

          {{ discount.code }}

          <UButton
            type="submit"
            v-bind="register('discount-remove')"
            color="neutral"
            variant="ghost"
            icon="i-lucide-x"
            square
            class="size-5.5 justify-center rounded-full text-muted"
            :ui="{ leadingIcon: 'size-3' }"
            :aria-label="$t('cart.discount.remove', { code: discount.code })"
            :aria-describedby="errorOf(discount.code) ? `${errorId}-${index}` : undefined"
          />
        </form>

        <span
          :class="discount.applicable ? 'sr-only' : 'text-muted'"
        >
          {{ discount.applicable ? $t('cart.discount.applied') : $t('cart.discount.notApplicable') }}
        </span>

        <p
          v-if="errorOf(discount.code)"
          :id="`${errorId}-${index}`"
          role="alert"
          class="basis-full text-error"
        >
          {{ errorOf(discount.code) }}
        </p>
      </li>
    </ul>

    <form
      v-bind="formProps({ beforeSubmit: validate, afterSubmit: reset })"
      class="flex gap-2"
    >
      <UInput
        :id="inputId"
        v-model="draft"
        v-bind="register('discountCode', { defaultValue: '' })"
        :placeholder="$t('cart.discount.placeholder')"
        autocomplete="off"
        class="grow min-w-0"
        :ui="{ base: ['px-3.5 sm:text-sm', lg ? 'h-11' : 'h-10'] }"
      />

      <UButton
        type="submit"
        v-bind="register('discount-apply')"
        color="neutral"
        variant="soft"
        :label="$t('cart.discount.apply')"
        class="justify-center text-sm"
        :class="lg ? 'h-11 px-5' : 'h-10 px-4.5'"
      />
    </form>
  </div>
</template>
