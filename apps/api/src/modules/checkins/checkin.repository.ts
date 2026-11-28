import { db } from "../../config/firebase.js";
import type { Registration } from "../registrations/registration.types.js";
import { checkCanCheckIn } from "./checkin.rules.js";
import type { CheckinResult } from "./checkin.types.js";

const registrations = db.collection('registrations')
const events = db.collection('events')
const checkins = db.collection('checkins')

export const checkinRepository = {
    async checkIn(eventId: string, folio: string, organizerId: string): Promise<CheckinResult> {
        return db.runTransaction(async (transaction) => {

            const eventDoc = await transaction.get(events.doc(eventId))
            const regSnap = await transaction.get(
                registrations.where('eventId', '==', eventId).where('folio', '==', folio).limit(1),
            )
            const regDoc = regSnap.docs[0]
            const checkinRef = regDoc ? checkins.doc(regDoc.id) : null
            const checkinDoc = checkinRef ? await transaction.get(checkinRef) : null

            const registration = regDoc ? (regDoc.data() as Omit<Registration, 'id'>) : null
            checkCanCheckIn({
                event: eventDoc.exists ? { organizerId: eventDoc.data()!.organizerId } : null,
                registration,
                alreadyCheckedIn: Boolean(checkinDoc?.exists),
                organizerId,
            })

            const checkedInAt = new Date().toISOString()
            transaction.set(checkinRef!, {
                eventId,
                folio,
                attendeeName: registration!.attendeeName,
                checkedInAt,
                checkedInBy: organizerId,
            })
            transaction.update(regDoc!.ref, { checkedInAt })

            return {
                registrationId: regDoc!.id,
                folio,
                attendeeName: registration!.attendeeName,
                checkedInAt,
            }
        })
    },
}