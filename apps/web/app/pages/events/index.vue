<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import EventCard from '~/components/events/EventCard.vue';
import UiIcon from '~/components/ui/Icon.vue';
import { useEventsStore } from '~/stores/events';
import { useAuthStore } from '~/stores/auth';
import type { EventStatus } from '~/types/events';

useHead({ title: 'Eventos · EventPass' });

const eventsStore = useEventsStore();
const auth = useAuthStore();
const route = useRoute();

type Filter = 'all' | EventStatus;
const selectedFilter = ref<Filter>('open');
const filters: ReadonlyArray<{ value: Filter; label: string }> = [
  { value: 'open', label: 'Abiertos' },
  { value: 'all', label: 'Todos' },
  { value: 'closed', label: 'Cerrados' },
];

const search = ref('');

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const visibleEvents = computed(() => {
  const term = normalize(search.value.trim());
  if (!term) return eventsStore.events;
  return eventsStore.events.filter((event) =>
    normalize(`${event.title} ${event.location} ${event.description}`).includes(term)
  );
});

async function loadEvents() {
  await eventsStore.fetchEvents(selectedFilter.value === 'all' ? undefined : selectedFilter.value);
}

onMounted(loadEvents);
watch(selectedFilter, loadEvents);
</script>

<template>
  <section>
    <UiAlert v-if="route.query.unauthorized" variant="warning" class="mb-6">
      El panel de gestión de eventos es exclusivo para usuarios con rol <strong>Organizador</strong>.
    </UiAlert>

    <UiPageHeader
      eyebrow="Catálogo"
      title="Eventos disponibles"
      description="Explora los próximos eventos y consulta la disponibilidad de lugares."
    />

    <div class="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label class="relative block w-full sm:max-w-sm">
        <span class="sr-only">Buscar eventos</span>
        <UiIcon name="search" :size="18" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
        <input
          v-model="search"
          type="search"
          placeholder="Buscar por nombre o lugar"
          class="field-input pl-10"
        />
      </label>

      <div class="inline-flex self-start rounded-full bg-white/50 p-1 ring-1 ring-white/70 backdrop-blur" role="group" aria-label="Filtrar por estado">
        <button
          v-for="filter in filters"
          :key="filter.value"
          type="button"
          class="rounded-full px-4 py-1.5 text-sm font-semibold transition"
          :class="
            selectedFilter === filter.value
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          "
          :aria-pressed="selectedFilter === filter.value"
          @click="selectedFilter = filter.value"
        >
          {{ filter.label }}
        </button>
      </div>
    </div>

    <UiAlert v-if="eventsStore.error" variant="error" class="mb-6">
      {{ eventsStore.error }}
    </UiAlert>

    <div
      v-if="eventsStore.loading.list || !eventsStore.loaded.list"
      class="flex flex-col items-center gap-3 py-20 text-sm font-medium text-slate-500"
    >
      <span class="text-indigo-600"><UiSpinner size="lg" label="Cargando catálogo de eventos..." /></span>
      Cargando catálogo de eventos...
    </div>

    <template v-else-if="visibleEvents.length > 0">
      <p class="mb-4 text-sm text-slate-500">
        {{ visibleEvents.length }} {{ visibleEvents.length === 1 ? 'evento' : 'eventos' }}
      </p>
      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <EventCard v-for="evt in visibleEvents" :key="evt.id" :event="evt">
          <template v-if="!auth.isOrganizer" #actions>
            <UiButton
              v-if="evt.status === 'open' && evt.availableSeats > 0"
              :to="`/events/${evt.id}`"
              size="sm"
              block
            >
              Inscribirme
              <UiIcon name="arrow-right" :size="16" />
            </UiButton>
            <UiButton v-else :to="`/events/${evt.id}`" variant="secondary" size="sm" block>
              Ver detalles
            </UiButton>
          </template>
        </EventCard>
      </div>
    </template>

    <UiEmptyState
      v-else-if="!eventsStore.error && search.trim()"
      icon="search"
      title="No encontramos eventos con esa búsqueda"
      description="Prueba con otra palabra o cambia el filtro de estado."
    >
      <UiButton variant="secondary" size="sm" @click="search = ''">Limpiar búsqueda</UiButton>
    </UiEmptyState>

    <UiEmptyState
      v-else-if="!eventsStore.error"
      icon="calendar"
      title="No hay eventos para mostrar"
      description="Prueba cambiando el filtro de estado o vuelve más tarde."
    />
  </section>
</template>
