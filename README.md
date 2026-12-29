# Dondzisa

Dondzisa is a web application for managing learning centres. It covers the
student's path from enrolment to certificate, along with the centre's tuition
fees, expenses and reports. One installation serves several centres, each with
its own staff, settings and data.

The interface is in Mozambican Portuguese and amounts are in meticais (MZN).

## Main features

- **Students**: directory with search and filters, student profiles, and an
  enrolment wizard. Enrolments are annual and can be renewed. Photographed
  identity documents are read by OCR in the browser to fill in personal data.
- **Courses and classes**: courses with their own assessment plan, rooms,
  classes and timetables.
- **Attendance and grades**: marks per class session, grades on a 0–20 scale,
  optional exams and resits, and attendance reports.
- **Certificates**: customisable PDF certificates for students who pass.
- **Tuition and payments**: monthly charges generated from the class period,
  with configurable rules, fines, discounts and advance payment. Payments are
  recorded here, but the money is handled outside the platform.
- **Receipts**: PDF receipts to download, share on WhatsApp, or send directly
  by email or WhatsApp.
- **Expenses**: one-off and recurring expenses, by category.
- **Dashboard and reports**: financial, enrolment, dropout and academic
  reports, exported to Excel or PDF.
- **Platform administration**: management of all centres, with an audit trail
  and sign-in history.

### Roles

| Role | Main responsibilities |
| --- | --- |
| **Gestor principal** | Runs the centre: staff, courses, rooms and settings, plus everything below. Exactly one per centre. |
| **Secretaria** | Students, enrolments, classes, payments and expenses. |
| **Professor** | Attendance and grades. No access to the finance, report or settings screens. |
| **Platform administrator** | Works in `/administrator`: creates and archives centres, chooses each centre's Gestor principal, and can access a centre as its Gestor principal for up to 4 hours. This access is audited. |

## Architecture

