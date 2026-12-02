export interface CheckinResult {
  registrationId: string
  folio: string
  attendeeName: string
  checkedInAt: string
}

export interface CheckinEntry {
  registrationId: string
  folio: string
  attendeeName: string
  attendeeEmail: string
  checkedInAt: string
  checkedInBy: string
}
