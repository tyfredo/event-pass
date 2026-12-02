<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import CheckinScanner from '~/components/checkin/CheckinScanner.vue'
import UiAlert from '~/components/ui/Alert.vue'
import UiBadge from '~/components/ui/Badge.vue'
import UiButton from '~/components/ui/Button.vue'
import UiIcon from '~/components/ui/Icon.vue'
import UiPageHeader from '~/components/ui/PageHeader.vue'
import UiSpinner from '~/components/ui/Spinner.vue'
import { useCheckins } from '~/composables/useCheckins'
import type { CheckinEntry } from '~/types/checkin'
import { ApiRequestError, toApiRequestError } from '~/utils/apiErrors'
import { parseFolio } from '~/utils/checkin'

definePageMeta({ middleware: 'organizer' })
useHead({ title: 'Check-in · EventPass' })

type ValidationFeedback =
  | {
      status: 'allowed'
      folio: string
      attendeeName: string
      checkedInAt: string
    }
  | {
      status: 'denied'
      folio: string
      reason: string
    }

const route = useRoute()
const eventId = computed(() => String(route.params.id ?? ''))
const { checkIn, listCheckins } = useCheckins()

const {
  data: checkins,
  error: loadError,
  status,
  refresh,
} = useAsyncData(
  `event-checkins-${eventId.value}`,
  () => listCheckins(eventId.value),
  {
    server: false,
    default: () => [] as CheckinEntry[],
    watch: [eventId],
  },
)

const loadingList = computed(() => status.value === 'idle' || status.value === 'pending')
const manualFolio = ref('')
const inputError = ref('')
const validating = ref(false)
const lastResult = ref<ValidationFeedback | null>(null)

watch(eventId, () => {
  manualFolio.value = ''
  inputError.value = ''
  lastResult.value = null
})

function errorMessage(error: unknown): string {
  const cause = (error as { cause?: unknown } | null)?.cause
  return toApiRequestError(cause instanceof ApiRequestError ? cause : error).message
}

function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

async function validateFolio(raw: string, clearManual = false) {
  const folio = parseFolio(raw) ?? raw.trim().toUpperCase()
  if (!folio) {
    inputError.value = 'Escribe un folio válido.'
    return
  }
  if (validating.value) return

  inputError.value = ''
  validating.value = true
  try {
    const res = await checkIn(eventId.value, folio)
    lastResult.value = {
      status: 'allowed',
      folio: res.folio,
      attendeeName: res.attendeeName,
      checkedInAt: res.checkedInAt,
    }
    const entry: CheckinEntry = {
      registrationId: res.registrationId,
      folio: res.folio,
      attendeeName: res.attendeeName,
      attendeeEmail: '',
      checkedInAt: res.checkedInAt,
      checkedInBy: '',
    }
    checkins.value = [
      entry,
      ...checkins.value.filter((item) => item.registrationId !== res.registrationId),
    ]
    if (clearManual) manualFolio.value = ''
  } catch (err) {
    lastResult.value = {
      status: 'denied',
      folio,
      reason: errorMessage(err),
    }
  } finally {
    validating.value = false
  }
}

function handleManualSubmit() {
  void validateFolio(manualFolio.value, true)
}

