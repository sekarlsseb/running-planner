import { describe, expect, it } from 'vitest'
import { hasName, NAME_MAX_LENGTH, validateName } from './profile'

describe('validateName', () => {
  it('trims and accepts a normal name', () => {
    expect(validateName('  Ada  ')).toEqual({ ok: true, name: 'Ada' })
  })

  it.each([[''], ['   '], [undefined], [42]])('rejects %j', (input) => {
    expect(validateName(input)).toEqual({ ok: false, error: 'Enter a name.' })
  })

  it('rejects names that are too long', () => {
    expect(validateName('a'.repeat(NAME_MAX_LENGTH)).ok).toBe(true)
    expect(validateName('a'.repeat(NAME_MAX_LENGTH + 1))).toMatchObject({ ok: false })
  })
})

describe('hasName', () => {
  it('is false for empty or blank names', () => {
    expect(hasName('')).toBe(false)
    expect(hasName('  ')).toBe(false)
    expect(hasName(null)).toBe(false)
    expect(hasName('Ada')).toBe(true)
  })
})
