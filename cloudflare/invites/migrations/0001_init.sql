-- Free Mobility invite validation (D1). Codes, passwords and tokens are stored
-- only as hashes; the plain code is shown to the admin exactly once, at creation.
CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,        -- PBKDF2-HMAC-SHA256, hex
  pass_salt TEXT NOT NULL,        -- hex, 16 random bytes
  pass_iterations INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,    -- SHA-256 of the bearer token, hex
  admin_id TEXT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE, -- SHA-256(CODE_PEPPER || normalized code), hex
  name TEXT NOT NULL,
  max_devices INTEGER NOT NULL DEFAULT 3,
  created_at INTEGER NOT NULL,
  expires_at INTEGER,             -- NULL = no expiry
  revoked_at INTEGER,             -- NULL = active
  last_validated_at INTEGER
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  device_hash TEXT NOT NULL,      -- SHA-256 of the app-generated device id, hex
  token_hash TEXT NOT NULL UNIQUE,-- SHA-256 of the device token, hex
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  UNIQUE (invite_id, device_hash)
);

-- Fixed-window throttling for /validate and /admin/login, keyed by a hash of
-- (scope, ip, identifier) so no raw IP or code is kept.
CREATE TABLE IF NOT EXISTS attempts (
  key_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_devices_invite ON devices(invite_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON admin_sessions(admin_id);
