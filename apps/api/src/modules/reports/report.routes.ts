import { Router } from 'express'
import { requireAuth, requireRole } from '../../shared/middleware/auth.js'
import { getEventReport, listEventCheckins } from './report.controller.js'

export const reportRouter = Router()

reportRouter.get('/:id/report', requireAuth, requireRole('organizer'), getEventReport)
reportRouter.get('/:id/checkins', requireAuth, requireRole('organizer'), listEventCheckins)
