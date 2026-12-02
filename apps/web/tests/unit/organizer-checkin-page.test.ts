// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import CheckinScanner from '~/components/checkin/CheckinScanner.vue'
import type { CheckinEntry, CheckinResult } from '~/types/checkin'
import { ApiRequestError } from '~/utils/apiErrors'
import { mockRequest, mockTokenFor } from '~/utils/mocks'

const checkIn = vi.fn()
const listCheckins = vi.fn()
const definePageMetaMock = vi.fn()

vi.mock('~/composables/useCheckins', () => ({
  useCheckins: () => ({ checkIn, listCheckins }),
}))

const stubs = {
  NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
  UiSpinner: { template: '<span data-testid="spinner" />' },
  UiAlert: { props: ['title'], template: '<div role="alert">{{ title }} <slot /></div>' },
  UiBadge: { template: '<span><slot /></span>' },
  UiButton: {
    props: ['to', 'type', 'disabled', 'loading'],
    template:
      '<a v-if="to" :href="to"><slot /></a><button v-else :type="type || \'button\'" :disabled="disabled || loading"><slot /></button>',
  },
  UiIcon: { template: '<span />' },
  UiPageHeader: { props: ['title', 'description'], template: '<div><h1>{{ title }}</h1><slot name="actions" /></div>' },
}

function stubNuxt(eventId = 'evt-vue') {
  definePageMetaMock.mockReset()
  vi.stubGlobal('definePageMeta', definePageMetaMock)
  vi.stubGlobal('useHead', vi.fn())
  vi.stubGlobal('useRoute', () => ({ params: { id: eventId } }))
  vi.stubGlobal('useAsyncData', (_key: string, handler: () => Promise<unknown>, opts?: { default?: () => unknown }) => {
    const data = ref<unknown>(opts?.default ? opts.default() : null)
    const error = ref<unknown>(null)
    const status = ref('pending')
    const refresh = async () => {
      status.value = 'pending'
      error.value = null
      try {
        data.value = await handler()
        status.value = 'success'
      } catch (cause) {
        error.value = { message: 'error', cause }
        status.value = 'error'
      }
    }
    void refresh()
    return { data, error, status, refresh }
  })
}

async function mountPage(eventId = 'evt-vue') {
  stubNuxt(eventId)
  Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
  const { default: Page } = await import('~/pages/organizer/events/[id]/checkin.vue')
  const wrapper = mount(Page, { global: { stubs } })
  await flushPromises()
  return wrapper
}

