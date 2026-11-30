<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import type { Pass } from '~/types/pass'
import { buildPassUrl } from '~/utils/pass'
import { drawPassBack, drawPassFront } from '~/utils/passCard'

const props = withDefaults(
  defineProps<{
    pass: Pass
    width?: number
  }>(),
  { width: 320 },
)

// Las imágenes del pase se dibujan en el navegador (necesitan canvas y la dirección del sitio).
const front = ref('')
const back = ref('')

const render = async () => {
  const qrValue = buildPassUrl(window.location.origin, props.pass)
  const [frontImage, backImage] = await Promise.all([drawPassFront(props.pass), drawPassBack(props.pass, qrValue)])
  front.value = frontImage
  back.value = backImage
}

onMounted(render)
watch(() => props.pass, render, { deep: true })
</script>

<template>
  <div class="flex flex-col items-center gap-3">
    <UiHoloCard
      v-if="front && back"
      :image="front"
      :back-image="back"
      :width="width"
      :radius="22"
      preset="bursts"
      foil-color="#c7d2fe"
      :intensity="0.4"
      :edge-sparkle="0.45"
      :glare="0.3"
      :idle="false"
      :alt="`Pase de ${pass.eventTitle}, folio ${pass.folio}. Toca para voltear y ver el QR.`"
    />
    <div
      v-else
      class="animate-pulse rounded-[22px] bg-indigo-200/60"
      :style="{ width: `${width}px`, maxWidth: '100%', aspectRatio: '63 / 88' }"
      aria-hidden="true"
    />
    <p class="no-print text-xs font-medium text-slate-500">Toca la tarjeta para ver tu QR</p>
  </div>
</template>
