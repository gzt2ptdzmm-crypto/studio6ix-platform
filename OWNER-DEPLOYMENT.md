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

## DigitalOcean launch checklist (approved provider; account access pending)

The shop's owner should control the DigitalOcean team, billing, account recovery and two-factor authentication. Start with Toronto App Platform region `tor`: one 1 GiB App Platform container (`apps-s-1vcpu-1gb`, advertised US$12/month) and a new managed PostgreSQL 17 Standard single node in Toronto (`tor1`, advertised from approximately US$15/month). Confirm the exact checkout total, taxes, storage and egress in the owner account. No subscription or paid resource was started by preparing this file. Do not reuse the preview database or its credentials.

1. Create a fresh dedicated PostgreSQL cluster and test restore/backups. Attach the app to the database over the trusted private network if supported; verify TLS and trusted sources. Confirm `btree_gist` migrations run and the app can authenticate.
2. Use the selected production branch and root Dockerfile. See `.do/app.example.yaml` for a draft App Platform configuration (not a ready-to-submit spec). Enter independently generated owner/signing credentials as encrypted runtime settings. Set SITE_URL to the exact current HTTPS origin. Verify real customer booking stays on Booksy; native endpoints must refuse operations. Do not store secrets in the YAML or repository.
3. Initial app-provider URL stays out of search. Verify the site, mobile/reduced-motion behavior, /health, owner sign-in and Booksy redirect. After DNS and TLS work on the actual shop domain, configure `NEXT_PUBLIC_SITE_ORIGIN` to the primary HTTPS domain and `NEXT_PUBLIC_INDEX_SITE=true` **at build time**, with `NEXT_PUBLIC_STAGING=false`. Rebuild. Keep SITE_URL matched to the primary origin. Verify canonical tag, JSON-LD, robots and sitemap; the owner dashboard, health check and API are noindex. The secondary www/non-www hostname should redirect to the primary.
4. Customer confirmation remains Booksy-managed. Ask the owner for the official widget code via **Booksy Biz → Settings → Online Booking → Your Website**. Verify booking approval/confirmation/reminder settings in Booksy Biz using an authorized account; never book a real slot as a test without the owner's approval.
5. Confirm the real opening status and postal code with the owner (Google Maps and Booksy disagree). Public prices and regular hours are attributed to the Booksy listing; availability must be confirmed there. Verify contact phone, shop email, holiday hours and all published photos.
6. After custom domain verification, update the existing Google Business Profile Website field with the primary custom URL and keep the appointment link pointed at Booksy. Submit the sitemap in the owner's Search Console property. Do not change the existing “Temporarily closed” status without explicit owner confirmation.
7. Owner handoff: registrar and auto-renewal, billing, recovery, secure admin password delivery, source repository ownership or collaboration, backup restore instructions, updating photos and business profile, Booksy Biz calendar and staff permissions. Enable alerts for uptime/backup failures and decide who maintains the website.

References: 
- [DigitalOcean App Platform pricing](https://docs.digitalocean.com/products/app-platform/details/pricing/)
- [DigitalOcean App spec](https://docs.digitalocean.com/products/app-platform/reference/app-spec/)
- [DigitalOcean PostgreSQL pricing](https://www.digitalocean.com/pricing/managed-databases)
- [Booksy widget setup](https://support.booksy.com/hc/en-gb/articles/23480739244434-How-to-add-a-booking-widget-to-my-website-WordPress-Joomla-and-other-CMS-Platforms)

Run `node scripts/verify-public-launch.mjs https://YOUR-VERIFIED-APP-ORIGIN` after deploying; it checks public page, Booksy forwarding, native endpoint refusal, 3D asset, private admin header and database health without creating an appointment. Set `VERIFY_INDEXABLE=true` only after the custom domain and SEO configuration are live. Do not use the example domain in a real deployment until registration and DNS are verified. For a local smoke test without a database only, `VERIFY_SKIP_HEALTH=true` skips the health assertion; never skip it for production.
