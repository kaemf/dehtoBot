**English** | [Українська](README.uk.md) | [Русский](README.ru.md)

# dehto

Management platform for a language school: a Telegram bot for students and teachers paired with a web portal containing three role-based dashboards (admin, teacher, and student).

Lesson bookings, minute-based lesson balances, speaking clubs, homework, payments, and support chats share a single database — changes made in the bot or the web app appear immediately in both.

**[Open live demo](https://kaemf.github.io/dehtoBot/)** — pick any role to sign in; uses fixture data in `localStorage`, no backend required.

![Admin dashboard](docs/screenshots/02-admin-overview.webp)

---

## Stack & Scale

| Component | Details |
|---|---|
| **Bot** | TypeScript, Telegraf 4, MongoDB 6, Redis 4, Express 4 · 79 files, ~17,300 LOC |
| **Web** | React 19, TypeScript, React Router 7, axios · 48 components, ~6,200 LOC |
| **API** | 62 endpoints, Telegram OAuth authentication (`jose`, JWKS signature verification) |

The bot process hosts the HTTP API consumed by the web portal — there is no separate API server.

## Dashboards

<table>
<tr>
<td width="50%" valign="top">
<strong>Admin</strong><br><br>
School overview, users and role assignments, minute balances, speaking clubs, Telegram broadcasts, and support inbox. Search across name, username, Telegram ID, and phone number.
</td>
<td width="50%" valign="top">
<strong>Teacher</strong><br><br>
Personal schedule, assigned students, lesson rescheduling and cancellations, homework assignment and review. Server-side scoping ensures teachers only see their own students.
</td>
</tr>
<tr>
<td valign="top">
<strong>Student</strong><br><br>
Scheduled lessons and booking from open slots, remaining minute balance, lesson packages and payment history, homework, speaking clubs, and support tickets.
</td>
<td valign="top" align="center">
<strong>Mobile</strong><br><br>
Tables collapse into cards and navigation moves into a slide-out drawer.<br><br>
<img src="docs/screenshots/07-mobile-users.webp" width="240" alt="Mobile user list">
</td>
</tr>
</table>

<p align="center">
  <img src="docs/screenshots/04-teacher.webp" width="49%" alt="Teacher dashboard">
  <img src="docs/screenshots/06-student-payments.webp" width="49%" alt="Student payments">
</p>

## Authentication & Authorization

There are no passwords in the system. Sign-in runs through Telegram: the login widget returns a signed `id_token`, the backend verifies the signature against `oauth.telegram.org` JWKS keys, checks `iss`, `aud`, and `exp`, looks up the user by Telegram ID, and issues a 24-hour JWT.

Because anyone can authenticate with Telegram, access control happens at the authorization boundary: unknown Telegram IDs do not receive a session, and the database role is checked on every request.

Where role checks alone are not enough, ownership is enforced server-side. Teachers querying their students receive only records bound to their ID rather than a client-filtered list. Students only see their own lessons. Available booking slots are computed on the server using existing bookings and a 30-minute buffer between sessions, preventing forged booking timestamps.

## Interactive Demo

The GitHub Pages deployment runs the real web build with the network layer swapped out: a custom axios adapter intercepts API calls and reads/writes `localStorage`.

It ships with 20 users, 28 lessons, 6 speaking clubs, homework items, payments, and support threads. Edits persist across page reloads (role changes, balance adjustments, etc.), with a reset button to restore initial fixtures.

<p align="center">
  <img src="docs/screenshots/01-login.webp" width="49%" alt="Demo login">
  <img src="docs/screenshots/03-admin-users.webp" width="49%" alt="Users table">
</p>

Built and deployed automatically via [`deploy-demo.yml`](.github/workflows/deploy-demo.yml). No backend URLs or tokens are bundled into the demo build.

```bash
cd web && npm ci && npm run build:demo
```

## Local Setup

### Bot & API

```bash
cd bot && npm install && cp .env.example .env
```

Fill in `.env`, then run:

- `npm run dev` — development server (`ts-node`)
- `npm run build` — compile to `dist/`
- `npm run prod` — build and start
- `npm run lint` / `npm run format`

Use `npm` (`yarn.lock` has been removed).

### Web Portal

```bash
cd web && npm install && npm start
```

The API base URL is read from `REACT_APP_API_URL` (`src/config.ts`, defaults to `http://127.0.0.1:4000`). For non-local environments, copy `web/.env.example` to `web/.env`.

Required configuration for Telegram OAuth sign-in:

- `TELEGRAM_CLIENT_ID` in `bot/.env` and `REACT_APP_TELEGRAM_CLIENT_ID` in `web/.env` (from BotFather)
- Allowed URLs configured in BotFather (HTTPS required in production)
- `WEB_ORIGIN` in `bot/.env` for CORS

A separate Telegram Mini App verifier (`verifyTelegramInitData`) exists in the codebase but is intentionally not mounted on routes since it derives its key from the bot token.

## Secrets

`.env`, `config.env`, and `credentials.json` are excluded via `.gitignore`. Templates are in `bot/.env.example` and `web/.env.example`.

## License

Proprietary — commercial use is prohibited ([LICENSE](LICENSE)). Source code is published for review and evaluation only.
