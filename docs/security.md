# Security

The sign-in is our own, with no outside service. The cryptography is only what comes with Node, plus
the SimpleWebAuthn library to verify passkeys.

## Getting in

| Situation        | What is asked for                                  |
| ---------------- | -------------------------------------------------- |
| Known device     | The password                                       |
| New device       | The password and a code sent by e-mail             |
| Authenticator on | The password and the code of the app, always       |
| Passkey          | The fingerprint, the face or the PIN of the device |

- **Passwords**: at least 15 characters, with Argon2id, a salt for each one and a key that stays
  outside the database. Obvious passwords are refused.
- **Codes**: six digits, few mistakes allowed, a short life and a single use.
- **Resetting the password** by e-mail does not skip the authenticator, ends every session and
  removes the passkeys: whoever got in with the old password leaves no door open.
- **Whoever knows the password and tries to guess the authenticator** has few chances a day, and the
  owner is told by e-mail.
- **Equal answers**: nobody finds out from the site whether an e-mail has an account.
- **Touching what matters** (password, e-mail, passkeys, export, delete) asks who is there again,
  even inside the account.
- **Limits on attempts** are counted in the database, by address and by account. Asking for codes to
  someone else's e-mail does not keep them from getting in.

## Sessions

The cookie holds a random number and the database holds only its digest. They last 14 days without
use and 60 at most. Ending one from the list of devices also takes away the trust in it: to come
back, only with a code.

## Data

- Three credentials in the database: one creates tables, one is for the API and one for the
  scheduled jobs. The one for the API can't read another home, because PostgreSQL itself filters, and
  each process receives only its own.
- The secret of the authenticator is encrypted (AES-256-GCM).
- Of a card we keep the nickname and the days. The number, never.
- The imported spreadsheet is read in the browser: the file is not uploaded.

## Site

A content policy with a new code for each page (`src/proxy.ts`), `HttpOnly`, `Secure` and `SameSite`
cookies, and a refusal of any change that does not come from the site itself. The cookies for the
theme and the language are the only ones a script can read: they hold nothing but that choice.

## Found a flaw?

Please [tell us in private](https://github.com/felipolis/hestia/security/advisories/new) before
publishing it.
