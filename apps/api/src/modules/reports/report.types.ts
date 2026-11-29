import type { RegistrationStatus } from '../registrations/registration.types.js'

export interface ReportRegistration {
  id: string
  attendeeName: string
  attendeeEmail: string
  folio: string
  status: RegistrationStatus
  createdAt: string
}

export interface ReportCheckin {
  registrationId: string
  folio: string
  attendeeName: string
  checkedInAt: string
  checkedInBy: string
}

export type AttendeeState = 'checked_in' | 'pending' | 'cancelled'

export interface ReportAttendee {
  registrationId: string
  attendeeName: string
  attendeeEmail: string
  folio: string
  status: AttendeeState
  checkedInAt: string | null
}

export interface ReportTotals {
  registered: number
  cancelled: number
  checkedIn: number
  pending: number
  attendanceRate: number
}

export interface EventReport extends ReportTotals {
  eventId: string
  eventTitle: string
  capacity: number
  attendees: ReportAttendee[]
}

export interface CheckinEntry extends ReportCheckin {
  attendeeEmail: string
}
