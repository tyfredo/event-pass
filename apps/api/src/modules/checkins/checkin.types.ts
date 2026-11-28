export interface Checkin {
    id: string
    eventId: string
    folio: string
    attendeeName: string
    checkedInAt: string
    checkedInBy: string
}

export interface CheckinResult {
    registrationId: string
    folio: string
    attendeeName: string
    checkedInAt: string
}
