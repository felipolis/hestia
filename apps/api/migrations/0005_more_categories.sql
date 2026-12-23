-- Up Migration

-- The homes made before these categories came with the house get them too.
INSERT INTO categories (home_id, direction, name, icon, color)
  SELECT homes.id, starter.*
  FROM homes CROSS JOIN (VALUES
    ('expense', 'Investimentos', 'investments', 'grape'),
    ('expense', 'Outros', 'other', 'slate'),
    ('income', 'Outros', 'other', 'slate')
  ) AS starter
  ON CONFLICT DO NOTHING;
