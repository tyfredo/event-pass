<script setup lang="ts">
import { computed, onMounted } from 'vue'
import EventCard from '~/components/events/EventCard.vue'
import PassQr from '~/components/pass/PassQr.vue'
import UiIcon from '~/components/ui/Icon.vue'
import { useEventsStore } from '~/stores/events'
import type { IconName } from '~/types'

definePageMeta({
  fullWidth: true,
  middleware: async () => {
    const auth = await resolveSession()
    if (auth?.isAuthenticated) {
      return navigateTo(homeForRole(auth.role), { replace: true })
    }
  },
})

useHead({ title: 'EventPass · Inscripciones y pases con QR' })

const eventsStore = useEventsStore()
const upcoming = computed(() => eventsStore.events.slice(0, 3))

const sampleEvents = [
  { id: 'demo-1', title: 'Congreso de Cómputo en la Nube', location: 'Auditorio A', availableSeats: 98 },
  { id: 'demo-2', title: 'Taller de Docker', location: 'Laboratorio 3', availableSeats: 12 },
  { id: 'demo-3', title: 'Meetup Serverless', location: 'Sala Norte', availableSeats: 40 },
]
// El celular muestra los eventos reales; mientras cargan, unos de ejemplo.
const phoneEvents = computed(() => (upcoming.value.length ? upcoming.value : sampleEvents))
const todayLabel = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

onMounted(() => {
  eventsStore.fetchEvents('open')
})

const features: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: 'ticket', title: 'Inscripción en segundos', text: 'Elige un evento y recibe al instante un folio único.' },
  { icon: 'qr', title: 'Pase con código QR', text: 'Descárgalo, imprímelo o muéstralo desde tu celular.' },
  { icon: 'shield', title: 'Acceso sin filas', text: 'El organizador escanea tu pase y valida la entrada al momento.' },
  { icon: 'chart', title: 'Asistencia en tiempo real', text: 'Inscritos, ingresos y porcentaje de asistencia por evento.' },
]

const steps = {
  attendee: [
    'Crea tu cuenta como asistente.',
    'Inscríbete al evento que te interese.',
    'Abre tu pase y preséntalo en la entrada.',
  ],
  organizer: [
    'Regístrate con tu código de organizador.',
    'Publica tu evento con fecha y aforo.',
    'Valida los pases y consulta la asistencia.',
  ],
}
</script>

