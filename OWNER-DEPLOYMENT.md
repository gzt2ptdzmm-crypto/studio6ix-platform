# Studio 6IX: independently owned production platform

Selected domain: studio6ixbarber.ca (not yet registered). Registrar, hosting, billing and recovery should be in the eligible owner or Canadian corporation's legal name, using studio6barbershop@gmail.com. Do not transfer the source repository or grant account access without the owner's verified choice. The domain is independently renewable, and a domain such as hello@studio6ixbarber.ca can forward into the existing inbox after setup; forwarding alone does not provide authenticated sending from that address.

## Deploy on a non-Render provider

The portable Dockerfile builds Next.js on Node 24 and starts the server after an idempotent database migration. Create the website service and persistent PostgreSQL 17 database under the business account. The database must allow btree_gist, private connectivity, backups and HTTPS. Confirm the provider's price and purchase separately. Keep existing Render services untouched until the new host is verified.

- Set SITE_URL to the verified production origin, DATABASE_URL to the private persistent database connection, OWNER_PASSWORD and SIGNING_KEY to two separate strong secrets, and ALLOW_LOCAL=false. Keep NEXT_PUBLIC_STAGING=false and both NEXT_PUBLIC_NATIVE_BOOKINGS and NATIVE_BOOKINGS_ENABLED=false for the initial release.
- Default public booking is Booksy, including /book. The independent booking API refuses new bookings/rescheduling in this mode. This prevents accidental double scheduling. The dashboard manages the website, portfolio and settings, not Booksy appointments or Booksy revenue. A future migration of the calendar requires the shop owner's agreement and reconciliation of existing bookings.
- Keep the public Maps directions and Booksy links. Confirm official shop address, contact, operating status, prices, staff and photos with the owner. Existing Maps currently says Temporarily closed; only change that after verifying the shop is open.
- Set up business website domain and HTTPS, verify homepage, /book forwarding to Booksy, /health and authenticated owner access. Verify a backup and restore plan. Check the mobile 3D and audio fallback. Do not create real appointments during smoke testing.
- After the domain works, sign in as an authorized Google Business Profile owner/manager and replace only the old Website field with the new permanent URL. Keep Booksy as the appointment link. Verify the submitted and public listing states. Do not link a disposable staging deployment.

## Handover

Provide the owner with registrar and hosting billing/control, repository ownership or approved collaboration, admin login via secure handoff, database backup policy, and the steps for renewals, updating content and transferring hosts. Do not share credentials in commits, scripts, logs, or public docs.
