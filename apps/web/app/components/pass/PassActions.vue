<script setup lang="ts">
import UiIcon from '~/components/ui/Icon.vue'
import { copyFolio, downloadQr, printPass } from '~/utils/passActions'

const props = defineProps<{
  folio: string
  qrValue?: string
}>()

const message = ref('')
const errorMessage = ref('')
const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const clearMessages = () => {
  clearTimeout(timer)
  message.value = ''
  errorMessage.value = ''
  copied.value = false
}

const handleDownload = async () => {
  clearMessages()

  try {
    await downloadQr(props.folio, props.qrValue || props.folio)
  } catch {
    errorMessage.value = 'No se pudo descargar el QR.'
  }
}

const handleCopy = async () => {
  clearMessages()

  try {
    await copyFolio(props.folio)
    message.value = 'Folio copiado.'
    copied.value = true
    timer = setTimeout(clearMessages, 2000)
  } catch {
    errorMessage.value = 'No se pudo copiar el folio.'
  }
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="no-print space-y-3">
    <div class="grid gap-2.5">
      <UiButton block @click="handleDownload">
        <UiIcon name="download" :size="18" />
        Descargar QR
      </UiButton>
      <div class="grid gap-2.5 min-[420px]:grid-cols-2">
        <UiButton variant="secondary" block @click="printPass">
          <UiIcon name="printer" :size="18" />
          Imprimir pase
        </UiButton>
        <UiButton variant="secondary" block @click="handleCopy">
          <UiIcon :name="copied ? 'check' : 'copy'" :size="18" :class="copied ? 'text-emerald-600' : ''" />
          {{ copied ? '¡Copiado!' : 'Copiar folio' }}
        </UiButton>
      </div>
    </div>

    <p role="status" class="sr-only">{{ message }}</p>
    <p v-if="errorMessage" role="alert" class="text-sm font-semibold text-rose-700">{{ errorMessage }}</p>
  </div>
</template>
