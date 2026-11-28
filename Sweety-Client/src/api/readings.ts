import type { ApiResponse, ReadingInput, ReadingResponse, ReadingsResponse } from '../types/api'
import { apiClient } from './client'

export interface ReadingFilters { date?: string; page?: number; limit?: number }

export const readingsApi = {
  async list(filters: ReadingFilters = {}) {
    const { data } = await apiClient.get<ApiResponse<ReadingsResponse>>('/readings', { params: filters })
    return data.data
  },
  async create(input: ReadingInput) {
    const { data } = await apiClient.post<ApiResponse<ReadingResponse>>('/readings', input)
    return data.data.reading
  },
  async update(id: number, input: ReadingInput) {
    const { data } = await apiClient.put<ApiResponse<ReadingResponse>>(`/readings/${id}`, input)
    return data.data.reading
  },
  async remove(id: number) { await apiClient.delete(`/readings/${id}`) },
}
