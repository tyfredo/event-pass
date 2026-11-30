<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant
    size?: ButtonSize
    type?: 'button' | 'submit' | 'reset'
    to?: RouteLocationRaw
    loading?: boolean
    disabled?: boolean
    block?: boolean
  }>(),
  {
    variant: 'primary',
    size: 'md',
    type: 'button',
    to: undefined,
    loading: false,
    disabled: false,
    block: false,
  },
)

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-slate-900 text-white shadow-lg shadow-slate-900/20 hover:bg-slate-800 focus-visible:outline-slate-900',
  secondary: 'bg-white/70 text-slate-900 ring-1 ring-white/80 backdrop-blur hover:bg-white/90 focus-visible:outline-slate-400',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
  ghost: 'bg-transparent text-slate-700 hover:bg-white/60 hover:text-slate-900 focus-visible:outline-slate-400',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-1.5 text-sm rounded-full',
  md: 'px-5 py-2.5 text-sm rounded-full',
  lg: 'px-6 py-3 text-base rounded-full',
}

const isDisabled = computed(() => props.disabled || props.loading)

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 font-bold transition',
  'focus-visible:outline-2 focus-visible:outline-offset-2',
  'disabled:cursor-not-allowed disabled:opacity-60',
  variantClasses[props.variant],
  sizeClasses[props.size],
  props.block ? 'w-full' : '',
  isDisabled.value && props.to ? 'pointer-events-none opacity-60' : '',
])
</script>

<template>
  <NuxtLink v-if="props.to" :to="props.to" :class="classes" :aria-disabled="isDisabled || undefined">
    <UiSpinner v-if="props.loading" size="sm" />
    <slot />
  </NuxtLink>
  <button v-else :type="props.type" :class="classes" :disabled="isDisabled" :aria-busy="props.loading || undefined">
    <UiSpinner v-if="props.loading" size="sm" />
    <slot />
  </button>
</template>
