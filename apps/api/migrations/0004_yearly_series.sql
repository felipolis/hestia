-- Up Migration

-- What comes back once a year, like a car tax. Its occurrences count years after the start.
ALTER TABLE series DROP CONSTRAINT series_kind_check;
ALTER TABLE series ADD CONSTRAINT series_kind_check
  CHECK (kind IN ('monthly', 'yearly', 'installments'));
