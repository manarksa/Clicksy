# Clicksy

A booking website for event photography crews. Clients browse packages and book a session; the studio owner manages bookings from an admin dashboard. The site is available in Arabic and English.

Live site: https://clicksy-v1a0.onrender.com

```
Browser (React)  --/api-->  Express server  -->  TiDB Cloud (MySQL-compatible)
                                  \-------->  Brevo (sign-in codes and booking emails)
```

## Technologies

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| Backend | Node.js 22.18+, Express 5 |
| Database | TiDB Cloud Starter (MySQL-compatible), `mysql2`, TLS connection |
| Security | bcrypt passwords, 6-digit email codes (stored as HMAC), HttpOnly session cookies |
| Email | Brevo HTTPS API, or SMTP as a fallback |
| Hosting | Render |

## Database

Six tables, defined in `server/schema.sql`. The server creates any missing table on start and never drops data.

| Table | Contents |
|---|---|
| `users` | Accounts: name, email, phone, bcrypt password hash, role (`user` or `admin`) |
| `email_codes` | Sign-in codes (HMAC only, valid 10 minutes) → `users` |
| `sessions` | Signed-in browsers (token hash only, valid 7 days) → `users` |
| `packages` | Packages: price per hour and minimum hours |
| `package_features` | Features of each package in both languages → `packages` |
| `bookings` | Bookings: client, package, date, hours, total price, status → `users`, `packages` |

Deleting a user also deletes their codes, sessions and bookings (`ON DELETE CASCADE`). A package that has bookings cannot be deleted (`ON DELETE RESTRICT`); it is hidden with `is_active = 0` instead.

The team's MySQL Workbench account (`clicksy_team`) reads through views that leave out the hash columns (`server/team-views.sql`). It connects with SSL using `certs/tidb-ca-isrg-root-x2.pem`.

## Setup

1. Create a `.env` file in the project folder with these settings:

   | Variable | Value |
   |---|---|
   | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | From the TiDB Cloud "Connect" dialog |
   | `DB_NAME` | `clicksy` |
   | `DB_SSL` | `true` (leave empty for a local MySQL server) |
   | `OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PASSWORD` | The admin account, created on first start |
   | `MAIL_PROVIDER`, `MAIL_FROM`, `BREVO_API_KEY` | Email settings. Without them, codes are printed in the terminal |
   | `NODE_ENV` | `production` on Render |
   | `CODE_SECRET` | Optional key for hashing email codes |

2. Install and run:

   ```bash
   npm install
   npm run db:seed -- --yes   # once: tables and packages
   npm run dev
   ```

3. Open http://localhost:5173

For a local MySQL server instead of TiDB, run `server/setup-root.sql` once as root.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Frontend (5173) and API server (4000) together |
| `npm run build` | Type-check and build the site into `dist/` |
| `npm start` | Run the server, which also serves the built site |
| `npm run test:db` | End-to-end test against the database; deletes only its own test data |
| `npm run db:seed` | Dry run; add `-- --yes` to insert the packages |
| `npm run lint` | Lint the code |

## Deployment (Render)

| Setting | Value |
|---|---|
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Environment variables are set in Render's dashboard. Secrets (`.env`), backups and team credentials are never committed (see `.gitignore`).
