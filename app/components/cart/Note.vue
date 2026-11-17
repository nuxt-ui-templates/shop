<script setup lang="ts">
const note = useCart(state => state.data.note ?? '')
const pending = useCart(state => state.pending.note)
const errors = useCart(state => state.errors.note.userErrors)

const { formProps, register } = useCartForm()

const draft = ref(note.value)

watch([note, pending], () => {
  if (!pending.value) draft.value = note.value
})

const unchanged = computed(() => draft.value === note.value)

const skipUnchanged = (event: SubmitEvent) => {
  if (unchanged.value) event.preventDefault()
}
</script>

<template>
  <form
    v-bind="formProps({ beforeSubmit: skipUnchanged })"
    class="w-full"
  >
    <UFormField
      :label="$t('cart.note.label')"
      :error="errors[0]?.message"
      :ui="{ label: 'text-sm font-medium', container: 'mt-2' }"
    >
      <UTextarea
        v-model="draft"
        v-bind="register('note', { defaultValue: note })"
        :placeholder="$t('cart.note.placeholder')"
        :rows="3"
        class="w-full"
        :ui="{ base: 'px-3.5 py-3 sm:text-sm/[1.5] resize-y' }"
      />
    </UFormField>

    <UButton
      type="submit"
      v-bind="register('note-update')"
      color="neutral"
      variant="soft"
      class="mt-2.5 h-9 px-4 text-[13px] transition-opacity"
      :class="{ 'opacity-50 cursor-default': unchanged && !pending }"
      :aria-disabled="unchanged || undefined"
      :loading="pending"
      :label="$t('cart.note.save')"
    />
  </form>
</template>
