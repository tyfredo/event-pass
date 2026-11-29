<script setup lang="ts">
import UiIcon from '~/components/ui/Icon.vue'

withDefaults(
  defineProps<{
    title: string
    description?: string
    eyebrow?: string
    backTo?: string
    backLabel?: string
  }>(),
  {
    description: undefined,
    eyebrow: undefined,
    backTo: undefined,
    backLabel: 'Volver',
  },
)
</script>

<template>
  <header class="mb-8 space-y-3">
    <NuxtLink
      v-if="backTo"
      :to="backTo"
      class="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
    >
      <UiIcon name="arrow-left" :size="16" />
      {{ backLabel }}
    </NuxtLink>
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-1.5">
        <p v-if="eyebrow" class="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">{{ eyebrow }}</p>
        <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ title }}</h1>
        <p v-if="description" class="max-w-2xl text-sm text-slate-600 sm:text-base">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="no-print flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>
