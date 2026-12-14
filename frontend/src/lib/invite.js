// Invite-only access, local to this installation (no server yet).
// Codes and the admin password are stored only as SHA-256 hashes.
const KEY = 'fm_invite_v1'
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