Dondzisa is a React single-page application backed by
[Supabase](https://supabase.com). There is no separate application server.

```text
Browser
┌──────────────────────────────────────────────┐
│ React UI (pages, components, view models)    │
│                     │                        │
│ API client (axios, TanStack Query)           │
│                     │ REST-style requests    │
│ Supabase adapter (src/data/supabase)         │
└─────────────────────┬────────────────────────┘
                      │
Supabase              ▼
┌──────────────────────────────────────────────┐
│ Auth · Postgres with RLS · Storage           │
│ Edge Function: send-receipt                  │──▶ Resend (email)
└──────────────────────────────────────────────┘──▶ Twilio (WhatsApp)
```

- **API adapter.** The UI makes REST-style calls through axios. An adapter
  answers them in the browser: `tables.ts` maps items to database rows, and
  `server.ts` routes requests and computes derived data such as the dashboard,
  reports and tuition charges.
- **Security in the database.** Row level security policies enforce centre
  membership and roles. Triggers maintain the audit trail, attendance history
  and derived counts.
- **Authentication.** Users sign in with Google. Local development can use
  seeded demo accounts instead.
- **Files.** Student photos and document images are kept in the private
  `student-media` bucket, and receipts sent by WhatsApp in `receipts`.

`VITE_API_MODE` selects the backend:

| Mode | Backend |
| --- | --- |
| `supabase` (default) | Local or hosted Supabase project |
| `mock` | In-browser API with demo data ([MSW](https://mswjs.io)); no Docker needed |
| `http` | Plain HTTP to `VITE_API_BASE_URL`; used by the e2e network stubs |

**Stack:** React 19, TypeScript, Vite, Tailwind CSS, TanStack Query,
React Router, i18next, Supabase, Tesseract.js, jsPDF.

## Getting started

You need Node.js 22.12 or later, npm, and Docker (except in mock mode).

```sh
npm install
cp .env.example .env
cp supabase/.env.example supabase/.env
npm run db:start      # local Supabase on http://127.0.0.1:54321
npm run dev           # app on http://localhost:5173
```

The sign-in screen lists the demo accounts; choose one to enter.

**Without Docker:** set `VITE_API_MODE=mock` in `.env`, then run only
`npm install` and `npm run dev`.

**With Google sign-in:** set `VITE_GOOGLE_AUTH_MODE=real` and
`VITE_GOOGLE_CLIENT_ID` in `.env`, and the same client ID as
`GOOGLE_CLIENT_ID` in `supabase/.env`. The Google account's email must belong
to an active user.

**With Supabase Studio:** `db:start` leaves Studio out to save memory. Run
`npx supabase start` for the full stack.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm run preview` | Type-check and build for production / preview the build |
| `npm test` | Run the unit tests |
| `npm run typecheck` / `npm run format:check` | Check types / formatting |
| `npm run db:start` / `db:stop` / `db:status` | Start, stop or inspect local Supabase |
| `npm run db:reset` | Regenerate the seed and rebuild the local database, **erasing its data** |
| `npm run db:test` | Run the API integration tests against local Supabase |
| `npm run db:types` | Generate TypeScript types from the database schema |
| `npm run cloud:publish` | Publish the backend to a hosted Supabase project |

### End-to-end tests

The e2e suite uses CodeceptJS and Playwright, and starts its own app servers
with the mock API. Keep `VITE_GOOGLE_AUTH_MODE=mock` in the root `.env`.

```sh
cd e2e-tests
npm install
npx playwright install chromium   # first time only
npm test
```

| Command | Runs |
| --- | --- |
| `npm test` | Everything except known defects |
| `npm run test:smoke` | The smoke set |
| `npm run test:flows` | The complete academic and expense flows, except known defects |
| `npm run test:defects` | Only the known defects |
| `npm run test:all` | Everything |
| `npm run test:headed` | Same as `npm test`, with a visible browser |

Set `E2E_VIDEO=true` or `E2E_TRACE=true` to record failed tests.

## Project structure

```text
.
├── src/
│   ├── admin/          Platform administration area
│   ├── auth/           Google sign-in and sessions
│   ├── components/     Shared components, dialogs and overlays
│   ├── data/           API client, business rules, mock API and exports
│   │   ├── ocr/        Identity document reading
│   │   └── supabase/   Supabase adapter for the API
│   ├── layout/         App shell, header and navigation
│   ├── locales/        Translations (pt-MZ)
│   ├── pages/          Screens
│   ├── router/         Paths and navigation
│   ├── screens/        View builders that prepare data for each screen
│   ├── logic.ts        Main view model: application state and actions
│   ├── Management.tsx  Root component: session, data loading and saving
│   └── main.tsx        Entry point and backend selection
├── supabase/
│   ├── functions/      Edge Functions (send-receipt)
│   ├── migrations/     Schema, RLS policies, triggers and database functions
│   └── seed.sql        Demo data, generated by scripts/generate-seed.ts
├── e2e-tests/          Features, step definitions and page objects
├── scripts/            Seed generator and cloud publishing
└── public/             Static assets and the MSW worker
```

Unit tests sit next to the code they cover, as `*.test.ts`.

## Operations

### Publishing to Supabase Cloud

Create a project on [Supabase](https://supabase.com/dashboard), then:

```sh
cp supabase/.env.cloud.example supabase/.env.cloud   # fill in the settings
npx supabase login
npm run cloud:publish -- --dry-run                   # preview, changes nothing
npm run cloud:publish
```

This applies the migrations, adds the built-in roles and the first platform
administrator, deploys the Edge Functions and configures Google sign-in. The
demo data is not published. Run it again to publish later changes.

Supabase does not host the web app: the script ends by listing the values to
build it with, for any static host.

### Continuous integration and Docker image

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) builds and tests every
pull request and push to `main`, and shows the results on the run's summary
page. When a push to `main` passes, it publishes `dondzisa:latest` and
`dondzisa:main` to Docker Hub. The top of the file lists the repository
settings it needs.

```sh
docker run -p 8080:8080 <dockerhub-username>/dondzisa   # http://localhost:8080
```

The Supabase and Google settings are built into the image, so each environment
needs its own.

### Adding a platform administrator

Run this in the project's database:

```sql
insert into private.platform_admins (email) values ('someone@example.com');
```

### Sending receipts directly

1. Publish the backend (see above), which deploys the `send-receipt` Edge
   Function.
2. In `/administrator`, a platform administrator sets the centre's senders and
   credentials: [Resend](https://resend.com) for email (the sender's domain
   must be verified) and [Twilio](https://www.twilio.com) for WhatsApp.
3. In **Definições → Matrícula**, the Gestor principal turns on each channel
   and chooses who receives the receipts.

Saved credentials cannot be read back in the app. For WhatsApp, Twilio
downloads the PDF from Supabase, so this does not work from a local stack.
Messages sent outside WhatsApp's 24-hour conversation window need a template
approved in Twilio.
