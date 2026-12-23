-- May run again over what already exists.
-- hestia_owner creates the tables; hestia_app serves people and obeys row security;
-- hestia_worker runs the scheduled jobs, which cross every home.
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', role, 'local')
FROM unnest(ARRAY['hestia_owner', 'hestia_app', 'hestia_worker']) AS role
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = role) \gexec

SELECT format('CREATE DATABASE %I OWNER hestia_owner', name)
FROM unnest(ARRAY['hestia', 'hestia_test']) AS name
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = name) \gexec
