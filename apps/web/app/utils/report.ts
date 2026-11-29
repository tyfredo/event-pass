import type { AttendeeState, ReportAttendee } from '~/types/report'

export type AttendeeFilter = 'all' | AttendeeState

export const attendeeStates: Record<AttendeeState, { label: string; variant: 'success' | 'warning' | 'neutral' }> = {
  checked_in: { label: 'Ingresó', variant: 'success' },
  pending: { label: 'Pendiente', variant: 'warning' },
  cancelled: { label: 'Cancelada', variant: 'neutral' },
}

export const filterAttendees = (attendees: ReportAttendee[], filter: AttendeeFilter, search = '') => {
  const term = search.trim().toLowerCase()

  return attendees.filter((attendee) => {
    if (filter !== 'all' && attendee.status !== filter) return false
    if (!term) return true
    return `${attendee.attendeeName} ${attendee.attendeeEmail} ${attendee.folio}`.toLowerCase().includes(term)
  })
}
