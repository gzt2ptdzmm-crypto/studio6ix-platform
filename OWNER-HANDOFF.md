# Studio 6IX owner handoff

## Two-minute walkthrough

1. Open the stage homepage on a phone. Scroll to see the chair and services. Repeat with reduced motion and check the static chair fallback.
2. Select a test service, barber and start time. Use dummy contact details on staging only. Save the confirmation reference and private management link.
3. Open the owner dashboard in a separate signed-in window. Check that the appointment and its time appear. In the customer tab reschedule and then cancel; verify the old slots reopen. Never show account credentials or customer records to prospects.

## Shop setup

In the owner dashboard, confirm services, prices, durations, participating staff, recurring hours, breaks and closures. Under Profile, enter the exact public address, city/locality, phone, email, booking and privacy policies, and links controlled by the shop. Upload only portfolio photos the shop has permission to publish. Confirm the off-white palette, wordmark, and public location against the actual premises. Do not publish sample prices, hours, staff, or testimonials as real.

## Before accepting public appointments

- Verify the exact URL customers already use, its hosting service, and the current booking data source. Preserve historical appointments and all upcoming commitments; rehearse any required import and rollback against an isolated backup first.
- Use a persistent production database with backups. Do not reuse the disposable test database. Confirm hosting and notification costs with the owner before committing.
- Set the exact public origin and production secrets through the host. Configure notification providers only after the owner approves the sender and destinations. Test delivery with controlled test contacts. See README for deployment and environment settings.
- Verify a real phone and a desktop at the production URL. Check availability without consuming an actual appointment, owner access, and rollback readiness. Share public launch and login instructions separately.

## Music on the website

Visitors can open Punjabi Playlist to pick tracks in the official Spotify player. The player attempts to start when the home page loads. Browsers, notably Safari, and Spotify can require a direct Play tap or an account for full playback. Minimize keeps the player mounted; Stop music removes it and remembers the visitor’s preference. In the Studio profile, replace the default selection with a public Spotify playlist curated for the shop. Preview the tracks for clean lyrics and confirm the provider is appropriate for your website. The embed is not permission to play music on the shop premises.
