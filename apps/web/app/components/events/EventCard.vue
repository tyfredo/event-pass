<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from '~/components/ui/Icon.vue';
import type { EventItem } from '~/types/events';
import { isFinished } from '~/utils/eventDates';

const props = defineProps<{
  event: EventItem;
}>();

const startsAt = computed(() => new Date(props.event.startsAt));
const hasValidDate = computed(() => !Number.isNaN(startsAt.value.getTime()));

const formattedDate = computed(() => {
  if (!hasValidDate.value) return props.event.startsAt;
  return new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).format(startsAt.value);
});

const formattedTime = computed(() => {
  if (!hasValidDate.value) return '';
  return new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' }).format(startsAt.value);
});

const dayNumber = computed(() => (hasValidDate.value ? startsAt.value.getDate() : '–'));
const monthShort = computed(() =>
  hasValidDate.value
    ? new Intl.DateTimeFormat('es-MX', { month: 'short' }).format(startsAt.value).replace('.', '')
    : ''
);

const isOpen = computed(() => props.event.status === 'open');
const finished = computed(() => isFinished(props.event));

const occupancyPercentage = computed(() => {
  if (props.event.capacity <= 0) return 0;
  return Math.min(100, Math.round((props.event.registeredCount / props.event.capacity) * 100));
});

const isAlmostFull = computed(() => isOpen.value && props.event.availableSeats > 0 && occupancyPercentage.value >= 80);

const seatsLabel = computed(() => {
  if (finished.value) return 'Evento finalizado';
  if (!isOpen.value) return 'Inscripciones cerradas';
  if (props.event.availableSeats === 0) return 'Sin lugares disponibles';
  if (props.event.availableSeats === 1) return '1 lugar disponible';
  return `${props.event.availableSeats} lugares disponibles`;
});

const barClass = computed(() => {
  if (!isOpen.value) return 'bg-slate-300';
  if (props.event.availableSeats === 0) return 'bg-rose-500';
  if (isAlmostFull.value) return 'bg-amber-500';
  return 'bg-gradient-to-r from-indigo-500 to-sky-500';
});
</script>

<template>
  <article
    class="group surface flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
  >
    <div class="flex items-start gap-4 p-5 pb-0">
      <div
        class="flex w-14 shrink-0 flex-col items-center rounded-2xl py-2 text-center ring-1"
        :class="isOpen ? 'bg-indigo-50 text-indigo-700 ring-indigo-100' : 'bg-slate-100 text-slate-500 ring-slate-200'"
        aria-hidden="true"
      >
        <span class="text-[0.65rem] font-bold uppercase tracking-wider">{{ monthShort }}</span>
        <span class="text-2xl font-extrabold leading-none">{{ dayNumber }}</span>
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-base font-bold leading-snug text-slate-900 transition group-hover:text-indigo-700">
            {{ event.title }}
          </h3>
          <span
            :class="[
              'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold',
              isOpen ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
            ]"
          >
            <span class="h-1.5 w-1.5 rounded-full" :class="isOpen ? 'bg-emerald-500' : 'bg-slate-400'" aria-hidden="true" />
            {{ isOpen ? 'Abierto' : finished ? 'Finalizado' : 'Cerrado' }}
          </span>
        </div>
        <p class="mt-1 line-clamp-2 text-sm text-slate-500">
          {{ event.description || 'Sin descripción adicional.' }}
        </p>
      </div>
    </div>

    <dl class="mt-4 grid gap-2 px-5 text-sm text-slate-600">
      <div class="flex items-center gap-2">
        <dt class="sr-only">Fecha</dt>
        <UiIcon name="clock" :size="16" class="text-slate-400" />
        <dd class="first-letter:uppercase">{{ formattedDate }}<span v-if="formattedTime"> · {{ formattedTime }}</span></dd>
      </div>
      <div class="flex items-center gap-2">
        <dt class="sr-only">Lugar</dt>
        <UiIcon name="map-pin" :size="16" class="text-slate-400" />
        <dd class="truncate">{{ event.location || 'Por definir' }}</dd>
      </div>
    </dl>

    <div class="mt-auto px-5 pt-5 pb-5">
      <div class="mb-2 flex items-center justify-between text-xs">
        <span class="inline-flex items-center gap-1.5 font-medium text-slate-500">
          <UiIcon name="users" :size="14" />
          <strong class="text-slate-800">{{ event.registeredCount }}</strong> / {{ event.capacity }}
        </span>
        <span
          :class="[
            'font-semibold',
            !isOpen || event.availableSeats === 0 ? 'text-rose-600' : isAlmostFull ? 'text-amber-600' : 'text-emerald-700',
          ]"
        >
          {{ seatsLabel }}
        </span>
      </div>

      <div
        class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label="Ocupación del evento"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="occupancyPercentage"
      >
        <div
          class="h-full rounded-full transition-all duration-500"
          :class="barClass"
          :style="{ width: `${occupancyPercentage}%` }"
        />
      </div>

      <div v-if="$slots.actions" class="mt-5 flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
  </article>
</template>
