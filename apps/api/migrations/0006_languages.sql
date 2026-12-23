-- Up Migration

-- Whoever came before Hestia spoke English signed up in Portuguese.
ALTER TABLE users ADD COLUMN locale text NOT NULL DEFAULT 'pt-BR' CHECK (locale IN ('en', 'pt-BR'));
ALTER TABLE users ALTER COLUMN locale DROP DEFAULT;

-- Devices were kept in Portuguese; the names of the browser and of the system are enough.
UPDATE sessions SET device = CASE device
  WHEN 'Aparelho desconhecido' THEN ''
  ELSE regexp_replace(device, ' (em|no) ', ' · ')
END;
