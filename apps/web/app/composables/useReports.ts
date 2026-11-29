import type { ApiResponse } from '~/types'
import type { EventReport } from '~/types/report'

export const useReports = () => {
  const api = useApi()

  const getReport = async (eventId: string) => {
    const response = await api<ApiResponse<EventReport>>(`/events/${encodeURIComponent(eventId)}/report`)
    return response.data
  }

  return { getReport }
}
