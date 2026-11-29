import type { Request, Response } from 'express'
import { reportService } from './report.service.js'

export const getEventReport = async (request: Request<{ id: string }>, response: Response) => {
  const data = await reportService.getReport(request.params.id, request.user!.uid)
  response.json({ data })
}

export const listEventCheckins = async (request: Request<{ id: string }>, response: Response) => {
  const data = await reportService.listCheckins(request.params.id, request.user!.uid)
  response.json({ data })
}
