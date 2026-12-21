# Studio 6IX staging verification

## Passed in the private Cloud workspace

A production Next.js build completed on Node 24 with TypeScript and PostgreSQL 17.10. npm audit --omit dev reported zero vulnerabilities at test time. The preview binds to 0.0.0.0 on port 3000. Direct requests to the non-loopback interface returned 200 for the homepage, /book, /admin, /studio/studio-6ix, /health, service catalog, slot lookup, logo, GLB and KTX2. A request with the configured preview origin signed into the owner API. The clean preview database had zero appointments before handover.

Seven integration tests passed against a separate six_test database and production server on port 3200. The evidence package includes the raw output.

1. Owner authentication and origin checks. Unauthenticated dashboard and CSV calls were rejected.
2. Missing name or contact, malformed email, stale price and past-date submissions were rejected.
3. Concurrent 60-minute requests spaced 30 minutes apart returned one success and one 409 conflict. Replaying the same request returned its original reference. A direct overlapping PostgreSQL insert failed with exclusion error 23P01. A tampered management link was denied. Moving the booking released the old slot and protected the new interval. Cancelling released it.
4. Partial-day blocks excluded intersecting starts and reopening restored them.
5. Separate phone-only and email-only submissions succeeded. A 30-minute appointment and adjacent 60-minute booking were accepted. Local SMTP and HTTP test receivers accepted customer confirmations, Telegram owner events and accelerated reminders. No live customer messages were sent.
6. A completed visit and consent were required to submit a review. Approval, public display without private contact details and hiding the review passed.
7. Staff and service activation, a recurring break, paired image upload, before image retrieval and removal passed. The image fixture was isolated to the test database.

Chromium with Playwright completed a mobile booking with WebGL disabled, reloaded the signed link, navigated the mobile menu, accepted the booking from the desktop owner screen and exported CSV. After the web app and PostgreSQL restarted, the same link reopened the appointment. The browser rescheduled and cancelled it, checked the dashboard, created a manual appointment, checked the main admin tabs, changed calendar views and signed out. During a deliberate database shutdown the UI showed an availability error. No false confirmation appeared. The restart test passed after PostgreSQL was listening.

Chromium WebGL 2 with SwiftShader rendered the chair and brand at 1280 × 800 and 390 × 844. A separate 820 × 550 run focused each service and captured the clipper, tool transition, razor, scissors, comb and return to the chair with no console errors. A dependency emitted a Three.Clock deprecation warning. Short screens can scroll within the service list. Screenshots show test data only. The private management URL is excluded.

## Verification still required

The Cloud preview is isolated. No Render deployment, production database, real provider delivery, live map or social-account validation, physical iOS or Android benchmarking, Safari testing, full assistive technology review, load testing or independent security audit has been performed. Do not infer 30 or 60 FPS from headless captures. Provider acceptance does not establish inbox delivery. The private preview has sample hours and no outbound credentials. The tests cover core flows and do not establish exhaustive coverage of every combination of settings.
