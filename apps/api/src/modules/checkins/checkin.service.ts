import { checkinRepository } from "./checkin.repository.js";

export const checkinService = {
    checkIn(eventId: string, folio: string, organizerId: string) {
        return checkinRepository.checkIn(eventId, folio, organizerId)
    }
}