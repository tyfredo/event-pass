<script setup lang="ts">
import { computed, ref } from 'vue'
import RegistrationCard from '~/components/registrations/RegistrationCard.vue'
import { getErrorMessage, useRegistrations } from '~/composables/useRegistrations'
import type { Registration } from '~/types/registration'

definePageMeta({ middleware: 'attendee' })

const { listMine, cancel } = useRegistrations()

const { data: registrations, error, status } = useAsyncData('my-registrations', listMine, {
  server: false,
  default: () => [],
})

const loading = computed(() => status.value === 'idle' || status.value === 'pending')

const activeCount = computed(() => registrations.value.filter((item) => item.status === 'active').length)
const cancelledCount = computed(() => registrations.value.length - activeCount.value)

const cancellingId = ref<string | null>(null)
const feedback = ref<{ variant: 'success' | 'error'; text: string } | null>(null)

async function handleCancel(registration: Registration) {
  cancellingId.value = registration.id
  feedback.value = null
  try {
    const updated = await cancel(registration.id)
    registrations.value = registrations.value.map((item) =>
      item.id === registration.id ? { ...item, ...updated, status: 'cancelled' } : item,
    )
    feedback.value = { variant: 'success', text: `Cancelaste tu inscripción a «${registration.eventTitle}».` }
  } catch (cancelError) {
    feedback.value = { variant: 'error', text: getErrorMessage(cancelError) }
  } finally {
    cancellingId.value = null
  }
}
</script>

<template>
  <div class="mx-auto max-w-4xl">
    <UiPageHeader
      eyebrow="Asistente"
      title="Mis inscripciones"
      description="Consulta tus pases, descárgalos o cancela si ya no podrás asistir."
    >
      <template #actions>
        <UiButton to="/events" variant="secondary" size="sm">Explorar eventos</UiButton>
      </template>
    </UiPageHeader>

    <div v-if="!loading && !error && registrations.length > 0" class="mb-6 flex flex-wrap gap-2 text-sm">
      <span class="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {{ activeCount }} {{ activeCount === 1 ? 'activa' : 'activas' }}
      </span>
      <span v-if="cancelledCount" class="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600 ring-1 ring-slate-200">
        <span class="h-1.5 w-1.5 rounded-full bg-slate-400" />
        {{ cancelledCount }} {{ cancelledCount === 1 ? 'cancelada' : 'canceladas' }}
      </span>
    </div>

    <UiAlert
      v-if="feedback"
      :variant="feedback.variant"
      dismissible
      class="mb-6"
      data-testid="cancel-feedback"
      @dismiss="feedback = null"
    >
      {{ feedback.text }}
    </UiAlert>

    <div v-if="loading" class="flex flex-col items-center gap-3 py-20 text-sm font-medium text-slate-500">
      <span class="text-indigo-600"><UiSpinner size="lg" label="Cargando inscripciones..." /></span>
      Cargando inscripciones...
    </div>

    <UiAlert v-else-if="error" variant="error">
      {{ getErrorMessage(error) }}
    </UiAlert>

    <UiEmptyState
      v-else-if="registrations.length === 0"
      icon="ticket"
      title="Aún no te has inscrito a ningún evento."
      description="Cuando te inscribas, aquí aparecerán tus pases con su código QR."
    >
      <UiButton to="/events" size="sm">Ver eventos disponibles</UiButton>
    </UiEmptyState>

    <div v-else class="grid gap-5">
      <RegistrationCard
        v-for="registration in registrations"
        :key="registration.id"
        :registration="registration"
        :cancelling="cancellingId === registration.id"
        @cancel="handleCancel"
      />
    </div>
  </div>
</template>
