<script setup lang="ts">
import jsQR from 'jsqr'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { CAMERA_MESSAGES, cameraProblemFromError, parseFolio, type CameraProblem } from '~/utils/checkin'

const props = withDefaults(
  defineProps<{
    /** Mientras sea true la cámara sigue abierta pero no se emiten lecturas (útil mientras se valida un folio). */
    paused?: boolean
    /** Tiempo que debe pasar sin ver un QR para volver a emitir el mismo folio. */
    cooldownMs?: number
  }>(),
  {
    paused: false,
    cooldownMs: 3000,
  },
)

const emit = defineEmits<{
  /** Se leyó un QR de pase válido; `folio` ya viene normalizado (mayúsculas). */
  scan: [folio: string]
  /** Se leyó un QR que no es un pase de EventPass. */
  invalid: [text: string]
}>()

const MAX_FRAME_WIDTH = 640 // se reduce el cuadro para que la lectura sea rápida
const SCAN_INTERVAL_MS = 120

const videoEl = ref<HTMLVideoElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const status = ref<'starting' | 'scanning' | 'problem'>('starting')
const problem = ref<CameraProblem | null>(null)
const hint = ref('')

let stream: MediaStream | null = null
let frameId = 0
let hintTimer: ReturnType<typeof setTimeout> | undefined
let lastTickAt = 0
let lastFolio = ''
let lastFolioAt = 0
let lastInvalid = ''
let lastInvalidAt = 0
let disposed = false

function stopCamera() {
  if (frameId) cancelAnimationFrame(frameId)
  frameId = 0
  stream?.getTracks().forEach((track) => track.stop())
  stream = null
  if (videoEl.value) videoEl.value.srcObject = null
}

function fail(kind: CameraProblem) {
  stopCamera()
  problem.value = kind
  status.value = 'problem'
}

function showHint(message: string) {
  hint.value = message
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => (hint.value = ''), 2500)
}

function handleCode(text: string) {
  const now = Date.now()
  const folio = parseFolio(text)

  if (!folio) {
    if (text !== lastInvalid || now - lastInvalidAt > props.cooldownMs) {
      showHint('Este QR no es un pase de EventPass.')
      emit('invalid', text)
    }
    lastInvalid = text
    lastInvalidAt = now
    return
  }

  // Mientras el mismo QR siga frente a la cámara no se vuelve a emitir.
  const sameAsBefore = folio === lastFolio && now - lastFolioAt < props.cooldownMs
  lastFolio = folio
  lastFolioAt = now
  if (sameAsBefore) return

  hint.value = ''
  emit('scan', folio)
}

function tick(timestamp: number) {
  frameId = requestAnimationFrame(tick)

  const video = videoEl.value
  const canvas = canvasEl.value
  if (props.paused || !video || !canvas) return
  if (timestamp - lastTickAt < SCAN_INTERVAL_MS) return
  lastTickAt = timestamp
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return

  const scale = Math.min(1, MAX_FRAME_WIDTH / video.videoWidth)
  const width = Math.round(video.videoWidth * scale)
  const height = Math.round(video.videoHeight * scale)
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height

  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return

  context.drawImage(video, 0, 0, width, height)
  const image = context.getImageData(0, 0, width, height)
  const code = jsQR(image.data, width, height, { inversionAttempts: 'dontInvert' })
  if (code) handleCode(code.data)
}

async function start() {
  stopCamera()
  problem.value = null
  hint.value = ''
  status.value = 'starting'

  const devices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
  if (!devices?.getUserMedia) {
    // Fuera de HTTPS/localhost el navegador ni siquiera expone `mediaDevices`.
    fail(window.isSecureContext === false ? 'insecure' : 'unsupported')
    return
  }

  try {
    const media = await devices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
    if (disposed) {
      media.getTracks().forEach((track) => track.stop())
      return
    }

    stream = media
    const video = videoEl.value
    if (!video) return
    video.srcObject = media
    await video.play()

    status.value = 'scanning'
    frameId = requestAnimationFrame(tick)
  } catch (error) {
    if (disposed) return
    fail(cameraProblemFromError(error))
  }
}

onMounted(start)

onBeforeUnmount(() => {
  disposed = true
  clearTimeout(hintTimer)
  stopCamera()
})

defineExpose({ restart: start })
</script>

<template>
  <div class="space-y-3">
    <div class="relative aspect-square w-full overflow-hidden rounded-3xl bg-slate-900">
      <video
        ref="videoEl"
        class="h-full w-full object-cover"
        :class="{ invisible: status === 'problem' }"
        aria-label="Vista de la cámara"
        autoplay
        muted
        playsinline
      />

      <div
        v-if="status === 'scanning'"
        class="pointer-events-none absolute inset-8 rounded-2xl border-4 border-white/80"
        data-testid="scanner-frame"
      />

      <p
        v-if="status === 'starting'"
        class="absolute inset-0 flex items-center justify-center text-sm font-semibold text-white"
      >
        Abriendo la cámara...
      </p>

      <div
        v-if="status === 'problem' && problem"
        role="alert"
        class="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white"
        data-testid="camera-problem"
        :data-problem="problem"
      >
        <p class="text-sm font-semibold">{{ CAMERA_MESSAGES[problem] }}</p>
        <button
          v-if="problem !== 'insecure' && problem !== 'unsupported'"
          type="button"
          class="rounded-xl bg-white px-4 py-2 text-sm font-black text-slate-900"
          @click="start"
        >
          Reintentar
        </button>
      </div>
    </div>

    <canvas ref="canvasEl" class="hidden" />

    <p v-if="hint" role="status" class="text-center text-sm font-semibold text-amber-700" data-testid="scanner-hint">
      {{ hint }}
    </p>
  </div>
</template>
<CheckinScanner :paused="validando" @scan="validarFolio" @invalid="avisarQrAjeno" />