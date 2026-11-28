export type TimeSlot =
  | 'Morning (fasting)'
  | 'After breakfast'
  | 'After lunch'
  | 'After dinner'

export interface User {
  id: number
  name: string
  email: string
  created_at: string
  updated_at: string
}

export interface Reading {
  id: number
  reading_date: string
  time_slot: TimeSlot
  glucose_value: number
  created_at: string
  updated_at: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface GlucoseSummary {
  highest: number | null
  lowest: number | null
  average: number | null
  total: number
}

export interface DailyReport {
  date: string
  summary: GlucoseSummary
  readings: Reading[]
}

export interface PeriodReport {
  period: {
    startDate: string
    endDate: string
  }
  summary: GlucoseSummary
}

export interface AuthSession {
  user: User
  token: string
  expiresAt: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  name: string
}

export interface ReadingInput {
  readingDate: string
  timeSlot: TimeSlot
  glucoseValue: number
}

export interface ReadingsResponse {
  readings: Reading[]
  pagination: Pagination
}

export interface ReadingResponse {
  reading: Reading
}

export interface ApiErrorDetail {
  field: string
  message: string
}

export interface ApiErrorResponse {
  error: {
    code: string
    message: string
    details?: ApiErrorDetail[]
  }
}

export interface ApiResponse<T> {
  data: T
}
