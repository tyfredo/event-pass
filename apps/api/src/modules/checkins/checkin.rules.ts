import { AppError } from "../../shared/errors.js";

export function checkCanCheckIn(input: {
    event: { organizerId: string } | null
    registration: { status: 'active' | 'cancelled' } | null
    alreadyCheckedIn: boolean
    organizerId: string
}) {
    const { event, registration, alreadyCheckedIn, organizerId } = input

    if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'El evento no existe.')
    }
    if (event.organizerId !== organizerId) {
        throw AppError.forbidden('No eres el organizador de este evento.', 'NOT_EVENT_OWNER')
    }
    if (!registration) {
        throw new AppError(404, 'FOLIO_NOT_FOUND', 'El folio no es válido para este evento.')
    }
    if (registration.status === 'cancelled') {
        throw new AppError(409, 'REGISTRATION_CANCELLED', 'La inscripción está cancelada.')
    }
    if (alreadyCheckedIn) {
        throw new AppError(409, 'ALREADY_CHECKED_IN', 'Este pase ya fue usado.')
    }
}
