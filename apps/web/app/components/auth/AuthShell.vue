<script setup lang="ts">
import UiIcon from '~/components/ui/Icon.vue'
import type { IconName } from '~/types'

defineProps<{
  title: string
  subtitle: string
}>()

const highlights: Array<{ icon: IconName; text: string }> = [
  { icon: 'ticket', text: 'Folio único en cada inscripción' },
  { icon: 'qr', text: 'Pase con QR listo para descargar o imprimir' },
  { icon: 'shield', text: 'Entrada validada en segundos' },
]
</script>

<template>
  <div class="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-white ring-1 ring-slate-200/80 shadow-[var(--shadow-card)] lg:grid-cols-[0.95fr_1.05fr]">
    <aside class="hero-gradient relative hidden flex-col justify-between p-10 text-white lg:flex">
      <div>
        <span class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
          EventPass
        </span>
        <p class="mt-8 text-3xl font-extrabold leading-tight tracking-tight">Tus eventos, tu pase y tu acceso en un solo lugar.</p>
      </div>
      <ul class="space-y-4">
        <li v-for="item in highlights" :key="item.text" class="flex items-center gap-3 text-sm font-medium text-indigo-50">
          <span class="grid h-9 w-9 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <UiIcon :name="item.icon" :size="18" />
          </span>
          {{ item.text }}
        </li>
      </ul>
    </aside>

    <div class="px-6 py-10 sm:px-12 sm:py-12">
      <div class="mb-8 space-y-1.5">
        <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ title }}</h1>
        <p class="text-sm text-slate-500">{{ subtitle }}</p>
      </div>
      <slot />
      <div v-if="$slots.footer" class="mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-600">
        <slot name="footer" />
      </div>
    </div>
  </div>
</template>
