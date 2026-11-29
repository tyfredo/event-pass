import { db } from '../../config/firebase.js'
import { eventsRepository } from '../events/events.repository.js'
import type { ReportCheckin, ReportRegistration } from './report.types.js'

const registrations = db.collection('registrations')
const checkins = db.collection('checkins')

export const reportRepository = {
  async findEvent(eventId: string) {
    return eventsRepository.findById(eventId)
  },

  async listRegistrations(eventId: string): Promise<ReportRegistration[]> {
    const snapshot = await registrations.where('eventId', '==', eventId).get()
    return snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        attendeeName: data.attendeeName ?? '',
        attendeeEmail: data.attendeeEmail ?? '',
        folio: data.folio ?? '',
        status: data.status === 'cancelled' ? 'cancelled' : 'active',
        createdAt: data.createdAt ?? '',
      }
    })
  },

  async listCheckins(eventId: string): Promise<ReportCheckin[]> {
    const snapshot = await checkins.where('eventId', '==', eventId).get()
    return snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        registrationId: doc.id,
        folio: data.folio ?? '',
        attendeeName: data.attendeeName ?? '',
        checkedInAt: data.checkedInAt ?? '',
        checkedInBy: data.checkedInBy ?? '',
      }
    })
  },
}
