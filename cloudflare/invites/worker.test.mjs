// node --test cloudflare/invites/worker.test.mjs
// Real SQL through Node's built-in SQLite, adapted to the D1 interface the
// Worker uses (prepare/bind/first/run/all) — no miniflare, no network.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import worker from './worker.js'

function d1() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./migrations/0001_init.sql', import.meta.url), 'utf8'))
  return {
    prepare(sql) {
      const stmt = db.prepare(sql)
      let args = []
      const api = {
        bind(...a) { args = a; return api },
        async first() { return stmt.get(...args) ?? null },
        async run() { stmt.run(...args); return { success: true } },
        async all() { return { results: stmt.all(...args) } },
      }
      return api
    },
    _db: db,
  }
}

function rig(envExtra = {}) {
  const env = { DB: d1(), CODE_PEPPER: 'test-pepper', ADMIN_SETUP_TOKEN: 'setup-secret', GRACE_DAYS: '7', ...envExtra }
  const call = async (method, path, body, headers = {}) => {
    const res = await worker.fetch(new Request(`https://invites.test${path}`, {
      method,
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9', ...headers },
      body: body == null ? undefined : JSON.stringify(body),
    }), env)
    return { status: res.status, body: await res.json().catch(() => null) }
  }
  return { env, call }
}

async function adminRig() {
  const r = rig()
  const setup = await r.call('POST', '/admin/setup', { username: 'diego', password: 'senha-de-teste-123' }, { 'x-setup-token': 'setup-secret' })
  assert.equal(setup.status, 201)
  const login = await r.call('POST', '/admin/login', { username: 'diego', password: 'senha-de-teste-123' })
  assert.equal(login.status, 200)
  return { ...r, auth: { authorization: `Bearer ${login.body.token}` } }
}

test('health + fail-closed without pepper', async () => {
  const { call } = rig({ CODE_PEPPER: undefined })
  assert.equal((await call('GET', '/health')).body.pepperConfigured, false)
  const v = await call('POST', '/validate', { code: 'FM-ABCD-2345', deviceId: 'device-123456' })
  assert.equal(v.status, 503)
})

test('setup needs the secret, runs once, enforces password length', async () => {
  const { call } = rig()
  assert.equal((await call('POST', '/admin/setup', { username: 'diego', password: 'senha-de-teste-123' })).status, 403)
  assert.equal((await call('POST', '/admin/setup', { username: 'diego', password: 'curta' }, { 'x-setup-token': 'setup-secret' })).status, 400)
  assert.equal((await call('POST', '/admin/setup', { username: 'diego', password: 'senha-de-teste-123' }, { 'x-setup-token': 'setup-secret' })).status, 201)
  assert.equal((await call('POST', '/admin/setup', { username: 'outro', password: 'senha-de-teste-123' }, { 'x-setup-token': 'setup-secret' })).status, 409)
})

test('login rejects wrong password and unknown user alike', async () => {
  const { call } = await adminRig()
  assert.equal((await call('POST', '/admin/login', { username: 'diego', password: 'errada-errada' })).status, 401)
  assert.equal((await call('POST', '/admin/login', { username: 'ninguem', password: 'senha-de-teste-123' })).status, 401)
})

test('invite CRUD + validate + revoke + reactivate, code stored only as hash', async () => {
  const { env, call, auth } = await adminRig()
  assert.equal((await call('GET', '/admin/invites')).status, 401)

  const created = await call('POST', '/admin/invites', { name: 'Maria', days: 30, maxDevices: 1 }, auth)
  assert.equal(created.status, 201)
  assert.match(created.body.code, /^FM-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
  const row = env.DB._db.prepare('SELECT * FROM invites').get()
  assert.ok(!JSON.stringify(row).includes(created.body.code), 'plain code must not be in D1')

  const list = await call('GET', '/admin/invites', null, auth)
  assert.equal(list.body.invites[0].status, 'ok')
  assert.ok(!('code' in list.body.invites[0]) && !('code_hash' in list.body.invites[0]))

  // wrong code, then right code (case-insensitive), then device limit
  assert.equal((await call('POST', '/validate', { code: 'FM-AAAA-AAAA', deviceId: 'device-aaaa-1' })).status, 404)
  const ok = await call('POST', '/validate', { code: created.body.code.toLowerCase(), deviceId: 'device-aaaa-1' })
  assert.equal(ok.status, 200)
  assert.equal(ok.body.graceDays, 7)
  assert.ok(ok.body.token.length >= 32)
  assert.equal((await call('POST', '/validate', { code: created.body.code, deviceId: 'device-bbbb-2' })).body.error, 'device_limit')

  // token revalidation is bound to the same device
  assert.equal((await call('POST', '/validate/token', { token: ok.body.token, deviceId: 'device-aaaa-1' })).status, 200)
  assert.equal((await call('POST', '/validate/token', { token: ok.body.token, deviceId: 'device-bbbb-2' })).status, 401)

  // revoke kills the device token immediately on next online check
  assert.equal((await call('POST', `/admin/invites/${created.body.id}/revoke`, {}, auth)).body.invite.status, 'revoked')
  assert.equal((await call('POST', '/validate/token', { token: ok.body.token, deviceId: 'device-aaaa-1' })).status, 401)
  assert.equal((await call('POST', '/validate', { code: created.body.code, deviceId: 'device-aaaa-1' })).body.error, 'revoked')

  // reactivate: same code works again on a fresh device slot
  assert.equal((await call('POST', `/admin/invites/${created.body.id}/reactivate`, { days: 90 }, auth)).body.invite.status, 'ok')
  assert.equal((await call('POST', '/validate', { code: created.body.code, deviceId: 'device-aaaa-1' })).status, 200)

  assert.equal((await call('DELETE', `/admin/invites/${created.body.id}`, null, auth)).status, 200)
  assert.equal((await call('POST', '/validate', { code: created.body.code, deviceId: 'device-aaaa-1' })).status, 404)
})

test('expired invite is refused; logout kills the admin session', async () => {
  const { env, call, auth } = await adminRig()
  const created = await call('POST', '/admin/invites', { name: 'João', days: 1 }, auth)
  env.DB._db.prepare('UPDATE invites SET expires_at = ?').run(Date.now() - 1000)
  assert.equal((await call('POST', '/validate', { code: created.body.code, deviceId: 'device-cccc-3' })).body.error, 'expired')
  assert.equal((await call('POST', '/admin/logout', {}, auth)).status, 200)
  assert.equal((await call('GET', '/admin/invites', null, auth)).status, 401)
})

test('CORS preflight and unknown routes', async () => {
  const { env, call } = rig()
  const pre = await worker.fetch(new Request('https://invites.test/validate', { method: 'OPTIONS' }), env)
  assert.equal(pre.status, 204)
  assert.equal((await call('GET', '/nada')).status, 404)
})
