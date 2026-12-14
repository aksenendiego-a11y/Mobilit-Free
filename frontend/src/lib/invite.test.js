import { describe, it, expect } from 'vitest'
import { newCode, normalizeCode, codeStatus } from './invite.js'
describe('invite', () => {
  it('gera código FM-XXXX-XXXX', () => expect(newCode()).toMatch(/^FM-[A-Z2-9]{4}-[A-Z2-9]{4}$/))
  it('normaliza e classifica', () => {
    expect(normalizeCode(' fm-abcd-2345 ')).toBe('FM-ABCD-2345')
    expect(codeStatus(null)).toBe('invalid')
    expect(codeStatus({ revoked: true })).toBe('revoked')
    expect(codeStatus({ expires: 1 })).toBe('expired')
    expect(codeStatus({})).toBe('ok')
  })
})
