# Studio 6IX

Private staging implementation based on gzt2ptdzmm-crypto/studio6ix-platform at 4440d02. The original Flask files are archived in legacy for comparison. Do not serve this directory. The original handler simply displayed submitted form fields, and its slot API returned fixed times. No customer database, dashboard, app_v2.py or nexus-studio-3d-engine checkout was in that repository. The live Render Flask deployment was verified at 4440d02. Render listed no PostgreSQL instances in the connected workspace and no service environment keys. Any separately managed external data remains unverified. This build uses Caledon from the current brief.

## Start

Use Node 24, npm and PostgreSQL 17. Use a separate, empty database with permission to install btree_gist. The app creates tables in the six schema. The migration ledger lives in public. Back up existing systems separately before planning a data import.

1. Run `npm ci --include=dev`.
2. Copy .env.example to .env.local. Set DATABASE_URL and SITE_URL. The latter is the exact browser origin without a trailing slash. For local development use http://localhost:3000 and set ALLOW_LOCAL=true. Leave it false on hosted deployments.
3. Generate two independent secrets, for example by running `openssl rand -hex 32` twice. Use one for SIGNING_KEY and the other for OWNER_PASSWORD. Set them in the host secret store. Rotating the signing key invalidates private customer links. Changing the password invalidates existing owner cookies.
4. Run `npm run migrate`, then `npm run build` and `npm start`. For development use `npm run dev`. The cloud script is for the private workspace only.
5. Open /admin to configure staff, services, schedule, verified contact links and policies. Review the single Studio 6IX staff entry and sample Monday–Saturday 10 am–6 pm hours before accepting public bookings. Use Toronto time. Create holidays using a block from midnight to midnight the next day. Hours and breaks repeat for all staff. Blocks can be specific to a barber.
6. Use /, /book or /studio/studio-6ix. GET /health verifies database access. GET /api/slots accepts date in YYYY-MM-DD format and numeric service and barber IDs. It returns live local start times. The website uses POST /api/slots for the full 60-day availability window. Legacy POST forms must be retired or migrated to the new confirmation flow.

## How bookings work

The browser sends an idempotency UUID, selected price and duration. The server validates each against the active catalog, recalculates slots and takes a transaction lock shared with availability edits. A PostgreSQL exclusion constraint protects each barber against overlapping active intervals. Adjacent appointments are allowed. Time slots start every 30 minutes. Durations are snapshotted on appointments so later pricing changes preserve history. Appointment mutations use version checks.

The transaction also creates notification jobs. The customer receives a reference and signed private link after commit. A link is a bearer credential, including after a visit for leaving a verified review. Keep it private. It uses the URL fragment and is submitted in the request body. Owner sessions last eight hours. Restrict database and host access and use HTTPS. Public deployments must sanitize forwarded client IPs at the trusted proxy and verify rate limiting. The app uses the last forwarded address. Configure retention and backups with the operator before launch.

## Notifications

* SMTP_URL accepts a Nodemailer transport URL. Set MAIL_FROM to a verified sender. Encode credentials in the URL. Use TLS.
* Set TELEGRAM_TOKEN and TELEGRAM_CHAT_ID for owner updates. Verify the bot can write to the intended chat. Assess privacy requirements for forwarding customer contact details.
* SMS_URL accepts an HTTPS POST with JSON fields to and text. SMS_TOKEN supplies an optional bearer token. The endpoint should return 2xx only on acceptance. An adapter may be required for a particular provider. No paid provider is enabled.
* A running server checks due jobs every 30 seconds and immediately after appointment changes. Customer reminders are scheduled 24 hours before visits booked more than 24 hours ahead. Delivery retries use a database lease and stop after five attempts. Check Notifications in /admin. Retrying a job can duplicate a message if a provider accepted it but did not acknowledge it. A sleeping free host cannot guarantee on-time reminders.
* Phone-only customers should save their private link at checkout if SMS is unavailable. Do not use real contacts during tests.

## Render staging and launch

Use render.yaml on an authorized branch with a new service and a new staging database. Verify eligibility and current free-tier limitations before provisioning. It requests free plans and disables continuous deployment. Free PostgreSQL databases can expire. A persistent production database with tested backups and a reliable notification worker are required for launch. No paid resource has been authorized or provisioned.

The staging Blueprint uses RENDER_EXTERNAL_URL by default and sets NEXT_PUBLIC_STAGING=true at build time for preview labels and search exclusion. For a custom domain set SITE_URL to the exact origin. Before production, switch NEXT_PUBLIC_STAGING to false, rebuild, load secrets privately, restart and check /health. Keep ALLOW_LOCAL false. Confirm HTTPS, cookies, forwarded IP behavior, service hours and the full customer journey. Reconcile the production service, any other repositories and all existing data with the owner before cutover. Never point the staging migration or tests at production. If there is another schema, restore a backup into an isolated copy, map services, barbers, customers, statuses, times and consent, dry-run an import, reconcile counts and conflicts, then coordinate a write freeze and final delta. Retain the old service and database for rollback. Do not change DNS before owner approval.

## Tests

Use only an isolated database named six_test on a local test instance. The tests create records, alter schedules and expire test rate counters. Supply a dedicated .env.test file with unique owner and signing secrets, DATABASE_URL ending in /six_test, SITE_URL=http://localhost:3200, ALLOW_LOCAL=true, TELEGRAM_TOKEN=TEST, TELEGRAM_CHAT_ID=123, SMS_URL=http://localhost:3211, MAIL_FROM=studio@example.test and SMTP_URL=smtp://127.0.0.1:2525. Use no real credentials. The server fixture redirects Telegram to localhost and receives test email and SMS.

```sh
node --env-file=.env.test scripts/migrate.mjs
npm run build
node --env-file=.env.test -r ./tests/receivers.cjs node_modules/next/dist/bin/next start -p 3200
# In a second terminal
node --env-file=.env.test --test tests/booking.mjs
```

For the browser test supply OWNER_PASSWORD through the environment, install Python Playwright and Chromium at /usr/bin/chromium, and point EVIDENCE to a private directory. Run `python tests/browser.py`, restart both test services and run `python tests/browser.py restart`. Its private-url file is sensitive and should be excluded from shared reports. The separate visual test uses port 3000 with the four default services and requires WebGL. Run `python tests/visual.py`.

## Artwork

See ASSETS.md for sources and usage. Run `bash art/build.sh` with Blender 4.3 and npm dependencies installed to regenerate the GLB. Run `node art/brand.mjs` to produce the SVG variations, PNG exports and icon from public/mark.svg.
