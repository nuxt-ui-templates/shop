<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { AddressFieldsFragment } from '#shopify/customer-account'

import * as z from 'zod'

const props = defineProps<{
  address?: AddressFieldsFragment
  isDefault?: boolean
}>()

const emit = defineEmits<{
  saved: []
}>()

const open = defineModel<boolean>('open', { default: false })

const { createAddress, updateAddress, loading } = useAccount()
const { country } = useLocalization()

const countries = await useCountries()

const schema = customerAddressInputSchema.extend({
  defaultAddress: z.boolean().optional()
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<z.input<typeof schema>>>({})

const reset = () => {
  state.firstName = props.address?.firstName ?? undefined
  state.lastName = props.address?.lastName ?? undefined
  state.company = props.address?.company ?? undefined
  state.address1 = props.address?.address1 ?? undefined
  state.address2 = props.address?.address2 ?? undefined
  state.city = props.address?.city ?? undefined
  state.zip = props.address?.zip ?? undefined
  state.countryCode = props.address?.countryCode ?? country.value.toUpperCase()
  state.zoneCode = props.address?.zoneCode ?? undefined
  state.phoneNumber = props.address?.phoneNumber ?? undefined
  state.defaultAddress = props.isDefault || undefined
}

const onSubmit = async ({ data }: FormSubmitEvent<Schema>) => {
  const { defaultAddress, ...address } = data

  const { data: saved } = props.address
    ? await updateAddress({ addressId: props.address.id, address, defaultAddress })
    : await createAddress({ address, defaultAddress })

  if (!saved) return

  open.value = false

  emit('saved')
}

const section = useTemplateRef('section')

// Reset when the form opens or switches to another address, then bring it into view and move focus
// to its first field, since the form renders above the list rather than next to the Edit button
watch([open, () => props.address?.id], async ([value]) => {
  if (!value) return

  reset()

  await nextTick()

  section.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  section.value?.querySelector('input')?.focus({ preventScroll: true })
}, { immediate: true })
</script>

<template>
  <section
    v-if="open"
    ref="section"
    aria-labelledby="account-address-form-title"
    class="mb-8 scroll-mt-24 rounded-lg border border-default p-6 sm:p-8"
  >
    <h3
      id="account-address-form-title"
      class="mb-6 text-xl font-medium text-highlighted"
    >
      {{ address ? $t('account.addresses.edit') : $t('account.addresses.add') }}
    </h3>

    <UForm
      :schema="schema"
      :state="state"
      class="grid gap-x-4 gap-y-5 md:grid-cols-2"
      @submit="onSubmit"
    >
      <UFormField
        :label="$t('account.addresses.fields.firstName')"
        name="firstName"
        :ui="accountFormFieldUi"
      >
        <UInput
          v-model="state.firstName"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="given-name"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.lastName')"
        name="lastName"
        :ui="accountFormFieldUi"
      >
        <UInput
          v-model="state.lastName"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="family-name"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.company')"
        name="company"
        :ui="accountFormFieldUi"
      >
        <UInput
          v-model="state.company"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="organization"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.phone')"
        name="phoneNumber"
        :ui="accountFormFieldUi"
      >
        <UInput
          v-model="state.phoneNumber"
          type="tel"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="tel"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.address1')"
        name="address1"
        required
        :ui="accountFormFieldUi"
        class="md:col-span-2"
      >
        <UInput
          v-model="state.address1"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="address-line1"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.address2')"
        name="address2"
        :ui="accountFormFieldUi"
        class="md:col-span-2"
      >
        <UInput
          v-model="state.address2"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="address-line2"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.city')"
        name="city"
        required
        :ui="accountFormFieldUi"
      >
        <UInput
          v-model="state.city"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="address-level2"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.zip')"
        name="zip"
        required
        :ui="accountFormFieldUi"
      >
        <UInput
          v-model="state.zip"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="postal-code"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.country')"
        name="countryCode"
        required
        :ui="accountFormFieldUi"
      >
        <USelectMenu
          v-model="state.countryCode"
          :items="countries"
          value-key="value"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="country"
          :ui="accountInputUi"
          class="w-full"
          @update:model-value="state.zoneCode = undefined"
        />
      </UFormField>

      <UFormField
        :label="$t('account.addresses.fields.zone')"
        name="zoneCode"
        :hint="$t('account.addresses.fields.zoneHint')"
        :ui="accountFormFieldUi"
      >
        <UInput
          v-model="state.zoneCode"
          color="neutral"
          variant="soft"
          size="xl"
          autocomplete="address-level1"
          :ui="accountInputUi"
          class="w-full"
        />
      </UFormField>

      <UCheckbox
        v-model="state.defaultAddress"
        color="neutral"
        :disabled="isDefault"
        :label="$t('account.addresses.setDefault')"
        :ui="{ label: 'text-sm font-normal text-toned' }"
        class="md:col-span-2"
      />

      <div class="flex flex-wrap justify-end gap-3 pt-2 md:col-span-2">
        <UButton
          color="neutral"
          variant="soft"
          size="xl"
          :disabled="loading"
          :label="$t('account.cancel')"
          class="min-w-30"
          @click="open = false"
        />

        <UButton
          type="submit"
          size="xl"
          :loading="loading"
          :label="$t('account.addresses.save')"
          icon="i-lucide-check"
          :ui="{ leadingIcon: 'size-4' }"
          class="min-w-40"
        />
      </div>
    </UForm>
  </section>
</template>
