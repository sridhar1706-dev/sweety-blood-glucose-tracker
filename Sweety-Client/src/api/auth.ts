import { apiClient } from './client'
import type {
  ApiResponse,
  AuthSession,
  LoginInput,
  RegisterInput,
  User,
} from '../types/api'

export const authApi = {
  async login(input: LoginInput) {
    const { data } = await apiClient.post<ApiResponse<AuthSession>>('/auth/login', input)
    return data.data
  },
  async register(input: RegisterInput) {
    const { data } = await apiClient.post<ApiResponse<{ user: User }>>('/auth/register', input)
    return data.data.user
  },
  async me() {
    const { data } = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me')
    return data.data.user
  },
  async logout(token?: string) {
    await apiClient.post(
      '/auth/logout',
      undefined,
      token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    )
  },
}
