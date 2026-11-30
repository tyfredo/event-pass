<script setup lang="ts">
import { ref } from 'vue'
import CheckinScanner from '~/components/checkin/CheckinScanner.vue'

definePageMeta({ middleware: 'organizer' })
useHead({ title: 'Check-in · EventPass' })

interface Lectura {
  folio: string
  hora: string
}

// Página mínima para comprobar el escáner. El equipo de check-in la reemplaza
// llamando a la API con el folio recibido en @scan.
const lecturas = ref<Lectura[]>([])

function onScan(folio: string) {
  lecturas.value = [{ folio, hora: new Date().toLocaleTimeString('es-MX') }, ...lecturas.value].slice(0, 10)
}
</script>

<template>
  <main class="min-h-screen bg-slate-50">
    <div class="mx-auto max-w-md space-y-6 px-6 py-10">
      <h1 class="text-3xl font-black text-slate-900">Check-in</h1>

      <CheckinScanner @scan="onScan" />

      <section v-if="lecturas.length" aria-label="Últimas lecturas">
        <h2 class="text-sm font-bold uppercase tracking-wide text-slate-500">Últimas lecturas</h2>
        <ul class="mt-2 space-y-2">
          <li
            v-for="(lectura, index) in lecturas"
            :key="`${lectura.folio}-${index}`"
            class="flex items-center justify-between rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200"
            data-testid="lectura"
          >
            <span class="font-mono text-lg font-black tracking-widest text-indigo-600">{{ lectura.folio }}</span>
            <span class="text-xs text-slate-500">{{ lectura.hora }}</span>
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>