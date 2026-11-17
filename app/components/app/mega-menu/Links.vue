<script setup lang="ts">
const props = defineProps<{
  item: MenuItem
}>()
</script>

<template>
  <AppMegaMenuLayout :label="props.item.label">
    <ul class="grid grid-cols-4 gap-x-8 gap-y-10">
      <li
        v-for="child in props.item.children"
        :key="child.to"
      >
        <ULink
          :to="child.to"
          class="text-[17px] font-medium text-highlighted underline-offset-4 hover:underline"
          raw
        >
          {{ child.label }}
        </ULink>

        <ul
          v-if="child.children.length"
          class="mt-3"
        >
          <li
            v-for="grandchild in child.children"
            :key="grandchild.to"
          >
            <ULink
              :to="grandchild.to"
              class="block py-1.5 text-[15px] text-muted underline-offset-4 hover:text-highlighted hover:underline"
              raw
            >
              {{ grandchild.label }}
            </ULink>
          </li>
        </ul>
      </li>
    </ul>
  </AppMegaMenuLayout>
</template>
