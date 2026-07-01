# Society Maintenance Tracker

A platform for apartment societies: residents raise and track maintenance
complaints with photos, admins manage them through a status/priority
workflow with overdue detection, and a notice board plus email updates keep
everyone informed.

## Stack

- **Backend:** Node.js, Express, SQLite (via `better-sqlite3`), JWT auth, Multer (photo uploads), Nodemailer (email)
- **Frontend:** React (Vite), React Router — no UI framework, plain CSS
- **Database:** SQLite, file-based, schema in `backend/src/db/schema.sql`

SQLite was chosen over a hosted database to keep the project genuinely
zero-config (no external DB service to sign up for) while still meeting the
"backend + database with role-based auth" requirement. See
[SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md) for the reasoning and trade-offs.

## Project structure

```
society-maintenance-tracker/
├── backend/
│   ├── src/
│   │   ├── db/            # SQLite connection, schema.sql, seed script
│   │   ├── middleware/     # JWT auth + role guard
│   │   ├── routes/         # auth, complaints, notices, dashboard
│   │   ├── utils/          # mailer, file upload config
│   │   └── index.js        # Express app entrypoint
│   ├── uploads/             # uploaded complaint photos (gitignored)
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/             # fetch wrapper (attaches JWT)
    │   ├── components/      # Layout, route guard, pills, history
    │   ├── context/         # AuthContext
    │   └── pages/           # Login, Register, Complaints, NoticeBoard
    └── .env.example
```

## Local setup

### 1. Backend

```bash
cd backend
cp .env.example .env    # fill in JWT_SECRET, admin credentials, SMTP (optional)
npm install
npm run seed             # creates the admin account from .env
npm run dev               # starts on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env    # leave VITE_API_URL blank for local dev
npm install
npm run dev               # starts on http://localhost:5173
```

Open `http://localhost:5173`. Register as a resident, or log in as the admin
using the credentials you set in `backend/.env` (`ADMIN_EMAIL` /
`ADMIN_PASSWORD`).

### Email (optional but recommended to demo)

Any SMTP provider works. The easiest free option is a Gmail account with an
[App Password](https://myaccount.google.com/apppasswords):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=<16-character app password>
```

If SMTP isn't configured, the app doesn't fail — it logs what it *would*
have sent to the console instead, so the rest of the app remains fully
testable without email set up.

## Deployment

- **Backend:** any Node host (Render, Railway) — set the same env vars as
  `.env.example`, start command `npm run seed && npm start`. Note that on
  free tiers with an ephemeral filesystem, the SQLite file (and uploaded
  photos) reset on redeploy; mount a persistent disk if you need data to
  survive restarts.
- **Frontend:** Vercel, Netlify, or Render static site. Build command
  `npm run build`, output directory `dist`. Set `VITE_API_URL` to your
  deployed backend URL.

## API documentation

All endpoints are under `/api`. Authenticated requests send
`Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a resident account. Body: `{ name, email, password }` |
| POST | `/api/auth/login` | Public | Log in. Body: `{ email, password }` → `{ token, user }` |

### Complaints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/complaints` | Resident | Raise a complaint. Multipart form: `category`, `description`, `photo` (optional) |
| GET | `/api/complaints/mine` | Resident | List the logged-in resident's complaints, with history |
| GET | `/api/complaints` | Admin | List all complaints. Query params: `status`, `category`, `from`, `to` (dates), `overdue=true` |
| GET | `/api/complaints/:id` | Resident (own) / Admin | Single complaint with full history |
| PATCH | `/api/complaints/:id/status` | Admin | Body: `{ status, note? }`. Records history entry, emails resident |
| PATCH | `/api/complaints/:id/priority` | Admin | Body: `{ priority }` (`Low` / `Medium` / `High`) |

### Notices

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/notices` | Any authenticated user | List notices, pinned (important) first |
| POST | `/api/notices` | Admin | Body: `{ title, body, is_important }`. Emails all residents if important |

### Dashboard

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/dashboard` | Admin | `{ total, by_status[], by_category[], overdue_count, overdue_threshold_days }` |

## Database schema

See `backend/src/db/schema.sql` for the authoritative version.

- **users** — `id, name, email (unique), password_hash, role (resident/admin), created_at`
- **complaints** — `id, resident_id, category, description, photo_path, priority, status, created_at, resolved_at`
- **complaint_history** — `id, complaint_id, status, note, actor_id, created_at` — one row per status change, including the initial "Open" on creation. This is the append-only audit trail behind every complaint's timeline.
- **notices** — `id, title, body, is_important, created_by, created_at`

## Test accounts

After running `npm run seed`, log in as admin with the email/password from
`backend/.env`. Register any number of resident accounts through the app's
sign-up page.
