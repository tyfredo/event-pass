import { z } from 'zod'

export const checkInSchema = z.object({
    eventId: z.string().trim().min(1),
    folio: z.string().trim().toUpperCase().min(1)
})