<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import UiIcon from '~/components/ui/Icon.vue'
import { passPath } from '~/composables/useRegistrations'
import type { Registration } from '~/types/registration'

const props = withDefaults(
  defineProps<{
    registration: Registration
    cancelling?: boolean
  }>(),
  {
    cancelling: false,
  },
)

const emit = defineEmits<{
  cancel: [registration: Registration]
}>()

const isActive = computed(() => props.registration.status === 'active')
const confirming = ref(false)

watch(
  () => props.registration.status,
  () => {
    confirming.value = false
  },
)

const registeredOn = computed(() => {
  const date = new Date(props.registration.createdAt)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
})

function confirmCancel() {
  emit('cancel', props.registration)
}
</script>

<template>
  <article
    class="surface relative overflow-hidden transition hover:shadow-[var(--shadow-lift)]"
    :class="{ 'opacity-75': !isActive }"
    data-testid="registration-card"
  >
    <div class="flex flex-col sm:flex-row">
      <div
        class="flex items-center gap-3 px-6 py-4 sm:w-48 sm:flex-col sm:items-start sm:justify-center sm:py-6"
        :class="isActive ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white' : 'bg-slate-100 text-slate-500'"
      >
        <span class="grid h-10 w-10 place-items-center rounded-xl" :class="isActive ? 'bg-white/15' : 'bg-white'">
          <UiIcon name="ticket" :size="20" />
        </span>
        <div>
          <p class="text-[0.65rem] font-bold uppercase tracking-[0.18em]" :class="isActive ? 'text-indigo-200' : 'text-slate-400'">
            Pase de acceso
          </p>
          <p v-if="registeredOn" class="text-xs font-medium" :class="isActive ? 'text-indigo-100' : 'text-slate-500'">
            Desde el {{ registeredOn }}
          </p>
        </div>
      </div>

      <div class="relative flex-1 border-t border-dashed border-slate-200 p-6 sm:border-t-0 sm:border-l">
        <div class="flex items-start justify-between gap-3">
          <h3 class="text-lg font-bold text-slate-900">{{ registration.eventTitle }}</h3>
          <UiBadge :variant="isActive ? 'success' : 'danger'" data-testid="registration-status">{{ isActive ? 'Activa' : 'Cancelada' }}</UiBadge>
        </div>

        <div class="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Folio</p>
            <p
              class="font-mono text-xl font-extrabold tracking-widest"
              :class="isActive ? 'text-indigo-600' : 'text-slate-400 line-through'"
            >
              {{ registration.folio }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <UiButton
              v-if="isActive && !confirming"
              variant="ghost"
              size="sm"
              data-testid="cancel-registration"
              @click="confirming = true"
            >
              Cancelar
            </UiButton>
            <UiButton :to="passPath(registration.id)" size="sm" data-testid="view-pass">Ver pase</UiButton>
          </div>
        </div>

        <div
          v-if="isActive && confirming"
          class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 px-4 py-3 ring-1 ring-rose-100"
          data-testid="cancel-confirm"
        >
          <p class="text-sm font-semibold text-rose-700">¿Cancelar tu inscripción? Liberarás tu lugar en el evento.</p>
          <div class="flex gap-2">
            <UiButton variant="secondary" size="sm" :disabled="cancelling" @click="confirming = false">No</UiButton>
            <UiButton variant="danger" size="sm" :loading="cancelling" data-testid="confirm-cancel" @click="confirmCancel">
              Sí, cancelar
            </UiButton>
          </div>
        </div>
      </div>
    </div>
  </article>
</template>
