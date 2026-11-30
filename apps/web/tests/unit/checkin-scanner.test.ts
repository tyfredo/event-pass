// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CheckinScanner from '~/components/checkin/CheckinScanner.vue'
import { qrImage } from './qr-pixels'

let frame: ReturnType<typeof qrImage> | null = null
const stopTrack = vi.fn()
const getUserMedia = vi.fn()

function setMediaDevices(value: unknown) {
  Object.defineProperty(navigator, 'mediaDevices', { value, configurable: true })
}

/** Lo que "ve" la cámara a partir de ahora (null = nada). */
function pointCameraAt(text: string | null) {
  frame = text === null ? null : qrImage(text)
}

function mountScanner(props: Record<string, unknown> = {}) {
  return mount(CheckinScanner, { props })
}

async function waitForScans(wrapper: ReturnType<typeof mountScanner>, count: number) {
  await vi.waitFor(() => expect(wrapper.emitted('scan')?.length ?? 0).toBeGreaterThanOrEqual(count), { timeout: 3000 })
}

describe('CheckinScanner', () => {
  beforeEach(() => {
    pointCameraAt(null)
    stopTrack.mockReset()
    getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] })
    setMediaDevices({ getUserMedia })

    // happy-dom no tiene cámara ni canvas: se simulan con una imagen real de QR.
    vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) =>
      setTimeout(() => callback(performance.now()), 16) as unknown as number,
    )
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))

    vi.spyOn(HTMLVideoElement.prototype, 'play').mockResolvedValue(undefined)
    // happy-dom solo acepta un MediaStream real en srcObject; aquí basta con guardar el valor.
    Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
      configurable: true,
      get() {
        return this._srcObject ?? null
      },
      set(value) {
        this._srcObject = value
      },
    })
    // El video "mide" lo mismo que la imagen del QR que tiene enfrente.
    Object.defineProperty(HTMLVideoElement.prototype, 'readyState', { configurable: true, get: () => 4 })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => frame?.width ?? 1 })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, get: () => frame?.height ?? 1 })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
      drawImage: vi.fn(),
      getImageData: () => frame ?? { data: new Uint8ClampedArray(4).fill(255), width: 1, height: 1 },
    })) as never)
  })

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'mediaDevices')
    vi.unstubAllGlobals()
  })

  it('pide la cámara trasera y muestra el visor', async () => {
    const wrapper = mountScanner()
    await flushPromises()

    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: { ideal: 'environment' } }, audio: false })
    expect(wrapper.find('[data-testid="scanner-frame"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('al apuntar a un pase real (URL del QR del boleto) emite el folio correcto', async () => {
    const wrapper = mountScanner()
    await flushPromises()
    pointCameraAt('https://eventpass.test/pass/EVP-2026-5633AF?event=evt-abierto')

    await waitForScans(wrapper, 1)
    expect(wrapper.emitted('scan')![0]).toEqual(['EVP-2026-5633AF'])
    wrapper.unmount()
  })

  it('también lee un QR que solo trae el folio, aunque esté en minúsculas', async () => {
    const wrapper = mountScanner()
    await flushPromises()
    pointCameraAt('evp-2026-aabbcc')

    await waitForScans(wrapper, 1)
    expect(wrapper.emitted('scan')![0]).toEqual(['EVP-2026-AABBCC'])
    wrapper.unmount()
  })

  it('no repite el folio mientras el mismo QR sigue frente a la cámara', async () => {
    const wrapper = mountScanner()
    await flushPromises()
    pointCameraAt('https://eventpass.test/pass/EVP-2026-5633AF?event=evt-abierto')

    await waitForScans(wrapper, 1)
    await new Promise((resolve) => setTimeout(resolve, 600))
    expect(wrapper.emitted('scan')).toHaveLength(1)
    wrapper.unmount()
  })

  it('vuelve a emitir si el QR se retira y regresa después del tiempo de espera', async () => {
    const wrapper = mountScanner({ cooldownMs: 200 })
    await flushPromises()
    const url = 'https://eventpass.test/pass/EVP-2026-5633AF?event=evt-abierto'

    pointCameraAt(url)
    await waitForScans(wrapper, 1)
    pointCameraAt(null)
    await new Promise((resolve) => setTimeout(resolve, 500))
    pointCameraAt(url)

    await waitForScans(wrapper, 2)
    expect(wrapper.emitted('scan')).toHaveLength(2)
    wrapper.unmount()
  })

  it('un QR que no es un pase no emite scan: avisa y emite invalid', async () => {
    const wrapper = mountScanner()
    await flushPromises()
    pointCameraAt('https://otra-pagina.test/promo')

    await vi.waitFor(() => expect(wrapper.emitted('invalid')).toBeTruthy(), { timeout: 3000 })
    await flushPromises()
    expect(wrapper.emitted('invalid')![0]).toEqual(['https://otra-pagina.test/promo'])
    expect(wrapper.emitted('scan')).toBeUndefined()
    expect(wrapper.get('[data-testid="scanner-hint"]').text()).toContain('no es un pase')
    wrapper.unmount()
  })

  it('en pausa no emite lecturas, y al reanudar sí', async () => {
    const wrapper = mountScanner({ paused: true })
    await flushPromises()
    pointCameraAt('https://eventpass.test/pass/EVP-2026-5633AF?event=evt-abierto')

    await new Promise((resolve) => setTimeout(resolve, 500))
    expect(wrapper.emitted('scan')).toBeUndefined()

    await wrapper.setProps({ paused: false })
    await waitForScans(wrapper, 1)
    expect(wrapper.emitted('scan')![0]).toEqual(['EVP-2026-5633AF'])
    wrapper.unmount()
  })

  describe('problemas con la cámara', () => {
    it('permiso denegado: explica cómo permitirlo y deja reintentar', async () => {
      getUserMedia.mockRejectedValueOnce(Object.assign(new Error('denied'), { name: 'NotAllowedError' }))
      const wrapper = mountScanner()
      await flushPromises()

      const aviso = wrapper.get('[data-testid="camera-problem"]')
      expect(aviso.attributes('data-problem')).toBe('denied')
      expect(aviso.text()).toContain('permiso')

      await aviso.get('button').trigger('click') // el usuario ya lo permitió
      await flushPromises()
      expect(getUserMedia).toHaveBeenCalledTimes(2)
      expect(wrapper.find('[data-testid="camera-problem"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="scanner-frame"]').exists()).toBe(true)
      wrapper.unmount()
    })

    it('sin cámara: avisa que no hay cámara', async () => {
      getUserMedia.mockRejectedValueOnce(Object.assign(new Error('none'), { name: 'NotFoundError' }))
      const wrapper = mountScanner()
      await flushPromises()

      const aviso = wrapper.get('[data-testid="camera-problem"]')
      expect(aviso.attributes('data-problem')).toBe('no-camera')
      expect(aviso.text()).toContain('No se encontró ninguna cámara')
      wrapper.unmount()
    })

    it('cámara ocupada por otra aplicación', async () => {
      getUserMedia.mockRejectedValueOnce(Object.assign(new Error('busy'), { name: 'NotReadableError' }))
      const wrapper = mountScanner()
      await flushPromises()

      expect(wrapper.get('[data-testid="camera-problem"]').attributes('data-problem')).toBe('busy')
      wrapper.unmount()
    })

    it('fuera de HTTPS/localhost explica el requisito y no ofrece reintentar', async () => {
      setMediaDevices(undefined) // así queda `navigator.mediaDevices` en una página http:// de la red
      vi.stubGlobal('isSecureContext', false)
      const wrapper = mountScanner()
      await flushPromises()

      const aviso = wrapper.get('[data-testid="camera-problem"]')
      expect(aviso.attributes('data-problem')).toBe('insecure')
      expect(aviso.text()).toContain('HTTPS')
      expect(aviso.text()).toContain('localhost')
      expect(aviso.find('button').exists()).toBe(false)
      wrapper.unmount()
    })

    it('navegador sin soporte de cámara', async () => {
      setMediaDevices(undefined)
      vi.stubGlobal('isSecureContext', true)
      const wrapper = mountScanner()
      await flushPromises()

      expect(wrapper.get('[data-testid="camera-problem"]').attributes('data-problem')).toBe('unsupported')
      wrapper.unmount()
    })
  })

  it('apaga la cámara al salir de la página', async () => {
    const wrapper = mountScanner()
    await flushPromises()

    wrapper.unmount()
    expect(stopTrack).toHaveBeenCalled()
  })

  it('si se sale antes de que responda el permiso, apaga la cámara que llega tarde', async () => {
    let concederPermiso: (stream: unknown) => void = () => {}
    getUserMedia.mockReturnValueOnce(new Promise((resolve) => (concederPermiso = resolve)))
    const wrapper = mountScanner()

    wrapper.unmount()
    concederPermiso({ getTracks: () => [{ stop: stopTrack }] })
    await flushPromises()

    expect(stopTrack).toHaveBeenCalled()
  })
})