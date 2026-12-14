// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest'
import {
  newCode, normalizeCode, codeStatus, INVITE_ONLINE, inviteUnlocked,
  onlineGraceOk, onlineValidateCode, onlineRevalidate, loadInvite, saveInvite,
} from './invite.js'

const DAY = 864e5
const fakeFetch = (status, data) => async () => ({ status, json: async () => data })

describe('invite', () => {
  beforeEach(() => localStorage.clear())

  it('gera código FM-XXXX-XXXX', () => expect(newCode()).toMatch(/^FM-[A-Z2-9]{4}-[A-Z2-9]{4}$/))
  it('normaliza e classifica', () => {
    expect(normalizeCode(' fm-abcd-2345 ')).toBe('FM-ABCD-2345')
    expect(codeStatus(null)).toBe('invalid')
    expect(codeStatus({ revoked: true })).toBe('revoked')
    expect(codeStatus({ expires: 1 })).toBe('expired')
    expect(codeStatus({})).toBe('ok')
  })

  it('sem VITE_INVITE_API_URL fica local, como na 1.5.8', () => {
    expect(INVITE_ONLINE).toBe(false)
    expect(inviteUnlocked({})).toBe(false)
    expect(inviteUnlocked({ session: 'admin', adminHash: 'x' })).toBe(true)
    expect(inviteUnlocked({ session: 'h', invites: [{ hash: 'h' }] })).toBe(true)
    expect(inviteUnlocked({ session: 'h', invites: [{ hash: 'h', revoked: true }] })).toBe(false)
  })

  it('carência offline: 7 dias desde a última validação, respeitando validade', () => {
    const now = Date.now()
    const base = { token: 't', lastOkAt: now - 6 * DAY, graceDays: 7 }
    expect(onlineGraceOk({ online: base }, now)).toBe(true)
    expect(onlineGraceOk({ online: { ...base, lastOkAt: now - 8 * DAY } }, now)).toBe(false)
    expect(onlineGraceOk({ online: { ...base, inviteExpiresAt: now - 1 } }, now)).toBe(false)
    expect(onlineGraceOk({ online: { ...base, expiresAt: now - 1 } }, now)).toBe(false)
    expect(onlineGraceOk({}, now)).toBe(false)
  })

  it('valida código online, guarda token do aparelho e carência', async () => {
    const r = await onlineValidateCode(' fm-abcd-2345 ', fakeFetch(200, {
      ok: true, token: 'tok', name: 'Maria', graceDays: 7, expiresAt: Date.now() + DAY, inviteExpiresAt: null,
    }))
    expect(r.ok).toBe(true)
    const s = loadInvite()
    expect(s.online.token).toBe('tok')
    expect(s.online.graceDays).toBe(7)
    expect(onlineGraceOk(s)).toBe(true)
  })

  it('código revogado/expirado e rede fora do ar têm erros distintos', async () => {
    expect((await onlineValidateCode('FM-ABCD-2345', fakeFetch(403, { ok: false, error: 'revoked' }))).error).toBe('revoked')
    expect((await onlineValidateCode('FM-ABCD-2345', async () => { throw new Error('offline') })).error).toBe('network')
    expect(loadInvite().online).toBeUndefined()
  })

  it('revalidação: ok renova carência, revogação limpa sessão, rede mantém', async () => {
    saveInvite({ online: { token: 'tok', lastOkAt: Date.now() - 6 * DAY, graceDays: 7 } })
    expect((await onlineRevalidate(async () => { throw new Error('offline') })).error).toBe('network')
    expect(loadInvite().online.token).toBe('tok')

    expect((await onlineRevalidate(fakeFetch(200, { ok: true, graceDays: 7, expiresAt: Date.now() + DAY }))).ok).toBe(true)
    expect(Date.now() - loadInvite().online.lastOkAt).toBeLessThan(5000)

    const r = await onlineRevalidate(fakeFetch(403, { ok: false, error: 'revoked' }))
    expect(r.definitive).toBe(true)
    expect(loadInvite().online).toBeUndefined()
  })
})
