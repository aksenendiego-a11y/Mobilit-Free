// Invite-only access.
//
// Two modes, decided at build time:
// - Local (default, as in 1.5.8): codes and the admin password live only in
//   this installation, stored as SHA-256 hashes. No server involved.
// - Online: when the build sets VITE_INVITE_API_URL to the deployed
//   free-mobility-invites Worker (cloudflare/invites/), codes are validated
//   against D1, the admin logs in on the server, and each device keeps a
//   token that is revalidated on open. Offline, a device keeps working for
//   a grace period (default 7 days, the API's value wins) after its last
//   successful online validation; a revocation takes effect on the next
//   online open.
//
// Until Diego deploys the Worker and builds with the real URL, the app stays
// in local mode — nothing here pretends to be online without that URL.
const KEY = 'fm_invite_v1'
const DEVICE_KEY = 'fm_device_id_v1'

const rawApiUrl = (import.meta.env?.VITE_INVITE_API_URL || '').trim().replace(/\/+$/, '')
export const INVITE_API_URL = /SEU-WORKER|sua-conta|example\.|REPLACE/i.test(rawApiUrl) ? '' : rawApiUrl
export const INVITE_ONLINE = !!INVITE_API_URL
export const DEFAULT_GRACE_DAYS = 7

export const loadInvite = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
export const saveInvite = s => localStorage.setItem(KEY, JSON.stringify(s))
export async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}
export const newCode = () => {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const part = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => abc[b % abc.length]).join('')
  return `FM-${part()}-${part()}`
}
export const normalizeCode = c => (c || '').trim().toUpperCase()
export function codeStatus(inv, now = Date.now()) {
  if (!inv) return 'invalid'
  if (inv.revoked) return 'revoked'
  if (inv.expires && inv.expires < now) return 'expired'
  return 'ok'
}

export function deviceId() {
  let id = null
  try { id = localStorage.getItem(DEVICE_KEY) } catch { /* private mode */ }
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('')
    try { localStorage.setItem(DEVICE_KEY, id) } catch { /* keep in memory only */ }
  }
  return id
}

// True when a previously validated online device may open the app right now:
// inside the offline grace window and before the invite/token expiry.
export function onlineGraceOk(state = loadInvite(), now = Date.now()) {
  const o = state.online
  if (!o?.token || !o.lastOkAt) return false
  const graceMs = (o.graceDays ?? DEFAULT_GRACE_DAYS) * 864e5
  if (now - o.lastOkAt > graceMs) return false
  if (o.expiresAt && now > o.expiresAt) return false
  if (o.inviteExpiresAt && now > o.inviteExpiresAt) return false
  return true
}

export function inviteUnlocked(state = loadInvite(), now = Date.now()) {
  if (INVITE_ONLINE) {
    if (state.adminOnline?.token && state.adminOnline.expiresAt > now) return true
    return onlineGraceOk(state, now)
  }
  if (!state.session) return false
  if (state.session === 'admin') return !!state.adminHash
  const inv = (state.invites || []).find(i => i.hash === state.session)
  return codeStatus(inv, now) === 'ok'
}

async function api(path, { method = 'POST', body, token, fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetchImpl(INVITE_API_URL + path, {
      method,
      signal: ctl.signal,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body == null ? undefined : JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    return { status: res.status, ...data }
  } finally {
    clearTimeout(timer)
  }
}

// Guest: validate a typed code online and persist the device token.
export async function onlineValidateCode(code, fetchImpl) {
  let r
  try {
    r = await api('/validate', { body: { code: normalizeCode(code), deviceId: deviceId() }, fetchImpl })
  } catch { return { ok: false, error: 'network' } }
  if (!r.ok) return { ok: false, error: r.error || 'invalid', status: r.status }
  saveInvite({
    ...loadInvite(),
    online: {
      token: r.token,
      name: r.name || null,
      expiresAt: r.expiresAt || null,
      inviteExpiresAt: r.inviteExpiresAt || null,
      graceDays: r.graceDays ?? DEFAULT_GRACE_DAYS,
      lastOkAt: Date.now(),
    },
  })
  return { ok: true, name: r.name }
}

// Revalidate the stored device token on app open. Definitive refusal
// (revoked/expired/invalid) clears the session; network errors keep it and
// the offline grace decides.
export async function onlineRevalidate(fetchImpl) {
  const s = loadInvite()
  if (!s.online?.token) return { ok: false, error: 'no_session' }
  let r
  try {
    r = await api('/validate/token', { body: { token: s.online.token, deviceId: deviceId() }, fetchImpl })
  } catch { return { ok: false, error: 'network' } }
  if (r.ok) {
    saveInvite({
      ...loadInvite(),
      online: {
        ...s.online,
        expiresAt: r.expiresAt || s.online.expiresAt,
        inviteExpiresAt: r.inviteExpiresAt ?? s.online.inviteExpiresAt,
        graceDays: r.graceDays ?? s.online.graceDays ?? DEFAULT_GRACE_DAYS,
        lastOkAt: Date.now(),
      },
    })
    return { ok: true }
  }
  if (['revoked', 'expired', 'invalid_token', 'token_expired'].includes(r.error)) {
    const cur = loadInvite()
    delete cur.online
    saveInvite(cur)
    return { ok: false, error: r.error, definitive: true }
  }
  return { ok: false, error: r.error || 'unknown' }
}

// ---- online admin ----
export async function onlineAdminLogin(username, password, fetchImpl) {
  let r
  try {
    r = await api('/admin/login', { body: { username: username.trim().toLowerCase(), password }, fetchImpl })
  } catch { return { ok: false, error: 'network' } }
  if (!r.ok) return { ok: false, error: r.error || 'invalid_credentials' }
  saveInvite({ ...loadInvite(), adminOnline: { token: r.token, username: r.username, expiresAt: r.expiresAt } })
  return { ok: true }
}

export function onlineAdminSession(state = loadInvite(), now = Date.now()) {
  const a = state.adminOnline
  return a?.token && a.expiresAt > now ? a : null
}

async function adminApi(path, opts = {}) {
  const session = onlineAdminSession()
  if (!session) return { ok: false, error: 'unauthorized' }
  try {
    const r = await api(path, { ...opts, token: session.token })
    if (r.status === 401) {
      const cur = loadInvite()
      delete cur.adminOnline
      saveInvite(cur)
    }
    return r
  } catch { return { ok: false, error: 'network' } }
}

export const onlineListInvites = fetchImpl => adminApi('/admin/invites', { method: 'GET', fetchImpl })
export const onlineCreateInvite = ({ name, days, maxDevices }, fetchImpl) =>
  adminApi('/admin/invites', { body: { name, days: days || null, maxDevices }, fetchImpl })
export const onlineRevokeInvite = (id, fetchImpl) => adminApi(`/admin/invites/${id}/revoke`, { body: {}, fetchImpl })
export const onlineReactivateInvite = (id, days, fetchImpl) =>
  adminApi(`/admin/invites/${id}/reactivate`, { body: days ? { days } : {}, fetchImpl })
export const onlineDeleteInvite = (id, fetchImpl) => adminApi(`/admin/invites/${id}`, { method: 'DELETE', fetchImpl })
export async function onlineAdminLogout(fetchImpl) {
  await adminApi('/admin/logout', { body: {}, fetchImpl })
  const cur = loadInvite()
  delete cur.adminOnline
  saveInvite(cur)
}
