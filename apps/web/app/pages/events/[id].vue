<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import HoloPass from '~/components/pass/HoloPass.vue'
import UiIcon from '~/components/ui/Icon.vue'
import { getErrorMessage, passPath, useRegistrations } from '~/composables/useRegistrations'
import { useAuthStore } from '~/stores/auth'
import { useEventsStore } from '~/stores/events'
import type { Registration } from '~/types/registration'
import { toPass } from '~/utils/pass'
import { isFinished } from '~/utils/eventDates'

definePageMeta({ middleware: 'attendee' })

const route = useRoute()
const eventId = String(route.params.id)
const eventsStore = useEventsStore()
const auth = useAuthStore()
const { register, listMine } = useRegistrations()

const { data: event, refresh, status: eventStatus } = useAsyncData(`event-${eventId}`, () => eventsStore.fetchEventById(eventId), {
  server: false,
})

const registration = ref<Registration | null>(null)
const errorMessage = ref('')
const loading = ref(false)

const pass = computed(() => (registration.value ? toPass(registration.value, event.value ?? undefined, auth.user?.name) : null))

// Si el asistente ya estaba inscrito a este evento, se le muestra su boleto en lugar del botón.
onMounted(async () => {
  try {
    const mine = await listMine()
    const existing = mine.find((item) => item.eventId === eventId && item.status === 'active')
    if (existing && !registration.value) registration.value = existing
  } catch {
    // Si falla, se queda el botón de inscripción.
  }
})

const canRegister = computed(() => event.value?.status === 'open' && event.value.availableSeats > 0)

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(iso),
  )

const formatTime = (iso: string) => new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' }).format(new Date(iso))

const occupancy = computed(() => {
  if (!event.value || event.value.capacity <= 0) return 0
  return Math.min(100, Math.round((event.value.registeredCount / event.value.capacity) * 100))
})

// El talón del boleto: al arrancarlo se hace la inscripción; si falla, el boleto vuelve a quedar completo.
const torn = ref(false)

const handleTear = async () => {
  torn.value = true
  await handleRegister()
  if (!registration.value) torn.value = false
}

