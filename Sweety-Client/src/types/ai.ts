import type { DailyReport, GlucoseSummary, Pagination, PeriodReport } from './api'

export type AiSafetyStatus = 'safe' | 'restricted' | 'escalated' | 'fallback'
export interface AiResponse {
  content: string
  feature: string
  provider: string
  isMock: boolean
  safety: { status: AiSafetyStatus; category: string }
  metadata: { requestId: string; model: string | null; contextRecordCount: number; replayed?: boolean }
}

export interface AiConversation {
  id: number
  title: string
  message_count?: number
  created_at: string
  updated_at: string
}
export interface AiMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  provider: string | null
  is_mock: boolean
  safety_status: AiSafetyStatus | null
  created_at: string
}
export interface AiConversationList { conversations: AiConversation[]; pagination: Pagination }
export interface AiMessageList { messages: AiMessage[]; pagination: Pagination }
export interface AiChatExchange extends AiResponse {
  messages: { user: AiMessage; assistant: AiMessage }
  context: { used: boolean; available: boolean; readingCount: number }
}

export type AnalysisPeriod = 'recent' | 'daily' | 'weekly' | 'monthly' | 'range'
export interface GlucoseAnalysis {
  period: AnalysisPeriod
  range: { startDate: string; endDate: string; dayCount: number }
  summary: { count: number; average: number | null; highest: number | null; lowest: number | null }
  daily: Array<{ date: string; count: number; average: number | null; highest: number | null; lowest: number | null }>
  timeSlots: Array<{ timeSlot: string; count: number; average: number | null; highest: number | null; lowest: number | null }>
  tracking: { trackedDays: number; totalDays: number; possibleReadings: number; completenessPercent: number; availability: string }
  trend: { comparableDays: number; firstDailyAverage: number | null; lastDailyAverage: number | null; averageChange: number | null; direction: string }
  comparison: { previousRange: { startDate: string; endDate: string }; previousSummary: GlucoseSummary & { count?: number }; averageDifference: number | null }
  limitations: string[]
}
export interface AiAnalyzerResult { analysis: GlucoseAnalysis; interpretation: AiResponse }
export interface AiReportResult { reportType: 'daily' | 'month-to-date' | 'monthly'; report: DailyReport | PeriodReport; interpretation: AiResponse }
export interface AiEducationResult { response: AiResponse; context: { personalDataUsed: boolean; readingCount: number } }
