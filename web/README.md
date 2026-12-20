# CivicTrace backend

The Next.js App Router serves authenticated JSON endpoints from port 3001 in development. Supabase Auth verifies the citizen, a server-only PostgreSQL connection performs transactional case changes, and Supabase Storage holds private evidence and acknowledgements.

1. Run `npm ci --prefix shared` and `npm ci --prefix web` from the repository root.
2. Copy `web/.env.example` to `web/.env.local`. Set the Supabase project URL, service-role key and PostgreSQL connection URL. Use the server-side Supabase pooler connection string with SSL for hosted environments. Keep these values on the server.
3. Apply `supabase/migrations/001_civictrace.sql` once to the intended Supabase database using its SQL editor or a migration runner. It requires the Supabase auth and storage schemas. The private civic schema is accessed by the backend database role. The upload policies allow authenticated citizens to insert into their own path.
4. Report drafts use local templates. Nearby cases are matched by category and distance. Another citizen reviews proposed repairs.
5. Run `npm run dev` in this directory. The default bind address is loopback. For a physical device on a trusted network use `npx next dev --hostname 0.0.0.0 --port 3001` and configure the mobile API origin accordingly.
6. For delivery and escalation reminders, configure a scheduler to POST to `/api/jobs/notifications` with `Authorization: Bearer <CRON_SECRET>` every five minutes. Use a high-entropy secret. Set EXPO_ACCESS_TOKEN if enhanced Expo push security is enabled. The worker queues weekly reminders for submitted cases that have had no changes for fourteen days. It leases batches of 100 messages and retries failed deliveries up to eight times. A successful Expo ticket indicates acceptance by Expo. Device delivery requires valid APNs or FCM credentials.

Run `npm run check` and `npm run build` before deployment. The integration suite opens an ephemeral loopback PostgreSQL listener and substitutes external identity and storage responses. It never contacts a live project.

See the [API contract](../docs/API.md).