const handleRegister = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    registration.value = await register(eventId)
    await refresh()
  } catch (error) {
    errorMessage.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="space-y-8">
    <NuxtLink
      to="/events"
      class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
    >
      <UiIcon name="arrow-left" :size="16" />
      Volver a eventos
    </NuxtLink>

    <div
      v-if="!event && (eventStatus === 'idle' || eventStatus === 'pending' || eventsStore.loading.detail)"
      class="flex flex-col items-center gap-3 py-20 text-sm font-medium text-slate-500"
    >
      <span class="text-indigo-600"><UiSpinner size="lg" label="Cargando evento..." /></span>
      Cargando evento...
    </div>

    <UiEmptyState
      v-else-if="!event"
      icon="x-circle"
      title="No pudimos mostrar este evento"
      :description="eventsStore.error ?? 'El evento no existe.'"
    >
      <UiButton to="/events" variant="secondary" size="sm">Ver todos los eventos</UiButton>
    </UiEmptyState>

    <template v-else>
      <section
        class="hero-gradient overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-10 sm:py-10"
        :class="{ 'lg:min-h-64 lg:pr-[28rem]': pass && registration }"
      >
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1"
            :class="event.status === 'open' ? 'bg-emerald-400/20 text-emerald-100 ring-emerald-300/40' : 'bg-white/10 text-indigo-100 ring-white/20'"
          >
            <span class="h-1.5 w-1.5 rounded-full" :class="event.status === 'open' ? 'bg-emerald-300' : 'bg-indigo-200'" />
            {{ event.status === 'open' ? 'Inscripciones abiertas' : isFinished(event) ? 'Evento finalizado' : 'Inscripciones cerradas' }}
          </span>
        </div>
        <h1 class="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{{ event.title }}</h1>
        <p v-if="event.description" class="mt-3 max-w-2xl text-indigo-100">{{ event.description }}</p>
      </section>

      <div class="grid gap-6 lg:grid-cols-[1fr_24rem]" :class="{ 'lg:items-start': !(pass && registration) }">
        <div class="flex flex-col gap-6">
          <section class="surface p-6">
            <h2 class="text-sm font-bold uppercase tracking-[0.16em] text-slate-400">Detalles del evento</h2>
            <dl class="mt-5 grid gap-4 sm:grid-cols-2">
              <div class="flex gap-3">
                <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <UiIcon name="calendar" />
                </span>
                <div>
                  <dt class="text-xs font-semibold text-slate-500">Fecha</dt>
                  <dd class="font-semibold text-slate-900 first-letter:uppercase">{{ formatDate(event.startsAt) }}</dd>
                </div>
              </div>
              <div class="flex gap-3">
                <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <UiIcon name="clock" />
                </span>
                <div>
                  <dt class="text-xs font-semibold text-slate-500">Hora</dt>
                  <dd class="font-semibold text-slate-900">{{ formatTime(event.startsAt) }}</dd>
                </div>
              </div>
              <div class="flex gap-3">
                <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <UiIcon name="map-pin" />
                </span>
                <div>
                  <dt class="text-xs font-semibold text-slate-500">Lugar</dt>
                  <dd class="font-semibold text-slate-900">{{ event.location || 'Por definir' }}</dd>
                </div>
              </div>
              <div class="flex gap-3">
                <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <UiIcon name="users" />
                </span>
                <div class="flex-1">
                  <dt class="text-xs font-semibold text-slate-500">Lugares disponibles</dt>
                  <dd class="font-semibold text-slate-900">{{ event.availableSeats }} de {{ event.capacity }}</dd>
                  <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                    <div class="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-500" :style="{ width: `${occupancy}%` }" />
                  </div>
                </div>
              </div>
            </dl>
          </section>

          <section
            v-if="pass && registration"
            class="surface flex flex-1 flex-col justify-center gap-4 p-6"
            aria-label="Tu inscripción"
          >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3">
                <span class="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                  <UiIcon name="check-circle" :size="22" />
                </span>
                <div>
                  <p class="font-bold text-slate-900">¡Ya estás inscrito!</p>
                  <p class="text-sm text-slate-500">
                    Tu folio es <span class="font-mono font-bold text-indigo-600">{{ registration.folio }}</span>
                  </p>
                </div>
              </div>
              <UiButton :to="passPath(registration.id)" class="sm:shrink-0" data-testid="view-pass">
                <UiIcon name="qr" :size="18" />
                Ver pase
              </UiButton>
            </div>
            <p class="text-sm text-slate-600">Abre tu pase para descargar el QR, imprimirlo o mostrarlo en la entrada.</p>
          </section>
        </div>

        <aside
          v-if="pass && registration"
          class="relative z-10 order-first lg:order-none lg:-mt-48 lg:mr-6 lg:self-start"
          aria-label="Tu pase de acceso"
        >
          <ClientOnly>
            <HoloPass :pass="pass" :width="320" />
          </ClientOnly>
        </aside>

        <aside v-else class="surface p-6 lg:sticky lg:top-24">
          <p class="font-bold text-slate-900">Asegura tu lugar</p>
          <p class="mt-1 text-sm text-slate-500">
            Al inscribirte recibes un folio único y un pase con código QR para entrar al evento.
          </p>

          <UiAlert v-if="errorMessage" variant="error" class="mt-4">{{ errorMessage }}</UiAlert>

          <div v-if="canRegister" class="mt-5 space-y-3">
            <ClientOnly>
            <UiTearTicket
              :torn="torn"
              :width="300"
              :height="150"
              :stub-size="96"
              :radius="22"
              :holes="10"
              :rotate="-2"
              :disabled="loading"
              background="rgba(255,255,255,0.88)"
              stub-background="#0f172a"
              color="#0f172a"
              border-color="rgba(255,255,255,0.9)"
              aria-label="Arranca el talón para inscribirte"
              class-name="mx-auto"
              @tear="handleTear"
            >
              <div class="flex h-full flex-col justify-between p-4">
                <div>
                  <p class="text-[0.6rem] font-bold uppercase tracking-[0.2em] text-indigo-700">Admisión general</p>
                  <p class="mt-1 line-clamp-2 text-sm font-bold leading-snug">{{ event.title }}</p>
                </div>
                <p class="text-xs text-slate-500 first-letter:uppercase">{{ formatDate(event.startsAt) }}</p>
              </div>
              <template #stub>
                <div class="flex h-full flex-col items-center justify-center gap-1.5 px-2 text-center text-white">
                  <UiIcon name="ticket" :size="20" />
                  <span class="text-[0.65rem] font-bold uppercase leading-tight tracking-wider">Arranca<br />aquí</span>
                </div>
              </template>
            </UiTearTicket>
            </ClientOnly>
            <p class="text-center text-xs font-medium text-slate-500" role="status">
              {{ loading ? 'Inscribiendo...' : 'Arrastra el talón (o presiona Enter) para inscribirte.' }}
            </p>
          </div>

          <UiAlert v-else variant="warning" class="mt-5">
            {{ isFinished(event) ? 'Este evento ya terminó.' : 'Este evento ya no acepta inscripciones.' }}
          </UiAlert>
        </aside>
      </div>
    </template>
  </div>
</template>
