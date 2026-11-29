export type AttendeeState = 'checked_in' | 'pending' | 'cancelled'

export interface ReportAttendee {
  registrationId: string
  attendeeName: string
  attendeeEmail: string
  folio: string
  status: AttendeeState
  checkedInAt: string | null
}

export interface EventReport {
  eventId: string
  eventTitle: string
  capacity: number
  registered: number
  cancelled: number
  checkedIn: number
  pending: number
  attendanceRate: number
  attendees: ReportAttendee[]
}
