import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '~/utils/apiErrors'
import { hasStarted, isFinished } from '~/utils/eventDates'
import { mockRequest, mockTokenFor } from '~/utils/mocks'

const NOW = Date.parse('2026-12-03T18:00:00.000Z')
const HOUR = 60 * 60 * 1000

describe('fechas de eventos', () => {
  it('detecta si un evento ya inició', () => {
    expect(hasStarted(new Date(NOW - HOUR).toISOString(), NOW)).toBe(true)
    expect(hasStarted(new Date(NOW + HOUR).toISOString(), NOW)).toBe(false)
    expect(hasStarted('fecha inválida', NOW)).toBe(false)
  })

  it('un evento cerrado y pasado está finalizado; uno cerrado a mano en el futuro no', () => {
    expect(isFinished({ status: 'closed', startsAt: new Date(NOW - HOUR).toISOString() }, NOW)).toBe(true)
    expect(isFinished({ status: 'closed', startsAt: new Date(NOW + HOUR).toISOString() }, NOW)).toBe(false)
    expect(isFinished({ status: 'open', startsAt: new Date(NOW - HOUR).toISOString() }, NOW)).toBe(false)
  })
})

describe('modo mock con eventos pasados', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function codeOf(promise: Promise<unknown>) {
    try {
      await promise
    } catch (error) {
      return [(error as ApiRequestError).statusCode, (error as ApiRequestError).code]
    }
    return 'no falló'
  }

  it('cierra solos los eventos cuando su fecha ya pasó', async () => {
    const realNow = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 30 * 24 * HOUR)

    const open = await mockRequest<{ data: unknown[] }>('/events', { query: { status: 'open' } }, null)
    expect(open.data).toHaveLength(0)

    const detail = await mockRequest<{ data: { status: string } }>('/events/evt-vue', {}, null)
    expect(detail.data.status).toBe('closed')

    expect(
      await codeOf(mockRequest('/events/evt-vue/status', { method: 'PATCH', body: { status: 'open' } }, mockTokenFor('org-ana'))),
    ).toEqual([409, 'EVENT_ALREADY_STARTED'])

    expect(
      await codeOf(mockRequest('/registrations', { method: 'POST', body: { eventId: 'evt-vue' } }, mockTokenFor('att-sofia'))),
    ).toEqual([409, 'EVENT_CLOSED'])
  })
})
