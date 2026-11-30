<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useEventsStore } from '~/stores/events';
import { fromDatetimeLocal, toDatetimeLocal } from '~/utils/datetime';
import { validateEventForm } from '~/utils/event-validation';

definePageMeta({ middleware: 'organizer' });
useHead({ title: 'Crear evento · EventPass' });

const eventsStore = useEventsStore();

const form = reactive({
  title: '',
  description: '',
  location: '',
  capacity: 50 as number | '',
  startsAt: '',
});

const validationError = ref<string | null>(null);

// Se calcula en el cliente: en SSR la zona horaria del servidor daría un atributo distinto (hydration mismatch).
const minStartsAt = ref('');
onMounted(() => {
  minStartsAt.value = toDatetimeLocal(new Date().toISOString());
  eventsStore.error = null; // no arrastrar errores de otras pantallas
});

async function handleSubmit() {
  validationError.value = validateEventForm(form, { checkStartsAt: true });
  if (validationError.value) return;

  const startsAt = fromDatetimeLocal(form.startsAt);
  if (!startsAt) return; // ya validado arriba; estrecha el tipo

  const created = await eventsStore.createEvent({
    title: form.title.trim(),
    description: form.description.trim(),
    location: form.location.trim(),
    capacity: Number(form.capacity),
    startsAt,
  });

  if (created) {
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
      title="Crear nuevo evento"
      description="Completa los datos para publicar el evento. Se publica con las inscripciones abiertas."
    />

    <form
      class="surface space-y-6 p-6 sm:p-8"
      novalidate
      @submit.prevent="handleSubmit"
    >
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
          placeholder="Ej. Taller de Arquitectura Web"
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
          placeholder="Describe la agenda, ponentes o requisitos..."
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
            placeholder="Ej. Auditorio Central"
            class="field-input"
          />
        </div>

        <div>
          <label for="capacity" class="field-label">
            Aforo máximo (lugares) *
          </label>
          <input
            id="capacity"
            v-model.number="form.capacity"
            type="number"
            min="1"
            step="1"
            required
            class="field-input"
          />
        </div>
      </div>

      <div>
        <label for="startsAt" class="field-label">
          Fecha y hora de inicio *
        </label>
        <input
          id="startsAt"
          v-model="form.startsAt"
          type="datetime-local"
          required
          :min="minStartsAt"
          class="field-input"
        />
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
          {{ eventsStore.loading.saving ? 'Guardando...' : 'Publicar Evento' }}
        </button>
      </div>
    </form>
  </section>
</template>
