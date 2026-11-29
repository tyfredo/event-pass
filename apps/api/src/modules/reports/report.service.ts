import { reportRepository } from './report.repository.js'
import { assertReportAccess, buildAttendees, buildCheckinLog, calculateReport } from './report.rules.js'
import type { CheckinEntry, EventReport } from './report.types.js'

async function loadOwnedEvent(eventId: string, organizerId: string) {
  const event = await reportRepository.findEvent(eventId)
  assertReportAccess(event, organizerId)
  return event!
}

export const reportService = {
  async getReport(eventId: string, organizerId: string): Promise<EventReport> {
    const event = await loadOwnedEvent(eventId, organizerId)
    const [registrations, checkins] = await Promise.all([
      reportRepository.listRegistrations(eventId),
      reportRepository.listCheckins(eventId),
    ])

    return {
      eventId: event.id,
      eventTitle: event.title,
      capacity: event.capacity,
      ...calculateReport(registrations, checkins),
      attendees: buildAttendees(registrations, checkins),
    }
  },

  async listCheckins(eventId: string, organizerId: string): Promise<CheckinEntry[]> {
    await loadOwnedEvent(eventId, organizerId)
    const [checkins, registrations] = await Promise.all([
      reportRepository.listCheckins(eventId),
      reportRepository.listRegistrations(eventId),
    ])
    return buildCheckinLog(checkins, registrations)
  },
}
