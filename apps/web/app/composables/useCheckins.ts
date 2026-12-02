import type { ApiResponse } from '~/types'
import type { CheckinEntry, CheckinResult } from '~/types/checkin'

export const useCheckins = () => {
  const api = useApi()

  const checkIn = async (eventId: string, folio: string) => {
    const response = await api<ApiResponse<CheckinResult>>('/check-in', {
      method: 'POST',
      body: { eventId, folio: folio.trim().toUpperCase() },
    })
    return response.data
  }

  const listCheckins = async (eventId: string) => {
    const response = await api<ApiResponse<CheckinEntry[]>>(`/events/${encodeURIComponent(eventId)}/checkins`)
    return response.data
  }

  return { checkIn, listCheckins }
}
