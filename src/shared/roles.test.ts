import { describe, expect, it } from 'vitest'
import { hasRole, isAdmin } from './roles'

describe('roles', () => {
  it('detects a single role', () => {
    expect(isAdmin('admin')).toBe(true)
    expect(isAdmin('user')).toBe(false)
  })

  it('handles comma separated roles with whitespace', () => {
    expect(hasRole('user, admin', 'admin')).toBe(true)
  })

  it('treats empty values as no role', () => {
    expect(isAdmin(null)).toBe(false)
    expect(isAdmin(undefined)).toBe(false)
    expect(isAdmin('')).toBe(false)
  })
})
