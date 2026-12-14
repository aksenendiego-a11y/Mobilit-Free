// Free Mobility — online invite validation (Cloudflare Worker + D1).
//
// This is a NEW, separate Worker (free-mobility-invites). It does not touch
// ../worker.js (opengym.ch failover) in any way.
//
// Security model:
// - Invite codes FM-XXXX-XXXX exist in plain text only in the create response.
//   D1 stores SHA-256(CODE_PEPPER || code); CODE_PEPPER is a Worker secret, so
//   a leaked database alone cannot be brute-forced against the code space.
//   The Worker fails closed (503) while CODE_PEPPER is unset.
// - The admin password is stored as PBKDF2-HMAC-SHA256 with a per-admin salt.
//   The first admin is created via POST /admin/setup, gated by the
//   ADMIN_SETUP_TOKEN secret, and only while no admin exists.
// - Admin sessions and per-device tokens are random 32-byte bearer tokens;
//   D1 stores only their SHA-256 hashes.
// - /validate and /admin/login are throttled per (ip, identifier) hash.
//
// Endpoints:
//   GET    /health
//   POST   /admin/setup            {username,password} + x-setup-token header
//   POST   /admin/login            {username,password} -> {token,expiresAt}
//   POST   /admin/logout           (admin bearer)
//   GET    /admin/invites          (admin bearer)
//   POST   /admin/invites          {name,days?,maxDevices?} -> {id,code,...}
//   POST   /admin/invites/:id/revoke
//   POST   /admin/invites/:id/reactivate   {days?} (days extends expiry)
//   DELETE /admin/invites/:id
//   POST   /validate               {code,deviceId} -> {token,expiresAt,graceDays,name}
//   POST   /validate/token         {token,deviceId} -> {ok,expiresAt,graceDays,name}

const DAY = 864e5
const ADMIN_SESSION_MS = 12 * 3600e3
const DEVICE_TOKEN_MS = 30 * DAY
const PBKDF2_ITERATIONS = 120000
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_RE = /^FM-[A-Z2-9]{4}-[A-Z2-9]{4}$/

const enc = new TextEncoder()
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
const sha256 = async text => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)))
const randomHex = bytes => hex(crypto.getRandomValues(new Uint8Array(bytes)).buffer)
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const randomToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)))

// Constant-time compare for equal-length hex strings (hashes).
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function pbkdf2(password, saltHex, iterations) {
  const salt = Uint8Array.from(saltHex.match(/../g).map(h => parseInt(h, 16)))
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
  return hex(bits)
}

export const normalizeCode = c => (c || '').trim().toUpperCase()
export function newCode() {
  const part = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
  return `FM-${part()}-${part()}`
}
export const inviteStatus = (inv, now = Date.now()) =>
  !inv ? 'invalid' : inv.revoked_at ? 'revoked' : inv.expires_at && inv.expires_at < now ? 'expired' : 'ok'

function cors(env) {
  return {
    'access-control-allow-origin': env.ALLOWED_ORIGIN || '*',
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
    'access-control-allow-headers': 'authorization,content-type,x-setup-token',
    'access-control-max-age': '86400',
  }
}
const json = (env, body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(env) } })
const err = (env, status, error, extra = {}) => json(env, { ok: false, error, ...extra }, status)

async function readBody(request) {
  const text = await request.text()
  if (text.length > 16384) throw new Error('too_large')
  if (!text) return {}
  const body = JSON.parse(text)
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('bad_body')
  return body
}

// Fixed-window throttle: returns true when the caller is over the limit.
async function throttled(env, scope, request, identifier, limit = 10, windowMs = 15 * 60e3, now = Date.now()) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown'
  const key = await sha256(`${scope}:${ip}:${identifier}`)
  const row = await env.DB.prepare('SELECT window_start, count FROM attempts WHERE key_hash = ?').bind(key).first()
  if (!row || now - row.window_start >= windowMs) {
    await env.DB.prepare('INSERT INTO attempts (key_hash, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key_hash) DO UPDATE SET window_start = excluded.window_start, count = 1')
      .bind(key, now).run()
    return false
  }
  await env.DB.prepare('UPDATE attempts SET count = count + 1 WHERE key_hash = ?').bind(key).run()
  return row.count >= limit
}

async function requireAdmin(env, request, now) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return null
  const row = await env.DB.prepare(
    'SELECT a.id AS id, a.username AS username, s.expires_at AS expires_at FROM admin_sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ?',
  ).bind(await sha256(token)).first()
  if (!row || row.expires_at < now) return null
  return row
}

