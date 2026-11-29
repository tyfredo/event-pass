<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Badge from '~/components/ui/Badge.vue'
import { useEventsStore } from '~/stores/events'
import type { EventItem } from '~/types/events'
import { formatEventDate } from '~/utils/pass'

useHead({ title: 'Pase de acceso · EventPass' })

const route = useRoute()
const eventsStore = useEventsStore()

const folio = computed(() => String(route.params.folio ?? ''))
const eventId = computed(() => (typeof route.query.event === 'string' ? route.query.event : ''))

const event = ref<EventItem | null>(null)
const loading = ref(true)
const errorMessage = ref('')

onMounted(async () => {
  if (!eventId.value) {
    errorMessage.value = 'El enlace del pase no es válido.'
    loading.value = false
    return
  }

  event.value = await eventsStore.fetchEventById(eventId.value)
  if (!event.value) {
    errorMessage.value = eventsStore.error ?? 'No se encontró el evento de este pase.'
  }
  loading.value = false
})
</script>

<template>
  <div class="mx-auto max-w-md space-y-5">
    <div class="text-center">
      <p class="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Pase de acceso</p>
      <p class="mt-1 text-sm text-slate-500">Datos del evento asociados a este código QR</p>
    </div>

    <div v-if="loading" class="surface flex flex-col items-center gap-3 py-14 text-sm text-slate-500">
      Cargando datos del evento...
    </div>

    <p v-else-if="errorMessage" role="alert" class="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-100">{{ errorMessage }}</p>

    <section v-else-if="event" class="surface overflow-hidden" data-testid="pass-event-info">
      <div class="hero-gradient px-6 py-6 text-white">
        <div class="flex items-start justify-between gap-3">
          <h1 class="text-2xl font-extrabold leading-tight" data-testid="event-title">{{ event.title }}</h1>
          <Badge :variant="event.status === 'open' ? 'success' : 'neutral'">
            {{ event.status === 'open' ? 'Abierto' : 'Cerrado' }}
          </Badge>
        </div>
        <p v-if="event.description" class="mt-2 text-sm text-indigo-100" data-testid="event-description">{{ event.description }}</p>
      </div>

      <dl class="space-y-4 px-6 py-6 text-sm">
        <div>
          <dt class="text-xs font-bold uppercase tracking-wide text-slate-400">Fecha</dt>
          <dd class="mt-0.5 font-semibold text-slate-900 first-letter:uppercase" data-testid="event-date">{{ formatEventDate(event.startsAt) }}</dd>
        </div>
        <div>
          <dt class="text-xs font-bold uppercase tracking-wide text-slate-400">Lugar</dt>
          <dd class="mt-0.5 font-semibold text-slate-900" data-testid="event-location">{{ event.location || 'Por definir' }}</dd>
        </div>
        <div class="border-t border-dashed border-slate-200 pt-4">
          <dt class="text-xs font-bold uppercase tracking-wide text-slate-400">Folio del pase</dt>
          <dd class="mt-0.5 font-mono text-lg font-extrabold tracking-widest text-indigo-600" data-testid="pass-folio">{{ folio }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>
