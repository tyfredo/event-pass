import type { Request, Response } from 'express'
import { checkInSchema } from './checkin.schema.js'
import { checkinService } from './checkin.service.js'

export const checkIn = async (request: Request, response: Response) => {
    const input = checkInSchema.parse(request.body)
    const data = await checkinService.checkIn(input.eventId, input.folio, request.user!.uid)
    response.status(201).json({ data })
}