describe('página /organizer/events/[id]/checkin', () => {
  beforeEach(() => {
    checkIn.mockReset()
    listCheckins.mockReset().mockResolvedValue([])
  })

  it('usa middleware organizer y carga los últimos accesos del evento', async () => {
    const initial: CheckinEntry[] = [
      {
        registrationId: 'evt-vue_att-laura',
        folio: 'EVP-2026-A1B2C3',
        attendeeName: 'Laura Pérez',
        attendeeEmail: 'laura@eventpass.test',
        checkedInAt: '2026-12-01T15:00:00.000Z',
        checkedInBy: 'org-ana',
      },
    ]
    listCheckins.mockResolvedValue(initial)

    const wrapper = await mountPage('evt-vue')

    expect(definePageMetaMock).toHaveBeenCalledWith({ middleware: 'organizer' })
    expect(listCheckins).toHaveBeenCalledWith('evt-vue')
    expect(wrapper.findAll('[data-testid="checkin-item"]')).toHaveLength(1)
    expect(wrapper.get('[data-testid="checkins-list"]').text()).toContain('Laura Pérez')
    expect(wrapper.get('[data-testid="checkins-list"]').text()).toContain('EVP-2026-A1B2C3')
  })

  it('valida un folio manual en verde y el segundo intento se muestra en rojo', async () => {
    const okResult: CheckinResult = {
      registrationId: 'evt-vue_att-laura',
      folio: 'EVP-2026-A1B2C3',
      attendeeName: 'Laura Pérez',
      checkedInAt: '2026-12-02T14:00:00.000Z',
    }
    checkIn
      .mockResolvedValueOnce(okResult)
      .mockRejectedValueOnce(new ApiRequestError(409, 'ALREADY_CHECKED_IN'))

    const wrapper = await mountPage('evt-vue')

    await wrapper.get('[data-testid="folio-input"]').setValue('evp-2026-a1b2c3')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(checkIn).toHaveBeenNthCalledWith(1, 'evt-vue', 'EVP-2026-A1B2C3')
    const firstBanner = wrapper.get('[data-testid="checkin-result"]')
    expect(firstBanner.attributes('data-status')).toBe('allowed')
    expect(firstBanner.text()).toContain('Acceso permitido')
    expect(firstBanner.text()).toContain('Laura Pérez')
    expect(wrapper.findAll('[data-testid="checkin-item"]')).toHaveLength(1)

    // Segundo intento con el mismo folio
    await wrapper.get('[data-testid="folio-input"]').setValue('EVP-2026-A1B2C3')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(checkIn).toHaveBeenNthCalledWith(2, 'evt-vue', 'EVP-2026-A1B2C3')
    const secondBanner = wrapper.get('[data-testid="checkin-result"]')
    expect(secondBanner.attributes('data-status')).toBe('denied')
    expect(secondBanner.text()).toContain('Acceso denegado')
    expect(secondBanner.get('[data-testid="result-reason"]').text()).toBe('El asistente ya ingresó con este folio.')
  })

  it.each([
    ['REGISTRATION_CANCELLED', 409, 'La inscripción está cancelada.'],
    ['FOLIO_NOT_FOUND', 404, 'El folio no es válido para este evento.'],
  ])('muestra el motivo en rojo cuando la API responde %s', async (code, statusCode, expectedMessage) => {
    checkIn.mockRejectedValueOnce(new ApiRequestError(statusCode, code))
    const wrapper = await mountPage('evt-vue')

    await wrapper.get('[data-testid="folio-input"]').setValue('EVP-2026-XXXXXX')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const banner = wrapper.get('[data-testid="checkin-result"]')
    expect(banner.attributes('data-status')).toBe('denied')
    expect(banner.get('[data-testid="result-reason"]').text()).toBe(expectedMessage)
  })

  it('valida el folio emitido por CheckinScanner y pausa el escáner mientras valida', async () => {
    let resolvePending!: (value: CheckinResult) => void
    checkIn.mockImplementationOnce(
      () =>
        new Promise<CheckinResult>((resolve) => {
          resolvePending = resolve
        }),
    )

    const wrapper = await mountPage('evt-vue')
    const scanner = wrapper.getComponent(CheckinScanner)
    expect(scanner.props('paused')).toBe(false)

    scanner.vm.$emit('scan', 'EVP-2026-A1B2C3')
    await flushPromises()

    expect(checkIn).toHaveBeenCalledWith('evt-vue', 'EVP-2026-A1B2C3')
    expect(scanner.props('paused')).toBe(true)

    resolvePending({
      registrationId: 'evt-vue_att-laura',
      folio: 'EVP-2026-A1B2C3',
      attendeeName: 'Laura Pérez',
      checkedInAt: '2026-12-02T14:05:00.000Z',
    })
    await flushPromises()

    expect(scanner.props('paused')).toBe(false)
    expect(wrapper.get('[data-testid="checkin-result"]').attributes('data-status')).toBe('allowed')
    expect(wrapper.get('[data-testid="checkin-result"]').text()).toContain('Laura Pérez')
  })

  it('muestra error si falla la carga inicial del evento', async () => {
    listCheckins.mockRejectedValueOnce(new ApiRequestError(403, 'NOT_EVENT_OWNER'))
    const wrapper = await mountPage('evt-otro')

    expect(wrapper.get('[role="alert"]').text()).toContain('Solo el organizador del evento puede hacer esto.')
    expect(wrapper.find('[data-testid="folio-input"]').exists()).toBe(false)
  })
})

describe('endpoints de check-in en modo mock', () => {
  const ana = mockTokenFor('org-ana')
  const carlos = mockTokenFor('org-carlos')
  const laura = mockTokenFor('att-laura')

  it('permite un primer check-in, lo lista y rechaza el segundo intento con ALREADY_CHECKED_IN', async () => {
    const first = await mockRequest<{ data: CheckinResult }>(
      '/check-in',
      { method: 'POST', body: { eventId: 'evt-vue', folio: 'evp-2026-a1b2c3' } },
      ana,
    )
    expect(first.data).toMatchObject({
      registrationId: 'evt-vue_att-laura',
      folio: 'EVP-2026-A1B2C3',
      attendeeName: 'Laura Pérez',
    })

    const list = await mockRequest<{ data: CheckinEntry[] }>('/events/evt-vue/checkins', {}, ana)
    expect(list.data).toHaveLength(1)
    expect(list.data[0]?.folio).toBe('EVP-2026-A1B2C3')

    await expect(
      mockRequest('/check-in', { method: 'POST', body: { eventId: 'evt-vue', folio: 'EVP-2026-A1B2C3' } }, ana),
    ).rejects.toMatchObject({ statusCode: 409, code: 'ALREADY_CHECKED_IN' })
  })

  it('rechaza folios inexistentes, otro organizador o asistente', async () => {
    await expect(
      mockRequest('/check-in', { method: 'POST', body: { eventId: 'evt-vue', folio: 'EVP-2026-NOPE' } }, ana),
    ).rejects.toMatchObject({ statusCode: 404, code: 'FOLIO_NOT_FOUND' })

    await expect(
      mockRequest('/check-in', { method: 'POST', body: { eventId: 'evt-vue', folio: 'EVP-2026-A1B2C3' } }, carlos),
    ).rejects.toMatchObject({ statusCode: 403, code: 'NOT_EVENT_OWNER' })

    await expect(
      mockRequest('/check-in', { method: 'POST', body: { eventId: 'evt-vue', folio: 'EVP-2026-A1B2C3' } }, laura),
    ).rejects.toMatchObject({ statusCode: 403, code: 'Forbidden' })
  })
})
