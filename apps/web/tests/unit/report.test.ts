import { describe, expect, it } from 'vitest'
import type { ReportAttendee } from '~/types/report'
import { attendeeStates, filterAttendees } from '~/utils/report'

const attendees: ReportAttendee[] = [
  {
    registrationId: 'evt-1_ana',
    attendeeName: 'Ana Asistente',
    attendeeEmail: 'ana@eventpass.test',
    folio: 'EVP-2026-SEED01',
    status: 'checked_in',
    checkedInAt: '2026-11-29T18:00:00.000Z',
  },
  {
    registrationId: 'evt-1_beto',
    attendeeName: 'Beto Asistente',
    attendeeEmail: 'beto@eventpass.test',
    folio: 'EVP-2026-SEED02',
    status: 'pending',
    checkedInAt: null,
  },
  {
    registrationId: 'evt-1_carla',
    attendeeName: 'Carla Asistente',
    attendeeEmail: 'carla@eventpass.test',
    folio: 'EVP-2026-SEED03',
    status: 'cancelled',
    checkedInAt: null,
  },
]

describe('reporte de asistencia', () => {
  it('con el filtro "Todos" muestra a todos los asistentes', () => {
    expect(filterAttendees(attendees, 'all')).toHaveLength(3)
  })

  it('filtra por estado', () => {
    expect(filterAttendees(attendees, 'checked_in').map((a) => a.attendeeName)).toEqual(['Ana Asistente'])
    expect(filterAttendees(attendees, 'pending').map((a) => a.attendeeName)).toEqual(['Beto Asistente'])
    expect(filterAttendees(attendees, 'cancelled').map((a) => a.attendeeName)).toEqual(['Carla Asistente'])
  })

  it('busca por nombre, correo o folio sin importar mayúsculas', () => {
    expect(filterAttendees(attendees, 'all', 'beto')).toHaveLength(1)
    expect(filterAttendees(attendees, 'all', 'CARLA@EVENTPASS')).toHaveLength(1)
    expect(filterAttendees(attendees, 'all', ' evp-2026-seed01 ')).toHaveLength(1)
  })

  it('combina el filtro con la búsqueda', () => {
    expect(filterAttendees(attendees, 'pending', 'ana')).toHaveLength(0)
  })

  it('tiene una etiqueta para cada estado', () => {
    expect(attendeeStates.checked_in.label).toBe('Ingresó')
    expect(attendeeStates.pending.label).toBe('Pendiente')
    expect(attendeeStates.cancelled.label).toBe('Cancelada')
  })
})
