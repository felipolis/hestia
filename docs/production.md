# Going live

The `infra/production` folder has everything to run Hestia on a server with Docker. The database
stays out of it, on a managed PostgreSQL with automatic backups.

```
internet ─▶ Caddy (https) ─▶ web (Next) ─▶ api (Nest) ─▶ PostgreSQL
                                            worker ─────▶ PostgreSQL, e-mail
```

## 1. The database

Create a PostgreSQL 18 and run this once, as an administrator:

```sql
CREATE ROLE hestia_owner LOGIN PASSWORD '…';   -- only creates and changes tables
CREATE ROLE hestia_app LOGIN PASSWORD '…';     -- the API: never crosses the wall between homes
CREATE ROLE hestia_worker LOGIN PASSWORD '…';  -- the scheduled jobs
CREATE DATABASE hestia OWNER hestia_owner;
```

Turn on point-in-time recovery (PITR) at the provider. Test a restore before opening to other
people: a backup that was never restored does not count.

## 2. The e-mail

Any service with SMTP will do. Set up SPF, DKIM and DMARC on the domain. Without them the sign-in
codes land in spam and nobody gets in.

Someone has to read the `MAIL_FROM` inbox: the notice about a changed e-mail asks people to reply
to it.

## 3. The server

```sh
cd infra/production
cp .env.example .env     # fill it in
docker compose up --detach --build
```

Caddy gets the certificate by itself: the domain only has to point to the server, with ports 80 and
443 open. On every start, `migrate` updates the tables before the API begins.

## What can't go wrong

| What                                                              | Why                                                                                                                                         |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `MASTER_SECRET` kept somewhere besides the server                 | Without it, passwords and authenticators stop working for everyone                                                                          |
| Only Caddy exposed to the internet                                | It writes the real address of whoever arrives. Exposed directly, Next would accept a made-up address, and the limits on attempts would fall |
| `TRUSTED_PROXIES` equal to the number of proxies in front of Next | With a Cloudflare in front of Caddy it becomes 2, and Caddy has to trust its addresses (`trusted_proxies`)                                  |
| `SITE_DOMAIN` final                                               | Passkeys are tied to the domain: changing it later makes everyone register again                                                            |

## Before opening to the public

- Have a lawyer review `/privacy` and `/terms`, in both languages.
- Search for the “Hestia” trademark where you will operate.
- Set an alarm for `GET /health` of the API and for errors in the logs.
