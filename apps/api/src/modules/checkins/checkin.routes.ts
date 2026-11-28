import { Router } from 'express'

import { requireAuth, requireRole } from '../../shared/middleware/auth.js'
import { checkIn } from './checkin.controller.js'

export const checkinRouter = Router()
checkinRouter.post('/', requireAuth, requireRole('organizer'), checkIn)