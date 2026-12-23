-- Up Migration

-- Ending a session from the list also stops trusting the browser it was opened in.
ALTER TABLE sessions ADD COLUMN device_token_hash bytea;

-- The whole first date, not only its day: a card purchase falls in a month before its bill.
ALTER TABLE series ADD COLUMN first_date date;
UPDATE series SET first_date = entries.date
  FROM entries WHERE entries.series_id = series.id AND entries.occurrence = 0;
ALTER TABLE series DROP COLUMN day;

-- Imports already done, under the id the browser gave each one: sending one again adds nothing.
CREATE TABLE imports (
  home_id uuid NOT NULL REFERENCES homes ON DELETE CASCADE,
  id uuid NOT NULL,
  imported integer NOT NULL,
  PRIMARY KEY (home_id, id)
);
ALTER TABLE imports ENABLE ROW LEVEL SECURITY;
CREATE POLICY own ON imports TO hestia_app
  USING (home_id IN (SELECT home_id FROM home_members));
GRANT SELECT, INSERT ON imports TO hestia_app;
