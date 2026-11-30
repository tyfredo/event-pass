<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { useEventsStore } from '~/stores/events';
import type { EventItem, EventStatus, UpdateEventPayload } from '~/types/events';
import { fromDatetimeLocal, toDatetimeLocal } from '~/utils/datetime';
import { validateEventForm } from '~/utils/event-validation';

definePageMeta({ middleware: 'organizer' });
useHead({ title: 'Editar evento · EventPass' });

const route = useRoute();
const auth = useAuthStore();
const eventsStore = useEventsStore();
const { currentEvent: current } = storeToRefs(eventsStore);
const eventId = computed(() => String(route.params.id));
const isOwner = computed(() => current.value?.organizerId === auth.user?.uid);
// `ready` evita pintar "no encontrado" antes de que termine la primera carga (también en SSR).
const ready = ref(false);
const validationError = ref<string | null>(null);

const form = reactive({
  title: '',
  description: '',
  location: '',
  capacity: 1 as number | '',
  startsAt: '',
  status: 'open' as EventStatus,
});

function fillForm(event: EventItem) {
  form.title = event.title;
  form.description = event.description;
  form.location = event.location;
  form.capacity = event.capacity;
  form.startsAt = toDatetimeLocal(event.startsAt);
  form.status = event.status;
}

async function loadEvent() {
  validationError.value = null;
  const event = await eventsStore.fetchEventById(eventId.value);
  if (event) fillForm(event);
  ready.value = true;
}

onMounted(loadEvent);
watch(eventId, loadEvent);

async function handleSubmit() {
  const event = current.value;
  if (!event) return;

  // La fecha solo se valida (y se envía) si el organizador la cambió: así se puede editar o
  // cerrar un evento cuya fecha ya pasó. Antes el formulario siempre exigía fecha futura.
  const startsAtChanged = form.startsAt !== toDatetimeLocal(event.startsAt);

  validationError.value = validateEventForm(form, {
    minCapacity: event.registeredCount,
    checkStartsAt: startsAtChanged,
  });
  if (validationError.value) return;

  // PATCH parcial: solo los campos que cambiaron.
  const payload: UpdateEventPayload = {};
  const title = form.title.trim();
  const description = form.description.trim();
  const location = form.location.trim();
  const capacity = Number(form.capacity);

  if (title !== event.title) payload.title = title;
  if (description !== event.description) payload.description = description;
  if (location !== event.location) payload.location = location;
  if (capacity !== event.capacity) payload.capacity = capacity;
  if (form.status !== event.status) payload.status = form.status;
  if (startsAtChanged) {
    const iso = fromDatetimeLocal(form.startsAt);
    if (iso) payload.startsAt = iso;
  }

  if (Object.keys(payload).length === 0) {
    await navigateTo('/organizer/events'); // nada que guardar
    return;
  }

  const updated = await eventsStore.updateEvent(event.id, payload);
  if (updated) {
    await navigateTo('/organizer/events');
  }
}
</script>

<template>
  <section class="mx-auto max-w-3xl">
    <UiPageHeader
      back-to="/organizer/events"
      back-label="Volver a Mis eventos"
      eyebrow="Organizador"
      title="Editar evento"
      description="Actualiza los datos del evento. El aforo no puede ser menor que los inscritos."
    />

    <div v-if="!ready || eventsStore.loading.detail" class="surface flex flex-col items-center gap-3 py-16 text-sm font-medium text-slate-500">
      <span class="text-indigo-600"><UiSpinner size="lg" label="Cargando datos del evento..." /></span>
      Cargando datos del evento...
    </div>

    <!-- Evento inexistente o error de red (antes esta pantalla quedaba en blanco) -->
    <div
      v-else-if="!current"
      class="rounded-2xl bg-rose-50 p-6 text-sm text-rose-800 ring-1 ring-rose-100"
      role="alert"
    >
      {{ eventsStore.error || 'No se encontró el evento solicitado.' }}
    </div>

    <div
      v-else-if="!isOwner"
      class="rounded-2xl bg-rose-50 p-6 text-sm text-rose-800 ring-1 ring-rose-100"
      role="alert"
    >
      <strong>Acceso denegado (NOT_EVENT_OWNER):</strong> Este evento pertenece a otro organizador y no puedes editarlo.
    </div>

    <form
      v-else
      class="surface space-y-6 p-6 sm:p-8"
      novalidate
      @submit.prevent="handleSubmit"
    >
      <div class="rounded-2xl bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900 ring-1 ring-indigo-100">
        Asistentes registrados actualmente:
        <strong class="text-slate-900">{{ current.registeredCount }}</strong>
        (el aforo mínimo permitido es {{ Math.max(1, current.registeredCount) }}).
      </div>

      <div
        v-if="validationError || eventsStore.error"
        class="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100"
        role="alert"
      >
        {{ validationError || eventsStore.error }}
      </div>

      <div>
        <label for="title" class="field-label">Título del evento *</label>
        <input
          id="title"
          v-model="form.title"
          type="text"
          required
          maxlength="120"
          class="field-input"
        />
      </div>

      <div>
        <label for="description" class="field-label">Descripción</label>
        <textarea
          id="description"
          v-model="form.description"
          rows="3"
          maxlength="2000"
          class="field-input"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="location" class="field-label">Ubicación</label>
          <input
            id="location"
            v-model="form.location"
            type="text"
            maxlength="200"
            class="field-input"
          />
        </div>

        <div>
          <label for="capacity" class="field-label">Aforo máximo *</label>
          <input
            id="capacity"
            v-model.number="form.capacity"
            type="number"
            :min="Math.max(1, current.registeredCount)"
            step="1"
            required
            class="field-input"
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="startsAt" class="field-label">
            Fecha y hora de inicio *
          </label>
          <input
            id="startsAt"
            v-model="form.startsAt"
            type="datetime-local"
            required
            class="field-input"
          />
        </div>

        <div>
          <label for="status" class="field-label">Estado del evento</label>
          <select
            id="status"
            v-model="form.status"
            class="field-input"
          >
            <option value="open">Abierto (open)</option>
            <option value="closed">Cerrado (closed)</option>
          </select>
        </div>
      </div>

      <div class="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-end">
        <NuxtLink
          to="/organizer/events"
          class="inline-flex items-center justify-center rounded-full bg-white/70 px-5 py-2.5 text-sm font-bold text-slate-800 ring-1 ring-white/80 backdrop-blur transition hover:bg-white/90"
        >
          Cancelar
        </NuxtLink>
        <button
          type="submit"
          :disabled="eventsStore.loading.saving"
          class="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {{ eventsStore.loading.saving ? 'Actualizando...' : 'Guardar Cambios' }}
        </button>
      </div>
    </form>
  </section>
</template>
