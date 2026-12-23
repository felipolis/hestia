-- Up Migration

ALTER TABLE homes
  ADD COLUMN currency text NOT NULL DEFAULT 'BRL' CHECK (currency IN ('BRL', 'USD', 'EUR'));
