import { describe, expect, it } from 'vitest'
import { checkCanCheckIn } from '../src/modules/checkins/checkin.rules.js'

const base = {
    event: { organizerId: 'org-1' },
    registration: { status: 'active' as const },
    alreadyCheckedIn: false,
    organizerId: 'org-1',
}

function errorOf(input: Parameters<typeof checkCanCheckIn>[0]) {
    try {
        checkCanCheckIn(input)
    } catch (e) {
        return e
    }
    return null
}

describe('checkCanCheckIn', () => {
    it('permite el caso correcto', () => {
        expect(errorOf(base)).toBeNull()
    })
    it('404 si el folio no existe', () => {
        expect(errorOf({ ...base, registration: null })).toMatchObject({ statusCode: 404, code: 'FOLIO_NOT_FOUND' })
    })
    it('409 si la inscripción está cancelada', () => {
        expect(errorOf({ ...base, registration: { status: 'cancelled' } })).toMatchObject({
            statusCode: 409,
            code: 'REGISTRATION_CANCELLED',
        })
    })
    it('409 si ya hizo check-in', () => {
        expect(errorOf({ ...base, alreadyCheckedIn: true })).toMatchObject({
            statusCode: 409,
            code: 'ALREADY_CHECKED_IN',
        })
    })
    it('403 si es otro organizador, sin revelar el folio', () => {
        expect(errorOf({ ...base, organizerId: 'org-2', registration: null })).toMatchObject({
            statusCode: 403,
            code: 'NOT_EVENT_OWNER',
        })
    })
    it('404 si el evento no existe', () => {
        expect(errorOf({ ...base, event: null })).toMatchObject({ statusCode: 404, code: 'EVENT_NOT_FOUND' })
    })
})