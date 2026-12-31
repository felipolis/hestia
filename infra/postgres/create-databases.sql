-- May run again over what already exists.
-- juno_owner creates the tables; juno_app serves people and obeys row security;
-- juno_worker runs the scheduled jobs, which cross every home.
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', role, 'local')
FROM unnest(ARRAY['juno_owner', 'juno_app', 'juno_worker']) AS role
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = role) \gexec

SELECT format('CREATE DATABASE %I OWNER juno_owner', name)
FROM unnest(ARRAY['juno', 'juno_test']) AS name
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = name) \gexec
