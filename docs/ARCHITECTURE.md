# Architecture

Expo Router owns public sign-in, five protected tabs, issue details and evidence, complaint and resolution stacks. Feature modules handle camera/gallery access, image compression, location, maps, session storage, localisation and offline drafts. TanStack Query keys include the current citizen and filters. Zustand holds local discovery filters. The report flow keeps the editable assessment separate from the original photographs. The citizen chooses whether to attach evidence to a nearby case or create one.

The Next.js route handler authenticates requests through Supabase Auth. Shared Zod schemas validate data at each boundary. SQL queries use bound parameters. Mutations lock the affected issue before advancing its state. The database prevents duplicate confirmations, evidence paths and repeated creation keys. Evidence originals and resolution reviews are retained chronologically. Private, time-limited evidence URLs go to the authorised client and the configured vision service.

The native map uses a clustered GeoJSON source, viewport bounds and paginated loading. MapLibre displays provider attribution for the OpenFreeMap Liberty style. Browser preview uses list discovery. The native draft store copies photographs into the app sandbox under the active account ID and rotates manifests on save. Restored drafts keep their creation key for retry.

Push notifications use a database outbox. The separate scheduler submits eligible jobs to Expo, using bounded retries. Complaints and PDFs are prepared for manual submission. Only the citizen records the official acknowledgement.
