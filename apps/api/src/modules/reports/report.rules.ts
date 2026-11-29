import { AppError } from '../../shared/errors.js'
import type {
  CheckinEntry,
  ReportAttendee,
  ReportCheckin,
  ReportRegistration,
  ReportTotals,
} from './report.types.js'

export function assertReportAccess(event: { organizerId: string } | null, organizerId: string) {
  if (!event) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'El evento no existe.')
  }
  if (event.organizerId !== organizerId) {
    throw AppError.forbidden('No eres el organizador de este evento.', 'NOT_EVENT_OWNER')
  }
}

export function toPercentage(part: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((part / total) * 1000) / 10
}

export function calculateReport(
  registrations: ReportRegistration[],
  checkins: Pick<ReportCheckin, 'registrationId'>[],
): ReportTotals {
  const checkedInIds = new Set(checkins.map((checkin) => checkin.registrationId))
  const active = registrations.filter((registration) => registration.status !== 'cancelled')

  const registered = active.length
  const cancelled = registrations.length - registered
  const checkedIn = active.filter((registration) => checkedInIds.has(registration.id)).length
  const pending = registered - checkedIn

  return {
    registered,
    cancelled,
    checkedIn,
    pending,
    attendanceRate: toPercentage(checkedIn, registered),
  }
}

const stateOrder: Record<ReportAttendee['status'], number> = { checked_in: 0, pending: 1, cancelled: 2 }

export function buildAttendees(registrations: ReportRegistration[], checkins: ReportCheckin[]): ReportAttendee[] {
  const checkinById = new Map(checkins.map((checkin) => [checkin.registrationId, checkin]))

  return registrations
    .map<ReportAttendee>((registration) => {
      const checkin = registration.status === 'cancelled' ? undefined : checkinById.get(registration.id)
      return {
        registrationId: registration.id,
        attendeeName: registration.attendeeName,
        attendeeEmail: registration.attendeeEmail,
        folio: registration.folio,
        status: registration.status === 'cancelled' ? 'cancelled' : checkin ? 'checked_in' : 'pending',
        checkedInAt: checkin?.checkedInAt ?? null,
      }
    })
    .sort(
      (a, b) =>
        stateOrder[a.status] - stateOrder[b.status] ||
        (b.checkedInAt ?? '').localeCompare(a.checkedInAt ?? '') ||
        a.attendeeName.localeCompare(b.attendeeName, 'es'),
    )
}

export function buildCheckinLog(checkins: ReportCheckin[], registrations: ReportRegistration[]): CheckinEntry[] {
  const emailById = new Map(registrations.map((registration) => [registration.id, registration.attendeeEmail]))

  return checkins
    .map((checkin) => ({ ...checkin, attendeeEmail: emailById.get(checkin.registrationId) ?? '' }))
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
}
