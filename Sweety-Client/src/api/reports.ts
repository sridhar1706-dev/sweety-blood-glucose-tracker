import type { ApiResponse, DailyReport, PeriodReport } from '../types/api'
import { apiClient } from './client'

export const reportsApi = {
  async daily(date: string) {
    const { data } = await apiClient.get<ApiResponse<DailyReport>>('/reports/daily', { params: { date } })
    return data.data
  },
  async monthToDate(date: string) {
    const { data } = await apiClient.get<ApiResponse<PeriodReport>>('/reports/month-to-date', { params: { date } })
    return data.data
  },
  async monthly(date: string) {
    const { data } = await apiClient.get<ApiResponse<PeriodReport>>('/reports/monthly', { params: { date } })
    return data.data
  },
}
