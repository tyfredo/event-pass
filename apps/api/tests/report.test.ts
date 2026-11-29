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

import {
  assertReportAccess,
  buildAttendees,
  buildCheckinLog,
  calculateReport,
  toPercentage,
} from '../src/modules/reports/report.rules.js'
import { reportService } from '../src/modules/reports/report.service.js'
import type { ReportCheckin, ReportRegistration } from '../src/modules/reports/report.types.js'

const registration = (id: string, name: string, status: 'active' | 'cancelled' = 'active'): ReportRegistration => ({
  id,
  attendeeName: name,
  attendeeEmail: `${name.toLowerCase()}@eventpass.test`,
  folio: `EVP-2026-${id.toUpperCase().padEnd(6, '0').slice(0, 6)}`,
  status,
  createdAt: '2026-11-20T10:00:00.000Z',
})

const checkin = (registrationId: string, checkedInAt: string): ReportCheckin => ({
  registrationId,
  folio: `EVP-2026-${registrationId.toUpperCase().padEnd(6, '0').slice(0, 6)}`,
  attendeeName: registrationId,
  checkedInAt,
  checkedInBy: 'org-1',
})

const registrations = [
  registration('ana', 'Ana'),
  registration('beto', 'Beto'),
  registration('carla', 'Carla'),
  registration('dani', 'Dani'),
  registration('eli', 'Eli', 'cancelled'),
]

const checkins = [checkin('ana', '2026-12-01T09:05:00.000Z'), checkin('carla', '2026-12-01T09:20:00.000Z')]

const event = { id: 'evt-1', organizerId: 'org-1', title: 'Taller de Docker', capacity: 10 }

describe('calculateReport', () => {
  it('calcula los números con datos de ejemplo', () => {
    expect(calculateReport(registrations, checkins)).toEqual({
      registered: 4,
      cancelled: 1,
      checkedIn: 2,
      pending: 2,
      attendanceRate: 50,
    })
  })

  it('devuelve ceros sin inscripciones y sin dividir entre cero', () => {
    expect(calculateReport([], [])).toEqual({
      registered: 0,
      cancelled: 0,
      checkedIn: 0,
      pending: 0,
      attendanceRate: 0,
    })
  })

  it('redondea el porcentaje a un decimal', () => {
    const three = [registration('a', 'A'), registration('b', 'B'), registration('c', 'C')]
    expect(calculateReport(three, [checkin('a', '2026-12-01T09:00:00.000Z')]).attendanceRate).toBe(33.3)
    expect(toPercentage(2, 3)).toBe(66.7)
    expect(toPercentage(3, 3)).toBe(100)
  })

  it('no cuenta como ingreso el check-in de una inscripción cancelada', () => {
    const totals = calculateReport(registrations, [...checkins, checkin('eli', '2026-12-01T09:30:00.000Z')])
    expect(totals.checkedIn).toBe(2)
    expect(totals.pending).toBe(2)
  })

  it('ignora check-ins que no corresponden a ninguna inscripción del evento', () => {
    const totals = calculateReport(registrations, [...checkins, checkin('otro', '2026-12-01T10:00:00.000Z')])
    expect(totals.checkedIn).toBe(2)
    expect(totals.registered - totals.checkedIn).toBe(totals.pending)
  })
})

describe('buildAttendees', () => {
  it('marca a cada asistente como ingresó, pendiente o cancelado, con la hora de entrada', () => {
    const attendees = buildAttendees(registrations, checkins)
    expect(attendees.map((item) => [item.attendeeName, item.status, item.checkedInAt])).toEqual([
      ['Carla', 'checked_in', '2026-12-01T09:20:00.000Z'],
      ['Ana', 'checked_in', '2026-12-01T09:05:00.000Z'],
      ['Beto', 'pending', null],
      ['Dani', 'pending', null],
      ['Eli', 'cancelled', null],
    ])
  })
})

describe('buildCheckinLog', () => {
  it('ordena los accesos del más reciente al más antiguo y agrega el correo', () => {
    const log = buildCheckinLog(checkins, registrations)
    expect(log.map((item) => item.registrationId)).toEqual(['carla', 'ana'])
    expect(log[0]!.attendeeEmail).toBe('carla@eventpass.test')
  })
})

describe('assertReportAccess', () => {
  it('permite al organizador dueño', () => {
    expect(() => assertReportAccess(event, 'org-1')).not.toThrow()
  })

  it('404 si el evento no existe', () => {
    expect(() => assertReportAccess(null, 'org-1')).toThrow(
      expect.objectContaining({ statusCode: 404, code: 'EVENT_NOT_FOUND' }),
    )
  })

  it('403 si es otro organizador', () => {
    expect(() => assertReportAccess(event, 'org-2')).toThrow(
      expect.objectContaining({ statusCode: 403, code: 'NOT_EVENT_OWNER' }),
    )
  })
})

describe('reportService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.findEvent.mockResolvedValue(event)
    mocks.listRegistrations.mockResolvedValue(registrations)
    mocks.listCheckins.mockResolvedValue(checkins)
  })

  it('arma el reporte completo del evento', async () => {
    const report = await reportService.getReport('evt-1', 'org-1')
    expect(report).toMatchObject({
      eventId: 'evt-1',
      eventTitle: 'Taller de Docker',
      capacity: 10,
      registered: 4,
      cancelled: 1,
      checkedIn: 2,
      pending: 2,
      attendanceRate: 50,
    })
    expect(report.attendees).toHaveLength(5)
  })

  it('no consulta inscripciones ni accesos si el organizador no es el dueño', async () => {
    await expect(reportService.getReport('evt-1', 'org-2')).rejects.toMatchObject({ statusCode: 403 })
    await expect(reportService.listCheckins('evt-1', 'org-2')).rejects.toMatchObject({ statusCode: 403 })
    expect(mocks.listRegistrations).not.toHaveBeenCalled()
    expect(mocks.listCheckins).not.toHaveBeenCalled()
  })

  it('devuelve la lista de accesos del evento', async () => {
    const log = await reportService.listCheckins('evt-1', 'org-1')
    expect(log.map((item) => item.registrationId)).toEqual(['carla', 'ana'])
  })
})
