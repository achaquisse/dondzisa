# Dondzisa :: School Management App - Web

The app runs on [Supabase](https://supabase.com): Postgres with row level
security holds the data, Supabase Auth signs users in (Google, or seeded demo
accounts locally) and Storage keeps student photos and document images.

## Running locally

Requires Docker.

```sh
npm install
cp .env.example .env                       # first time only
cp supabase/.env.example supabase/.env     # first time only
npm run db:start                           # local Supabase on http://127.0.0.1:54321
npm run dev                                # http://localhost:5173
```

With `VITE_GOOGLE_AUTH_MODE=mock` the sign-in screen lists the demo accounts
(password `omniscience-dev`). With `real`, sign in with a Google account whose
email belongs to an active user; set the same client id in `supabase/.env`.

`db:start` skips Supabase Studio, which needs more memory than a default Docker
Desktop allocation; run `npx supabase start` for the full stack with Studio.

| Script | Purpose |
| --- | --- |
| `npm run db:start` / `db:stop` / `db:status` | Start, stop or show the local stack and its keys |
| `npm run db:reset` | Regenerate `supabase/seed.sql` and rebuild the database |
| `npm run db:test` | API integration tests against the running local stack |
| `npm run db:types` | Generate TypeScript types from the schema |

## How it fits together

- `supabase/migrations` – schema (one table per API collection), role-based
  RLS policies, audit and attendance-history triggers, the `session_self()`
  sign-in RPC and the `student-media` storage bucket.
- `src/data/supabase` – serves the REST API described in `../openapi.yaml`
  from Supabase as an axios adapter, so the rest of the app is unchanged.
  `tables.ts` maps wire items to rows; `server.ts` routes requests and computes
  derived resources (list views, dashboard, reports, tuition charges,
  histories) from the rows the user may read.
- `scripts/generate-seed.ts` – builds `supabase/seed.sql` from the demo data.

`VITE_API_MODE=mock` runs the in-browser MSW API instead (no Docker needed);
`http` sends plain HTTP to `VITE_API_BASE_URL` and is used by the e2e stubs.

## Roles and platform administration

Each centre has three roles: **Gestor principal** (exactly one per centre),
**Secretaria** and **Professor**. The Gestor principal invites and manages the
other members of their centre; they cannot grant or remove the Gestor
principal role.

`/administrator` is the platform administration area. It is open only to the
emails in the `private.platform_admins` table (the demo seed adds
`americo@omniscience.co.mz`; mock mode uses `DEMO_PLATFORM_ADMINS` in
`src/data/seed.ts`). There, administrators create, edit and archive centres,
choose each centre's Gestor principal (an existing user gets the role, anyone
else gets an invitation; a replaced manager becomes Secretaria) and read the
audit trail and sign-ins of every centre. They can also **access a centre**
("Aceder"): for up to 4 hours, or until they end it from the banner shown in
the app, they act as its Gestor principal. Starting and ending the access, and
everything done meanwhile, are recorded in that centre's audit trail. Add an
administrator with:

```sql
insert into private.platform_admins (email) values ('someone@example.com');
```

Administrators without a centre sign in straight into `/administrator`.

## Payment receipts

Payments are only recorded here: how the money is paid (cash, M-Pesa, …) is
managed outside the platform, so there is no payment method. After each
payment (enrolment, renewal or tuition) the receipt opens with its PDF, which
can be downloaded or shared as a WhatsApp attachment (share sheet on phones;
on desktop the PDF is downloaded and WhatsApp Web/app opens on the guardian's
or student's chat).

In **Definições → Matrícula → Recibos** the Gestor principal can turn on
direct delivery after each payment:

- **Email** via [Resend](https://resend.com): sender address (on a domain
  verified in Resend) and API key.
- **WhatsApp** via Twilio: sender number enabled for WhatsApp, Account SID and
  Auth token, and who receives it (guardian, student or both).

Credentials are saved through `set_messaging_credentials()` into
`private.centre_messaging_credentials` and never read back (only a hint).
Sending goes through the `send-receipt` Edge Function
(`supabase/functions/send-receipt`), which checks the caller's role, the
centre settings and the credentials; deploy it with
`npx supabase functions deploy send-receipt`. WhatsApp attachments are
uploaded to the private `receipts` bucket and passed to Twilio as signed URLs,
so the Supabase project must be reachable from the internet (Twilio cannot
fetch from a local stack). Messages started by the business outside a 24 h
conversation window need a WhatsApp template approved in Twilio. Each
receipt records to whom and when it was sent.

## Running e2e tests
From e2e-tests (uses the mock API and demo sign-in, so run them with
`VITE_GOOGLE_AUTH_MODE=mock`):

`npm test` runs everything except the known defects.
`npm run test:smoke` runs the smoke set.
`npm run test:defects` runs only the known defects.
`npm run test:all` runs everything.
`npm run test:headed` runs with a visible browser.
`npm run test:flows` runs the end-to-end business flows (`16-academic-flow`,
`17-expense-flow`) without their known defects; `npm run test:flows:all` includes them.

The flows start from a brand-new centre with no students or classes. The academic
flow sets up a course, a room and a three-month class (Oct–Dec 2026), enrols a
student, and checks fees, attendance for every session, grades and reports. The
expense flow registers one-off and recurring expenses over Aug–Oct 2026 and checks
the expense reports. They pin the browser clock (`Given today is …`) because the
app mixes a fixed reference date (2026-10-01) with the real clock.

Setting `E2E_VIDEO=true` or `E2E_TRACE=true` saves videos or traces.