<template>
  <div>
    <section class="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-20 lg:pb-24">
      <div class="space-y-7">
        <span class="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-700">
          <UiIcon name="calendar" :size="14" />
          <span class="inline-block first-letter:uppercase">{{ todayLabel }}</span>
        </span>
        <h1 class="text-5xl leading-[1.02] font-bold tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
          Tu pase,<br />listo para entrar.
        </h1>
        <p class="max-w-md text-base text-slate-700 sm:text-lg">
          Inscríbete a eventos, recibe un folio único con código QR y valida tu entrada en segundos.
        </p>
        <div class="flex flex-wrap gap-3">
          <UiButton to="/events" size="lg">
            Explorar eventos
            <UiIcon name="arrow-right" :size="18" />
          </UiButton>
          <UiButton to="/register" variant="secondary" size="lg">Crear cuenta</UiButton>
        </div>
        <p class="text-sm text-slate-600">Gratis para asistentes. Los organizadores se registran con su código.</p>
      </div>

      <div class="relative mx-auto flex w-full max-w-lg items-center justify-center sm:pl-40 lg:justify-end lg:pl-0" aria-hidden="true">
        <!-- La tarjeta del QR queda detrás del celular, asomándose por la izquierda. -->
        <div class="relative">
          <div class="glass absolute top-1/2 right-[calc(100%-3.5rem)] z-0 hidden w-60 -translate-y-1/2 rounded-[1.75rem] p-5 pr-16 sm:block">
            <p class="font-bold text-slate-900">Escanea tu pase</p>
            <p class="text-xs text-slate-600">o ábrelo desde Mis inscripciones</p>
            <div class="mt-4 rounded-2xl bg-white/80 p-3">
              <PassQr value="EVP-2026-A3F9C1" :size="150" />
            </div>
            <div class="mt-4 space-y-2">
              <div class="flex items-center justify-between rounded-2xl bg-white/60 px-3 py-2 text-xs">
                <span class="font-semibold text-slate-900">Folio único</span>
                <UiIcon name="ticket" :size="14" />
              </div>
              <div class="flex items-center justify-between rounded-2xl bg-white/60 px-3 py-2 text-xs">
                <span class="font-semibold text-slate-900">Acceso validado</span>
                <UiIcon name="check-circle" :size="14" />
              </div>
            </div>
          </div>

          <div class="relative z-10 w-64 rounded-[2.75rem] bg-slate-900 p-2.5 shadow-2xl shadow-slate-900/40">
          <div class="overflow-hidden rounded-[2.2rem] bg-gradient-to-b from-indigo-50 to-indigo-100/90 px-4 pt-3 pb-5">
            <div class="mx-auto mb-3 h-5 w-20 rounded-full bg-slate-900" />
            <p class="text-[0.65rem] font-semibold text-slate-500 first-letter:uppercase">{{ todayLabel }}</p>
            <p class="text-2xl font-bold text-slate-900">Próximos</p>
            <p class="mb-3 text-[0.7rem] text-slate-500">{{ phoneEvents.length }} eventos con lugares</p>
            <ul class="space-y-2">
              <li
                v-for="event in phoneEvents"
                :key="event.id"
                class="flex items-center gap-2.5 rounded-2xl bg-white/80 px-3 py-2.5 shadow-sm"
              >
                <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-indigo-100 text-indigo-700">
                  <UiIcon name="ticket" :size="14" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-xs font-bold text-slate-900">{{ event.title }}</span>
                  <span class="block truncate text-[0.65rem] text-slate-500">{{ event.location || 'Por definir' }}</span>
                </span>
                <span class="rounded-full bg-indigo-50 px-2 py-0.5 text-[0.6rem] font-bold text-indigo-700">{{ event.availableSeats }}</span>
              </li>
            </ul>
            <div class="mt-4 flex justify-around rounded-full bg-white/70 py-2 text-[0.65rem] font-semibold text-slate-600">
              <span class="text-slate-900">Eventos</span>
              <span>Pases</span>
              <span>Perfil</span>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <article v-for="feature in features" :key="feature.title" class="surface p-6">
          <div class="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <UiIcon :name="feature.icon" :size="22" />
          </div>
          <h2 class="font-bold text-slate-900">{{ feature.title }}</h2>
          <p class="mt-1 text-sm text-slate-500">{{ feature.text }}</p>
        </article>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div class="mb-6 flex items-end justify-between gap-4">
        <div>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Próximamente</p>
          <h2 class="text-2xl font-extrabold tracking-tight text-slate-900">Eventos con lugares disponibles</h2>
        </div>
        <NuxtLink to="/events" class="hidden items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-700 sm:inline-flex">
          Ver todos <UiIcon name="arrow-right" :size="16" />
        </NuxtLink>
      </div>

      <div v-if="eventsStore.loading.list || !eventsStore.loaded.list" class="flex justify-center py-12 text-indigo-600">
        <UiSpinner size="lg" label="Cargando eventos..." />
      </div>
      <div v-else-if="upcoming.length" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink v-for="event in upcoming" :key="event.id" :to="`/events/${event.id}`" class="block rounded-3xl">
          <EventCard :event="event" />
        </NuxtLink>
      </div>
      <UiEmptyState
        v-else
        icon="calendar"
        title="Pronto habrá nuevos eventos"
        description="Crea tu cuenta y vuelve a revisar el catálogo en unos días."
      />
    </section>

    <section class="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div class="grid gap-6 lg:grid-cols-2">
        <article
          v-for="(list, role) in steps"
          :key="role"
          class="surface p-7"
        >
          <p class="text-xs font-bold uppercase tracking-[0.18em]" :class="role === 'attendee' ? 'text-emerald-600' : 'text-indigo-600'">
            {{ role === 'attendee' ? 'Para asistentes' : 'Para organizadores' }}
          </p>
          <ol class="mt-5 space-y-4">
            <li v-for="(step, index) in list" :key="step" class="flex items-start gap-3">
              <span
                class="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold text-white"
                :class="role === 'attendee' ? 'bg-emerald-500' : 'bg-indigo-600'"
              >
                {{ index + 1 }}
              </span>
              <span class="pt-0.5 text-sm font-medium text-slate-700">{{ step }}</span>
            </li>
          </ol>
        </article>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div class="hero-gradient flex flex-col items-start justify-between gap-6 rounded-3xl px-8 py-10 text-white sm:flex-row sm:items-center">
        <div>
          <h2 class="text-2xl font-extrabold tracking-tight">¿Listo para tu próximo evento?</h2>
          <p class="mt-1 text-indigo-100">Crea tu cuenta en menos de un minuto.</p>
        </div>
        <NuxtLink
          to="/register"
          class="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"
        >
          Empezar ahora <UiIcon name="arrow-right" :size="16" />
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
