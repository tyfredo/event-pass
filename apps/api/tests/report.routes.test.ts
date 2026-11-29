import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  findEvent: vi.fn(),
  listRegistrations: vi.fn(),
  listCheckins: vi.fn(),
}))

vi.mock('../src/modules/reports/report.repository.js', () => ({
  reportRepository: {
    findEvent: mocks.findEvent,
    listRegistrations: mocks.listRegistrations,
    listCheckins: mocks.listCheckins,
  },
}))

import { app } from '../src/app.js'

const ORG_A = 'Bearer mock-organizer-a'
const ORG_B = 'Bearer mock-organizer-b'
const ATTENDEE = 'Bearer mock-attendee'

describe('rutas de reportes (/api/events/:id/report y /checkins)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.findEvent.mockResolvedValue({ id: 'evt-1', organizerId: 'org-a', title: 'Taller', capacity: 10 })
    mocks.listRegistrations.mockResolvedValue([
      {
        id: 'evt-1_ana',
        attendeeName: 'Ana',
        attendeeEmail: 'ana@eventpass.test',
        folio: 'EVP-2026-AAAAAA',
        status: 'active',
        createdAt: '2026-11-20T10:00:00.000Z',
      },
      {
        id: 'evt-1_beto',
        attendeeName: 'Beto',
        attendeeEmail: 'beto@eventpass.test',
        folio: 'EVP-2026-BBBBBB',
        status: 'active',
        createdAt: '2026-11-20T10:00:00.000Z',
      },
    ])
    mocks.listCheckins.mockResolvedValue([
      {
        registrationId: 'evt-1_ana',
        folio: 'EVP-2026-AAAAAA',
        attendeeName: 'Ana',
        checkedInAt: '2026-12-01T09:05:00.000Z',
        checkedInBy: 'org-a',
      },
    ])
  })

  it('el organizador dueño obtiene el reporte', async () => {
    const res = await request(app).get('/api/events/evt-1/report').set('Authorization', ORG_A)
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ registered: 2, checkedIn: 1, pending: 1, cancelled: 0, attendanceRate: 50 })
  })

  it('el organizador dueño obtiene la lista de accesos', async () => {
    const res = await request(app).get('/api/events/evt-1/checkins').set('Authorization', ORG_A)
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual([expect.objectContaining({ registrationId: 'evt-1_ana', attendeeEmail: 'ana@eventpass.test' })])
  })

  it('401 sin token', async () => {
    expect((await request(app).get('/api/events/evt-1/report')).status).toBe(401)
    expect((await request(app).get('/api/events/evt-1/checkins')).status).toBe(401)
  })

  it('403 para un asistente', async () => {
    const res = await request(app).get('/api/events/evt-1/report').set('Authorization', ATTENDEE)
    expect(res.status).toBe(403)
  })

  it('403 NOT_EVENT_OWNER para otro organizador', async () => {
    const res = await request(app).get('/api/events/evt-1/checkins').set('Authorization', ORG_B)
    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('NOT_EVENT_OWNER')
  })

  it('404 EVENT_NOT_FOUND si el evento no existe', async () => {
    mocks.findEvent.mockResolvedValue(null)
    const res = await request(app).get('/api/events/no-existe/report').set('Authorization', ORG_A)
    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND')
  })
})
