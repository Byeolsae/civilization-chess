CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK(provider IN ('google','discord')),
  subject_hash TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL
);
CREATE TABLE sessions (
  digest TEXT PRIMARY KEY,
  account TEXT NOT NULL REFERENCES accounts(id),
  expires INTEGER NOT NULL
);
CREATE INDEX session_expiry ON sessions(expires);
CREATE TABLE oauth_pending (
  state_hash TEXT PRIMARY KEY,
  browser_hash TEXT NOT NULL,
  provider TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX oauth_expiry ON oauth_pending(expires);
