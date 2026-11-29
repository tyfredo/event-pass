<script setup lang="ts">
import UiIcon from '~/components/ui/Icon.vue'
import type { IconName } from '~/types'

withDefaults(
  defineProps<{
    title: string
    description?: string
    icon?: IconName
  }>(),
  {
    description: undefined,
    icon: 'inbox',
  },
)
</script>

<template>
  <div class="surface flex flex-col items-center px-6 py-14 text-center">
    <div class="relative mb-5">
      <div class="absolute inset-0 scale-150 rounded-full bg-indigo-100/60 blur-xl" aria-hidden="true" />
      <div class="relative grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
        <UiIcon :name="icon" :size="26" />
      </div>
    </div>
    <p class="text-base font-bold text-slate-900">{{ title }}</p>
    <p v-if="description" class="mt-1 max-w-sm text-sm text-slate-500">{{ description }}</p>
    <div v-if="$slots.default" class="mt-6 flex flex-wrap justify-center gap-3">
      <slot />
    </div>
  </div>
</template>
