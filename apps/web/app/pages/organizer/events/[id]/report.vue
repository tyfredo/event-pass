<script setup lang="ts">
import { computed, ref } from 'vue'
import UiIcon from '~/components/ui/Icon.vue'
import type { IconName } from '~/types'
import { attendeeStates, filterAttendees, type AttendeeFilter } from '~/utils/report'

definePageMeta({ middleware: 'organizer' })
useHead({ title: 'Reporte · EventPass' })

const route = useRoute()
const eventId = String(route.params.id)
const { getReport } = useReports()

const { data: report, error, status, refresh } = useAsyncData(`event-report-${eventId}`, () => getReport(eventId), {
  server: false,
})

const loading = computed(() => status.value === 'idle' || (status.value === 'pending' && !report.value))
const filter = ref<AttendeeFilter>('all')
const search = ref('')

const stats = computed<{ label: string; value: string | number; icon: IconName }[]>(() => {
  if (!report.value) return []
  return [
    { label: 'Inscritos', value: report.value.registered, icon: 'users' },
    { label: 'Ingresaron', value: report.value.checkedIn, icon: 'check-circle' },
    { label: 'Pendientes', value: report.value.pending, icon: 'clock' },
    { label: 'Cancelados', value: report.value.cancelled, icon: 'x-circle' },
    { label: 'Asistencia', value: `${report.value.attendanceRate}%`, icon: 'chart' },
  ]
})

const filters = computed<{ value: AttendeeFilter; label: string; count: number }[]>(() => [
  { value: 'all', label: 'Todos', count: report.value?.attendees.length ?? 0 },
  { value: 'checked_in', label: 'Ingresaron', count: report.value?.checkedIn ?? 0 },
  { value: 'pending', label: 'Pendientes', count: report.value?.pending ?? 0 },
  { value: 'cancelled', label: 'Cancelados', count: report.value?.cancelled ?? 0 },
])

const visible = computed(() => filterAttendees(report.value?.attendees ?? [], filter.value, search.value))

const formatTime = (iso: string | null) => {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(date)
}
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <UiPageHeader
      back-to="/organizer/events"
      back-label="Volver a Mis eventos"
      eyebrow="Reporte"
      title="Asistencia al evento"
      :description="report?.eventTitle"
    >
      <template v-if="report" #actions>
        <UiButton variant="secondary" size="sm" :loading="status === 'pending'" @click="refresh()">Actualizar</UiButton>
        <UiButton :to="`/organizer/events/${eventId}/checkin`" size="sm">
          <UiIcon name="qr" :size="16" />
          Check-in
        </UiButton>
      </template>
    </UiPageHeader>

    <div v-if="loading" class="flex flex-col items-center gap-3 py-20 text-sm font-medium text-slate-500">
      <span class="text-indigo-600"><UiSpinner size="lg" label="Cargando reporte..." /></span>
      Cargando reporte...
    </div>

    <UiAlert v-else-if="error" variant="error">
      {{ getErrorMessage(error) }}
    </UiAlert>

    <template v-else-if="report">
      <div class="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div v-for="stat in stats" :key="stat.label" class="surface flex items-center gap-3 p-4">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
            <UiIcon :name="stat.icon" :size="20" />
          </span>
          <div>
            <p class="text-2xl font-extrabold text-slate-900">{{ stat.value }}</p>
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ stat.label }}</p>
          </div>
        </div>
      </div>

      <div class="surface mb-8 p-5">
        <div class="mb-2 flex flex-wrap justify-between gap-2 text-sm font-semibold text-slate-600">
          <span>{{ report.checkedIn }} de {{ report.registered }} inscritos ya ingresaron</span>
          <span>Aforo: {{ report.capacity }}</span>
        </div>
        <div
          class="h-2.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label="Asistencia"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="report.attendanceRate"
        >
          <div
            class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
            :style="{ width: `${Math.min(100, report.attendanceRate)}%` }"
          />
        </div>
      </div>

      <UiEmptyState
        v-if="report.attendees.length === 0"
        icon="users"
        title="Aún no hay inscritos."
        description="Cuando los asistentes se inscriban y registren su entrada, aparecerán aquí."
      />

      <template v-else>
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="inline-flex flex-wrap rounded-full border border-white/80 bg-white/60 p-1 backdrop-blur" role="group" aria-label="Filtrar asistentes">
            <button
              v-for="option in filters"
              :key="option.value"
              type="button"
              class="rounded-full px-3 py-1.5 text-xs font-semibold transition"
              :class="filter === option.value ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'"
              :aria-pressed="filter === option.value"
              @click="filter = option.value"
            >
              {{ option.label }} ({{ option.count }})
            </button>
          </div>

          <label class="relative block w-full sm:max-w-xs">
            <span class="sr-only">Buscar asistentes</span>
            <UiIcon name="search" :size="18" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
            <input v-model="search" type="search" placeholder="Nombre, correo o folio" class="field-input pl-10" />
          </label>
        </div>

        <div class="surface overflow-hidden">
          <div class="overflow-x-auto">
            <table class="min-w-full text-left text-sm">
              <thead class="border-b border-white/60 bg-white/40 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" class="px-5 py-3.5">Asistente</th>
                  <th scope="col" class="px-5 py-3.5">Folio</th>
                  <th scope="col" class="px-5 py-3.5">Estado</th>
                  <th scope="col" class="px-5 py-3.5">Ingreso</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="attendee in visible" :key="attendee.registrationId" class="transition hover:bg-white/50">
                  <td class="px-5 py-3.5">
                    <p class="font-semibold text-slate-900">{{ attendee.attendeeName || 'Sin nombre' }}</p>
                    <p class="text-xs text-slate-500">{{ attendee.attendeeEmail }}</p>
                  </td>
                  <td class="px-5 py-3.5 font-mono text-sm font-bold tracking-wider text-indigo-600">{{ attendee.folio }}</td>
                  <td class="px-5 py-3.5">
                    <UiBadge :variant="attendeeStates[attendee.status].variant">
                      {{ attendeeStates[attendee.status].label }}
                    </UiBadge>
                  </td>
                  <td class="px-5 py-3.5 whitespace-nowrap text-slate-500">{{ formatTime(attendee.checkedInAt) }}</td>
                </tr>
                <tr v-if="visible.length === 0">
                  <td colspan="4" class="px-5 py-10 text-center text-slate-500">Ningún asistente coincide con el filtro.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>
