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
- **Expenses**: one-off and recurring expenses, by category, for a month or a
  longer period. Recurring expenses are registered every month, as expected
  expenses to confirm, turn into a debt or cancel.
- **Dashboard and reports**: financial, enrolment, dropout and academic
  reports, exported to Excel or PDF. The financial report also shows what is
  expected in the coming months.
- **Platform administration**: management of all centres, with an audit trail
  and sign-in history.
- **Phone, tablet and desktop**: one interface that adapts to the screen. It can
  be installed as an app and updates itself.

### Roles

| Role | Main responsibilities |
| --- | --- |
| **Gestor principal** | Runs the centre: staff, courses, rooms and settings, plus everything below. Each centre has at least one and can have several. A manager with classes assigned is a Professor as well. |
| **Secretaria** | Students, enrolments, classes, payments and expenses. |
| **Professor** | Attendance and grades. No access to the finance, report or settings screens. |
| **Platform administrator** | Works in `/administrator`: creates and archives centres, chooses the Gestores principais of each centre, and can access a centre as its Gestor principal for up to 4 hours. This access is audited. |

Managers invite people by email. Invitations do not expire: they stay pending
until they are accepted or withdrawn. Classes can be assigned to somebody who
has not accepted yet, and go to their account when they do.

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
│ Edge Functions: send-receipt, send-invitation│──▶ Resend (email)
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
  seeded demo accounts instead. Signing in opens the centre the user was last
  in, which is saved in their account and works on any device.
- **Files.** Student photos and document images are kept in the private
  `student-media` bucket, and receipts sent by WhatsApp in `receipts`.

- **Installable app (PWA).** A service worker keeps the app's own files on the
  device, so it opens quickly and explains itself when there is no connection.
  It never stores data from the API. See
  [Installation and updates](#installation-and-updates).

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

**With Google sign-in through Supabase:** set `VITE_GOOGLE_AUTH_MODE=supabase`
in `.env`; the app then needs no client ID. The Supabase project needs:

- the Google client ID and its real client secret (`GOOGLE_CLIENT_ID` and
  `GOOGLE_CLIENT_SECRET` in `supabase/.env` for the local stack);
- `http://localhost:5173` in its redirect URLs, if it is a hosted project:
  exactly like this, without a path or a final slash. Otherwise signing in on
  localhost ends on the published site. `npm run cloud:publish` adds it.

In Google Cloud, add `<VITE_SUPABASE_URL>/auth/v1/callback` to the client's
authorised redirect URIs.

**With Supabase Studio:** `db:start` leaves Studio out to save memory. Run
`npx supabase start` for the full stack.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm run preview` | Type-check and build for production / preview the build |
| `npm test` | Run the unit tests |
| `npm run typecheck` / `npm run format:check` | Check types / formatting |
| `npm run fonts:update` | Rebuild the fonts in `src/fonts`; needed after using a new icon |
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
│   ├── fonts/          Text and icon fonts, served by the app itself
│   ├── layout/         App shell, header and navigation
│   ├── locales/        Translations (pt-MZ)
│   ├── pages/          Screens
│   ├── pwa/            Installation, updates and connection state
│   ├── router/         Paths and navigation
│   ├── screens/        View builders that prepare data for each screen
│   ├── app.css         Shared styles and the desktop layout
│   ├── phone.css       Phone layout, for screens up to 767px wide
│   ├── logic.ts        Main view model: application state and actions
│   ├── Management.tsx  Root component: session, data loading and saving
│   └── main.tsx        Entry point and backend selection
├── supabase/
│   ├── functions/      Edge Functions (send-receipt, send-invitation)
│   ├── migrations/     Schema, RLS policies, triggers and database functions
│   └── seed.sql        Demo data, generated by scripts/generate-seed.ts
├── e2e-tests/          Features, step definitions and page objects
├── scripts/            Seed generator and cloud publishing
└── public/             Static assets and the MSW worker
```

Unit tests sit next to the code they cover, as `*.test.ts`.

### Phone layout

Below 768px, `src/phone.css` rearranges the same pages: the main menu moves to
the bottom of the screen, tables become cards and dialogs open from the bottom.
It finds its elements by classes that start with `m-`. In a table that becomes
cards, `data-m-label` on a cell gives the name to show next to its value.

## Operations

### Installation and updates

After signing in, users are invited to install the app. Android, Windows and
other devices with Chrome or Edge open the browser's own dialog; iPhone and iPad
show the steps to follow. "Agora não" hides the invitation for 14 days; the
user menu keeps the option until the app is installed.

Every build is a new version. An open app looks for one when the user returns to
it and every 30 minutes, downloads it in the background and starts using it:

- at once, if the app was only just opened;
- when the user goes to another screen, once all changes are saved;
- when the user presses "Actualizar" in the notice.

This works only in production builds served over HTTPS (or on `localhost`), and
not in mock mode. The host must serve `sw.js` and `index.html` without caching
them, as [`nginx.conf`](nginx.conf) does; otherwise updates arrive late.

### Finding the cause of an error

Error messages say why something failed when the cause is known, and always have
a technical detail: the original message and its codes. The browser console has
the same for every failed request and operation, on lines that start with
`[Dondzisa]`.

When signing in through Supabase shows "Unable to exchange external code", Google
refused the project's credentials. Take the secret of the same client ID from
[Google Cloud](https://console.cloud.google.com/auth/clients), then either enter
it on the project's
[Google provider page](https://supabase.com/dashboard/project/_/auth/providers?provider=Google)
or set `GOOGLE_CLIENT_SECRET` in `supabase/.env.cloud` and run
`npm run cloud:publish -- --auth-only`. A database that is behind the web app shows
`PGRST202`: apply the pending migrations.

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

To apply only the database migrations to a project that is already published:

```sh
npm run cloud:publish -- --migrations-only --dry-run   # list the pending ones
npm run cloud:publish -- --migrations-only
```

This needs only `SUPABASE_PROJECT_REF`. If a migration comes with changes to the
web app, publish both together.

To send only the authentication settings (the addresses that may sign in, and
Google's client ID and secret):

```sh
npm run cloud:publish -- --auth-only --dry-run   # preview, changes nothing
npm run cloud:publish -- --auth-only
```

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

### Sending receipts and invitations

1. Publish the backend (see above), which deploys the Edge Functions.
2. In `/administrator`, a platform administrator sets the centre's senders and
   credentials: [Resend](https://resend.com) for email (the sender's domain
   must be verified) and [Twilio](https://www.twilio.com) for WhatsApp.
3. In **Definições → Matrícula**, the Gestor principal turns on each channel
   and chooses who receives the receipts.

Invitations to a centre are emailed through the same Resend sender, even if the
centre does not send receipts by email. Until step 2 is done, invitations are
created but not emailed: the Gestor principal copies the link and sends it, and
can email it later from **Definições → Utilizadores**.

Saved credentials cannot be read back in the app. For WhatsApp, Twilio
downloads the PDF from Supabase, so this does not work from a local stack.
Messages sent outside WhatsApp's 24-hour conversation window need a template
approved in Twilio.
