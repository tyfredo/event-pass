<script setup lang="ts">
import { computed, ref } from 'vue'
import UiIcon from '~/components/ui/Icon.vue'

definePageMeta({ middleware: 'organizer' })
useHead({ title: 'Inscritos · EventPass' })

const route = useRoute()
const eventId = String(route.params.id)
const { listByEvent } = useRegistrations()

const { data: registrations, error, status } = useAsyncData(
  `event-registrations-${eventId}`,
  () => listByEvent(eventId),
  { server: false, default: () => [] },
)

const loading = computed(() => status.value === 'idle' || status.value === 'pending')
const search = ref('')

const eventTitle = computed(() => registrations.value[0]?.eventTitle ?? '')
const activeCount = computed(() => registrations.value.filter((item) => item.status === 'active').length)
const cancelledCount = computed(() => registrations.value.length - activeCount.value)

const visible = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return registrations.value
  return registrations.value.filter((item) =>
    `${item.attendeeName} ${item.attendeeEmail} ${item.folio}`.toLowerCase().includes(term),
  )
})

function initials(name: string, email: string) {
  const source = name.trim() || email
  return source
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}

function formatDate(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(date)
}
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <UiPageHeader
      back-to="/organizer/events"
      back-label="Volver a Mis eventos"
      eyebrow="Organizador"
      title="Inscritos al evento"
      :description="eventTitle || undefined"
    />

    <div v-if="!loading && !error" class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-wrap gap-2 text-sm">
        <span class="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <UiIcon name="users" :size="15" />
          {{ activeCount }} {{ activeCount === 1 ? 'inscrito' : 'inscritos' }}
        </span>
        <span
          v-if="cancelledCount"
          class="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600 ring-1 ring-slate-200"
        >
          {{ cancelledCount }} {{ cancelledCount === 1 ? 'cancelado' : 'cancelados' }}
        </span>
      </div>

      <label v-if="registrations.length" class="relative block w-full sm:max-w-xs">
        <span class="sr-only">Buscar inscritos</span>
        <UiIcon name="search" :size="18" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
        <input v-model="search" type="search" placeholder="Nombre, correo o folio" class="field-input pl-10" />
      </label>
    </div>

    <div v-if="loading" class="flex flex-col items-center gap-3 py-20 text-sm font-medium text-slate-500">
      <span class="text-indigo-600"><UiSpinner size="lg" label="Cargando inscritos..." /></span>
      Cargando inscritos...
    </div>

    <UiAlert v-else-if="error" variant="error">
      {{ getErrorMessage(error) }}
    </UiAlert>

    <UiEmptyState
      v-else-if="registrations.length === 0"
      icon="users"
      title="Aún no hay inscritos."
      description="Cuando los asistentes se inscriban, aparecerán aquí con su folio."
    />

    <div v-else class="surface overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full text-left text-sm">
          <thead class="border-b border-slate-100 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th scope="col" class="px-5 py-3.5">Asistente</th>
              <th scope="col" class="px-5 py-3.5">Folio</th>
              <th scope="col" class="px-5 py-3.5">Inscripción</th>
              <th scope="col" class="px-5 py-3.5">Estado</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="registration in visible" :key="registration.id" class="transition hover:bg-slate-50/70">
              <td class="px-5 py-3.5">
                <div class="flex items-center gap-3">
                  <span
                    class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-sky-100 text-xs font-bold text-indigo-700"
                    aria-hidden="true"
                  >
                    {{ initials(registration.attendeeName, registration.attendeeEmail) }}
                  </span>
                  <div class="min-w-0">
                    <p class="truncate font-semibold text-slate-900">{{ registration.attendeeName || 'Sin nombre' }}</p>
                    <p class="truncate text-xs text-slate-500">{{ registration.attendeeEmail }}</p>
                  </div>
                </div>
              </td>
              <td class="px-5 py-3.5 font-mono text-sm font-bold tracking-wider text-indigo-600">{{ registration.folio }}</td>
              <td class="px-5 py-3.5 whitespace-nowrap text-slate-500">{{ formatDate(registration.createdAt) }}</td>
              <td class="px-5 py-3.5">
                <UiBadge :variant="registration.status === 'active' ? 'success' : 'neutral'">
                  {{ registration.status === 'active' ? 'Activa' : 'Cancelada' }}
                </UiBadge>
              </td>
            </tr>
            <tr v-if="visible.length === 0">
              <td colspan="4" class="px-5 py-10 text-center text-slate-500">Ningún inscrito coincide con la búsqueda.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
