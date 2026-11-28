import axios, { AxiosError } from 'axios'
import { env } from '../config/env'
import { session } from '../lib/session'
import type { ApiErrorResponse } from '../types/api'

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
})

apiClient.interceptors.request.use((config) => {
  const token = session.getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.status === 401 && session.getToken()) {
      session.clear()
      window.dispatchEvent(new Event('sweety:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.error?.message || 'Unable to reach the server'
  }
  return error instanceof Error ? error.message : 'Something went wrong'
}
