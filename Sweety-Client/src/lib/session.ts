const TOKEN_KEY = 'sweety.accessToken'
const EXPIRY_KEY = 'sweety.expiresAt'

export const session = {
  getToken() {
    const token = localStorage.getItem(TOKEN_KEY)
    const expiresAt = localStorage.getItem(EXPIRY_KEY)

    if (!token || !expiresAt || Date.parse(expiresAt) <= Date.now()) {
      this.clear()
      return null
    }

    return token
  },
  save(token: string, expiresAt: string) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(EXPIRY_KEY, expiresAt)
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EXPIRY_KEY)
  },
}
