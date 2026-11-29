import cors from 'cors'
import express from 'express'
import { authRouter } from './modules/auth/auth.routes.js'
import { eventsRouter } from './modules/events/events.routes.js'
import {
  eventRegistrationRouter,
  registrationRouter,
} from './modules/registrations/registration.routes.js'
import { AppError } from './shared/errors.js'
import { errorHandler } from './shared/middleware/errorHandler.js'
import { checkinRouter } from './modules/checkins/checkin.routes.js'
import { reportRouter } from './modules/reports/report.routes.js'

export const createApp = () => {
  const app = express()

  app.disable('x-powered-by')

  const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())

  app.use(cors({ origin: allowedOrigins }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok', service: 'eventpass-api' })
  })

  app.use('/api/auth', authRouter)
  app.use('/api/registrations', registrationRouter)
  app.use('/api/events', eventsRouter)
  app.use('/api/events', eventRegistrationRouter)
  app.use('/api/events', reportRouter)
  app.use('/api/check-in', checkinRouter)

  app.use((req, _res, next) => {
    next(AppError.notFound(`La ruta ${req.method} ${req.originalUrl} no existe.`))
  })

  app.use(errorHandler)

  return app
}

export const app = createApp()
export default app // Agregado para que no falle tu server.ts al importarlo