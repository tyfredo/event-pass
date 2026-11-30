<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PassActions from '~/components/pass/PassActions.vue'
import HoloPass from '~/components/pass/HoloPass.vue'
import PassTicket from '~/components/pass/PassTicket.vue'
import UiIcon from '~/components/ui/Icon.vue'
import { getErrorMessage, useRegistrations } from '~/composables/useRegistrations'
import { buildPassUrl, formatEventDate } from '~/utils/pass'

definePageMeta({ middleware: 'attendee' })

const route = useRoute()
const registrationId = computed(() => String(route.params.id ?? ''))
const { getPass } = useRegistrations()

const {
  data: pass,
  error,
  status,
  refresh,
} = useAsyncData(`pass-${registrationId.value}`, () => getPass(registrationId.value), {
  server: false,
  watch: [registrationId],
})

const loading = computed(() => status.value === 'idle' || status.value === 'pending')

const origin = ref('')
onMounted(() => {
  origin.value = window.location.origin
})

const qrValue = computed(() => (pass.value && origin.value ? buildPassUrl(origin.value, pass.value) : ''))

const isActive = computed(() => pass.value?.status === 'active')

const steps = [
  { title: 'Llega con tiempo', text: 'Ten tu pase a la mano en el celular o impreso.' },
  { title: 'Muestra el código QR', text: 'Sube el brillo de la pantalla para que se lea al instante.' },
  { title: 'Listo, ¡a disfrutar!', text: 'El organizador lo escanea y valida tu entrada.' },
]

useHead(() => ({
  title: pass.value ? `Pase ${pass.value.folio} · EventPass` : 'Mi pase · EventPass',
}))
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <div class="no-print mb-8 space-y-3">
      <NuxtLink
        to="/my-registrations"
        class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
      >
        &larr; Volver a Mis inscripciones
      </NuxtLink>
      <div>
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Asistente</p>
        <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Tu pase de acceso</h1>
        <p class="text-sm text-slate-500 sm:text-base">Muéstralo en la entrada del evento o descárgalo para tenerlo a la mano.</p>
      </div>
    </div>

    <div v-if="loading" class="surface flex flex-col items-center gap-3 py-16 text-indigo-600" data-testid="pass-loading">
      <UiSpinner size="lg" label="Cargando tu pase..." />
      <p class="text-sm font-semibold text-slate-500">Cargando tu pase...</p>
    </div>

    <div v-else-if="error" class="mx-auto max-w-lg space-y-4" data-testid="pass-error">
      <UiAlert variant="error" title="No se pudo mostrar el pase">
        {{ getErrorMessage(error) }}
      </UiAlert>
      <div class="flex flex-wrap gap-3">
        <UiButton variant="secondary" @click="refresh()">Reintentar</UiButton>
        <UiButton variant="ghost" to="/my-registrations">Ir a Mis inscripciones</UiButton>
      </div>
    </div>

    <div v-else-if="pass" class="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section class="relative flex justify-center rounded-[2rem] px-4 py-8 sm:px-10 sm:py-10">
        <div
          class="no-print absolute inset-0 rounded-[2rem] bg-white/40 ring-1 ring-white/70 backdrop-blur-xl"
          aria-hidden="true"
        />
        <!-- En pantalla: Holo Card (frente con datos, reverso con QR). Al imprimir: el boleto normal. -->
        <div class="relative print:hidden">
          <ClientOnly>
            <HoloPass :pass="pass" :width="340" />
          </ClientOnly>
        </div>
        <div class="relative hidden w-full max-w-sm print:block">
          <PassTicket :pass="pass" />
        </div>
      </section>

      <aside class="no-print space-y-5">
        <div
          class="surface flex items-start gap-3 p-5"
          :class="isActive ? '' : 'ring-amber-200'"
        >
          <span
            class="grid h-11 w-11 shrink-0 place-items-center rounded-full"
            :class="isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'"
          >
            <UiIcon :name="isActive ? 'check-circle' : 'x-circle'" :size="22" />
          </span>
          <div class="min-w-0">
            <p class="font-bold text-slate-900">{{ isActive ? 'Pase válido' : 'Pase cancelado' }}</p>
            <p class="truncate text-sm text-slate-500">{{ pass.eventTitle }}</p>
            <p class="mt-1 text-xs font-medium text-slate-400 first-letter:uppercase">{{ formatEventDate(pass.eventStartsAt) }}</p>
          </div>
        </div>

        <UiAlert v-if="pass.status === 'cancelled'" variant="warning">
          Esta inscripción fue cancelada, por lo que el pase ya no es válido para entrar al evento.
        </UiAlert>

        <div v-else class="surface p-5">
          <p class="mb-4 text-sm font-bold uppercase tracking-[0.14em] text-slate-400">Acciones</p>
          <PassActions :folio="pass.folio" :qr-value="qrValue" />
        </div>

        <div v-if="isActive" class="surface p-5">
          <p class="mb-4 text-sm font-bold uppercase tracking-[0.14em] text-slate-400">El día del evento</p>
          <ol class="space-y-4">
            <li v-for="(step, index) in steps" :key="step.title" class="flex gap-3">
              <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-600 text-xs font-extrabold text-white">
                {{ index + 1 }}
              </span>
              <div>
                <p class="text-sm font-bold text-slate-900">{{ step.title }}</p>
                <p class="text-sm text-slate-500">{{ step.text }}</p>
              </div>
            </li>
          </ol>
        </div>

        <NuxtLink
          :to="`/events/${pass.eventId}`"
          class="flex items-center justify-between rounded-2xl px-5 py-3.5 text-sm font-bold text-indigo-700 ring-1 ring-indigo-100 transition hover:bg-indigo-50"
        >
          Ver detalles del evento
          <UiIcon name="arrow-right" :size="18" />
        </NuxtLink>
      </aside>
    </div>
  </div>
</template>
