-- Up Migration

-- A home holds the money of one control. Today it has one person; the members table is what
-- will let two people share it without moving any data.
CREATE TABLE homes (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  opening_balance bigint NOT NULL DEFAULT 0,
  onboarded_at timestamptz
);

CREATE TABLE home_members (
  home_id uuid NOT NULL REFERENCES homes ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  PRIMARY KEY (user_id, home_id)
);
CREATE INDEX ON home_members (home_id);

CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  home_id uuid NOT NULL REFERENCES homes ON DELETE CASCADE,
  direction text NOT NULL CHECK (direction IN ('income', 'expense')),
  name text NOT NULL,
  icon text NOT NULL,
  color text NOT NULL,
  archived boolean NOT NULL DEFAULT false,
  UNIQUE (home_id, id)
);
CREATE UNIQUE INDEX categories_name ON categories (home_id, direction, lower(name));

CREATE TABLE payment_methods (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  home_id uuid NOT NULL REFERENCES homes ON DELETE CASCADE,
  kind text NOT NULL
    CHECK (kind IN ('credit_card', 'pix', 'boleto', 'debit', 'cash', 'transfer')),
  name text NOT NULL,
  color text NOT NULL,
  closing_day smallint CHECK (closing_day BETWEEN 1 AND 31),
  due_day smallint CHECK (due_day BETWEEN 1 AND 31),
  archived boolean NOT NULL DEFAULT false,
  UNIQUE (home_id, id),
  CHECK ((kind = 'credit_card') = (closing_day IS NOT NULL AND due_day IS NOT NULL))
);
CREATE UNIQUE INDEX payment_methods_name ON payment_methods (home_id, lower(name));

-- What repeats: a monthly entry or a purchase in installments. Its entries are ordinary rows of
-- the entries table, one a month, so each can be changed without touching the others.
CREATE TABLE series (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  home_id uuid NOT NULL REFERENCES homes ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('monthly', 'installments')),
  direction text NOT NULL CHECK (direction IN ('income', 'expense')),
  description text NOT NULL,
  amount bigint NOT NULL CHECK (amount >= 0),
  variable boolean NOT NULL,
  category_id uuid,
  payment_method_id uuid,
  note text NOT NULL,
  start_month text NOT NULL,
  end_month text,
  -- The day of the month its entries carry, when they carry one.
  day smallint,
  installment_count smallint,
  -- The first occurrence not written yet.
  next_occurrence integer NOT NULL,
  UNIQUE (home_id, id),
  -- The home goes in the reference: nobody can point at the category of someone else.
  FOREIGN KEY (home_id, category_id) REFERENCES categories (home_id, id)
    ON DELETE SET NULL (category_id),
  FOREIGN KEY (home_id, payment_method_id) REFERENCES payment_methods (home_id, id)
    ON DELETE SET NULL (payment_method_id)
);

CREATE TABLE entries (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  home_id uuid NOT NULL REFERENCES homes ON DELETE CASCADE,
  direction text NOT NULL CHECK (direction IN ('income', 'expense')),
  description text NOT NULL,
  amount bigint NOT NULL CHECK (amount BETWEEN 0 AND 99999999999),
  month text NOT NULL CHECK (month ~ '^20\d{2}-(0[1-9]|1[0-2])$'),
  date date,
  category_id uuid,
  payment_method_id uuid,
  note text NOT NULL DEFAULT '',
  paid boolean NOT NULL DEFAULT false,
  estimated boolean NOT NULL DEFAULT false,
  series_id uuid,
  -- Its place in the series: months after the start, or the number of the installment.
  occurrence integer,
  CHECK ((series_id IS NULL) = (occurrence IS NULL)),
  FOREIGN KEY (home_id, category_id) REFERENCES categories (home_id, id)
    ON DELETE SET NULL (category_id),
  FOREIGN KEY (home_id, payment_method_id) REFERENCES payment_methods (home_id, id)
    ON DELETE SET NULL (payment_method_id),
  FOREIGN KEY (home_id, series_id) REFERENCES series (home_id, id) ON DELETE CASCADE
);
CREATE INDEX ON entries (home_id, month);
CREATE UNIQUE INDEX entries_occurrence ON entries (series_id, occurrence);

-- Row security: the server says who is asking (app.user_id, for one transaction) and the
-- database itself hides every other home, even from a query that forgot to filter.
ALTER TABLE homes ENABLE ROW LEVEL SECURITY;
ALTER TABLE home_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE series ENABLE ROW LEVEL SECURITY;
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION app_user_id() RETURNS uuid LANGUAGE sql STABLE
  RETURN nullif(current_setting('app.user_id', true), '')::uuid;

CREATE POLICY own ON home_members TO hestia_app USING (user_id = app_user_id());
CREATE POLICY own ON homes TO hestia_app
  USING (id IN (SELECT home_id FROM home_members));
CREATE POLICY own ON categories TO hestia_app
  USING (home_id IN (SELECT home_id FROM home_members));
CREATE POLICY own ON payment_methods TO hestia_app
  USING (home_id IN (SELECT home_id FROM home_members));
CREATE POLICY own ON series TO hestia_app
  USING (home_id IN (SELECT home_id FROM home_members));
CREATE POLICY own ON entries TO hestia_app
  USING (home_id IN (SELECT home_id FROM home_members));

GRANT SELECT, UPDATE ON homes TO hestia_app;
GRANT SELECT ON home_members TO hestia_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories, payment_methods, series, entries TO hestia_app;

-- The only door to a new home, and the only one out: the server cannot join someone else's.
CREATE FUNCTION create_home(owner uuid) RETURNS uuid
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  home uuid;
BEGIN
  INSERT INTO homes DEFAULT VALUES RETURNING id INTO home;
  INSERT INTO home_members (home_id, user_id) VALUES (home, owner);
  RETURN home;
END $$;

-- Deletes the person and the homes nobody else lives in.
CREATE FUNCTION delete_user(person uuid) RETURNS void
  LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
  DELETE FROM homes WHERE id IN (
    SELECT home_id FROM home_members GROUP BY home_id HAVING array_agg(user_id) = ARRAY[person]
  );
  DELETE FROM users WHERE id = person;
$$;

REVOKE EXECUTE ON FUNCTION create_home, delete_user FROM PUBLIC;
GRANT EXECUTE ON FUNCTION create_home, delete_user TO hestia_app;
REVOKE DELETE ON users FROM hestia_app;

-- The nightly job writes the next months of what repeats, for every home.
CREATE POLICY jobs ON series TO hestia_worker USING (true);
CREATE POLICY jobs ON entries TO hestia_worker USING (true);
GRANT SELECT, UPDATE ON series TO hestia_worker;
GRANT SELECT, INSERT ON entries TO hestia_worker;
