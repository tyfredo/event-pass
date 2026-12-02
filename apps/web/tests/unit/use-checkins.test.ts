import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCheckins } from '~/composables/useCheckins'

const apiMock = vi.fn()

describe('useCheckins', () => {
  beforeEach(() => {
    apiMock.mockReset()
    vi.stubGlobal('useApi', () => apiMock)
  })

  it('checkIn envía POST /check-in con eventId y folio en mayúsculas', async () => {
    const payload = {
      registrationId: 'evt-1_ana',
      folio: 'EVP-2026-A1B2C3',
      attendeeName: 'Ana',
      checkedInAt: '2026-12-02T14:00:00.000Z',
    }
    apiMock.mockResolvedValueOnce({ data: payload })

    const { checkIn } = useCheckins()
    const result = await checkIn('evt-1', '  evp-2026-a1b2c3  ')

    expect(apiMock).toHaveBeenCalledWith('/check-in', {
      method: 'POST',
      body: { eventId: 'evt-1', folio: 'EVP-2026-A1B2C3' },
    })
    expect(result).toEqual(payload)
  })

  it('listCheckins consulta GET /events/:id/checkins', async () => {
    const entries = [
      {
        registrationId: 'evt-1_ana',
        folio: 'EVP-2026-A1B2C3',
        attendeeName: 'Ana',
        attendeeEmail: 'ana@eventpass.test',
        checkedInAt: '2026-12-02T14:00:00.000Z',
        checkedInBy: 'org-1',
      },
    ]
    apiMock.mockResolvedValueOnce({ data: entries })

    const { listCheckins } = useCheckins()
    const result = await listCheckins('evt/1')

    expect(apiMock).toHaveBeenCalledWith('/events/evt%2F1/checkins')
    expect(result).toEqual(entries)
  })
})
