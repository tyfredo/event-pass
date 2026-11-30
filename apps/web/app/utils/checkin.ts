// Un folio tiene la forma EVP-2026-5633AF: letras y números en mayúsculas separados por guiones.
const FOLIO_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)+$/
const MAX_TEXT_LENGTH = 300

function decode(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

/** Devuelve el folio contenido en la dirección de un pase (`https://sitio/pass/<folio>?event=<id>`) o null. */
function folioFromPassUrl(text: string): string | null {
  let pathname: string
  try {
    pathname = new URL(text).pathname
  } catch {
    return null
  }
  const match = pathname.match(/^\/pass\/([^/]+)\/?$/i)
  return match?.[1] ? decode(match[1]) : null
}

/**
 * Extrae el folio de lo que lee el escáner. Acepta:
 *  - la dirección del pase: https://sitio/pass/EVP-2026-5633AF?event=evt-1 (el dominio no importa)
 *  - el folio solo, en mayúsculas o minúsculas y con espacios alrededor
 * Devuelve el folio normalizado (en mayúsculas) o null si el texto no es un folio.
 */
export function parseFolio(raw: string): string | null {
  if (typeof raw !== 'string') return null

  const text = raw.trim()
  if (!text || text.length > MAX_TEXT_LENGTH) return null

  const candidate = /^https?:\/\//i.test(text) ? folioFromPassUrl(text) : text
  if (!candidate) return null

  const folio = candidate.trim().toUpperCase()
  return FOLIO_PATTERN.test(folio) ? folio : null
}

export type CameraProblem = 'insecure' | 'unsupported' | 'denied' | 'no-camera' | 'busy' | 'unknown'

export const CAMERA_MESSAGES: Record<CameraProblem, string> = {
  insecure: 'La cámara solo funciona en HTTPS o en localhost. Abre el sitio con https:// o desde localhost.',
  unsupported: 'Este navegador no permite usar la cámara.',
  denied: 'Se negó el permiso de la cámara. Permítelo desde el candado de la barra de direcciones y pulsa "Reintentar".',
  'no-camera': 'No se encontró ninguna cámara en este dispositivo.',
  busy: 'No se pudo abrir la cámara. Cierra otras aplicaciones que la estén usando y pulsa "Reintentar".',
  unknown: 'No se pudo abrir la cámara. Pulsa "Reintentar".',
}

/** Traduce el error de `getUserMedia` a un problema que se pueda explicar al usuario. */
export function cameraProblemFromError(error: unknown): CameraProblem {
  const name = typeof error === 'object' && error !== null ? (error as { name?: unknown }).name : undefined

  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'denied'
    case 'SecurityError':
      return 'insecure'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return 'no-camera'
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'busy'
    default:
      return 'unknown'
  }
}