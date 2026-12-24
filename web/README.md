# CivicTrace backend

The Next.js App Router serves authenticated JSON endpoints from port 3001 in development. Supabase Auth verifies the citizen, a server-only PostgreSQL connection performs transactional case changes, and Supabase Storage holds private evidence and acknowledgements.

1. Run `npm ci --prefix shared` and `npm ci --prefix web` from the repository root.
2. Copy `web/.env.example` to `web/.env.local`. Set the Supabase project URL, service-role key and PostgreSQL connection URL. Use the server-side Supabase pooler connection string with SSL for hosted environments. Keep these values on the server.
3. Apply `supabase/migrations/001_civictrace.sql` and then `002_integrity.sql` once each (skip any already applied) to the intended Supabase database using its SQL editor or a migration runner. It requires the Supabase auth and storage schemas. The private civic schema is accessed by the backend database role. The upload policies allow authenticated citizens to insert into their own path.
4. Report drafts use local templates. Nearby cases are matched by category and distance. Another citizen reviews proposed repairs.
5. Run `npm run dev` in this directory. The default bind address is loopback. For a physical device on a trusted network use `npx next dev --hostname 0.0.0.0 --port 3001` and configure the mobile API origin accordingly.
6. For delivery and escalation reminders, configure a scheduler to POST to `/api/jobs/notifications` with `Authorization: Bearer <CRON_SECRET>` every five minutes. Use a high-entropy secret. Set EXPO_ACCESS_TOKEN if enhanced Expo push security is enabled. The worker queues weekly reminders for submitted cases that have had no changes for fourteen days. It leases batches of 100 messages and retries failed deliveries up to eight times. A successful Expo ticket indicates acceptance by Expo. Device delivery requires valid APNs or FCM credentials.

Run `npm run check` and `npm run build` before deployment. The integration suite opens an ephemeral loopback PostgreSQL listener and substitutes external identity and storage responses. It never contacts a live project.

See the [API contract](../docs/API.md).

## Moderation

Set `CIVIC_ADMIN_IDS` on the backend to comma-separated Supabase user UUIDs and restart the server. An empty list denies access. Use a listed administrator’s Supabase access token as `Authorization: Bearer <token>` on both endpoints. Never put admin credentials in Expo.

1. Call `GET /api/admin/flags` to review flagged case IDs, titles, visibility and reasons. A citizen can update their reason. Three distinct citizens hide the case from public queries and writes. Migration 002 also hides existing cases at this threshold.
2. Send JSON `{"action":"restore"}` to `POST /api/admin/flags/<issue-id>` to clear the flags and make the case visible.
3. Send `{"action":"remove"}` to the same endpoint for permanent removal from the public app and moderation queue. The database retains the records and stored media. This API cannot undo removal. Previously signed media URLs may work until expiry.

## Cloudflare mobile API

From web/ on Node 24+, run `npx wrangler login`, then `npm run cf:deploy`. Apply both database migrations first. The script expects web/.env with a direct Supabase postgres URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and CRON_SECRET, plus a matching ../mobile/.env. Enter the Transaction pooler hostname from Supabase Connect. The script derives the TLS pooler URL, uploads only the Worker credentials (including optional EXPO_ACCESS_TOKEN and CIVIC_ADMIN_IDS), then prompts for the deployed workers.dev URL. It updates the mobile origin after health and unauthenticated route checks. Set EXPO_PUBLIC_API_URL separately in EAS for cloud builds.

The Worker runs notification delivery every five minutes. Disable duplicate external schedules. Run `npm run check` and `npm run cf:check` before subsequent deployments. Verify signed-in database and storage access on both platforms.
