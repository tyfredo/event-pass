<script setup lang="ts">
import { computed, onMounted } from 'vue'
import EventCard from '~/components/events/EventCard.vue'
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
    <section class="hero-gradient relative overflow-hidden text-white">
      <div class="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div class="space-y-7">
          <span class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20 backdrop-blur">
            <UiIcon name="sparkles" :size="14" />
            Eventos sin filas ni papel
          </span>
          <h1 class="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Inscríbete, recibe tu pase y entra con un
            <span class="bg-gradient-to-r from-sky-300 to-indigo-200 bg-clip-text text-transparent">código QR</span>.
          </h1>
          <p class="max-w-xl text-base text-indigo-100 sm:text-lg">
            EventPass conecta a organizadores y asistentes: aforo controlado, folios únicos y validación de acceso en
            segundos.
          </p>
          <div class="flex flex-wrap gap-3">
            <NuxtLink
              to="/events"
              class="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-lg shadow-indigo-900/30 transition hover:bg-indigo-50"
            >
              Explorar eventos
              <UiIcon name="arrow-right" :size="16" />
            </NuxtLink>
            <NuxtLink
              to="/register"
              class="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white ring-1 ring-white/40 transition hover:bg-white/10"
            >
              Crear cuenta gratis
            </NuxtLink>
          </div>
        </div>

        <div class="relative mx-auto w-full max-w-sm" aria-hidden="true">
          <div class="absolute -inset-6 rounded-[2.5rem] bg-white/10 blur-2xl" />
          <div class="relative rotate-2 overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl shadow-indigo-950/40">
            <div class="bg-indigo-600 px-6 py-5 text-white">
              <p class="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-indigo-200">Pase de acceso</p>
              <p class="mt-1 text-lg font-extrabold">Congreso de Cómputo en la Nube</p>
            </div>
            <div class="grid grid-cols-[1fr_auto] items-center gap-4 px-6 py-5">
              <div class="space-y-2 text-sm">
                <p class="flex items-center gap-2 text-slate-600"><UiIcon name="calendar" :size="15" /> 12 dic · 10:00</p>
                <p class="flex items-center gap-2 text-slate-600"><UiIcon name="map-pin" :size="15" /> Auditorio A</p>
                <p class="pt-1 font-mono text-sm font-extrabold tracking-widest text-indigo-600">EVP-2026-A3F9C1</p>
              </div>
              <div class="grid h-20 w-20 place-items-center rounded-xl bg-slate-900 text-white">
                <UiIcon name="qr" :size="44" :stroke-width="1.5" />
              </div>
            </div>
            <div class="flex items-center gap-2 border-t border-dashed border-slate-200 bg-emerald-50 px-6 py-3 text-sm font-bold text-emerald-700">
              <UiIcon name="check-circle" :size="18" />
              Acceso permitido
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
