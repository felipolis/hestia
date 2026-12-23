-- Up Migration

-- Who a person is and how they prove it. These tables are read before anyone is signed in,
-- so row security does not apply here: every query names the person it is about.
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  name text NOT NULL,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  terms_accepted_at timestamptz NOT NULL,
  -- Encrypted: the server has to read the seed back to check a code.
  authenticator_secret bytea,
  -- The last 30-second step used, so that no code works twice.
  authenticator_last_step bigint,
  pending_authenticator_secret bytea,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE recovery_codes (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  code_hash bytea NOT NULL,
  PRIMARY KEY (user_id, code_hash)
);

CREATE TABLE passkeys (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  credential_id text NOT NULL UNIQUE,
  public_key bytea NOT NULL,
  counter bigint NOT NULL,
  transports text[] NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
CREATE INDEX ON passkeys (user_id);

CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  token_hash bytea NOT NULL UNIQUE,
  device text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  -- When the person last proved who they are; sensitive changes ask for a recent one.
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX ON sessions (user_id);
CREATE INDEX ON sessions (expires_at);

-- Browsers that already passed the second step once.
CREATE TABLE known_devices (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  token_hash bytea NOT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, token_hash)
);

-- A step waiting for its answer: a code sent by e-mail, an authenticator code or a passkey.
CREATE TABLE tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purpose text NOT NULL CHECK (purpose IN (
    'sign-up', 'sign-in-email', 'sign-in-authenticator', 'password-reset', 'change-email',
    'passkey-sign-in', 'passkey-registration'
  )),
  user_id uuid REFERENCES users ON DELETE CASCADE,
  code_hash bytea,
  attempts smallint NOT NULL DEFAULT 0,
  payload jsonb NOT NULL DEFAULT '{}',
  expires_at timestamptz NOT NULL
);
CREATE INDEX ON tickets (expires_at);

CREATE TABLE rate_limits (
  key text NOT NULL,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL,
  PRIMARY KEY (key, window_start)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON
  users, recovery_codes, passkeys, sessions, known_devices, tickets, rate_limits TO hestia_app;
GRANT SELECT, DELETE ON sessions, known_devices, tickets, rate_limits TO hestia_worker;