function handleScan(folio: string) {
  void validateFolio(folio, false)
}
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <UiPageHeader
      back-to="/organizer/events"
      back-label="Volver a Mis eventos"
      eyebrow="Check-in"
      title="Control de acceso"
      description="Escanea el código QR del pase o escribe el folio manualmente para registrar el ingreso."
    >
      <template #actions>
        <UiButton :to="`/organizer/events/${eventId}/registrations`" variant="secondary" size="sm">
          <UiIcon name="users" :size="16" />
          Inscritos
        </UiButton>
        <UiButton :to="`/organizer/events/${eventId}/report`" variant="secondary" size="sm">
          <UiIcon name="chart" :size="16" />
          Reporte
        </UiButton>
      </template>
    </UiPageHeader>

    <div v-if="loadError" class="mx-auto max-w-xl space-y-4">
      <UiAlert variant="error" title="No se pudo cargar el check-in">
        {{ errorMessage(loadError) }}
      </UiAlert>
      <div class="flex flex-wrap gap-3">
        <UiButton variant="secondary" size="sm" @click="refresh()">Reintentar</UiButton>
        <UiButton to="/organizer/events" variant="ghost" size="sm">Volver a Mis eventos</UiButton>
      </div>
    </div>

    <div v-else class="grid items-start gap-8 lg:grid-cols-[minmax(0,24rem)_1fr]">
      <div class="space-y-6">
        <section class="surface p-5 sm:p-6">
          <h2 class="text-base font-bold text-slate-900">Folio manual</h2>
          <p class="mt-1 text-xs text-slate-500">Siempre disponible por si no puedes usar la cámara.</p>

          <form class="mt-4 space-y-3" novalidate @submit.prevent="handleManualSubmit">
            <div>
              <label for="manual-folio" class="field-label">Folio del pase</label>
              <input
                id="manual-folio"
                v-model="manualFolio"
                type="text"
                placeholder="Ej. EVP-2026-A1B2C3"
                autocomplete="off"
                autocapitalize="characters"
                data-testid="folio-input"
                class="field-input font-mono uppercase tracking-wider"
                @input="inputError = ''"
              />
              <p v-if="inputError" class="mt-1.5 text-xs font-semibold text-red-600" role="alert">
                {{ inputError }}
              </p>
            </div>

            <UiButton
              type="submit"
              block
              :loading="validating"
              data-testid="submit-folio"
            >
              <UiIcon v-if="!validating" name="check" :size="17" />
              {{ validating ? 'Validando...' : 'Validar folio' }}
            </UiButton>
          </form>
        </section>

        <section class="surface p-5 sm:p-6">
          <div class="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold text-slate-900">Escáner QR</h2>
              <p class="text-xs text-slate-500">Apunta la cámara al boleto del asistente.</p>
            </div>
            <UiBadge v-if="validating" variant="info">Validando...</UiBadge>
          </div>

          <CheckinScanner :paused="validating" @scan="handleScan" />
        </section>
      </div>

      <div class="space-y-6">
        <section
          v-if="lastResult?.status === 'allowed'"
          role="status"
          aria-live="polite"
          data-testid="checkin-result"
          data-status="allowed"
          class="rounded-[1.75rem] bg-emerald-600 p-6 text-white shadow-lg shadow-emerald-600/25 ring-1 ring-emerald-400/50 sm:p-8"
        >
          <div class="flex items-start gap-4">
            <span class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/20">
              <UiIcon name="check-circle" :size="36" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">Validación exitosa</p>
              <h2 class="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Acceso permitido</h2>
              <p class="mt-3 text-xl font-bold sm:text-2xl" data-testid="result-attendee">
                {{ lastResult.attendeeName || 'Asistente' }}
              </p>
              <div class="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span class="rounded-full bg-white/20 px-3 py-1 font-mono tracking-wider">
                  {{ lastResult.folio }}
                </span>
                <span v-if="formatTime(lastResult.checkedInAt)" class="text-emerald-100">
                  {{ formatTime(lastResult.checkedInAt) }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          v-else-if="lastResult?.status === 'denied'"
          role="alert"
          aria-live="assertive"
          data-testid="checkin-result"
          data-status="denied"
          class="rounded-[1.75rem] bg-red-600 p-6 text-white shadow-lg shadow-red-600/25 ring-1 ring-red-400/50 sm:p-8"
        >
          <div class="flex items-start gap-4">
            <span class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/20">
              <UiIcon name="x-circle" :size="36" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-bold uppercase tracking-[0.18em] text-red-100">No se permitió el ingreso</p>
              <h2 class="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Acceso denegado</h2>
              <p class="mt-3 text-lg font-bold sm:text-xl" data-testid="result-reason">
                {{ lastResult.reason }}
              </p>
              <div class="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span class="rounded-full bg-white/20 px-3 py-1 font-mono tracking-wider">
                  {{ lastResult.folio }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          v-else
          data-testid="checkin-result"
          data-status="idle"
          class="surface flex items-center gap-4 p-6 sm:p-8"
        >
          <span class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <UiIcon name="qr" :size="28" />
          </span>
          <div>
            <h2 class="text-lg font-bold text-slate-900">Listo para validar</h2>
            <p class="mt-1 text-sm text-slate-500">
              Escanea un pase con la cámara o escribe el folio para comprobar el acceso.
            </p>
          </div>
        </section>

        <section class="surface overflow-hidden">
          <div class="flex items-center justify-between gap-3 border-b border-white/60 bg-white/40 px-5 py-4">
            <div class="flex items-center gap-2.5">
              <h2 class="text-base font-bold text-slate-900">Últimos accesos</h2>
              <UiBadge variant="info" data-testid="checkins-count">{{ checkins.length }}</UiBadge>
            </div>
            <UiButton
              variant="ghost"
              size="sm"
              :loading="loadingList"
              @click="refresh()"
            >
              Actualizar
            </UiButton>
          </div>

          <div
            v-if="loadingList && checkins.length === 0"
            class="flex flex-col items-center gap-3 py-12 text-sm font-medium text-slate-500"
          >
            <span class="text-indigo-600"><UiSpinner size="md" label="Cargando accesos..." /></span>
            Cargando accesos...
          </div>

          <div v-else-if="checkins.length === 0" class="px-5 py-10 text-center text-sm text-slate-500">
            Aún no hay accesos registrados. Los asistentes validados aparecerán aquí.
          </div>

          <ul v-else class="divide-y divide-slate-100" data-testid="checkins-list">
            <li
              v-for="entry in checkins"
              :key="entry.registrationId"
              data-testid="checkin-item"
              class="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-white/50"
            >
              <div class="min-w-0">
                <p class="truncate font-semibold text-slate-900">{{ entry.attendeeName || 'Asistente' }}</p>
                <p v-if="entry.attendeeEmail" class="truncate text-xs text-slate-500">{{ entry.attendeeEmail }}</p>
              </div>
              <div class="text-right">
                <p class="font-mono text-sm font-bold tracking-wider text-indigo-600">{{ entry.folio }}</p>
                <p v-if="formatTime(entry.checkedInAt)" class="text-xs text-slate-500">
                  {{ formatTime(entry.checkedInAt) }}
                </p>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>
