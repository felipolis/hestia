<div align="center">

<img src="apps/web/src/app/icon.png" alt="" width="88">

# Juno

**Your money, month by month, with a goose on watch.**

Each month is a pond. The more money is left, the higher the water.<br>
One look at Juno, the goose who lives there, and you know how the month is going.

[![checks](https://github.com/felipolis/juno/actions/workflows/checks.yaml/badge.svg)](https://github.com/felipolis/juno/actions/workflows/checks.yaml)
[![license: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-2f97f0)](LICENSE)

**English** · [Português](README.pt-BR.md)

<img src="docs/images/en/month.png" alt="The month screen: Juno floats on a full pond, next to how much should be left" width="900">

</div>

## Why

Budgets usually live in a spreadsheet with one tab per month. It works, but it looks like work.
Juno keeps the good part, one month at a time, and gives you back the question that matters:
**how much is left?**

It is named after the Roman goddess whose temple minted coins and gave us the word “money”. Her geese
once saved Rome by honking in time.

## What it does

|                                |                                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 🪿 **The whole month at once** | What should be left, what is in the account now, what came in, what went out and what is still to pay. The balance carries over by itself. |
| 🔁 **Add it once**             | Monthly bills, yearly bills and installments come back on their own. Yearly ones wait at the end of the list until their month.            |
| 💳 **Cards that know the day** | Tell it when each card closes and is due, and every purchase lands on the right bill.                                                      |
| 🔭 **A year ahead**            | A twelve-month forecast with everything you already know about.                                                                            |
| 🗂️ **Your way of looking**     | Group expenses by how they repeat, how you pay, category or status.                                                                        |
| 📄 **Bring your spreadsheet**  | One tab per month? Juno reads the file in your browser, without uploading it, and sets everything up.                                      |
| 🌍 **English and Portuguese**  | It follows your browser, and you can switch at any time. Reais, dollars or euros: the currency is a separate choice.                       |

<p align="center">
  <img src="docs/images/en/phone-month.png" alt="The month on a phone" width="30%">
  &nbsp;
  <img src="docs/images/en/phone-bills.png" alt="The bills of the month, in the dark theme" width="30%">
  &nbsp;
  <img src="docs/images/en/phone-cards.png" alt="Credit cards and their bills" width="30%">
</p>

<p align="center">
  <img src="docs/images/en/forecast.png" alt="The forecast: a row of columns of water, one a month" width="900">
</p>

## The door stays locked

This is about people's money, so security came first, not last.

- **No link to your bank.** Juno only knows what you write. Card numbers are never asked for.
- **Passkeys, an authenticator app and recovery codes**, plus an e-mail code on every new device.
- **Passwords hashed with Argon2id**, with a key kept outside the database.
- **Every home behind its own wall**: PostgreSQL itself keeps one apart from another.
- **Your data is yours**: download everything or delete the account, with one button.

The details are in [docs/security.md](docs/security.md).

## Run it on your computer

You need [Node 26](https://nodejs.org), [pnpm](https://pnpm.io) and
[Docker](https://www.docker.com).

```sh
git clone https://github.com/felipolis/juno.git
cd juno
pnpm install
pnpm dev
```

Then open **http://localhost:4900** and create an account. The code for it arrives in the local
mailbox: no e-mail leaves your computer.

| Address                    | What is there                |
| -------------------------- | ---------------------------- |
| http://localhost:4900      | The site                     |
| http://localhost:4925      | The mailbox, with the codes  |
| http://localhost:4901/docs | The documentation of the API |

To put it on a server of your own, follow [docs/production.md](docs/production.md).

## How it is built

A TypeScript monorepo: [Next.js](https://nextjs.org) and React on the site,
[NestJS](https://nestjs.com) on the API, PostgreSQL for everything that has to last, and
[Turborepo](https://turborepo.com) to tie it together.

```
apps/
  api/            The server: accounts, homes, entries and scheduled jobs
  web/            The site
    src/app         The routes
    src/design      The design system
    src/features    Each part of the product, with its screens and rules
    src/i18n        The words, in each language
packages/
  contracts/      What the site and the API agree on (Zod)
  money/          The math of money and months, depending on nothing
infra/            Local database and mailbox, and the production setup
tools/            Frees the disk, for `pnpm clean:all`
docs/             Security, production and visual identity
```

Three rules hold it up:

- Money is always a whole number of cents. Balances are calculated, never stored.
- One home never sees another, even if the code gets it wrong (row-level security).
- E-mails and jobs enter the queue in the same transaction that caused them.

| Command                 | What it does                             |
| ----------------------- | ---------------------------------------- |
| `pnpm check`            | Style, types and quick tests             |
| `pnpm test:integration` | The real API against PostgreSQL          |
| `pnpm test:e2e`         | The whole site in a browser (Edge)       |
| `pnpm format`           | Tidies the style of the code             |
| `pnpm infra:down`       | Turns the local database and mailbox off |
| `pnpm clean:all`        | Deletes it all, the database included    |

`pnpm clean:all` deletes dependencies, builds, caches and all that Juno leaves in Docker, **including
the local database, with its accounts and entries**. Close your editor and `pnpm dev` first; to come
back, run `pnpm install` and `pnpm dev`.

## Taking part

Ideas, bug reports and pull requests are welcome, in English or Portuguese. Before sending code, run
`pnpm check`. To add a language, copy `apps/web/src/i18n/messages/en.ts`: the types point at
everything that is missing.

Found a security flaw? Please [report it in private](https://github.com/felipolis/juno/security/advisories/new).

## License

[AGPL-3.0](LICENSE). Use it, study it, change it and share it. If you offer a changed version to
other people, even as an online service, share its code with them too.
