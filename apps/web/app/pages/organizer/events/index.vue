<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import EventCard from '~/components/events/EventCard.vue';
import UiIcon from '~/components/ui/Icon.vue';
import { useAuthStore } from '~/stores/auth';
import { useEventsStore } from '~/stores/events';
import type { EventItem } from '~/types/events';
import { isFinished } from '~/utils/eventDates';

definePageMeta({ middleware: 'organizer' });
useHead({ title: 'Mis eventos · EventPass' });

const auth = useAuthStore();
const eventsStore = useEventsStore();

async function loadMyEvents() {
  await eventsStore.fetchMyEvents();
}

async function handleToggleStatus(event: EventItem) {
  await eventsStore.toggleEventStatus(event.id, event.status === 'open' ? 'closed' : 'open');
}

const stats = computed(() => {
  const list = eventsStore.myEvents;
  return [
    { label: 'Eventos', value: list.length, icon: 'calendar' as const },
    { label: 'Abiertos', value: list.filter((event) => event.status === 'open').length, icon: 'check-circle' as const },
    { label: 'Inscritos', value: list.reduce((total, event) => total + event.registeredCount, 0), icon: 'users' as const },
  ];
});

onMounted(loadMyEvents);
watch(() => auth.user?.uid, loadMyEvents);
</script>

<template>
  <section>
    <UiPageHeader
      eyebrow="Organizador"
      title="Mis eventos"
      :description="`Gestiona los eventos de ${auth.user?.name ?? 'tu cuenta'}: edítalos, ábrelos o ciérralos.`"
    >
      <template #actions>
        <UiButton to="/organizer/events/new">
          <UiIcon name="plus" :size="18" />
          Nuevo evento
        </UiButton>
      </template>
    </UiPageHeader>

    <div v-if="eventsStore.loaded.mine && eventsStore.myEvents.length > 0" class="mb-8 grid gap-4 sm:grid-cols-3">
      <div v-for="stat in stats" :key="stat.label" class="surface flex items-center gap-4 p-5">
        <span class="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
          <UiIcon :name="stat.icon" :size="22" />
        </span>
        <div>
          <p class="text-2xl font-extrabold text-slate-900">{{ stat.value }}</p>
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ stat.label }}</p>
        </div>
      </div>
    </div>

    <UiAlert v-if="eventsStore.error" variant="error" class="mb-6">
      {{ eventsStore.error }}
    </UiAlert>

    <div
      v-if="eventsStore.loading.mine || !eventsStore.loaded.mine"
      class="flex flex-col items-center gap-3 py-20 text-sm font-medium text-slate-500"
    >
      <span class="text-indigo-600"><UiSpinner size="lg" label="Cargando tus eventos..." /></span>
      Cargando tus eventos...
    </div>

    <div v-else-if="eventsStore.myEvents.length > 0" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <EventCard v-for="evt in eventsStore.myEvents" :key="evt.id" :event="evt">
        <template #actions>
          <UiButton :to="`/organizer/events/${evt.id}/edit`" variant="secondary" size="sm" class="flex-1">
            <UiIcon name="edit" :size="16" />
            Editar
          </UiButton>
          <div class="grid w-full grid-cols-3 gap-2">
            <UiButton :to="`/organizer/events/${evt.id}/registrations`" variant="ghost" size="sm">
              <UiIcon name="users" :size="16" />
              Inscritos
            </UiButton>
            <UiButton :to="`/organizer/events/${evt.id}/checkin`" variant="ghost" size="sm">
              <UiIcon name="qr" :size="16" />
              Check-in
            </UiButton>
            <UiButton :to="`/organizer/events/${evt.id}/report`" variant="ghost" size="sm">
              <UiIcon name="chart" :size="16" />
              Reporte
            </UiButton>
          </div>
          <UiButton
            v-if="isFinished(evt)"
            variant="secondary"
            size="sm"
            class="flex-1"
            disabled
            title="La fecha del evento ya pasó"
          >
            Finalizado
          </UiButton>
          <UiButton
            v-else
            :variant="evt.status === 'open' ? 'danger' : 'primary'"
            size="sm"
            class="flex-1"
            :loading="eventsStore.pendingStatusId === evt.id"
            @click="handleToggleStatus(evt)"
          >
            {{ evt.status === 'open' ? 'Cerrar evento' : 'Abrir evento' }}
          </UiButton>
        </template>
      </EventCard>
    </div>

    <UiEmptyState
      v-else-if="!eventsStore.error"
      icon="calendar"
      title="Aún no has creado ningún evento"
      description="Publica tu primer evento con fecha y aforo para empezar a recibir inscripciones."
    >
      <UiButton to="/organizer/events/new" size="sm">
        <UiIcon name="plus" :size="16" />
        Crear mi primer evento
      </UiButton>
    </UiEmptyState>
  </section>
</template>
