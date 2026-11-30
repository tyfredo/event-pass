import { describe, expect, it } from 'vitest'
import { CAMERA_MESSAGES, cameraProblemFromError, parseFolio } from '~/utils/checkin'

describe('parseFolio', () => {
  describe('URL del pase', () => {
    it('extrae el folio de la dirección que guarda el QR del boleto', () => {
      expect(parseFolio('https://eventpass.test/pass/EVP-2026-5633AF?event=evt-abierto')).toBe('EVP-2026-5633AF')
    })

    it('no importa el dominio ni el puerto (local, red o producción)', () => {
      expect(parseFolio('http://192.168.100.13:3000/pass/EVP-2026-5633AF?event=evt-1')).toBe('EVP-2026-5633AF')
      expect(parseFolio('http://localhost:3000/pass/EVP-2026-5633AF')).toBe('EVP-2026-5633AF')
    })

    it('acepta diagonal final, folio en minúsculas, folio codificado y espacios alrededor', () => {
      expect(parseFolio('https://eventpass.test/pass/EVP-2026-5633AF/')).toBe('EVP-2026-5633AF')
      expect(parseFolio('https://eventpass.test/pass/evp-2026-5633af?event=evt-1')).toBe('EVP-2026-5633AF')
      expect(parseFolio('https://eventpass.test/pass/EVP-2026-5633AF%20?event=evt-1')).toBe('EVP-2026-5633AF')
      expect(parseFolio('  https://eventpass.test/pass/EVP-2026-5633AF\n')).toBe('EVP-2026-5633AF')
    })

    it('rechaza direcciones que no son de un pase', () => {
      expect(parseFolio('https://eventpass.test/events/evt-abierto')).toBeNull()
      expect(parseFolio('https://eventpass.test/otra/pass/EVP-2026-5633AF')).toBeNull()
      expect(parseFolio('https://eventpass.test/pass/')).toBeNull()
      expect(parseFolio('https://eventpass.test/pass/hola')).toBeNull()
      expect(parseFolio('https://eventpass.test/pass/EVP-2026-5633AF/extra')).toBeNull()
    })
  })

  describe('folio solo', () => {
    it('devuelve el folio tal cual cuando ya es válido', () => {
      expect(parseFolio('EVP-2026-5633AF')).toBe('EVP-2026-5633AF')
      expect(parseFolio('EVT-SEED01')).toBe('EVT-SEED01')
    })
  })

  describe('folio en minúsculas o con espacios', () => {
    it('lo normaliza a mayúsculas', () => {
      expect(parseFolio('evp-2026-5633af')).toBe('EVP-2026-5633AF')
      expect(parseFolio('Evp-2026-5633Af')).toBe('EVP-2026-5633AF')
    })

    it('quita espacios, tabuladores y saltos de línea alrededor', () => {
      expect(parseFolio('  EVP-2026-5633AF  ')).toBe('EVP-2026-5633AF')
      expect(parseFolio('\tevp-2026-5633af\n')).toBe('EVP-2026-5633AF')
    })

    it('rechaza espacios dentro del folio', () => {
      expect(parseFolio('EVP 2026 5633AF')).toBeNull()
      expect(parseFolio('EVP-2026- 5633AF')).toBeNull()
    })
  })

  describe('texto inválido', () => {
    it.each([
      ['vacío', ''],
      ['solo espacios', '   '],
      ['texto cualquiera', 'hola mundo'],
      ['una palabra sin guiones', 'hola'],
      ['guion suelto', 'EVP-'],
      ['guiones dobles', 'EVP--2026'],
      ['caracteres raros', 'EVP-2026-5633AF; DROP TABLE'],
      ['otro esquema', 'javascript:alert(1)'],
      ['correo', 'ana@eventpass.test'],
      ['demasiado largo', `EVP-${'A'.repeat(400)}`],
    ])('devuelve null para %s', (_nombre, texto) => {
      expect(parseFolio(texto)).toBeNull()
    })

    it('devuelve null si no recibe texto', () => {
      expect(parseFolio(undefined as unknown as string)).toBeNull()
      expect(parseFolio(null as unknown as string)).toBeNull()
      expect(parseFolio(123 as unknown as string)).toBeNull()
    })
  })
})

describe('cameraProblemFromError', () => {
  it.each([
    ['NotAllowedError', 'denied'],
    ['PermissionDeniedError', 'denied'],
    ['SecurityError', 'insecure'],
    ['NotFoundError', 'no-camera'],
    ['DevicesNotFoundError', 'no-camera'],
    ['OverconstrainedError', 'no-camera'],
    ['NotReadableError', 'busy'],
    ['AbortError', 'busy'],
    ['AlgoRaro', 'unknown'],
  ])('%s → %s', (name, expected) => {
    expect(cameraProblemFromError({ name })).toBe(expected)
  })

  it('tolera valores que no son errores', () => {
    expect(cameraProblemFromError(null)).toBe('unknown')
    expect(cameraProblemFromError('boom')).toBe('unknown')
  })

  it('cada problema tiene un mensaje; el de HTTPS lo explica', () => {
    expect(CAMERA_MESSAGES.insecure).toContain('HTTPS')
    expect(CAMERA_MESSAGES.insecure).toContain('localhost')
    expect(Object.values(CAMERA_MESSAGES).every((message) => message.length > 0)).toBe(true)
  })
})