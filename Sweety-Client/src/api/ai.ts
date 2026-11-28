import type { ApiResponse } from '../types/api'
import type {
  AiAnalyzerResult,
  AiChatExchange,
  AiConversation,
  AiConversationList,
  AiEducationResult,
  AiMessageList,
  AiReportResult,
  AnalysisPeriod,
} from '../types/ai'
import { apiClient } from './client'

export interface AnalyzerParams { period: AnalysisPeriod; date?: string; dateFrom?: string; dateTo?: string }

export const aiApi = {
  async listConversations() {
    const { data } = await apiClient.get<ApiResponse<AiConversationList>>('/ai/chat/conversations', { params: { page: 1, limit: 50 } })
    return data.data
  },
  async createConversation(title?: string) {
    const { data } = await apiClient.post<ApiResponse<{ conversation: AiConversation }>>('/ai/chat/conversations', title ? { title } : {})
    return data.data.conversation
  },
  async listMessages(conversationId: number) {
    const { data } = await apiClient.get<ApiResponse<AiMessageList>>(`/ai/chat/conversations/${conversationId}/messages`, { params: { page: 1, limit: 50 } })
    return data.data
  },
  async sendMessage(conversationId: number, message: string, clientMessageId: string) {
    const { data } = await apiClient.post<ApiResponse<{ exchange: AiChatExchange }>>(`/ai/chat/conversations/${conversationId}/messages`, { message, clientMessageId })
    return data.data.exchange
  },
  async renameConversation(conversationId: number, title: string) {
    const { data } = await apiClient.patch<ApiResponse<{ conversation: AiConversation }>>(`/ai/chat/conversations/${conversationId}`, { title })
    return data.data.conversation
  },
  async deleteConversation(conversationId: number) {
    await apiClient.delete(`/ai/chat/conversations/${conversationId}`)
  },
  async analyzer(params: AnalyzerParams) {
    const { data } = await apiClient.get<ApiResponse<AiAnalyzerResult>>('/ai/analyzer', { params })
    return data.data
  },
  async reportSummary(type: AiReportResult['reportType'], date: string) {
    const { data } = await apiClient.get<ApiResponse<AiReportResult>>('/ai/report-summary', { params: { type, date } })
    return data.data
  },
  async nutrition(question: string) {
    const { data } = await apiClient.post<ApiResponse<AiEducationResult>>('/ai/nutrition', { question })
    return data.data
  },
  async lifestyle(question: string) {
    const { data } = await apiClient.post<ApiResponse<AiEducationResult>>('/ai/lifestyle', { question })
    return data.data
  },
}
