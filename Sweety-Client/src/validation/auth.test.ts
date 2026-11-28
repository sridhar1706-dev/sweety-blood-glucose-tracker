import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchema } from './auth'

describe('authentication validation', () => {
  it('accepts a valid login', () => {
    expect(loginSchema.safeParse({ email: 'demo@sweety.local', password: 'DemoPass123!' }).success).toBe(true)
  })

  it('rejects mismatched registration passwords', () => {
    const result = registerSchema.safeParse({ name: 'Demo User', email: 'demo@sweety.local', password: 'DemoPass123!', confirmPassword: 'Different123!' })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(['confirmPassword'])
  })
})