const publicInvite = (inv, now) => ({
  id: inv.id,
  name: inv.name,
  status: inviteStatus(inv, now),
  maxDevices: inv.max_devices,
  devices: inv.devices ?? 0,
  createdAt: inv.created_at,
  expiresAt: inv.expires_at,
  revokedAt: inv.revoked_at,
  lastValidatedAt: inv.last_validated_at,
})

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, '') || '/'
    const method = request.method
    const now = Date.now()
    const graceDays = Math.max(0, Number(env.GRACE_DAYS) || 7)

    if (method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env) })
    if (!env.DB) return err(env, 503, 'not_configured', { detail: 'D1 binding DB missing' })

    try {
      if (method === 'GET' && (path === '/health' || path === '/')) {
        return json(env, { ok: true, service: 'free-mobility-invites', graceDays, pepperConfigured: !!env.CODE_PEPPER })
      }

      // Everything below needs the pepper: without it codes could be
      // brute-forced from a leaked database, so fail closed.
      if (!env.CODE_PEPPER) return err(env, 503, 'not_configured', { detail: 'CODE_PEPPER secret missing' })

      let body = {}
      if (method === 'POST' || method === 'DELETE') {
        try { body = await readBody(request) } catch { return err(env, 400, 'bad_request') }
      }

      // ---- admin setup (first admin only) ----
      if (method === 'POST' && path === '/admin/setup') {
        if (!env.ADMIN_SETUP_TOKEN) return err(env, 503, 'not_configured', { detail: 'ADMIN_SETUP_TOKEN secret missing' })
        const given = request.headers.get('x-setup-token') || ''
        if (!safeEqual(await sha256(given), await sha256(env.ADMIN_SETUP_TOKEN))) return err(env, 403, 'forbidden')
        const existing = await env.DB.prepare('SELECT COUNT(*) AS n FROM admins').first()
        if (existing.n > 0) return err(env, 409, 'admin_exists')
        const username = String(body.username || '').trim().toLowerCase()
        const password = String(body.password || '')
        if (!/^[a-z0-9._-]{3,40}$/.test(username)) return err(env, 400, 'bad_username')
        if (password.length < 10) return err(env, 400, 'password_too_short', { detail: 'minimum 10 characters' })
        const salt = randomHex(16)
        await env.DB.prepare('INSERT INTO admins (id, username, pass_hash, pass_salt, pass_iterations, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(randomHex(16), username, await pbkdf2(password, salt, PBKDF2_ITERATIONS), salt, PBKDF2_ITERATIONS, now).run()
        return json(env, { ok: true, username }, 201)
      }

      // ---- admin login / logout ----
      if (method === 'POST' && path === '/admin/login') {
        const username = String(body.username || '').trim().toLowerCase()
        const password = String(body.password || '')
        if (await throttled(env, 'admin-login', request, username, 10, 15 * 60e3, now)) return err(env, 429, 'rate_limited')
        const admin = await env.DB.prepare('SELECT * FROM admins WHERE username = ?').bind(username).first()
        // Hash even when the user does not exist, so timing does not reveal it.
        const candidate = await pbkdf2(password, admin?.pass_salt || '00'.repeat(16), admin?.pass_iterations || PBKDF2_ITERATIONS)
        if (!admin || !safeEqual(candidate, admin.pass_hash)) return err(env, 401, 'invalid_credentials')
        const token = randomToken()
        const expiresAt = now + ADMIN_SESSION_MS
        await env.DB.prepare('INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
          .bind(await sha256(token), admin.id, now, expiresAt).run()
        return json(env, { ok: true, token, expiresAt, username })
      }

      // ---- guest validation ----
      if (method === 'POST' && path === '/validate') {
        const code = normalizeCode(body.code)
        const deviceId = String(body.deviceId || '')
        if (!CODE_RE.test(code) || deviceId.length < 8 || deviceId.length > 128) return err(env, 400, 'bad_request')
        if (await throttled(env, 'validate', request, await sha256(code), 20, 15 * 60e3, now)) return err(env, 429, 'rate_limited')
        const inv = await env.DB.prepare('SELECT * FROM invites WHERE code_hash = ?')
          .bind(await sha256(env.CODE_PEPPER + code)).first()
        const status = inviteStatus(inv, now)
        if (status !== 'ok') return err(env, status === 'invalid' ? 404 : 403, status)
        const deviceHash = await sha256(deviceId)
        const device = await env.DB.prepare('SELECT * FROM devices WHERE invite_id = ? AND device_hash = ?')
          .bind(inv.id, deviceHash).first()
        if (!device) {
          const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM devices WHERE invite_id = ?').bind(inv.id).first()
          if (count.n >= inv.max_devices) return err(env, 403, 'device_limit', { maxDevices: inv.max_devices })
        }
        const token = randomToken()
        const expiresAt = Math.min(now + DEVICE_TOKEN_MS, inv.expires_at || Infinity)
        if (device) {
          await env.DB.prepare('UPDATE devices SET token_hash = ?, last_seen_at = ?, expires_at = ? WHERE id = ?')
            .bind(await sha256(token), now, expiresAt, device.id).run()
        } else {
          await env.DB.prepare('INSERT INTO devices (id, invite_id, device_hash, token_hash, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .bind(randomHex(16), inv.id, deviceHash, await sha256(token), now, now, expiresAt).run()
        }
        await env.DB.prepare('UPDATE invites SET last_validated_at = ? WHERE id = ?').bind(now, inv.id).run()
        return json(env, { ok: true, token, expiresAt, graceDays, name: inv.name, inviteExpiresAt: inv.expires_at })
      }

      if (method === 'POST' && path === '/validate/token') {
        const token = String(body.token || '')
        const deviceId = String(body.deviceId || '')
        if (!token || deviceId.length < 8) return err(env, 400, 'bad_request')
        const row = await env.DB.prepare(
          `SELECT d.id AS device_id, d.expires_at AS device_expires_at, d.device_hash AS device_hash,
                  i.id AS invite_id, i.name AS name, i.expires_at AS expires_at, i.revoked_at AS revoked_at
             FROM devices d JOIN invites i ON i.id = d.invite_id WHERE d.token_hash = ?`,
        ).bind(await sha256(token)).first()
        if (!row || !safeEqual(row.device_hash, await sha256(deviceId))) return err(env, 401, 'invalid_token')
        const status = inviteStatus(row, now)
        if (status !== 'ok' || row.device_expires_at < now) {
          if (status !== 'ok') await env.DB.prepare('DELETE FROM devices WHERE id = ?').bind(row.device_id).run()
          return err(env, 403, status === 'ok' ? 'token_expired' : status)
        }
        await env.DB.prepare('UPDATE devices SET last_seen_at = ? WHERE id = ?').bind(now, row.device_id).run()
        await env.DB.prepare('UPDATE invites SET last_validated_at = ? WHERE id = ?').bind(now, row.invite_id).run()
        return json(env, { ok: true, expiresAt: row.device_expires_at, graceDays, name: row.name, inviteExpiresAt: row.expires_at })
      }

      // ---- admin-only invite CRUD ----
      if (path === '/admin/logout' || path.startsWith('/admin/invites')) {
        const admin = await requireAdmin(env, request, now)
        if (!admin) return err(env, 401, 'unauthorized')

        if (method === 'POST' && path === '/admin/logout') {
          const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
          await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await sha256(token)).run()
          return json(env, { ok: true })
        }
        if (method === 'GET' && path === '/admin/invites') {
          const { results } = await env.DB.prepare(
            `SELECT i.*, (SELECT COUNT(*) FROM devices d WHERE d.invite_id = i.id) AS devices
               FROM invites i ORDER BY i.created_at DESC`,
          ).all()
          return json(env, { ok: true, invites: results.map(i => publicInvite(i, now)) })
        }
        if (method === 'POST' && path === '/admin/invites') {
          const name = String(body.name || '').trim().slice(0, 80) || 'Convidado'
          const days = body.days == null ? null : Number(body.days)
          if (days != null && (!Number.isFinite(days) || days <= 0 || days > 3650)) return err(env, 400, 'bad_days')
          const maxDevices = body.maxDevices == null ? 3 : Math.trunc(Number(body.maxDevices))
          if (!(maxDevices >= 1 && maxDevices <= 20)) return err(env, 400, 'bad_max_devices')
          const code = newCode()
          const id = randomHex(16)
          const expiresAt = days ? now + days * DAY : null
          await env.DB.prepare('INSERT INTO invites (id, code_hash, name, max_devices, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
            .bind(id, await sha256(env.CODE_PEPPER + code), name, maxDevices, now, expiresAt).run()
          // The plain code is returned exactly once, here.
          return json(env, { ok: true, id, code, name, maxDevices, expiresAt }, 201)
        }
        const m = path.match(/^\/admin\/invites\/([a-f0-9]{32})(\/(revoke|reactivate))?$/)
        if (m) {
          const [, id, , action] = m
          const inv = await env.DB.prepare('SELECT * FROM invites WHERE id = ?').bind(id).first()
          if (!inv) return err(env, 404, 'not_found')
          if (method === 'POST' && action === 'revoke') {
            await env.DB.prepare('UPDATE invites SET revoked_at = ? WHERE id = ?').bind(now, id).run()
            await env.DB.prepare('DELETE FROM devices WHERE invite_id = ?').bind(id).run()
          } else if (method === 'POST' && action === 'reactivate') {
            const days = body.days == null ? null : Number(body.days)
            if (days != null && (!Number.isFinite(days) || days <= 0 || days > 3650)) return err(env, 400, 'bad_days')
            const expiresAt = days ? now + days * DAY : inv.expires_at
            await env.DB.prepare('UPDATE invites SET revoked_at = NULL, expires_at = ? WHERE id = ?').bind(expiresAt, id).run()
          } else if (method === 'DELETE' && !action) {
            await env.DB.prepare('DELETE FROM devices WHERE invite_id = ?').bind(id).run()
            await env.DB.prepare('DELETE FROM invites WHERE id = ?').bind(id).run()
            return json(env, { ok: true, deleted: id })
          } else {
            return err(env, 405, 'method_not_allowed')
          }
          const updated = await env.DB.prepare('SELECT * FROM invites WHERE id = ?').bind(id).first()
          return json(env, { ok: true, invite: publicInvite(updated, now) })
        }
        return err(env, 404, 'not_found')
      }

      return err(env, 404, 'not_found')
    } catch (e) {
      console.error('invites worker error', e)
      return err(env, 500, 'internal_error')
    }
  },
}
